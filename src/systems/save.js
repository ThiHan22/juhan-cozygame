'use strict';

const LocalGame = (() => {
  const legacyKey='juju-thithi-home-garden-v1';
  const key='sweet-home-save-slots-v1';
  const version=9;
  const supported=[1,2,3,4,5,6,7,8,version];
  const slotCount=3;
  const integer=(value,maximum,fallback=0) => Number.isInteger(value)&&value>=0 ? Math.min(value,maximum) : fallback;
  const number=(value,maximum) => Number.isFinite(value) ? Math.min(Math.max(0,value),maximum) : 0;

  const object=value=>value!==null&&typeof value==='object'&&!Array.isArray(value);
  function decode(data) {
    if(!object(data)||!supported.includes(data.version)) return null;
    const farm=Farm.initial();
    farm.money=integer(data.farm?.money,Economy.config.walletLimit);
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
    if(data.version>=6&&Array.isArray(data.dishIds))
      dishIds.push(...new Set(data.dishIds.filter(DishScene.isMealDish)));
    const indices=dishIds.map((id,i)=>Array.isArray(data.dishIds)?data.dishIds.indexOf(id):i);
    const dishes=indices.map(i=>DishScene.stages.includes(data.dishes?.[i])?data.dishes[i]:'dirty');
    const marks=indices.map(i=>data.dishScrub?.[i]);
    if(data.version<6&&done.includes('dishes')) dishes.fill('clean');
    const time=GameTime.restore(data,data.version);
    const lucky=Lucky.restore(data.lucky,!data.lucky&&data.story?.luckyAdopted===true);
    return { lucky,merchant:MerchantNPC.visit(time.lastOvernight,time.minutes),version:data.version, farm, outdoors:OutdoorProgress.restore(data.outdoors), legacyGarden:data.version===1, done, dishIds, usedDishes:restoreUsedDishes(data.usedDishes,dishIds), housekeeping:data.housekeeping, fishing:Fishing.restore(data.fishing), dishes, dishScrub:DishScene.readProgress(marks,dishes), dishSelection:dishIds.includes(data.dishSelection)?data.dishSelection:null, people:data.people, active:data.active, laundry:data.laundry, carriedItems:data.carriedItems,
      chapter:1,time,economy:Economy.restore(data.economy,time.lastOvernight,data.version<9),routine:DailyRoutine.restore(data.routine,time,data.version<8),laundryState:Laundry.restore(data.laundryState,time.lastOvernight), kitchen:Kitchen.restore(data.kitchen),
      tutorial:Onboarding.restore(data.tutorial,data.version<5),
      story:{introSeen:data.version<5||data.story?.introSeen===true,
        rentPaid:data.story?.rentPaid===true,luckyAdopted:lucky.stage==='adopted',morning:integer(data.story?.morning,100_001,1)},
      seed:data.seed, toolSet:data.toolSet };
  }
  function restoreUsedDishes(raw,existing) {
    const reserved=new Set(existing);
    const hold=values=>{
      if(!Array.isArray(values)) return [];
      return values.filter(id=>{
        if(!DishScene.isMealDish(id)||reserved.has(id)) return false;
        reserved.add(id);
        return true;
      });
    };
    return {table:hold(raw?.table),juju:hold(raw?.juju),thithi:hold(raw?.thithi)};
  }

  function valid(data) {
    return object(data)&&supported.includes(data.version)&&object(data.farm)&&object(data.people)&&
      object(data.people.juju)&&object(data.people.thithi)&&Array.isArray(data.done)&&
      (data.version<6||(object(data.time)&&Number.isFinite(data.time.minutes)&&data.time.minutes>=0));
  }

  function loadStorage() {
    const empty=()=>Array(slotCount).fill(null);
    try {
      const raw=localStorage.getItem(key);
      if(raw!==null) {
        const parsed=JSON.parse(raw);
        return parsed?.format===1&&Array.isArray(parsed.slots)?empty().map((_,index)=>parsed.slots[index]??null):empty();
      }
      const legacy=JSON.parse(localStorage.getItem(legacyKey));
      const slots=empty();
      if(valid(legacy)) {
        slots[0]={data:legacy,savedAt:Date.now()};
        persist(slots);
      }
      return slots;
    } catch { return empty(); }
  }
  function persist(slots) {
    try {
      localStorage.setItem(key,JSON.stringify({format:1,slots}));
      return true;
    } catch { return false; }
  }
  const validSlot=index=>Number.isInteger(index)&&index>=0&&index<slotCount;
  function list() {
    return loadStorage().map((entry,index)=>{
      const decoded=valid(entry?.data)?decode(entry.data):null;
      if(!decoded) return {index,occupied:!!entry,valid:false};
      const minutes=decoded.time.minutes;
      return {index,occupied:true,valid:true,day:GameTime.day(minutes),time:GameTime.format(minutes),
        money:decoded.farm.money,savedAt:Number.isFinite(entry.savedAt)?entry.savedAt:0};
    });
  }
  function read(index) {
    const entry=validSlot(index)?loadStorage()[index]:null;
    return valid(entry?.data)?{...decode(entry.data),slotRevision:entry.revision??null}:null;
  }
  let sequence=0;
  const nextRevision=()=>`${Date.now()}-${++sequence}-${Math.random().toString(36).slice(2)}`;
  const revision=index=>validSlot(index)?loadStorage()[index]?.revision??null:null;
  function commit(index,data,expected) {
    if(!validSlot(index)) return null;
    const slots=loadStorage();
    if(expected!==undefined&&(slots[index]?.revision??null)!==expected) return null;
    const token=nextRevision();
    slots[index]={savedAt:Date.now(),revision:token,data:{...data,version,dishIds:data.dishIds??DishScene.dishes.map(item=>item.id)}};
    return persist(slots)?token:null;
  }
  const write=(index,data)=>!!commit(index,data);
  function latest() {
    return list().filter(entry=>entry.valid).sort((a,b)=>b.savedAt-a.savedAt)[0]?.index??null;
  }
  function remove(index) {
    if(!validSlot(index)) return false;
    const slots=loadStorage();
    slots[index]=null;
    return persist(slots);
  }
  function exportSlot(index) {
    const entry=validSlot(index)?loadStorage()[index]:null;
    return valid(entry?.data)?JSON.stringify({game:'Sweet Home',format:1,...entry},null,2):null;
  }
  function parseImport(raw) {
    try {
      const parsed=JSON.parse(raw);
      if(parsed?.game!==undefined&&(parsed.game!=='Sweet Home'||parsed.format!==1)) return null;
      const data=parsed?.game==='Sweet Home'?parsed.data:parsed;
      return valid(data)?data:null;
    } catch { return null; }
  }
  function importSlot(index,data) {
    if(!validSlot(index)||!valid(data)) return false;
    const slots=loadStorage();
    slots[index]={data,savedAt:Date.now(),revision:nextRevision()};
    return persist(slots);
  }
  return {version,list,read,write,revision,commit,decode,latest,remove,exportSlot,parseImport,importSlot};
})();
