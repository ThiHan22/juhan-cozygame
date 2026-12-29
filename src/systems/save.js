'use strict';

const LocalGame = (() => {
  const legacyKey='juju-thithi-home-garden-v1';
  const repositoryPreview=globalThis.SweetHomeRepositoryPlaytest===true;
  const playtest=repositoryPreview||globalThis.SweetHomeDraftPlaytest===true;
  const previewArea=globalThis.SweetHomeDraftArea;
  const connectedKey=playtest&&globalThis.SweetHomeConnectedPreviewKey;
  const key=connectedKey?'sweet-home-connected-preview-'+connectedKey:repositoryPreview?'sweet-home-repository-preview-slots-v1':playtest?'sweet-home-draft-playtest-slots-v1'+(previewArea&&previewArea!=='road'?'-'+previewArea:''):'sweet-home-save-slots-v1';
  const version=31;
  const supported=[1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21,22,23,24,25,26,27,28,29,30,version];
  const slotCount=3;
  const integer=(value,maximum,fallback=0) => Number.isInteger(value)&&value>=0 ? Math.min(value,maximum) : fallback;
  const number=(value,maximum) => Number.isFinite(value) ? Math.min(Math.max(0,value),maximum) : 0;

  const object=value=>value!==null&&typeof value==='object'&&!Array.isArray(value);
  function decode(data) {
    if(!object(data)||!supported.includes(data.version)) return null;
    const farm=Farm.initial();
    farm.money=integer(data.farm?.money,Economy.config.walletLimit);
    farm.totalHarvested=integer(data.farm?.totalHarvested,Number.MAX_SAFE_INTEGER);

    const milestones=Array.isArray(data.farm?.milestones)?data.farm.milestones:[];
    farm.milestones=Farm.chores.map(item=>item.id).filter(id=>milestones.includes(id));
    farm.discovered=data.farm?.discovered===true;
    for(const crop of Object.keys(Farm.catalog)) {
      farm.seeds[crop]=integer(data.farm?.seeds?.[crop],99);
      farm.harvest[crop]=integer(data.farm?.harvest?.[crop],9999);
    }
    if(data.version<10) farm.totalHarvested=Object.values(farm.harvest).reduce((total,count)=>total+count,0);
    farm.plots=farm.plots.map((_,index)=>Farm.restorePlot(data.farm?.plots?.[index],data.version));
    farm.plotCount=Farm.restoreField(data.farm?.plotCount,farm.plots);
    if(data.farm?.terrain) {
      farm.terrain=FarmTerrain.restore(data.farm.terrain,[],data.version);
      delete farm.plotCount;
      delete farm.plots;
    }
    const tasks=Array.isArray(data.done)?data.done:[];
    const done=Housekeeping.work.map(item=>item.id).filter(id=>tasks.includes(id));
    const time=GameTime.restore(data,data.version);
    const chapterProgress=ChapterStory.restore(data.chapterProgress,time.lastOvernight,data.story?.rentPaid===true,data.version<10);
    const plates=data.version<11?Plates.migrate(data):Plates.restore(data.plates);
    Plates.recover(plates);
    const routine=DailyRoutine.restore(data.routine,time,data.version<8,data.version<15);

    if(!routine.dining||data.version<15&&routine.dining.phase!=='eat') Plates.returnSetting(plates);
    if(data.version<14) for(const plate of plates.items) {
      if(plate.location==='table'&&Plates.clean(plate)&&routine.dining?.phase==='eat') plate.meal=routine.dining.id;
      else if(plate.location!=='cupboard'&&routine.meals.dinner.status==='completed') plate.meal='dinner';
    }
    const economy=Economy.restore(data.economy,time.lastOvernight,data.version<9,data.version>=28);
    const farmLayout=FarmLayout.restore(data.farmLayout,{...farm,cleared:data.outdoors?.cleared},economy);
    const garden=WorldScenes.farmNavigation(farmLayout.positions,economy,farm.terrain);
    const owner=BagInventory.legacyOwner(data.carriedItems,data.active);
    const fishing=Fishing.restore(data.fishing,garden,owner);
    const carriedItems=CarryItems.restore({...data,legacyGarden:data.version===1},new Set(done),garden);
    if(data.version<12) CarryItems.reconcileLegacy(carriedItems,farm);
    const outdoors=OutdoorProgress.restore(data.outdoors);
    const stock=BagInventory.migrate(data.kitchen,{farm,fishing,outdoors,carried:carriedItems,owner});
    const kitchen=Kitchen.restore(stock,data.version<12,data.version<15);
    if(data.version<15) {
      for(const id of ['breakfast',...DailyRoutine.mealIds]) {
        const previous=data.routine?.meals?.[id];
        if(!previous||previous.portions!==2||previous.status==='completed') continue;
        if(routine.dining?.id===id&&routine.dining.phase==='eat') continue;
        Kitchen.recoverPortions(kitchen,previous.recipe,id==='breakfast'?null:id);
        if(routine.meals[id]) {
          routine.meals[id].portions=0;
          routine.meals[id].status='available';
        }
        if(routine.dining?.id===id) routine.dining=null;
      }
    }
    if(routine.dining&&Plates.setting(plates).length!==(routine.world?routine.meals[routine.dining.id].portions:Kitchen.config.portions)) {
      const meal=routine.meals[routine.dining.id];
      Kitchen.recoverPortions(kitchen,meal.recipe,routine.dining.id,meal.portions);
      Object.assign(meal,{portions:0,status:'available'});
      routine.dining=null;
      Plates.returnSetting(plates);
    }
    const heldByJuju=id=>CarryItems.isHeld(CarryItems.find(carriedItems,fishing,id),'juju');
    if(kitchen.gift&&!heldByJuju(kitchen.gift)) kitchen.gift=null;
    for(const job of Kitchen.jobs(kitchen)) {
      if(job.giftId&&!heldByJuju(job.giftId)) Kitchen.cancel(kitchen,{fishing},'juju',job.id);
    }
    for(const item of Fishing.at(fishing,'cooking')) {
      if(!Kitchen.jobs(kitchen).some(job=>job.fishId===item.id)) Fishing.move(fishing,item.id,'cooking','pantry');
    }
    if(data.version<10&&done.includes('cook')) kitchen.cooked=Math.max(1,kitchen.cooked);
    const upgrades=Upgrades.restore(data.upgrades,economy,fishing);
    farm.waterCapacity=Upgrades.value(upgrades,'watering');
    farm.water=integer(data.farm?.water,farm.waterCapacity,farm.water);
    Economy.prepareVillage(economy,time.lastOvernight,{fishing});
    Economy.noteCityMilestone(economy,farm.money);
    const lucky=Lucky.restore(data.lucky,data.story?.luckyAdopted===true,data.version);
    if(lucky.stage==='waiting') Lucky.worldMorning(lucky,time.lastOvernight);
    return {lucky,chapterProgress,merchant:MerchantNPC.visit(time.lastOvernight,time.minutes,time.phase),version:data.version,farm,
      outdoors,legacyGarden:data.version===1,normalizedItems:true,done,plates,housekeeping:data.housekeeping,
      fishing,villagePets:VillageLife.restorePets(data.villagePets),bathroom:Bathroom.restore(data.bathroom),bedtime:Bedtime.restore(data.bedtime,time.lastOvernight),companion:Companion.restore(data.companion),quick:QuickHousekeeping.restore(data.quick,time.lastOvernight,data.version),people:data.people,active:data.active,laundry:data.laundry,carriedItems,
      chapter:1,time,farmLayout,production:Production.restore(data.production),economy,upgrades,routine,
      laundryState:Laundry.restore(data.laundryState,time.lastOvernight),kitchen,
      plantResources:PlantResources.restore(data.plantResources,WorldScenes.plants,time.lastOvernight),
      relationship:Relationships.restore(data.relationship,time.lastOvernight),
      tutorial:Onboarding.restore(data.tutorial,data.version<5),
      story:{introSeen:data.version<5||data.story?.introSeen===true,
        rentPaid:data.story?.rentPaid===true,luckyAdopted:lucky.stage==='adopted',morning:integer(data.story?.morning,100_001,1),statsPartial:data.version<10||data.story?.statsPartial===true},
      seed:data.seed, toolSet:restoreTools(data.toolSet) };
  }
  function restoreTools(saved) {
    const zones=Object.entries(WorldScenes.maps);
    return Object.fromEntries(BagInventory.owners.map(owner=>[owner,Object.fromEntries(zones.map(([zone,map])=>{
      const tool=saved?.[owner]?.[zone]??saved?.[zone];
      return [zone,map.tools.some(entry=>entry.id===tool)?tool:'hands'];
    }))]));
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
      if(playtest) return empty();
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
      const world=GameTime.world(decoded.time);
      return {index,occupied:true,valid:true,day:decoded.time.lastOvernight,time:GameTime.format(world.minutes),
        money:decoded.farm.money,plateBackup:valid(entry.plateBackup?.data),v1Backup:valid(entry.v1Backup?.data),fieldBackup:valid(entry.fieldBackup?.data),inventoryBackup:valid(entry.inventoryBackup?.data),savedAt:Number.isFinite(entry.savedAt)?entry.savedAt:0};
    });
  }
  function read(index) {
    const entry=validSlot(index)?loadStorage()[index]:null;
    return valid(entry?.data)?{...decode(entry.data),slotRevision:entry.revision??null}:null;
  }
  let sequence=0;
  const nextRevision=()=>`${Date.now()}-${++sequence}-${Math.random().toString(36).slice(2)}`;
  const revision=index=>validSlot(index)?loadStorage()[index]?.revision??null:null;
  function commit(index,data,expected,{fresh=false}={}) {
    if(!validSlot(index)) return null;
    const slots=loadStorage();
    const previous=slots[index];
    if(expected!==undefined&&(previous?.revision??null)!==expected) return null;
    const token=nextRevision();
    const record={savedAt:Date.now(),revision:token,data:{...data,version}};
    if(!fresh&&valid(previous?.data)&&previous.data.version<11) {
      record.plateBackup={data:previous.data,savedAt:previous.savedAt,revision:previous.revision};
    } else if(!fresh&&valid(previous?.plateBackup?.data)) record.plateBackup=previous.plateBackup;
    if(!fresh&&valid(previous?.data)&&previous.data.version<20) {
      record.v1Backup={data:previous.data,savedAt:previous.savedAt,revision:previous.revision};
    } else if(!fresh&&valid(previous?.v1Backup?.data)) record.v1Backup=previous.v1Backup;
    if(!fresh&&data.farm?.terrain&&valid(previous?.data)&&!previous.data.farm.terrain) {
      record.fieldBackup={data:previous.data,savedAt:previous.savedAt,revision:previous.revision};
    } else if(!fresh&&valid(previous?.fieldBackup?.data)) record.fieldBackup=previous.fieldBackup;
    if(!fresh&&data.kitchen?.bags&&valid(previous?.data)&&!previous.data.kitchen?.bags) {
      record.inventoryBackup={data:previous.data,savedAt:previous.savedAt,revision:previous.revision};
    } else if(!fresh&&valid(previous?.inventoryBackup?.data)) record.inventoryBackup=previous.inventoryBackup;
    slots[index]=record;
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
    return pack(entry);
  }
  function exportBeforePlates(index) {
    return pack(validSlot(index)?loadStorage()[index]?.plateBackup:null);
  }
  function exportBeforeV2(index) {
    return pack(validSlot(index)?loadStorage()[index]?.v1Backup:null);
  }
  function exportBeforeTerrain(index) {
    return pack(validSlot(index)?loadStorage()[index]?.fieldBackup:null);
  }
  const exportBeforeInventory=index=>pack(validSlot(index)?loadStorage()[index]?.inventoryBackup:null);
  function pack(entry) {
    return valid(entry?.data)?JSON.stringify({game:'Sweet Home',format:1,savedAt:entry.savedAt,data:entry.data},null,2):null;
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
  return {version,list,read,write,revision,commit,decode,latest,remove,exportSlot,exportBeforePlates,exportBeforeV2,exportBeforeTerrain,exportBeforeInventory,parseImport,importSlot};
})();
