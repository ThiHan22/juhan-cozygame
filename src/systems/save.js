'use strict';

const LocalGame = (() => {
  const key='juju-thithi-home-garden-v1';
  const integer=(value,maximum,fallback=0) => Number.isInteger(value)&&value>=0 ? Math.min(value,maximum) : fallback;
  const number=(value,maximum) => Number.isFinite(value) ? Math.min(Math.max(0,value),maximum) : 0;

  function read() {
    let data;
    try { data=JSON.parse(localStorage.getItem(key)); } catch { return null; }
    if (![1,2,3,4].includes(data?.version)) return null;
    const farm=Farm.initial();
    farm.money=integer(data.farm?.money,1_000_000);
    farm.water=integer(data.farm?.water,6,6);
    const milestones=Array.isArray(data.farm?.milestones)?data.farm.milestones:[];
    farm.milestones=Farm.chores.map(item=>item.id).filter(id=>milestones.includes(id));
    farm.discovered=data.farm?.discovered===true;
    for(const crop of Object.keys(Farm.catalog)) {
      farm.seeds[crop]=integer(data.farm?.seeds?.[crop],99);
      farm.harvest[crop]=integer(data.farm?.harvest?.[crop],9999);
    }
    farm.plots=farm.plots.map((plot,index)=>{
      const stored=data.farm?.plots?.[index];
      if (stored?.soil!=='tilled') return plot;
      const crop=Object.hasOwn(Farm.catalog,stored.crop)?stored.crop:null;
      const duration=crop?Farm.duration(crop):0;
      const oldDuration=data.version<4&&crop?Farm.legacySeconds[crop]:null;
      return {soil:'tilled',crop,
        growth:crop?oldDuration?number(stored.growth,oldDuration)/oldDuration*duration:number(stored.growth,duration):0,
        moisture:crop?data.version<4?number(stored.moisture,24)/24*Farm.moisturePerPour:number(stored.moisture,Farm.moisturePerPour):0};
    });
    const tasks=Array.isArray(data.done)?data.done:[];
    const done=Housekeeping.work.map(item=>item.id).filter(id=>tasks.includes(id));
    const dishIds=DishScene.dishes.map(item=>item.id);
    const indices=dishIds.map((id,i)=>Array.isArray(data.dishIds)?data.dishIds.indexOf(id):i);
    const dishes=indices.map(i=>DishScene.stages.includes(data.dishes?.[i])?data.dishes[i]:'dirty');
    const marks=indices.map(i=>data.dishScrub?.[i]);
    if(done.includes('dishes')) dishes.fill('clean');
    return { version:data.version, farm, outdoors:OutdoorProgress.restore(data.outdoors), legacyGarden:data.version===1, done, housekeeping:data.housekeeping, fishing:Fishing.restore(data.fishing), dishes, dishScrub:DishScene.readProgress(marks,dishes), dishSelection:dishIds.includes(data.dishSelection)?data.dishSelection:null, people:data.people, active:data.active, laundry:data.laundry, carriedItems:data.carriedItems,
      clock:number(data.clock,30_000_000), taskDay:integer(data.taskDay,100_000), seed:data.seed, toolSet:data.toolSet };
  }
  function write(data) {
    try { localStorage.setItem(key,JSON.stringify({...data,version:4,dishIds:DishScene.dishes.map(item=>item.id)})); return true; }
    catch { return false; }
  }
  return { read, write };
})();
