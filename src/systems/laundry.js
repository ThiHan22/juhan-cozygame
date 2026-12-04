'use strict';

const Laundry = (() => {
  const people=['juju','thithi'];
  const phases=['dirty','collected','soaked','soaped','scrubbed','rinsed','squeezed','hung','dry','stored','worn'];
  const config={collect:1,wash:3,hang:1,dryingMinutes:72,nightDrying:.48,lineCapacity:6};
  const palettes={
    juju:[
      {name:'Cream and rust',shirt:'#f4ebdc',shaded:'#dfcfc0',skirt:'#c75235',skirtDark:'#a6412d'},
      {name:'Dusty pink',shirt:'#eac6c5',shaded:'#c69b9a',skirt:'#a75962',skirtDark:'#884d56'},
      {name:'Sage',shirt:'#e4e9d1',shaded:'#b8c5a6',skirt:'#789375',skirtDark:'#5b795f'},
    ],
    thithi:[
      {name:'Teal and navy',shirt:'#87aca9',shaded:'#68918f',skirt:'#43545a',skirtDark:'#324248'},
      {name:'Soft blue',shirt:'#a6beca',shaded:'#849fab',skirt:'#527487',skirtDark:'#405965'},
      {name:'Muted yellow',shirt:'#e8cb8d',shaded:'#c5a96f',skirt:'#736757',skirtDark:'#5c5145'},
    ],
  };
  const palette=(owner,index)=>palettes[owner][index%palettes[owner].length];
  const dirty=state=>state.items.filter(item=>phases.indexOf(item.phase)<phases.indexOf('hung'));
  const held=(state,owner)=>state.items.filter(item=>item.location===`hand:${owner}`);
  const line=state=>state.items.filter(item=>item.location==='line');
  const available=state=>state.items.filter(item=>['dirty-basket','basin'].includes(item.location));

  const wardrobeItem=(owner,color,phase,day)=>({id:`wardrobe-${owner}-${color}`,owner,type:'daily',color,day,phase,
    location:phase==='worn'?'worn':phase==='stored'?'wardrobe':'dirty-basket',marks:[0,0,0,0],drying:0});

  function change(state,day) {
    if(state.changedDay>=day) return false;
    for(const owner of people) {
      const worn=state.items.find(item=>item.owner===owner&&item.phase==='worn');
      const next=state.items.find(item=>item.owner===owner&&item.phase==='stored');
      if(!worn||!next) continue;
      Object.assign(worn,{day,phase:'dirty',location:'dirty-basket',marks:[0,0,0,0],drying:0});
      Object.assign(next,{phase:'worn',location:'worn'});
      state.outfits[owner]=next.color;
    }
    state.changedDay=day;
    if(!state.items.some(item=>item.location==='basin')) {
      state.basin=false;
      state.soap=false;
    }
    return true;
  }

  function restore(raw,day) {
    const state={items:[],outfits:{juju:0,thithi:0},changedDay:day,basin:false,soap:false};
    const ids=new Set();
    const records=Array.isArray(raw?.items)?raw.items:[];
    for(const item of records) {
      if(!people.includes(item?.owner)||!phases.includes(item.phase)||!Number.isInteger(item.day)||item.day<1||item.day>day) continue;
      const owner=item.owner;
      const legacy=`outfit-${item.day}-${owner}`;
      // Older records can keep their original IDs after they are worn again.
      const id=typeof item.id==='string'&&new RegExp(`^(wardrobe-${owner}-[0-2]|outfit-[1-9]\\d{0,7}-${owner})$`).test(item.id)?item.id:legacy;
      if(ids.has(id)) continue;
      const locations={dirty:['dirty-basket'],collected:['basin'],soaked:['basin'],soaped:['basin'],scrubbed:['basin'],
        rinsed:['basin'],squeezed:['washed-basket',...people.map(id=>`hand:${id}`)],hung:['line'],
        dry:['line',...people.map(id=>`hand:${id}`)],stored:['wardrobe'],worn:['worn']};
      const phase=item.phase==='worn'&&state.items.some(other=>other.owner===owner&&other.phase==='worn')?'stored':item.phase;
      const location=locations[phase].includes(item.location)?item.location:locations[phase][0];
      const marks=Array.from({length:4},(_,n)=>Math.min(1,Math.max(0,Number(item.marks?.[n])||0)));
      ids.add(id);
      state.items.push({id,owner,type:'daily',color:Number.isInteger(item.color)&&item.color>=0?
        item.color%palettes[owner].length:0,day:item.day,phase,location,marks,
        drying:Math.min(config.dryingMinutes,Math.max(0,Number(item.drying)||0))});
    }
    if(records.length) state.changedDay=Math.min(day,Math.max(1,Number(raw.changedDay)||day));
    for(const owner of people) {
      const owned=state.items.filter(item=>item.owner===owner);
      let worn=owned.find(item=>item.phase==='worn');
      const color=(Math.max(1,state.changedDay)-1)%palettes[owner].length;
      if(!worn) {
        const spare=Array.from({length:3},(_,i)=>(color+i)%3).find(slot=>!ids.has(`wardrobe-${owner}-${slot}`));
        worn=owned.find(item=>item.phase==='stored'&&item.color===color);
        if(worn) Object.assign(worn,{phase:'worn',location:'worn'});
        else {
          worn=wardrobeItem(owner,spare??color,'worn',state.changedDay);
          state.items.push(worn);
          owned.push(worn);
          ids.add(worn.id);
        }
      }
      for(let slot=0;slot<palettes[owner].length&&owned.length<3;slot++) {
        if(ids.has(`wardrobe-${owner}-${slot}`)) continue;
        const item=wardrobeItem(owner,slot,!records.length&&slot===1?'dirty':'stored',state.changedDay);
        owned.push(item);
        state.items.push(item);
      }
      state.outfits[owner]=worn.color;
    }
    state.basin=raw?.basin===true;
    state.soap=raw?.soap===true;
    if(state.changedDay<day) change(state,day);
    return state;
  }

  function step(state,item,action,energy) {
    if(action==='fill') { state.basin=true; return {cost:0}; }
    const expected={collect:'dirty',soak:'collected',soap:'soaked',rinse:'scrubbed',squeeze:'rinsed'};
    if(!item||item.phase!==expected[action]) return null;
    if((action==='soak'||action==='rinse')&&!state.basin) return null;
    const cost=action==='collect'?config.collect:action==='squeeze'?config.wash:0;
    if(energy<cost) return null;
    item.phase=phases[phases.indexOf(item.phase)+1];
    item.location=action==='squeeze'?'washed-basket':'basin';
    if(action==='soap') state.soap=true; // One refillable household soap dose for the filled basin.
    return {cost};
  }

  function quickWash(state,batch,energy) {
    for(const item of batch) {
      if(item.location!=='basin'||!state.items.includes(item)) continue;
      step(state,null,'fill',energy);
      if(item.phase==='collected') step(state,item,'soak',energy);
      if(item.phase==='soaked') step(state,item,'soap',energy);
      if(item.phase==='soaped') {
        item.marks=[1,1,1,1];
        item.phase='scrubbed';
      }
      if(item.phase==='scrubbed') step(state,item,'rinse',energy);
      if(item.phase==='rinsed') step(state,item,'squeeze',energy);
    }
  }

  function take(state,owner,ids=null) {
    const damp=state.items.filter(item=>item.location==='washed-basket'&&(!ids||ids.includes(item.id)));
    for(const item of damp) item.location=`hand:${owner}`;
    return damp.length;
  }

  function hang(state,owner,energy,ids=null) {
    const space=Math.max(0,config.lineCapacity-line(state).length);
    const items=held(state,owner).filter(item=>item.phase==='squeezed'&&(!ids||ids.includes(item.id))).slice(0,Math.min(space,Math.floor(energy/config.hang)));
    for(const item of items) { item.phase='hung'; item.location='line'; }
    return {count:items.length,cost:items.length*config.hang};
  }

  function dry(state,owner) {
    const items=line(state).filter(item=>item.phase==='dry');
    for(const item of items) item.location=`hand:${owner}`;
    return items.length;
  }

  function store(state,owner) {
    const items=held(state,owner).filter(item=>item.phase==='dry');
    for(const item of items) { item.phase='stored'; item.location='wardrobe'; }
    return items.length;
  }

  function tick(state,from,to) {
    let minutes=0;
    let cursor=from;
    while(cursor<to) {
      const base=Math.floor(cursor/1440)*1440;
      const at=cursor-base;
      const next=Math.min(to,base+(at<300?300:at<1140?1140:1440));
      minutes+=(next-cursor)*(at<300||at>=1140?config.nightDrying:1);
      cursor=next;
    }
    return advanceDrying(state,minutes);
  }

  function advanceDrying(state,minutes) {
    let finished=0;
    for(const item of line(state)) if(item.phase==='hung') {
      item.drying=Math.min(config.dryingMinutes,item.drying+minutes);
      if(item.drying>=config.dryingMinutes) { item.phase='dry'; finished++; }
    }
    return finished;
  }
  return {config,palette,restore,change,dirty,held,line,available,step,quickWash,take,hang,dry,store,tick,tickPhase:(state,minutes,phase)=>advanceDrying(state,minutes*(phase==='night'?config.nightDrying:1))};
})();
