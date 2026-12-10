'use strict';

const QuickHousekeeping = (() => {
  const config={seconds:{sweep:8,mop:10,collect:5,dishes:15,laundry:20,hang:8,bedmake:5,tidy:5},maxSeconds:20,skippedDays:2};
  const previousSeconds={sweep:15,mop:20,collect:5,dishes:20,laundry:60,hang:10,bedmake:5,tidy:5};
  const people=['juju','thithi'];
  const stations={
    collect:{id:'collect-clothes',kind:'collect',label:'Collect dirty clothes',zone:'house',target:'laundry-basket',tool:'hands',pose:'pick',group:'laundry'},
    dishes:{id:'dishes',kind:'dishes',label:'Wash dishes',zone:'house',target:'sink',tool:'sponge',pose:'dishes',group:'plates'},
    laundry:{id:'laundry',kind:'laundry',label:'Handwash laundry',zone:'house',target:'wash-tub',tool:'soap',pose:'wash',group:'laundry'},
    hang:{id:'hang-clothes',kind:'hang',label:'Hang clothes',zone:'garden',target:'yard-clothesline',tool:'hands',pose:'hang',group:'laundry'},
  };
  const initial=day=>({jobs:{},skipped:0,lastMorning:day,workedDay:0,reminded:false});

  const surfaces=Housekeeping.work.filter(item=>item.category).map(item=>{
    const kind=item.id==='bedmake'?'bedmake':({dust:'sweep',stain:'mop'})[item.category]??'tidy';
    return {...item,kind,zone:'house',group:item.target??item.id};
  });
  const catalog=new Map([...Object.values(stations),...surfaces].map(item=>[item.id,item]));
  const task=id=>catalog.get(id)??null;
  const seconds=(item,reduction=0)=>Math.max(5,Upgrades.duration(Math.min(config.maxSeconds,config.seconds[item.kind]),reduction));
  const tasks=()=>catalog.values();
  const reserved=(state,group)=>Object.values(state.jobs).some(job=>task(job.task)?.group===group);

  function assign(state,owner,id,{washAfter=false,reduction=0}={}) {
    const item=task(id);
    if(!item||!people.includes(owner)||state.jobs[owner]||reserved(state,item.group)) return null;
    const total=seconds(item,reduction);
    return state.jobs[owner]={task:id,total,remaining:total,items:null,paused:false,washAfter:id===stations.collect.id&&washAfter};
  }

  function restore(raw,day,version=Infinity) {
    const state=initial(Math.min(day,Math.max(1,Number.isInteger(raw?.lastMorning)?raw.lastMorning:day)));
    state.skipped=Math.min(config.skippedDays,Math.max(0,Number.isInteger(raw?.skipped)?raw.skipped:0));
    state.workedDay=Number.isInteger(raw?.workedDay)?Math.min(day,Math.max(0,raw.workedDay)):0;
    state.reminded=raw?.reminded===true;
    for(const owner of people) {
      const record=raw?.jobs?.[owner];
      const job=assign(state,owner,record?.task,{washAfter:record?.washAfter===true});
      if(!job) continue;
      if(Number.isFinite(record.total)&&record.total>=1&&record.total<=config.maxSeconds) {
        job.total=record.total;
        job.remaining=record.total;
      }
      if(Array.isArray(record.items)) {
        job.items=[...new Set(record.items.filter(id=>typeof id==='string'&&id.length<=60))].slice(0,24);
        if(Number.isFinite(record.remaining)) {
          const remaining=version<23?record.remaining*job.remaining/previousSeconds[task(job.task).kind]:record.remaining;
          job.remaining=Math.max(0,Math.min(job.remaining,remaining));
        }
      }
      job.paused=record.paused===true;
    }
    return state;
  }

  function worked(state,day) {
    state.workedDay=day;
    state.skipped=0;
    state.reminded=false;
  }

  function morning(state,day,backlog) {
    if(day<=state.lastMorning) return false;
    if(backlog&&state.workedDay<day-1) state.skipped=Math.min(config.skippedDays,state.skipped+1);
    else state.skipped=0;
    if(!state.skipped) state.reminded=false;
    state.lastMorning=day;
    return true;
  }

  function reminder(state,backlog) {
    if(!backlog||state.reminded||state.skipped<config.skippedDays) return false;
    state.reminded=true;
    return true;
  }

  function candidates(item,owner,{done,housekeeping,plates,clothing}) {
    switch(item.kind) {
      case 'dishes': return Plates.quickCandidates(plates,owner);
      case 'collect': return clothing.items.filter(entry=>entry.location==='dirty-basket');
      case 'laundry': return clothing.items.filter(entry=>entry.location==='basin');
      case 'hang': {
        const capacity=Laundry.config.lineCapacity-Laundry.line(clothing).length;
        const damp=[...Laundry.held(clothing,owner),...clothing.items.filter(entry=>entry.location==='washed-basket')];
        return damp.filter(entry=>entry.phase==='squeezed').slice(0,Math.max(0,capacity));
      }
      default: return Housekeeping.cleaned(item,done,housekeeping)||housekeeping.trash[item.id]?[]:[item];
    }
  }

  function cost(item,count) {
    switch(item.kind) {
      case 'dishes': return CharacterEnergy.costs.house.dishes*count;
      case 'collect': return Laundry.config.collect*count;
      case 'laundry': return Laundry.config.wash*count;
      case 'hang': return Laundry.config.hang*count;
      default: return count?item.energy:0;
    }
  }

  function current(item,owner,world,job) {
    const entries=candidates(item,owner,world);
    return job.items===null?entries:entries.filter(entry=>job.items.includes(entry.id));
  }

  function advance(job,elapsed) {
    if(job.paused||!job.items?.length) return false;
    job.remaining=Math.max(0,job.remaining-Math.max(0,elapsed));
    return job.remaining<=1e-8;
  }

  function finish(state,owner,world,day,energy,reduction=0) {
    const job=state.jobs[owner];
    if(!job||job.paused||job.remaining>1e-8) return null;
    const item=task(job.task);
    const entries=current(item,owner,world,job);
    const charge=cost(item,entries.length);
    if(!entries.length||charge>energy) return null;
    const {done,housekeeping,plates,clothing}=world;
    switch(item.kind) {
      case 'dishes': Plates.quickWash(plates,entries,owner);break;
      case 'collect': for(const entry of entries) Laundry.step(clothing,entry,'collect',energy);break;
      case 'laundry': Laundry.quickWash(clothing,entries,energy);break;
      case 'hang': {
        const ids=entries.map(entry=>entry.id);
        if(entries.some(entry=>entry.location!==`hand:${owner}`)) return null;
        Laundry.hang(clothing,owner,energy,ids);
        break;
      }
      default:
        if(item.category==='trash'&&Housekeeping.held(housekeeping,owner).length>=Housekeeping.capacity) return null;
        if(!Housekeeping.clean(housekeeping,done,item)) return null;
        if(item.category==='trash') housekeeping.trash[item.id]=owner;
    }
    const washAfter=job.washAfter;
    delete state.jobs[owner];
    worked(state,day);
    if(washAfter) assign(state,owner,stations.laundry.id,{reduction});
    return {charge,kind:item.kind,count:entries.length};
  }

  return {config,initial,task,tasks,seconds,reserved,assign,restore,worked,morning,reminder,candidates,cost,current,advance,finish};
})();
