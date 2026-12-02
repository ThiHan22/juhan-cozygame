'use strict';

const Housekeeping = (() => {
  const cost=CharacterEnergy.costs.house;
  const extra=[
    {id:'paper',label:'Pick up the paper',room:'Living room',x:5.50,y:9.82,bubble:16,tool:'hands',pose:'pick',ms:800,energy:cost.rubbish,category:'trash',line:'The paper is in the basket.'},
    {id:'bottle',label:'Pick up the empty bottle',room:'Kitchen',x:14.88,y:5.50,bubble:17,tool:'hands',pose:'pick',ms:850,energy:cost.rubbish,category:'trash',line:'The bottle is in the basket.'},
    {id:'dust-bedroom',label:'Sweep by the wardrobe',room:'Bedroom',x:2.82,y:4.37,bubble:21,tool:'broom',pose:'sweep',ms:1200,energy:cost.dust,category:'dust',line:'The bedroom floor is clear.'},
    {id:'stain-laundry',label:'Mop the footprints',room:'Restroom & laundry',x:9.20,y:10.08,bubble:18,tool:'mop',pose:'mop',ms:1400,energy:cost.spill,category:'stain',line:'The footprints are gone.'},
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

  function restore(raw,done) {
    const trash={};
    for(const item of rubbish) {
      const location=raw?.trash?.[item.id];
      if(['juju','thithi','disposed'].includes(location)) trash[item.id]=location;
      else if(done.has(item.id)) trash[item.id]='disposed';
      if(trash[item.id]) done.add(item.id);
    }
    return {trash,rested:raw?.rested===true};
  }
  const held=(state,id)=>rubbish.filter(item=>state.trash[item.id]===id);
  function dispose(state,id) {
    const items=held(state,id);
    for(const item of items) state.trash[item.id]='disposed';
    return items.length;
  }
  const cleaned=(item,done,state)=>item.category==='trash'?state.trash[item.id]==='disposed':done.has(item.id);
  const percent=(items,done,state)=>Math.round(100*items.filter(item=>cleaned(item,done,state)).length/items.length);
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
    if(rubbish.every(item=>state.trash[item.id]==='disposed')) ids.add(bin.id);
    if(state.rested) ids.add(restTask.id);
    return ids;
  }

  return {work,tasks,bin,restTask,floors,capacity,restore,held,dispose,progress,completed};
})();
