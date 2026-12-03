'use strict';

const Laundry = (() => {
  const people=['juju','thithi'];
  const phases=['dirty','collected','soaked','soaped','scrubbed','rinsed','squeezed','hung','dry','stored'];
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

  function change(state,day) {
    if(state.changedDay>=day) return false;
    for(const owner of people) {
      const old=(day+1)%palettes[owner].length;
      state.items.push({id:`outfit-${day}-${owner}`,owner,type:'daily',color:old,day,phase:'dirty',
        location:'dirty-basket',marks:[0,0,0,0],drying:0});
      state.outfits[owner]=(day-1)%palettes[owner].length;
    }
    state.changedDay=day;
    if(!state.items.some(item=>item.location==='basin')) {
      state.basin=false;
      state.soap=false;
    }
    return true;
  }

  function restore(raw,day) {
    const state={items:[],outfits:{juju:0,thithi:0},changedDay:0,basin:false,soap:false};
    if(!raw||!Array.isArray(raw.items)) {
      change(state,day);
      return state;
    }
    const ids=new Set();
    for(const item of raw.items) {
      if(!people.includes(item?.owner)||!phases.includes(item.phase)||!Number.isInteger(item.day)||item.day<1||item.day>day) continue;
      const id=`outfit-${item.day}-${item.owner}`;
      if(ids.has(id)) continue;
      const locations={dirty:['dirty-basket'],collected:['basin'],soaked:['basin'],soaped:['basin'],scrubbed:['basin'],
        rinsed:['basin'],squeezed:['washed-basket',...people.map(id=>`hand:${id}`)],hung:['line'],
        dry:['line',...people.map(id=>`hand:${id}`)],stored:['wardrobe']};
      const location=locations[item.phase].includes(item.location)?item.location:locations[item.phase][0];
      const marks=Array.from({length:4},(_,n)=>Math.min(1,Math.max(0,Number(item.marks?.[n])||0)));
      ids.add(id);
      state.items.push({id,owner:item.owner,type:'daily',color:Number.isInteger(item.color)&&item.color>=0?
        item.color%palettes[item.owner].length:0,day:item.day,phase:item.phase,location,marks,
        drying:Math.min(config.dryingMinutes,Math.max(0,Number(item.drying)||0))});
    }
    state.changedDay=Math.min(day,Math.max(0,Number(raw.changedDay)||0));
    for(const owner of people) state.outfits[owner]=(Math.max(1,state.changedDay)-1)%palettes[owner].length;
    state.basin=raw.basin===true;
    state.soap=raw.soap===true;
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

  function take(state,owner) {
    const damp=state.items.filter(item=>item.location==='washed-basket');
    for(const item of damp) item.location=`hand:${owner}`;
    return damp.length;
  }

  function hang(state,owner,energy) {
    const space=Math.max(0,config.lineCapacity-line(state).length);
    const items=held(state,owner).filter(item=>item.phase==='squeezed').slice(0,Math.min(space,Math.floor(energy/config.hang)));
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
    let finished=0;
    for(const item of line(state)) if(item.phase==='hung') {
      item.drying=Math.min(config.dryingMinutes,item.drying+minutes);
      if(item.drying>=config.dryingMinutes) { item.phase='dry'; finished++; }
    }
    return finished;
  }
  return {config,palette,restore,change,dirty,held,line,available,step,take,hang,dry,store,tick};
})();
