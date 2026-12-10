'use strict';

const Housekeeping = (() => {
  const cost=CharacterEnergy.costs.house;
  const config={morningSurfaces:3,maxDirt:3};
  const surface=(id,label,room,target,bubble)=>({id,label,room,target,bubble,tool:'cloth',pose:'wipe',ms:1050,
    energy:cost.wipe,category:'furniture',line:'The surface is clean.'});
  const extra=[
    surface('dust-radio','Dust the radio cabinet','Living room','radio',40),
    surface('wipe-dining','Wipe the dining table','Kitchen','dining-table',40),
    surface('wipe-stove','Wipe the cooking counter','Kitchen','stove',52),
    {id:'paper',label:'Pick up the paper',room:'Living room',x:5.50,y:9.82,bubble:16,tool:'hands',pose:'pick',ms:800,energy:cost.rubbish,category:'trash',line:'The paper is in the basket.'},
    {id:'bottle',label:'Pick up the empty bottle',room:'Kitchen',x:14.88,y:5.50,bubble:17,tool:'hands',pose:'pick',ms:850,energy:cost.rubbish,category:'trash',line:'The bottle is in the basket.'},
    {id:'dust-bedroom',label:'Sweep by the wardrobe',room:'Bedroom',x:2.82,y:4.37,bubble:21,tool:'broom',pose:'sweep',ms:1200,energy:cost.dust,category:'dust',line:'The bedroom floor is clear.'},
    {id:'stain-laundry',label:'Mop the footprints',room:'Restroom & laundry',x:9.20,y:10.08,bubble:18,tool:'mop',pose:'mop',ms:1400,energy:cost.spill,category:'stain',line:'The footprints are gone.'},
    {id:'stain-bathroom',label:'Mop the bathroom floor',room:'Restroom & laundry',x:14.23,y:13.48,bubble:19,tool:'mop',pose:'mop',ms:1400,energy:cost.spill,category:'stain',line:'The bathing area is clean.'},
    {id:'pillows',label:'Arrange the daybed pillows',room:'Living room',target:'sofa',bubble:36,tool:'hands',pose:'fold',ms:1000,energy:cost.organize,category:'organize',line:'The cushions are back where they belong.'},
  ];
  const bin={id:'trash-bin',kind:'dispose',label:'Empty rubbish into the bin',room:'Kitchen',target:'trash-bin',tool:'hands',bubble:34};
  const restTask={id:'rest-when-tired',kind:'rest-task',label:'Rest when energy is low',room:'House'};
  const work=[...House.chores,...extra];
  const tasks=[...work,bin,restTask];
  const rubbish=work.filter(item=>item.category==='trash');
  const basic=work.filter(item=>item.category);
  const floors=basic.filter(item=>!item.target);
  const capacity=5;
  const rotation=['dust','dust-radio','dust-bedroom','stain-laundry','wipe','pillows','spill'];
  const surfaces=['bedmake',...rotation,'organize','wipe-dining','wipe-stove','stain-bathroom'];
  const cleanAtStart=new Set(['dust-radio','wipe-dining','wipe-stove','stain-bathroom']);

  function restore(raw,done) {
    const trash={};
    for(const item of rubbish) {
      const location=raw?.trash?.[item.id];
      if(['juju','thithi','disposed'].includes(location)) trash[item.id]=location;
      else if(done.has(item.id)) trash[item.id]='disposed';
      if(trash[item.id]) done.add(item.id);
    }
    const dirt=Object.fromEntries(surfaces.map(id=>{
      const previous=raw?.dirt?.[id];
      const legacy=done.has(id)||cleanAtStart.has(id)?0:1;
      return [id,Number.isFinite(previous)?Math.min(config.maxDirt,Math.max(0,Math.trunc(previous))):legacy];
    }));
    const changed=Object.fromEntries(surfaces.filter(id=>Number.isInteger(raw?.changed?.[id])&&raw.changed[id]>0)
      .map(id=>[id,raw.changed[id]]));
    return {trash,changed,rested:raw?.rested===true,dirt,lastMorning:Number.isInteger(raw?.lastMorning)?Math.max(1,raw.lastMorning):1};
  }
  const held=(state,id)=>rubbish.filter(item=>state.trash[item.id]===id);
  function dispose(state,id) {
    const items=held(state,id);
    for(const item of items) state.trash[item.id]='disposed';
    return items.length;
  }
  function addDirt(state,id) {
    if(!Object.hasOwn(state.dirt,id)) return false;
    state.dirt[id]=Math.min(config.maxDirt,state.dirt[id]+1);
    return true;
  }
  function soilAfterUse(state,id,day) {
    if(state.changed[id]===day||!addDirt(state,id)) return false;
    state.changed[id]=day;
    return true;
  }
  function morning(state,day) {
    if(day<=state.lastMorning) return false;
    state.lastMorning=day;
    soilAfterUse(state,'bedmake',day);
    const offset=(day-2)*config.morningSurfaces;
    for(let index=0;index<Math.min(rotation.length,config.morningSurfaces);index++) {
      const id=rotation[(offset+index)%rotation.length];
      soilAfterUse(state,id,day);
    }
    return true;
  }
  const cleaned=(item,done,state)=>item.category==='trash'?state.trash[item.id]==='disposed':
    Object.hasOwn(state.dirt,item.id)?state.dirt[item.id]===0:done.has(item.id);
  function clean(state,done,item) {
    if(Object.hasOwn(state.dirt,item.id)) {
      if(!state.dirt[item.id]) return false;
      state.dirt[item.id]=0;
      state.changed[item.id]=state.lastMorning;
    } else if(done.has(item.id)) return false;
    done.add(item.id);
    return true;
  }
  const percent=(items,done,state)=>Math.round(100*(1-items.reduce((total,item)=>
    total+(cleaned(item,done,state)?0:(Object.hasOwn(state.dirt,item.id)?Math.min(1,.52+.24*(state.dirt[item.id]-1)):1)),0)/items.length));
  function progress(done,state) {
    const rooms=Object.fromEntries([...new Set(basic.map(item=>item.room))].map(room=>[room,percent(basic.filter(item=>item.room===room),done,state)]));
    const counts=Object.fromEntries(['trash','dust','stain','organize','furniture'].map(category=>{
      const group=basic.filter(item=>item.category===category);
      return [category,[group.filter(item=>cleaned(item,done,state)).length,group.length]];
    }));
    const sink=work.find(item=>item.id==='dishes');
    return {rooms,counts,basic:percent(basic,done,state),overall:percent([...basic,sink],done,state),
      collected:rubbish.filter(item=>state.trash[item.id]).length};
  }
  function completed(done,state) {
    const ids=new Set(done);
    for(const id of surfaces) {
      if(state.dirt[id]) ids.delete(id);
      else ids.add(id);
    }
    if(rubbish.every(item=>state.trash[item.id]==='disposed')) ids.add(bin.id);
    if(state.rested) ids.add(restTask.id);
    return ids;
  }

  return {config,work,tasks,bin,restTask,floors,capacity,restore,held,dispose,progress,completed,clean,cleaned,addDirt,soilAfterUse,morning};
})();
