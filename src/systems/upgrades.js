'use strict';

const Upgrades = (() => {
  const categories=['Characters','Farming Tools','Machines','Livestock','Home & Storage','Inventory & Storage'];
  const config={limit:2,seconds:{2:20,3:40,4:60}};
  const catalog={};
  const define=(id,category,name,stat,values,prices,details={})=>{
    catalog[id]={category,name,stat,values,prices,...details};
  };
  for(const [owner,name] of [['juju','Juju'],['thithi','Thihan']]) {
    define(`${owner}-energy`,'Characters',`${name} · Energy`,'Max energy',[100,120,150,200],[2000,5000,10000],{owner});
    define(`${owner}-recovery`,'Characters',`${name} · Recovery`,'Full recovery',[30,25,20,15],[3000,6000,12000],{owner,unit:'s'});
  }
  define('thithi-farming','Characters','Thihan · Farming','Energy saved',[0,10,20,30],[2500,5000,10000],{owner:'thithi',unit:'%'});
  define('juju-cooking','Characters','Juju · Cooking','Time saved',[0,10,20,30],[2000,4500,8000],{owner:'juju',unit:'%'});
  define('juju-housekeeping','Characters','Juju · Housekeeping','Time saved',[0,15,25,40],[1000,2500,5000],{owner:'juju',unit:'%'});
  define('watering','Farming Tools','Watering Can','Water uses',[10,20,40,60],[800,4000,8000],{icon:'water'});
  define('hoe','Farming Tools','Garden Hoe','Clearing time saved',[0,20,35,50],[1500,3500,7000],{icon:'hoe',unit:'%'});
  define('rod','Farming Tools','Fishing Rod','Catch chance',[60,70,80,90],[2500,5000,10000],{icon:'rod',unit:'%',rod:true});
  for(const [station,name,recipe] of [
    ['riceMill','Rice Mill','mill'],['riceGrinder','Rice Flour Grinder','riceFlour'],
    ['noodlePress','Noodle Press','riceNoodles'],['oilPress','Bean and Oil Machine','pressPeanuts'],
  ]) {
    const speed=station==='riceMill'?{stat:'Production time',values:[Production.machines.mill.seconds,25,20,15],unit:'s'}:
      {stat:'Time saved',values:[0,100/6,100/3,50],unit:'%'};
    define(`${station}-speed`,'Machines',`${name} · Speed`,speed.stat,speed.values,[2500,5000,10000],{art:station,requires:station,unit:speed.unit,recipe});
    define(`${station}-slots`,'Machines',`${name} · Slots`,'Parallel batches',[1,2,3,4],[2500,5000,10000],{art:station,requires:station});
  }
  define('coop-size','Livestock','Chicken Coop · Capacity','Chickens',[3,6,9,12],[3500,7000,14000],{art:'chickenCoop',requires:'chickenCoop'});
  define('egg-speed','Livestock','Egg Production','Time per egg',[Production.machines.eggs.seconds,50,40,30],[2500,5000,10000],{art:'egg',requires:'chickenCoop',unit:'s'});
  for(const [owner,name] of [['juju','Juju'],['thithi','Thihan']]) {
    define(`${owner}-bag`,'Inventory & Storage',`${name}’s Shoulder Bag`,'Item capacity',[30,50,80,120],[800,2000,5000],{inventoryArt:'bag'});
  }
  define('storage','Inventory & Storage','Main Storage','Item capacity',[100,150,250,400],[3000,6000,12000],{inventoryArt:'storage'});
  define('kitchen-slots','Home & Storage','Kitchen Slots','Parallel dishes',[1,2,3],[4000,8000],{art:'steamed'});
  define('washer','Home & Storage','Washing Machine','',[],[],{icon:'soap',future:true});
  define('appliances','Home & Storage','Kitchen Appliances','',[],[],{icon:'pot',future:true});

  const initial=()=>({levels:{},jobs:{}});
  const level=(state,id)=>state?.levels[id]??1;
  const value=(state,id)=>catalog[id].values[level(state,id)-1];
  const reduction=(state,id)=>value(state,id)/100;
  const character=(state,id)=>({
    maxEnergy:value(state,`${id}-energy`),recoverySeconds:value(state,`${id}-recovery`),
    farmingReduction:id==='thithi'?reduction(state,'thithi-farming'):0,
    houseReduction:id==='juju'?reduction(state,'juju-housekeeping'):0,
  });
  const duration=(seconds,reduction)=>Math.max(1,seconds*(1-reduction));
  function machineSeconds(state,spec) {
    if(spec.equipment==='chickenCoop') return value(state,'egg-speed');
    if(spec.equipment==='riceMill') return value(state,'riceMill-speed');
    return duration(spec.seconds,reduction(state,`${spec.equipment}-speed`));
  }

  function inspect(state,id,{economy,farm,fishing}) {
    const spec=Object.hasOwn(catalog,id)?catalog[id]:null;
    if(!spec) return null;
    const current=level(state,id);
    const next=current+1;
    const cost=spec.prices[current-1];
    const job=state.jobs[id];
    let status='Available';
    let reason='';
    if(spec.future) status='Coming soon';
    else if(job) status='Upgrade in progress';
    else if(current>=spec.values.length) status='Maximum level reached';
    else if(!prerequisite(spec,economy,fishing)) {
      status='Prerequisite required';
      reason=spec.rod?'Find the fishing rod in the storage shed.':`Install the ${Economy.equipment[spec.requires].name} first.`;
    } else if(farm.money<cost) {
      status='Insufficient coins';
      if(spec.inventoryArt) reason=`${(cost-farm.money).toLocaleString('en-US')} more coins needed`;
    }
    const affordable=status==='Available';
    if(affordable&&Object.keys(state.jobs).length>=config.limit) status='Upgrade slots full';
    return {...spec,id,current,next,cost,seconds:config.seconds[next],job,status,reason,affordable};
  }

  const prerequisite=(spec,economy,fishing)=>
    (!spec.requires||Economy.installed(economy,spec.requires))&&(!spec.rod||fishing?.rod===true);
  const offers=(state,context)=>Object.keys(catalog).map(id=>inspect(state,id,context));

  function start(state,id,expectedLevel,context) {
    const offer=inspect(state,id,context);
    if(!offer||offer.current!==expectedLevel) return {ok:false,message:'Choose the current upgrade level.'};
    if(offer.status!=='Available') return {ok:false,message:offer.reason||offer.status};
    if(!Number.isSafeInteger(offer.cost)||offer.cost<=0||!Number.isFinite(offer.seconds)||offer.seconds<=0)
      return {ok:false,message:'This upgrade is unavailable.'};
    context.farm.money-=offer.cost;
    state.jobs[id]={target:offer.next,paid:offer.cost,total:offer.seconds,remaining:offer.seconds};
    Economy.recordUpgrade(context.economy,id,offer.cost,context.day);
    return {ok:true};
  }

  function elapse(state,seconds) {
    if(!Number.isFinite(seconds)||seconds<=0) return false;
    let ready=false;
    for(const job of Object.values(state.jobs)) {
      job.remaining=Math.max(0,job.remaining-seconds);
      ready ||= job.remaining===0;
    }
    return ready;
  }

  function complete(state) {
    const completed=[];
    for(const [id,job] of Object.entries(state.jobs)) {
      if(job.remaining!==0||job.target!==level(state,id)+1) continue;
      state.levels[id]=job.target;
      delete state.jobs[id];
      completed.push(id);
    }
    return completed;
  }

  function restore(raw,economy,fishing) {
    const state=initial();
    for(const [id,spec] of Object.entries(catalog)) {
      const saved=raw?.levels?.[id];
      if(!spec.future&&Number.isInteger(saved)&&saved>1&&saved<=spec.values.length&&prerequisite(spec,economy,fishing)) state.levels[id]=saved;
      const job=raw?.jobs?.[id];
      if(!job||!prerequisite(spec,economy,fishing)||job.target!==level(state,id)+1||job.target>spec.values.length||
        !Number.isSafeInteger(job.paid)||job.paid<=0||!Number.isFinite(job.total)||job.total<=0||
        !Number.isFinite(job.remaining)) continue;
      state.jobs[id]={target:job.target,paid:job.paid,total:job.total,remaining:Math.max(0,Math.min(job.total,job.remaining))};
    }
    return state;
  }

  return {config,categories,catalog,initial,level,value,reduction,character,duration,machineSeconds,offers,start,elapse,complete,restore};
})();
