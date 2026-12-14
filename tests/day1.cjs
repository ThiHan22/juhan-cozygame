const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');

function load(save=null,{rejectWrite=()=>false}={}) {
  const root=path.resolve(__dirname,'..');
  const legacyKey='juju-thithi-home-garden-v1';
  const storage=new Map();
  if(save) storage.set(legacyKey,JSON.stringify({people:{juju:{x:6,y:8},thithi:{x:8,y:5}},farm:{},done:[],...save}));
  let now=1000;
  const context=vm.createContext({
    localStorage:{getItem:key=>storage.get(key)??null,setItem:(key,value)=>{if(rejectWrite()) throw Error('Storage limit');storage.set(key,value);}},
    Date:{now:()=>now++},
  });
  for(const file of ['assets/packs/catalog.js','assets/packs/village-final/catalog.js']) {
    vm.runInContext(fs.readFileSync(path.join(root,file),'utf8'),context,{filename:file});
  }
  const modules=['systems/time','systems/laundry','systems/options','systems/needs','systems/bathroom','systems/energy','systems/world','systems/movement-settings','systems/housekeeping','systems/fishing',
    'systems/farm-terrain','systems/farm','systems/actions','systems/plant-resources','systems/production','systems/upgrades','systems/bag-inventory','systems/kitchen','systems/repair','systems/village-life','systems/merchant','systems/economy','systems/plates','systems/routine','systems/onboarding','systems/village-layout','systems/village-npcs','systems/scenes','systems/outdoors','systems/carry','scenes/dishes','systems/lucky','systems/chapter','systems/bedtime','systems/companion','systems/relationships','systems/quick-housekeeping','systems/farm-layout','systems/save','ui/world-targets','scenes/world-lighting','scenes/night-lighting'];
  for(const module of modules) {
    const file=path.join(root,'src',module+'.js');
    vm.runInContext(fs.readFileSync(file,'utf8'),context,{filename:file});
  }
  return vm.runInContext('({BagInventory,VillageLayout,VillageLife,WorldLighting,NightLighting,SweetHomePackData,VillageNPCs,FarmLayout,QuickHousekeeping,FarmTerrain,Relationships,PlantResources,PersonalNeeds,Bathroom,Bedtime,Companion,Farm,ContextActions,Fishing,Housekeeping,DishScene,Plates,LocalGame,WorldScenes,CharacterEnergy,GameTime,GameOptions,Onboarding,DailyRoutine,Laundry,Kitchen,Production,Upgrades,House,WorldTargets,Economy,MerchantNPC,OutdoorProgress,Repair,CarryItems,Lucky,ChapterStory})',context);
}

function harvestToHands(CarryItems,Farm,carry,farm,plot,person) {
  if(CarryItems.held(carry,person.id).length) return {};
  const crop=Farm.plotAt(farm,plot).crop;
  const change=Farm.apply(farm,plot,'hands',crop,person.energy,person.id);
  if(change.yield) CarryItems.addHarvest(carry,person.id,crop,change.yield);
  return change;
}

test('contextual house actions use concrete icons and check character and tool availability',()=>{
  const {ContextActions,House,Housekeeping,Farm,WorldScenes}=load();
  const farm=Farm.initial();
  const goals={dust:'broom',spill:'mop',rubbish:'hands',wipe:'cloth',dishes:'sponge',laundry:'soap',
    bedmake:'bed',cook:'pot',fold:'folded','trash-bin':'bin'};
  for(const [id,symbol] of Object.entries(goals)) {
    const item=Housekeeping.tasks.find(entry=>entry.id===id);
    const action=ContextActions.resolve(item,farm);
    assert.equal(action.icon,symbol,id);
    assert.equal(action.target,item.target??item.id);
    assert.equal(action.position,item);
  }
  const dust=ContextActions.resolve(House.chores[0],farm);
  const context={tools:House.tools,person:{id:'juju'},rod:false,farm};
  assert.equal(ContextActions.blocked(dust,context),'');
  assert.match(ContextActions.blocked(dust,{...context,tools:[]}),/need a broom/);
  assert.match(ContextActions.blocked(dust,{...context,person:{id:'thithi'}}),/Switch to Juju/);
  const pond=ContextActions.resolve({...WorldScenes.pondInteraction,pondAction:'fish'},farm);
  const shore={...context,person:{id:'thithi'},tools:Farm.tools};
  assert.match(ContextActions.blocked(pond,shore),/need a fishing rod/);
  assert.equal(ContextActions.blocked(pond,{...shore,rod:true}),'');
});

test('plot actions track soil and water without allowing repeat spends or harvest rewards',()=>{
  const {ContextActions,Farm}=load();
  const farm=Farm.initial();
  const resolve=()=>ContextActions.resolve(Farm.plots[0],farm);
  const tools={person:{id:'thithi'},tools:Farm.tools,rod:false,farm};
  assert.equal(resolve().icon,'hoe');
  assert.match(ContextActions.blocked(resolve(),{...tools,person:{id:'juju'}}),/Switch to Thihan/);
  assert(Farm.apply(farm,0,'hoe',null,100,'thithi').milestone);
  assert(!Farm.apply(farm,0,'hoe',null,100,'thithi').milestone);
  assert.equal(resolve().icon,'seed');
  assert.match(ContextActions.blocked(resolve(),tools),/out of seeds/);
  farm.seeds.tomato=1;
  assert.deepEqual(Array.from(ContextActions.stockedSeeds(farm),entry=>entry[0]),['tomato']);
  assert(Farm.apply(farm,0,'seed','tomato',100,'thithi').milestone);
  assert.equal(resolve().label,'Water tomato');
  farm.water=0;
  assert.match(ContextActions.blocked(resolve(),tools),/Refill it at the pond/);
  farm.water=1;
  assert(Farm.apply(farm,0,'water',null,100,'thithi').milestone);
  assert.equal(resolve(),null);
  assert(!Farm.apply(farm,0,'water',null,100,'thithi').milestone);
  assert.equal(farm.water,0);
  farm.plots[0].growth=Farm.duration('tomato');
  assert.equal(resolve().icon,'hands');
  assert.equal(Farm.apply(farm,0,'hands',null,100,'thithi').yield,5);
  assert.equal(Farm.apply(farm,0,'hands',null,100,'thithi').yield,undefined);
  assert.equal(resolve().id,'plant');
});

test('overlapping marker anchors spread in screen space without touching primary or distant markers',()=>{
  const {WorldTargets}=load();
  const points=[{x:40,y:40},{x:40,y:40},{x:46,y:44},{x:200,y:200}];
  const offsets=WorldTargets.spaceMarkers(points,29);
  assert.deepEqual({...offsets[0]},{x:0,y:0});
  assert.deepEqual({...offsets.at(-1)},{x:0,y:0});
  const placed=points.map((point,i)=>({x:point.x+offsets[i].x,y:point.y+offsets[i].y}));
  assert(placed.every((point,i)=>placed.slice(0,i).every(other=>Math.hypot(point.x-other.x,point.y-other.y)>=28.99)));
  assert.equal(points[1].x,40);
});

test('Day 1 seeds mature with a single pour over configured active seconds',()=>{
  const {Farm}=load();
  const rows=[['tomato',45,5],['potato',30,3],['carrot',35,3],['cucumber',50,4],['chili',35,6]];
  const farm=Farm.initial();
  assert.equal(farm.plots.length,10);
  assert(Farm.discover(farm));
  assert(!Farm.discover(farm));
  assert.equal(Farm.duration('eggplant'),25);
  for(const [index,[id,seconds,qty]] of rows.entries()) {
    assert.equal(Farm.duration(id),seconds);
    assert(!Farm.apply(farm,index,'hoe',id,100,'juju').milestone);
    assert(Farm.apply(farm,index,'hoe',id,100,'thithi').milestone);
    assert(!Farm.apply(farm,index,'seed',id,100,'juju').milestone);
    assert(Farm.apply(farm,index,'seed',id,100,'thithi').milestone);
    Farm.tick(farm,120);
    assert.equal(farm.plots[index].growth,0);
    assert(Farm.apply(farm,index,'water',id,100,'juju').milestone);
    for(const [phase,dt] of [['sprout',.25],['growing',.25],['mature',.25]]) {
      Farm.tick(farm,seconds*dt);
      assert.equal(Farm.stage(farm.plots[index]),phase);
    }
    assert.equal(Farm.describe(farm.plots[index]).remaining,Math.ceil(seconds*.25));
    Farm.tick(farm,seconds*.25);
    assert.equal(Farm.stage(farm.plots[index]),'harvestable');
    assert(!Farm.apply(farm,index,'hands',id,100,'juju').milestone);
    assert.equal(Farm.apply(farm,index,'hands',id,100,'thithi').yield,qty);
    assert.equal(farm.harvest[id],0);
    assert.equal(Farm.apply(farm,index,'hands',id,100,'thithi').yield,undefined);
  }
});

test('a V2.4 cast can miss repeatedly and a partially reeled fish survives reload',()=>{
  const {Fishing}=load();
  let fishing=Fishing.initial();
  fishing.rod=true;
  for(let cycle=0;cycle<5;cycle++) {
    assert(!Fishing.start(fishing,'juju'));
    for(let index=0;index<4;index++) {
      assert(Fishing.start(fishing,'thithi',()=>.5));
      assert.equal(Fishing.tick(fishing,3,()=>.99),null);
      assert.equal(Fishing.tick(fishing,.5,()=>.99),'empty');
      fishing=Fishing.restore(JSON.parse(JSON.stringify(fishing)));
    }
    assert(Fishing.start(fishing,'thithi',()=>.5));
    const rolls=[.59,.99,.99];
    assert.equal(Fishing.tick(fishing,3.5,()=>rolls.shift()),'bite');
    const hooked=fishing.attempt.hooked;
    assert.equal(hooked.species,'rohu');
    assert.equal(hooked.weight,298);
    assert.equal(hooked.size,'Large');
    assert.equal(Fishing.effort(fishing.attempt),7);
    assert.equal(Fishing.tick(fishing,600),null);
    assert.equal(Fishing.reel(fishing,'juju'),null);
    for(let click=1;click<7;click++) {
      assert.equal(Fishing.reel(fishing,'thithi').progress,click);
      assert.equal(Fishing.total(fishing),cycle);
    }
    fishing=Fishing.restore(fishing);
    assert.equal(fishing.attempt.hooked.weight,hooked.weight);
    const {item}=Fishing.reel(fishing,'thithi',2,1672);
    assert.equal(item.day,2);
    assert.equal(item.minutes,1672);
    assert.equal(Fishing.reel(fishing,'thithi'),null);
    assert.equal(fishing.misses,0);
    assert.equal(Fishing.total(fishing),cycle+1);
    assert(!Fishing.start(fishing,'thithi'));
    assert(Fishing.move(fishing,item.id,'hands','juju'));
  }
});

test('versions 1–3 migrate crops, old dish stages and known rubbish IDs',()=>{
  for(const version of [1,2,3]) {
    const {Farm,LocalGame,Housekeeping}=load({
      version,done:['dust','rubbish'],
      dishes:['clean','soaped','rinsed'],
      dishScrub:[[1,1,1,1],[.4,0,0,0],[1,1,1,1]],
      farm:{money:92,seeds:{eggplant:3},harvest:{eggplant:2},
        plots:[{soil:'tilled',crop:'eggplant',growth:16,moisture:12}]},
    });
    const loaded=LocalGame.read(0);
    assert.equal(loaded.farm.plots[0].growth,Farm.duration('eggplant')/2);
    assert.equal(loaded.farm.plots[0].moisture,1);
    assert.equal(loaded.kitchen.stock.juju['seed-eggplant'],3);
    assert.equal(loaded.farm.money,92);
    assert.deepEqual(Array.from(loaded.plates.items,item=>item.stage),['rinsed','soaped','clean','clean']);
    assert.equal(loaded.plates.items[1].marks[0],.4);
    assert.equal(Housekeeping.restore(undefined,new Set(loaded.done)).trash.rubbish,'disposed');
  }
});

test('a previously completed sink remains complete after migration',()=>{
  const {LocalGame}=load({version:3,done:['dishes'],dishes:['clean','clean','clean']});
  assert(LocalGame.read(0).plates.items.every(item=>item.location==='cupboard'&&item.stage==='clean'));
});

test('save version 4 restores dish values using stable IDs',()=>{
  const {LocalGame}=load({
    version:4,dishIds:['tea-cup','soup-plate'],dishes:['rinsed','soaped'],
    dishScrub:[[1,1,1,1],[.2,.3,0,0]],dishSelection:'soup-plate',
  });
  const state=LocalGame.read(0);
  assert.equal(state.plates.items[0].stage,'soaped');
  assert.equal(state.plates.items[0].marks[1],.3);
  assert.equal(state.plates.items[1].stage,'rinsed');
  assert.equal(state.plates.selected,'plate-01');
});

test('stationary and off-dish sponge gestures do no work',()=>{
  const {DishScene}=load();
  const marks=[0,0,0,0];
  const point={x:.3,y:.5};
  assert.equal(DishScene.scrubStroke(marks,point,point),false);
  assert.equal(DishScene.scrubStroke(marks,{x:-.4,y:0},{x:-.2,y:.4}),false);
  assert.equal(DishScene.scrubStroke(marks,point,{x:.36,y:.53}),true);
  assert(marks[0]>0&&marks[0]<1);
});

test('the pond has a clickable outline and routes to a standable shore',()=>{
  const {WorldScenes}=load();
  const {maps:{garden},pondInteraction,isPondPoint}=WorldScenes;
  assert(garden.objects.includes(pondInteraction));
  assert.equal(pondInteraction.kind,'pond');
  const water=garden.center(pondInteraction);
  const point=garden.project(water.x,water.y);
  assert.equal(isPondPoint(point),true);
  assert.equal(isPondPoint({x:point.x,y:point.y-51}),false);
  assert.equal(garden.canStand(water.x,water.y),false);

  const start=WorldScenes.arrival('garden','porch');
  const path=garden.findPath(start,water,null,pondInteraction);
  assert(path?.length>0);
  const shore=path.at(-1);
  assert.equal(garden.canStand(shore.x,shore.y),true);
  assert.equal(garden.canInteract(shore,pondInteraction),true);
});

test('existing saves without a rod allow discovery and keep other progress',()=>{
  for(const version of [1,2,3,4]) {
    const {Fishing,LocalGame}=load({version,done:['dust'],farm:{money:42}});
    const state=LocalGame.read(0);
    assert.equal(state.fishing.rod,false);
    assert.equal(Fishing.start(state.fishing,'thithi'),false);
    state.fishing.rod=true;
    assert.equal(LocalGame.write(0,state),true);
    const restored=LocalGame.read(0);
    assert.equal(restored.fishing.rod,true);
    assert.equal(restored.farm.money,42);
    assert(restored.done.includes('dust'));
    assert.equal(Fishing.start(restored.fishing,'thithi',()=>0),true);
  }
});

test('legacy cast timing and stored counts migrate and misses show no bite',()=>{
  const {Fishing,LocalGame}=load({version:4,fishing:{rod:true,inventory:{common:2},totalCaught:2,
    attempt:{owner:'thithi',result:'none',phase:'waiting',remaining:2.1}}});
  const {fishing}=LocalGame.read(0);
  assert.equal(fishing.attempt.remaining,2.1);
  assert.equal(Fishing.tick(fishing,2.5,()=>.95),'empty');
  assert.equal(Fishing.reel(fishing,'thithi'),null);
  assert.equal(Fishing.total(fishing),2);
  assert.equal(Fishing.at(fishing,'juju').length,2);
  assert.equal(fishing.misses,1);
  const legacy=Fishing.restore({...fishing,misses:2,attempt:{owner:'thithi',phase:'waiting',wait:2,remaining:2}});
  assert.equal(Fishing.tick(legacy,2,()=>.99),'bite');
  assert(Fishing.start(fishing,'thithi',()=>0));
  assert.equal(Fishing.tick(fishing,2,()=>.60),'empty');
  assert.equal(Fishing.total(fishing),2);
});

test('the shared day is 600 seconds with the configured light boundaries and chapter titles',()=>{
  const {GameTime}=load();
  assert.equal(GameTime.gameMinutes(600,'fast'),1440);
  assert.equal(GameTime.gameMinutes(1200),1440);
  assert.equal(GameTime.gameMinutes(1800,'relaxed'),1440);
  assert.equal(GameTime.gameMinutes(50),60);
  assert.equal(GameTime.gameMinutes(30,'fast'),72);
  assert.equal(GameTime.day(1439),1);
  assert.equal(GameTime.day(1440),2);
  assert.equal(GameTime.format(GameTime.initial().minutes),'8:00 AM');
  assert.equal(GameTime.format(1440+360),'6:00 AM');
  for(const [minute,period] of [[0,'night'],[299,'night'],[300,'sunrise'],[419,'sunrise'],
    [420,'sun'],[1019,'sun'],[1020,'sunset'],[1139,'sunset'],[1140,'night'],[1440,'night']]) {
    assert.equal(GameTime.lightAt(minute).id,period);
  }
  assert.equal(GameTime.title(2),'Planting Hope');
  assert.equal(GameTime.title(7),'A Dream Worth Building');
});

test('overnight preserves active crop seconds, restores energy, and is idempotent after reload',()=>{
  const {Farm,GameTime,LocalGame}=load();
  const farm=Farm.initial();
  farm.money=19;
  farm.harvest.potato=3;
  farm.milestones.push('water');
  farm.plots[0]={crop:'tomato',soil:'tilled',growth:7,moisture:1};
  farm.plots[1]={crop:'potato',soil:'tilled',growth:3,moisture:1};
  farm.plots[2]={crop:'carrot',soil:'tilled',growth:Farm.duration('carrot'),moisture:0};
  const time={minutes:1440,lastOvernight:1};
  const people=[{energy:27,sleeping:true,rest:null},{energy:51,rest:{remaining:12},sleeping:false}];
  assert(GameTime.overnight(time,farm,people,1));
  assert.equal(time.minutes,1800);
  assert.equal(farm.plots[0].growth,7);
  assert.equal(farm.plots[0].moisture,1);
  assert.equal(farm.plots[1].growth,3);
  assert.equal(Farm.stage(farm.plots[2]),'harvestable');
  assert.equal(farm.milestones.length,0);
  assert.deepEqual(people.map(person=>person.energy),[100,100]);
  assert(people.every(person=>!person.sleeping&&!person.rest));
  assert(LocalGame.write(0,{farm,time,done:['dust'],people:{juju:{x:6,y:8},thithi:{x:8,y:5}}}));
  const restored=LocalGame.read(0);
  assert.equal(GameTime.overnight(restored.time,restored.farm,people,1),false);
  assert.equal(restored.farm.plots[0].growth,7);
  assert.equal(restored.kitchen.stock.juju.potato,3);
  assert.equal(restored.farm.money,19);
  assert(restored.done.includes('dust'));
});

function rackPlate(Plates,inventory,item) {
  if(item.stage==='dirty') assert(Plates.wash(inventory,item,'soaped','juju'));
  if(item.stage==='soaped') {
    item.marks=[1,1,1,1];
    assert(Plates.wash(inventory,item,'scrubbed','juju'));
  }
  if(item.stage==='scrubbed') assert(Plates.wash(inventory,item,'rinsed','juju'));
  assert(Plates.wash(inventory,item,'clean','juju'));
  assert(!Plates.wash(inventory,item,'clean','juju'));
}

test('shared bedtime opens from 10 PM and checks each dinner and post-dinner brush only',()=>{
  const {Plates,Bathroom,Bedtime,PersonalNeeds,DailyRoutine}=load();
  const day=3,start=2*1440, bathroom=Bathroom.restore(null),routine=DailyRoutine.initial(day);
  const people=[{id:'juju',name:'Juju',needs:PersonalNeeds.restore({bladder:94,hygiene:0})},
    {id:'thithi',name:'Thihan',needs:PersonalNeeds.restore({bladder:98,hygiene:0})}];
  const plates=Plates.initial();
  assert(Plates.serve(plates,2,'dinner','juju'));
  Plates.leaveUsed(plates);
  const pending=minute=>Array.from(Bedtime.status(routine,bathroom,people,start+minute).steps,step=>[step.id,step.owner??null]);
  assert.deepEqual(pending(1319),[['time',null],['dinner','juju'],['dinner','thithi']]);
  Object.assign(routine.meals.dinner,{status:'completed',attendance:['juju'],completedAt:start+1220});
  assert.deepEqual(pending(1320),[['brush','juju'],['dinner','thithi']]);
  routine.meals.dinner.attendance.push('thithi');
  Object.assign(bathroom.care.juju,{brush:start+1210,brushDay:day});
  Object.assign(bathroom.care.thithi,{brush:start+1230,brushDay:day});
  assert.deepEqual(pending(1320),[['brush','juju']]);
  bathroom.care.juju.brush=start+1240;
  assert.equal(Plates.backlog(plates).dirty,2);
  assert.deepEqual(pending(1320),[]);
  assert(Bedtime.status(routine,bathroom,people,start+1550).ready);
});

test('migration backs up the original slot and retains work without changing unrelated data',()=>{
  const day=3;
  const original={version:10,time:{minutes:2*1440+1280,lastOvernight:day},farm:{money:583,harvest:{tomato:5}},
    people:{juju:{energy:40},thithi:{energy:55}},done:['paper','dishes'],
    dishes:['clean','soaped','rinsed','dirty','rinsed','clean'],dishScrub:[[],[.42,.2,0,0]],
    dishIds:['soup-plate','meal-3-dinner-plate-1','meal-2-lunch-plate-2','meal-2-lunch-plate-2','dinner-plate','rice-bowl'],
    dishSelection:'meal-3-dinner-plate-1',usedDishes:{table:['soup-plate','meal-3-dinner-cup-1'],thithi:['meal-3-dinner-cup-1','meal-3-dinner-cup-2']},
    fishing:{rod:true,inventory:{common:1}},story:{introSeen:true,rentPaid:true}};
  let reject=false;
  const {LocalGame,Plates}=load(original,{rejectWrite:()=>reject});
  const migrated=LocalGame.read(0);
  assert.equal(migrated.version,10);
  assert.equal(migrated.farm.money,583);
  assert.equal(migrated.kitchen.stock.juju.tomato,5);
  assert.equal(migrated.people.thithi.energy,55);
  assert.equal(migrated.fishing.items.filter(item=>item.species==='common').length,1);
  assert(migrated.story.rentPaid);
  assert.equal(migrated.plates.items.length,4);
  assert.equal(migrated.plates.items[0].marks[0],.42);
  assert.equal(migrated.plates.washed,2);
  assert.equal(Plates.backlog(migrated.plates).dirty,4);
  assert.equal(LocalGame.exportBeforePlates(0),null);
  const snapshot={...migrated};
  reject=true;
  assert.equal(LocalGame.commit(0,snapshot,migrated.slotRevision),null);
  assert.deepEqual(JSON.parse(LocalGame.exportSlot(0)).data,original);
  reject=false;
  assert.equal(LocalGame.commit(0,snapshot,'incorrect revision'),null);
  assert(LocalGame.commit(0,snapshot,migrated.slotRevision));
  const backup=LocalGame.exportBeforePlates(0);
  assert.deepEqual(JSON.parse(backup).data,original);
  assert.equal(LocalGame.list()[0].plateBackup,true);
  assert(LocalGame.write(0,snapshot));
  assert.equal(LocalGame.exportBeforePlates(0),backup);
  assert.equal(LocalGame.parseImport(backup).version,10);
  assert.equal(LocalGame.read(0).version,LocalGame.version);
});

test('seven consecutive morning checkpoints preserve pending household work',()=>{
  const {GameTime,DailyRoutine,LocalGame,Laundry,Plates,Farm,Fishing,Kitchen}=load();
  let data={farm:Farm.initial(),time:GameTime.initial(),done:['paper'],laundryState:Laundry.restore(null,1),
    plates:Plates.initial(),
    routine:DailyRoutine.initial(1,480),people:{juju:{energy:13},thithi:{energy:24}},fishing:Fishing.initial(),kitchen:Kitchen.initial()};
  assert(Plates.serve(data.plates,2,null,'juju'));
  Plates.leaveUsed(data.plates);
  Plates.collectUsed(data.plates,'juju');
  Plates.unload(data.plates,'juju');
  const [partial,rinsed]=Plates.at(data.plates,'sink');
  assert(Plates.wash(data.plates,partial,'soaped','juju'));
  partial.marks=[.6,.25,0,0];
  rackPlate(Plates,data.plates,rinsed);
  data.farm.money=271;
  data.kitchen.stock.juju.tomato=5;
  data.farm.plots[0]={soil:'tilled',crop:'potato',growth:8,moisture:1};
  Fishing.addLegacy(data.fishing,'common','juju',2);
  const garment=Laundry.dirty(data.laundryState)[0];
  data.laundryState.basin=true;
  data.laundryState.soap=true;
  Object.assign(garment,{phase:'soaped',location:'basin',marks:[.3,0,0,0]});
  Object.assign(data.routine.meals.dinner,{recipe:'rice',portions:2});
  assert(Kitchen.start(data.kitchen,{farm:data.farm,fishing:data.fishing},'rice','juju',null));
  assert(!Kitchen.progress(data.kitchen.job,.8));
  Kitchen.progress(data.kitchen.job,.25);
  for(let day=1;day<=7;day++) {
    data.time.minutes=GameTime.midnight(day);
    assert.equal(GameTime.format(data.time.minutes),'12:00 AM');
    assert(!GameTime.overnight(data.time,data.farm,Object.values(data.people),day+1));
    assert(Plates.backlog(data.plates).total);
    const raw={...data,routine:{...data.routine,grace:true},version:10};
    assert.equal(LocalGame.decode(raw).routine.grace,undefined);
    assert(GameTime.overnight(data.time,data.farm,Object.values(data.people),day));
    data.routine=DailyRoutine.morning(data.routine,true,true);
    Laundry.change(data.laundryState,day+1);
    assert(LocalGame.write(0,data));
    const loaded=LocalGame.read(0);
    assert.equal(loaded.time.lastOvernight,day+1);
    assert.equal(GameTime.format(loaded.time.minutes),'6:00 AM');
    assert(!GameTime.overnight(loaded.time,loaded.farm,Object.values(loaded.people),day));
    assert.equal(loaded.farm.money,271);
    assert.equal(loaded.kitchen.stock.juju.tomato,5);
    assert.equal(loaded.farm.plots[0].growth,8);
    assert.equal(Fishing.at(loaded.fishing,'juju').length,2);
    assert.equal(loaded.plates.items[0].marks[0],.6);
    assert.equal(loaded.plates.items[1].location,'rack');
    assert.deepEqual(Array.from(loaded.plates.items,item=>item.id),['plate-01','plate-02','plate-03','plate-04']);
    assert.equal(loaded.laundryState.items.find(item=>item.id===garment.id).marks[0],.3);
    assert(loaded.laundryState.basin);
    assert(loaded.laundryState.soap);
    assert.equal(loaded.laundryState.items.length,6);
    assert.equal(loaded.kitchen.job.progress,1.05);
    assert.equal(loaded.kitchen.stock.pantry.rice,2);
    assert.equal(loaded.routine.meals.dinner.portions,2);
    assert(loaded.done.includes('paper'));
    assert(Object.values(loaded.people).every(person=>person.energy===100&&!person.sleeping));
    data=loaded;
  }
});

test('the clock converts legacy time and migrates once without reviving a deleted slot',()=>{
  const {LocalGame,GameTime}=load({version:4,clock:479,farm:{money:34}});
  assert.equal(LocalGame.latest(),0);
  assert.equal(LocalGame.list()[0].time,'9:00 PM');
  assert.equal(LocalGame.read(0).time.minutes,1438);
  assert.equal(GameTime.day(LocalGame.read(0).time.minutes),1);
  assert(LocalGame.remove(0));
  assert.equal(LocalGame.latest(),null);
  assert.equal(LocalGame.read(0),null);
});

test('three slots keep independent resources and valid backups restore activities and tutorial progress',()=>{
  const {LocalGame,Farm,GameTime,Onboarding}=load();
  assert.equal(LocalGame.latest(),null);
  const save=index=>{
    const farm=Farm.initial();
    farm.money=10+index;
    const tutorial=Onboarding.initial();
    Onboarding.record(tutorial,'move');
    const people={juju:{x:6.4,y:8.4,energy:25,rest:{id:'sit',remaining:18}},thithi:{x:3.1,y:4.4,energy:53,sleeping:true}};
    return {farm,time:GameTime.initial(),done:['dust'],people,tutorial,story:{introSeen:true,rentPaid:false,morning:1}};
  };
  for(let index=0;index<3;index++) assert(LocalGame.write(index,save(index)));
  assert.equal(LocalGame.latest(),2);
  assert.deepEqual(Array.from(LocalGame.list(),slot=>slot.money),[10,11,12]);
  const backup=LocalGame.exportSlot(0);
  assert.equal(LocalGame.parseImport('{"version":99,"farm":{},"people":{},"done":[]}'),null);
  assert.equal(LocalGame.parseImport('{"game":"Other game","format":1}'),null);
  assert.equal(LocalGame.parseImport('{invalid json'),null);
  assert(LocalGame.importSlot(2,LocalGame.parseImport(backup)));
  assert.equal(LocalGame.read(2).farm.money,10);
  assert.equal(LocalGame.read(1).farm.money,11);
  assert.equal(LocalGame.read(2).people.juju.rest.remaining,18);
  assert.equal(LocalGame.read(2).people.thithi.sleeping,true);
  assert.equal(LocalGame.read(2).people.thithi.energy,53);
  assert(LocalGame.read(2).tutorial.done.includes('move'));
});

test('preferences survive independently of slot deletion and legacy games skip intro guidance',()=>{
  const {GameOptions,LocalGame,Onboarding}=load({version:4});
  GameOptions.write({...GameOptions.defaults,music:.15,muted:true,reduced:true,hints:false});
  const original=LocalGame.read(0);
  assert.equal(original.story.introSeen,true);
  assert.equal(Onboarding.current(original.tutorial),null);
  assert(LocalGame.remove(0));
  const restored=GameOptions.read();
  assert.equal(restored.music,.15);
  assert.equal(restored.reduced,true);
  assert.equal(restored.hints,false);
});

test('routine crosses lunch and dinner event boundaries once',()=>{
  const {DailyRoutine,GameTime,Laundry}=load();
  const state=DailyRoutine.initial(1,480);
  assert.deepEqual(Object.keys(state.meals),['lunch','dinner']);
  assert.equal(DailyRoutine.cross(state,659).length,0);
  assert.equal(DailyRoutine.cross(state,660).join(),'prepLunch');
  assert.equal(state.meals.lunch.status,'queued');
  assert.equal(DailyRoutine.cross(state,720).join(),'lunch');
  assert.equal(state.meals.lunch.status,'available');
  assert.equal(DailyRoutine.cross(state,720).length,0);
  assert(DailyRoutine.cross(state,1080).includes('dinner'));
  assert(DailyRoutine.cross(state,1140).includes('laundry'));
  assert(!state.merchant);
  const restored=DailyRoutine.restore(JSON.parse(JSON.stringify(state)),{minutes:1140,lastOvernight:1});
  assert.equal(DailyRoutine.cross(restored,1140).length,0);
  assert.equal(GameTime.clockRate('normal','slow'),.3);
  assert.equal(GameTime.clockRate('relaxed','paused'),0);
  const clothes=Laundry.restore(null,1);
  assert.equal(Laundry.dirty(clothes).length,2);
  assert(!Laundry.change(clothes,1));
  assert(Laundry.change(clothes,2));
  assert.equal(clothes.outfits.juju,2);
  assert.equal(Laundry.dirty(clothes).length,4);
  const next=DailyRoutine.morning(DailyRoutine.morning(state,true,true),true,true);
  assert.equal(next.laundrySkips,2);
  assert.equal(Laundry.dirty(clothes).length,4);
});

test('handwashing saves each garment and charges only collection, squeezing and hanging',()=>{
  const {Laundry}=load();
  const state=Laundry.restore(null,1);
  const item=Laundry.dirty(state)[0];
  assert.equal(Laundry.step(state,item,'collect',90).cost,1);
  assert.equal(Laundry.step(state,item,'collect',90),null);
  assert.equal(Laundry.step(state,item,'soak',90),null);
  Laundry.step(state,null,'fill',90);
  Laundry.step(state,item,'soak',90);
  Laundry.step(state,item,'soap',90);
  item.phase='scrubbed';
  Laundry.step(state,item,'rinse',90);
  assert.equal(Laundry.step(state,item,'squeeze',2),null);
  assert.equal(Laundry.step(state,item,'squeeze',90).cost,3);
  Laundry.take(state,'juju');
  assert.equal(Laundry.hang(state,'juju',90).count,1);
  assert.equal(Laundry.hang(state,'juju',90).count,0);
  const reloaded=Laundry.restore(JSON.parse(JSON.stringify(state)),1);
  assert.equal(Laundry.tick(reloaded,1150,1222),0);
  assert.equal(Laundry.tick(reloaded,480,552),1);
  assert.equal(Laundry.dry(reloaded,'juju'),1);
  assert.equal(Laundry.store(reloaded,'juju'),1);
});

test('shared storage transfers reject overdrafts and cooking reserves edible ingredients once',()=>{
  const {Kitchen,Farm,Fishing,DailyRoutine}=load();
  const kitchen=Kitchen.initial();
  const context={farm:Farm.initial(),fishing:Fishing.initial()};
  kitchen.stock.juju.tomato=2;
  assert(Kitchen.transfer(kitchen,context,'juju','pantry','tomato',2));
  assert.equal(kitchen.stock.juju.tomato,0);
  assert.equal(Kitchen.amount(kitchen,context,'pantry','tomato'),3);
  assert.equal(Kitchen.transfer(kitchen,context,'pantry','fridge','tomato',3),false);
  assert(Kitchen.start(kitchen,context,'soup','juju','lunch'));
  assert.equal(Kitchen.start(kitchen,context,'soup','thithi','lunch'),false);
  const restored=Kitchen.restore(JSON.parse(JSON.stringify(kitchen)));
  assert.equal(Kitchen.amount(restored,context,'fridge','tomato'),2);
  assert(Kitchen.progress(restored.job,Kitchen.recipes.soup.seconds));
  const batch=Kitchen.finish(restored,context);
  assert.equal(batch.place,'stove');
  assert.equal(batch.meal,'lunch');
  assert.equal(Kitchen.finish(restored,context),null);
  assert.equal(restored.stock.pantry.tomato,2);
});

test('eight days of meals reuse four IDs, and a mid-meal save preserves the two settings',()=>{
  const {DailyRoutine,Kitchen,LocalGame,Plates,GameTime,Farm}=load();
  let plates=Plates.initial();
  const ids=['plate-01','plate-02','plate-03','plate-04'];
  assert.deepEqual(Array.from(Plates.at(plates,'cupboard'),item=>item.id),ids);
  for(let day=1;day<=8;day++) {
    const routine=DailyRoutine.initial(day,660);
    for(const id of ['lunch','dinner']) {
      const at=DailyRoutine.config.meals[id].at;
      const minutes=(day-1)*1440+at;
      DailyRoutine.cross(routine,minutes);
      const meal=routine.meals[id];
      meal.portions=2;
      meal.attendance=['juju','thithi'];
      const people={juju:{energy:91},thithi:{energy:36}};
      assert(Plates.serve(plates,2,null,'juju'));
      assert(!Plates.serve(plates,2,null,'juju'));
      const settings=Array.from(Plates.setting(plates),item=>item.id);
      routine.dining={phase:'eat',id,remaining:2};
      assert(LocalGame.write(0,{time:{minutes,lastOvernight:day},routine,farm:{},people,done:[],plates}));
      const restored=LocalGame.read(0);
      plates=restored.plates;
      assert.equal(restored.routine.dining.phase,'eat');
      assert.deepEqual(Array.from(Plates.setting(plates),item=>item.id),settings);
      assert(Kitchen.completeMeal(routine,id,Object.values(people)));
      assert(!Kitchen.completeMeal(routine,id,Object.values(people)));
      assert.deepEqual(Object.values(people).map(person=>person.energy),[100,56]);
      Plates.leaveUsed(plates);
      assert.deepEqual(Array.from(Plates.dirtyAt(plates,'table').slice(-2),item=>item.id),settings);
      routine.dining=null;
    }
    assert.equal(Plates.collectUsed(plates,'juju'),4);
    assert.equal(Plates.unload(plates,'juju'),4);
    assert(!Plates.serve(plates,2,null,'juju'));
    for(const item of Plates.at(plates,'sink')) rackPlate(Plates,plates,item);
    assert.equal(Plates.at(plates,'rack').length,4);
    assert(!Plates.serve(plates,2,null,'juju'));
    assert.equal(Plates.collectClean(plates,'juju'),4);
    assert.equal(Plates.collectClean(plates,'juju'),0);
    assert.equal(Plates.at(plates,'rack').length,0);
    const time={minutes:GameTime.midnight(day),lastOvernight:day};
    const people={juju:{},thithi:{}};
    assert(GameTime.overnight(time,Farm.initial(),Object.values(people),day));
    assert(LocalGame.write(0,{time,routine:DailyRoutine.morning(routine,false,true),farm:{},people,done:[],plates}));
    plates=LocalGame.read(0).plates;
    assert.deepEqual(Array.from(Plates.cleanHeld(plates,'juju'),item=>item.id),ids);
    assert.equal(Plates.store(plates,'juju'),4);
    assert.equal(Plates.store(plates,'juju'),0);
    assert.deepEqual(Array.from(Plates.at(plates,'cupboard'),item=>item.id),ids);
  }
  assert.equal(plates.washed,32);
});

test('a cast suspended during a meal keeps the exact fish and resumes at the same reel progress',()=>{
  const {Fishing}=load();
  const raw={rod:true,attempt:{owner:'thithi',phase:'bite',hooked:{species:'tilapia',weight:30},progress:2,suspended:true}};
  const restored=Fishing.restore(raw);
  assert.equal(Fishing.tick(restored,150),null);
  assert.equal(Fishing.reel(restored,'thithi'),null);
  assert.equal(restored.attempt.progress,2);
  restored.attempt.suspended=false;
  assert.equal(Fishing.reel(restored,'thithi').item.weight,30);
  assert.equal(Fishing.at(restored,'hands').length,1);
  assert.equal(Fishing.reel(restored,'thithi'),null);
});

test('repair materials use one aggregate balance across the storage transfer UI',()=>{
  const {Kitchen,Farm,Fishing}=load();
  const context={farm:Farm.initial(),fishing:Fishing.initial()};
  const kitchen=Kitchen.initial();
  assert(Kitchen.deposit(kitchen,context,'juju','wood',4));
  assert(Kitchen.transfer(kitchen,context,'juju','pantry','wood',3));
  assert.equal(Kitchen.amount(kitchen,context,'pantry','wood'),3);
  assert.equal(Kitchen.amount(kitchen,context,'juju','wood'),1);
  assert.equal(Kitchen.transfer(kitchen,context,'pantry','fridge','wood',1),false);
  assert(Kitchen.withdraw(kitchen,context,'pantry','wood',2));
  assert.equal(Kitchen.amount(kitchen,context,'pantry','wood'),1);
  assert(Kitchen.transfer(kitchen,context,'pantry','juju','wood',1));
  assert.equal(Kitchen.amount(kitchen,context,'juju','wood'),2);
});

test('real-time rest completes in 30 seconds at every game speed and during slow manual work',()=>{
  const {CharacterEnergy,GameTime}=load();
  for(const speed of Object.keys(GameTime.config.speeds)) {
    const person={energy:21,rest:CharacterEnergy.startRest({id:'sit'},21)};
    assert.equal(CharacterEnergy.tickRest(person,19),false);
    assert(person.energy<100);
    assert.equal(CharacterEnergy.tickRest(person,11),true);
    assert.equal(person.energy,100);
    assert.equal(person.rest.remaining,0);
    assert.equal(GameTime.clockRate(speed,'slow'),GameTime.clockRate(speed)*.25);
  }
});

test('touch targets distinguish floor, visible props, shared actions and characters',()=>{
  const {House,WorldTargets}=load();
  const props=[...House.chores,...House.rests];
  const ids=point=>Array.from(WorldTargets.objectAt(point,House,props),item=>item.id);

  assert.deepEqual(ids(House.project(9.8,1.05,42)),['dishes']);
  assert.deepEqual(ids(House.project(2.6,1.9,25)),['bedmake','sleep']);
  assert.deepEqual(ids(House.project(6.2,8.35)),[]);
  const people=[{id:'juju',x:6.04,y:8.91},{id:'thithi',x:8.14,y:4.88}];
  assert.equal(WorldTargets.characterAt(House.project(8.14,4.88,48),House.project,people),'thithi');
  assert.equal(WorldTargets.characterAt(House.project(6.2,7.9),House.project,people),undefined);

  const from={x:3.05,y:7.62},to={x:3.05,y:10.82};
  assert(!House.clearSegment(from,to,null));
  const route=House.findPath(from,to,null);
  assert(route.length>1);
  assert(route.every((point,index)=>House.clearSegment(route[index-1]??from,point,null)));
});

test('visible porch, cottage door and gate artwork select the corresponding portal',()=>{
  const {WorldScenes,WorldTargets}=load();
  const [home]=WorldScenes.portals.road[0].touch;
  for(const [zone,id,point] of [
    ['house','garden-door',[5.3,WorldScenes.maps.house.depth+.53,-16]],
    ['garden','house-door',[7.35,13.48,40]],
    ['garden','yard-gate',[13.3,21.77,60]],
    ['road','farm-gate',[home.x+home.w*.5,home.y+home.d*.5,home.z*.55]],
  ]) {
    const map=WorldScenes.maps[zone];
    const portals=WorldScenes.portals[zone];
    const artwork=map.project(...point);
    assert.equal(WorldTargets.objectAt(artwork,map,portals)[0]?.id,id);
  }
});

test('the expanded homestead connects all ten original-index beds, the pond and open land',()=>{
  const savedPlots=Array.from({length:8},(_,index)=>({
    soil:'tilled',crop:index%2?'carrot':'tomato',growth:index+1,moisture:1,
  }));
  const {Farm,WorldScenes,LocalGame}=load({version:17,time:{minutes:480,lastOvernight:1},
    farm:{plots:savedPlots,discovered:true,seeds:{tomato:2}}});
  const slot=LocalGame.read(0);
  assert.deepEqual(Array.from(slot.farm.plots.slice(0,8),plot=>plot.crop),savedPlots.map(plot=>plot.crop));
  assert.deepEqual(Array.from(slot.farm.plots.slice(0,8),plot=>plot.growth),
    savedPlots.map(plot=>plot.growth*Farm.duration(plot.crop)/(plot.crop==='tomato'?20:16)));
  assert(slot.farm.plots.slice(8).every(plot=>plot.soil==='untilled'&&!plot.crop));
  assert.equal(Farm.beds.length,10);
  const rows=new Set(Farm.beds.map(bed=>bed.y));
  assert.deepEqual([...rows].map(y=>Farm.beds.filter(bed=>bed.y===y).length),[5,5]);
  assert.deepEqual(Array.from(Farm.beds,bed=>bed.id),Array.from({length:10},(_,index)=>`bed-${index+1}`));

  const {garden,road}=WorldScenes.maps;
  const porch=WorldScenes.arrival('garden','porch');
  for(const target of [...Farm.plots,WorldScenes.pondInteraction,...WorldScenes.portals.garden]) {
    const route=garden.findPath(porch,garden.center(target),null,target);
    assert(route, target.id);
    assert(garden.canInteract(route.at(-1)??porch,target),target.id);
  }
  const water=garden.center(WorldScenes.pondInteraction);
  assert(!garden.canStand(water.x,water.y));
  assert(garden.canStand(7.05,17.78),'deck approach');
  const emptyLand={x:33.75,y:26.26};
  assert(garden.findPath(porch,emptyLand)?.length>0);
  const farmGate=WorldScenes.arrival('road','farmGate');
  const distantLane={x:27.73,y:7.59};
  assert(road.findPath(farmGate,distantLane)?.length>0);
});

test('the four larger rooms keep reachable portals and recover blocked legacy positions',()=>{
  const {House,WorldScenes,LocalGame}=load({version:1,people:{juju:{x:9.8,y:1},thithi:{x:8.1,y:4.9}}});
  assert.equal(House.width*House.depth,224);
  assert.equal(House.roomAt({x:4,y:12}).id,'living');
  assert.equal(House.roomAt({x:4,y:4}).id,'bedroom');
  assert.equal(House.roomAt({x:10,y:4}).id,'kitchen');
  assert.equal(House.roomAt({x:10,y:12}).id,'laundry');
  assert(House.rooms.every(room=>House.roomFrame(room).height>200));
  assert(!House.byId['drying-rack']);
  assert(WorldScenes.maps.garden.byId['yard-clothesline']);

  const stored=LocalGame.read(0);
  assert.equal(stored.people.juju.x,9.8);
  const point=WorldScenes.restorePoint('house',stored.people.juju);
  assert(House.canStand(point.x,point.y));
  assert(Math.hypot(point.x-9.8,point.y-1)<2);
  const doorway=WorldScenes.portals.house[0];
  const arrival=WorldScenes.arrival('house','entry');
  assert(House.canInteract(arrival,doorway));
  for(const seat of Object.values(House.diningSeats)) {
    const path=House.findPath(arrival,House.center(seat),null,seat);
    assert(path?.length>0);
    assert(House.canInteract(path.at(-1),seat));
  }
  assert.notEqual(House.diningSeats.juju.target,House.diningSeats.thithi.target);
});

test('indoor lights switch on at 6 PM, hold through midnight, and turn off at 6 AM',()=>{
  const {GameTime}=load();
  for(const [minute,lit] of [[359,true],[360,false],[1079.99,false],[1080,true],[1439,true],[1440,true],[1800,false]]) {
    assert.equal(GameTime.lightAt(minute).lamps,lit);
  }
  assert.equal(GameTime.lightAt(1080).id,'sunset');
});

test('only lunch and dinner are suggested, with dinner taking priority from its preparation window',()=>{
  const {DailyRoutine}=load();
  const state=DailyRoutine.initial(1,480);
  assert.equal(DailyRoutine.mealFor(state,480),'lunch');
  assert.equal(DailyRoutine.mealFor(state,1019),'lunch');
  assert.equal(DailyRoutine.mealFor(state,1020),'dinner');
  assert.equal(DailyRoutine.mealFor(state,1080,'lunch'),'lunch');
  state.meals.lunch.status='completed';
  assert.equal(DailyRoutine.mealFor(state,1080,'lunch'),'dinner');
});

test('Juju approaches the burners from the working side of the stove',()=>{
  const {House}=load();
  const stove=House.byId.stove;
  const target=House.cookStand;
  const start={x:6.04,y:8.91};
  const path=House.findPath(start,target,{x:8.14,y:4.88},target);
  assert(path?.length>0);
  const point=path.at(-1);
  assert(House.canInteract(point,target));
  assert(point.x>stove.x&&point.x<stove.x+stove.w);
  assert(point.y>stove.y+stove.d);
});

function merchantFixture() {
  const systems=load();
  const {Economy,GameTime,Farm,Fishing,Kitchen,OutdoorProgress,CarryItems}=systems;
  const day=2,minutes=GameTime.config.minutesPerDay+Economy.config.opens;
  const farm=Farm.initial(),outdoors=OutdoorProgress.initial(),fishing=Fishing.initial(),kitchen=Kitchen.initial();
  const carriedItems=CarryItems.restore(null,new Set());
  farm.money=Economy.config.startingMoney;
  const context={farm,fishing,materials:()=>OutdoorProgress.materials(outdoors),
    addMaterial:(id,count)=>OutdoorProgress.addMaterial(outdoors,id,count),
    addHammer:count=>OutdoorProgress.addHammer(outdoors,count),hasHammer:()=>outdoors.hammer};
  const state={day,minutes,economy:Economy.initial(day),farm,fishing,kitchen,outdoors,carriedItems,context,
    story:{rentPaid:false,luckyAdopted:false}};
  return {...systems,state,buy:(id,count)=>Economy.trade(state,{kind:'buy',id,count,place:'juju'}),
    sell:(id,count,place='juju',specimenId)=>Economy.trade(state,{kind:'sell',id,count,place,specimenId})};
}

test('the cart travels into the bay, trades from 11 to 5, and does not visit on Day 1',()=>{
  const {Economy,DailyRoutine,WorldScenes}=load();
  assert.equal(Economy.market(1,660),null);
  const day=2,offset=1440;
  assert.equal(Economy.market(day,offset+651).phase,'arriving');
  assert.equal(Economy.market(day,offset+659).phase,'arriving');
  assert.equal(Economy.market(day,offset+660).phase,'open');
  assert.equal(Economy.market(day,offset+1019.999).phase,'open');
  assert.equal(Economy.market(day,offset+1020).phase,'leaving');
  assert.equal(Economy.market(day,offset+1029),null);
  const routine=DailyRoutine.initial(day,659);
  DailyRoutine.cross(routine,offset+660);
  assert(routine.merchant);
  DailyRoutine.cross(routine,offset+1020);
  assert(!routine.merchant);
  const {garden,road}=WorldScenes.maps;
  const stall=garden.objects.find(item=>item.kind==='merchant');
  const arrival=WorldScenes.arrival('garden','roadGate');
  const path=garden.findPath(arrival,garden.center(stall),null,stall);
  assert(path?.length>0);
  assert(garden.canInteract(path.at(-1),stall));
  assert(!road.objects.some(item=>item.kind==='merchant'));
});

test('shop checks hours, funds, stock, quantities, capacity and Lucky before changing bag contents',()=>{
  const {Economy,Kitchen,state,buy}=merchantFixture();
  assert.equal(state.farm.money,500);
  assert.equal(Economy.offers(state.economy,state.kitchen,state.context,false,'buy').some(row=>row.id==='dog-food'),false);
  assert.equal(buy('dog-food',1).ok,false);
  const opening=state.minutes;
  state.minutes=opening-1;
  assert.equal(buy('seed-tomato',1).ok,false);
  state.minutes=opening;
  for(const count of [0,-1,1.5,'1',11]) assert.equal(buy('seed-tomato',count).ok,false);
  state.farm.money=9;
  assert.equal(buy('seed-tomato',1).ok,false);
  state.farm.money=500;
  state.kitchen.stock.juju['seed-tomato']=29;
  assert.equal(buy('seed-tomato',2).ok,false);
  assert.equal(state.economy.stock['seed-tomato'],10);
  assert.equal(state.economy.history.length,0);
  assert.equal(buy('seed-tomato',1).ok,true);
  assert.equal(state.kitchen.stock.juju['seed-tomato'],30);
  assert.equal(state.economy.stock['seed-tomato'],9);
  assert.equal(state.farm.money,490);
  assert.equal(state.economy.totals.expenses,10);
  state.story.luckyAdopted=true;
  assert(Kitchen.withdraw(state.kitchen,state.context,'juju','seed-tomato',1));
  assert(buy('dog-food',1).ok);
});

test('market sells from each real inventory and leaves carried produce alone',()=>{
  const {Economy,CarryItems,Fishing,state,sell}=merchantFixture();
  state.kitchen.stock.juju.tomato=2;
  CarryItems.addHarvest(state.carriedItems,'thithi','tomato',2);
  Fishing.addLegacy(state.fishing,'golden','juju',1);
  const golden=state.fishing.items[0];
  state.kitchen.stock.pantry.potato=2;
  state.kitchen.stock.pantry['meal-soup']=2;
  state.kitchen.stock.pantry['meal-market']=2;
  const options=Economy.offers(state.economy,state.kitchen,state.context,false,'sell');
  assert(options.some(row=>row.id==='tomato'&&row.place==='juju'&&row.available===2));
  assert(options.some(row=>row.id==='potato'&&row.place==='pantry'));
  assert(options.some(row=>row.id==='meal-soup'&&row.place==='pantry'&&row.available===1&&row.units===2));
  assert.equal(sell('potato',1).ok,false);
  assert.equal(sell('tomato',3).ok,false);
  assert.equal(sell('meal-market',1,'fridge').ok,false);
  assert.equal(sell('meal-emergency',1,'fridge').ok,false);
  assert(sell('tomato',2).ok);
  assert(sell('golden',1,'juju',golden.id).ok);
  assert(!sell('golden',1,'juju',golden.id).ok);
  assert(sell('potato',1,'pantry').ok);
  assert(sell('meal-soup',1,'pantry').ok);
  assert.equal(sell('meal-soup',1,'pantry').ok,false);
  assert.equal(state.farm.money,640);
  assert.equal(state.economy.totals.income,140);
  assert.equal(state.kitchen.stock.juju.tomato,0);
  assert.equal(state.carriedItems.entries.length,1);
  assert.equal(golden.place,'sold');
  assert.equal(state.kitchen.stock.pantry.potato,1);
  assert.equal(state.kitchen.stock.pantry['meal-soup'],0);
});

test('grocery and material purchases feed the existing kitchen, storage and repair ledgers',()=>{
  const {state,buy,Kitchen,Fishing,DailyRoutine,OutdoorProgress,Repair,sell}=merchantFixture();
  assert(buy('common',1).ok);
  assert(buy('wood',2).ok);
  assert(buy('stone',1).ok);
  assert(buy('meal-market',2).ok);
  assert(buy('dish-soap',1).ok);
  assert(Kitchen.transfer(state.kitchen,state.context,'juju','pantry','dish-soap',1));
  assert.equal(state.kitchen.stock.pantry['dish-soap'],1);
  assert.equal(Kitchen.amount(state.kitchen,state.context,'juju','wood'),2);
  assert(buy('nails',2).ok);
  assert(buy('hammer',1).ok);
  assert(!buy('hammer',1).ok);
  assert(Repair.start(state.outdoors,state.kitchen.stock.pantry,'fence',{id:'thithi',energy:100},{kitchen:state.kitchen,context:state.context}).ok);
  assert.equal(Repair.tick(state.outdoors,6)[0].id,'fence');
  assert.equal(Kitchen.amount(state.kitchen,state.context,'juju','wood'),0);
  assert(Kitchen.moveFish(state.kitchen,state.context,Fishing.at(state.fishing,'juju')[0].id,'juju','fridge'));
  assert(Kitchen.start(state.kitchen,state.context,'grilled','juju','dinner'));
  assert.equal(Kitchen.amount(state.kitchen,state.context,'juju','common'),0);
  assert.equal(sell('common',1).ok,false);
  assert(Kitchen.transfer(state.kitchen,state.context,'juju','fridge','meal-market',2));
  assert(!Kitchen.fromFridge(state.kitchen,'lunch'));
  assert(Kitchen.cancel(state.kitchen,state.context,'juju'));
  assert(Kitchen.fromFridge(state.kitchen,'lunch'));
  assert.equal(state.kitchen.ready.recipe,'market');
  assert.equal(state.kitchen.ready.place,'stove');
  assert.equal(state.kitchen.stock.pantry['meal-market'],0);
});

test('stock, history and introduction persist across reload and restock once at the next dawn',()=>{
  const {Economy,LocalGame,state,buy}=merchantFixture();
  state.economy.introStep=Economy.speakers.length;
  assert(buy('rice',2).ok);
  const time={minutes:state.minutes,lastOvernight:state.day};
  const snapshot={...state,time,done:[],people:{juju:{},thithi:{}}};
  const token=LocalGame.commit(0,snapshot,null);
  assert(token);
  assert.equal(LocalGame.commit(0,{...snapshot,economy:Economy.initial(state.day)},null),null);
  const restored=LocalGame.read(0);
  assert.equal(restored.slotRevision,token);
  assert.equal(restored.farm.money,480);
  assert.equal(restored.kitchen.stock.juju.rice,2);
  assert.equal(restored.economy.stock.rice,4);
  assert.equal(restored.economy.introStep,Economy.speakers.length);
  assert.equal(restored.economy.history[0].total,20);
  Economy.advanceDay(restored.economy,2);
  assert.equal(restored.economy.stock.rice,4);
  Economy.advanceDay(restored.economy,3);
  assert.equal(restored.economy.stock.rice,6);
  assert.equal(restored.economy.totals.expenses,0);
  assert.equal(restored.economy.history.length,1);
});

test('rent payment is date and balance gated and remains paid after loading',()=>{
  const {Economy,LocalGame,state}=merchantFixture();
  state.farm.money=820;
  assert.equal(Economy.payRent(state).ok,false);
  state.day=7;
  Economy.advanceDay(state.economy,7);
  state.farm.money=699;
  assert.equal(Economy.payRent(state).ok,false);
  assert.equal(state.economy.history.length,0);
  state.farm.money=820;
  state.day=8;
  Economy.advanceDay(state.economy,8);
  assert(Economy.payRent(state).ok);
  assert.equal(state.farm.money,120);
  const time={minutes:(state.day-1)*1440+480,lastOvernight:state.day};
  assert(LocalGame.write(0,{...state,time,done:[],people:{juju:{},thithi:{}}}));
  const restored=LocalGame.read(0);
  assert(restored.story.rentPaid);
  assert.equal(Economy.payRent({...restored,day:8}).ok,false);
  assert.equal(restored.farm.money,120);
  assert.equal(restored.economy.history[0].kind,'rent');
  assert.equal(restored.economy.totals.expenses,700);
});

test('harvesting creates sellable crops, and migrating an old save keeps its wallet',()=>{
  const {Farm,Economy,LocalGame}=load({version:4,farm:{money:124}});
  assert.equal(LocalGame.read(0).farm.money,124);
  const farm=Farm.initial();
  farm.money=Economy.config.startingMoney;
  farm.plots[0]={soil:'tilled',crop:'tomato',growth:Farm.duration('tomato'),moisture:0};
  assert.equal(Farm.apply(farm,0,'hands',null,100,'thithi').yield,5);
  assert.equal(farm.money,500);
  assert.equal(farm.harvest.tomato,0);
});

test('market notifications cross skipped minutes once and survive pending or delivered reloads',()=>{
  const {DailyRoutine,Economy,LocalGame}=load();
  const day=2,offset=1440;
  const state=DailyRoutine.initial(day,658);
  const open=DailyRoutine.cross(state,offset+668);
  assert.deepEqual([...open],['prepLunch','merchantOpen']);
  assert.equal(state.meals.lunch.status,'queued');
  assert.deepEqual([...state.notices],['merchantOpen']);
  assert.equal(DailyRoutine.cross(state,offset+668).length,0);
  let restored=DailyRoutine.restore(JSON.parse(JSON.stringify(state)),{lastOvernight:day,minutes:offset+668});
  assert.deepEqual([...restored.notices],['merchantOpen']);
  restored.notices.shift();
  restored=DailyRoutine.restore(JSON.parse(JSON.stringify(restored)),{lastOvernight:day,minutes:offset+668});
  assert.equal(DailyRoutine.cross(restored,offset+668).length,0);
  assert.equal(restored.notices.length,0);
  assert(DailyRoutine.cross(restored,offset+1022).includes('merchantClose'));
  assert.deepEqual([...restored.notices],['merchantWarning','merchantClose']);
  assert.equal(DailyRoutine.cross(restored,offset+1022).length,0);
  assert.equal(DailyRoutine.initial(1,480).notices.length,0);
  const dayOne=DailyRoutine.initial(1,480);
  DailyRoutine.cross(dayOne,1030);
  assert.equal(dayOne.notices.length,0);
  const legacy=LocalGame.decode({version:7,time:{lastOvernight:day,minutes:offset+970},routine:{day,fired:[]}});
  assert(legacy.routine.fired.includes('merchantOpen'));
  assert.deepEqual([...legacy.routine.notices],[]);
  DailyRoutine.cross(legacy.routine,offset+990);
  assert.deepEqual([...legacy.routine.notices],['merchantWarning']);
  assert.equal(Economy.marketHours(),'11 AM to 5 PM');
});

test('the store warns for a sale that removes meal coverage and allows partial sales around reservations',()=>{
  const {Economy,Kitchen,DailyRoutine,Farm,CarryItems,state,sell}=merchantFixture();
  const routine=DailyRoutine.initial(2,700);
  routine.meals.lunch.status='completed';
  state.kitchen.stock={juju:{},thithi:{},pantry:{tomato:1,carrot:1}};
  state.farm.plots[0]={soil:'tilled',crop:'potato',growth:Farm.duration('potato'),moisture:0};
  const harvest=Farm.apply(state.farm,0,'hands',null,100,'thithi');
  CarryItems.addHarvest(state.carriedItems,'thithi','potato',harvest.yield);
  assert.equal(harvest.yield,3);
  assert(CarryItems.store(state.carriedItems,state.kitchen,state.context,'thithi','juju'));
  assert(Kitchen.transfer(state.kitchen,state.context,'juju','pantry','potato',3));
  assert.equal(Economy.saleRisksMeal(state.kitchen,state.context,routine,{id:'carrot',units:1},1),true);
  assert.equal(Economy.saleRisksMeal(state.kitchen,state.context,routine,{id:'potato',units:1},2),false);
  assert(Kitchen.start(state.kitchen,state.context,'stew','juju','dinner'));
  assert.equal(Kitchen.amount(state.kitchen,state.context,'pantry','potato'),2);
  assert.equal(sell('potato',3,'pantry').ok,false);
  assert(sell('potato',2,'pantry').ok);
  assert.equal(state.farm.harvest.potato,0);
  assert.equal(state.carriedItems.entries.length,0);
  assert.equal(state.farm.money,520);
  assert.equal(state.kitchen.job.reserved.find(item=>item.id==='potato').count,1);
});

test('an older ripe crop adopts the new yield and already harvested stock is unchanged',()=>{
  const {LocalGame,Farm}=load({version:7,time:{minutes:480},farm:{harvest:{chili:4},plots:[{soil:'tilled',crop:'chili',growth:4320}]}});
  const {farm,kitchen}=LocalGame.read(0);
  assert.equal(kitchen.stock.juju.chili,4);
  assert.equal(Farm.apply(farm,0,'hands',null,100,'thithi').cost,5);
  assert.equal(kitchen.stock.juju.chili,4);
});

test('outdoor repairs enforce their role and persist sequential jobs and reservations',()=>{
  const {Repair,OutdoorProgress,Kitchen,WorldScenes,LocalGame,state,buy}=merchantFixture();
  const {outdoors,kitchen,context}=state;
  const thihan={id:'thithi',energy:80},juju={id:'juju',energy:80};
  const start=(id,person)=>Repair.start(outdoors,kitchen.stock.pantry,id,person,{kitchen,context});
  const allDebris=WorldScenes.debris.map(item=>item.id);
  assert.match(start('doghouse',thihan).message,/weed/);
  assert.match(start('fence',thihan).message,/hammer/);
  assert(OutdoorProgress.takeStarterKit(outdoors));
  assert(!OutdoorProgress.takeStarterKit(outdoors));
  assert(Kitchen.deposit(kitchen,context,'juju','nails',2));
  assert.match(start('fence',thihan).message,/missing materials/);
  outdoors.cleared.push(...allDebris);
  assert(Kitchen.deposit(kitchen,context,'juju','wood',4));
  assert.match(start('fence',{...thihan,energy:9}).message,/energy/);
  assert(Kitchen.transfer(kitchen,context,'juju','pantry','wood',3));
  assert.equal(start('fence',thihan).energy,10);
  assert.equal(kitchen.stock.pantry.wood,2);
  assert.equal(Kitchen.amount(kitchen,context,'juju','nails'),0);
  assert.equal(outdoors.spent.wood,0);
  assert(!start('fence',juju).ok);
  assert(buy('wood',7).ok);
  assert(buy('nails',8).ok);
  assert.equal(start('shed',thihan).ok,false);
  assert.match(start('shed',juju).message,/Switch to Thihan/);
  assert.equal(Repair.tick(outdoors,3).length,0);
  const snapshot={...state,time:{minutes:state.minutes,lastOvernight:2},done:[],
    people:{juju:{zone:'garden',energy:65},thithi:{zone:'garden',energy:70}}};
  assert(LocalGame.write(0,snapshot));
  const restored=LocalGame.read(0);
  const savedContext={...context,fishing:restored.fishing};
  const savedInventory={kitchen:restored.kitchen,context:savedContext};
  assert.equal(restored.people.thithi.energy,70);
  assert.equal(restored.outdoors.repairs.fence.remaining,3);
  assert.equal(restored.outdoors.repairs.shed,undefined);
  assert.equal(Kitchen.recipeStock(restored.kitchen,savedContext,'wood'),9);
  assert.deepEqual([...Repair.tick(restored.outdoors,3)].map(entry=>entry.id),['fence']);
  assert.equal(restored.outdoors.spent.wood,2);
  assert(Repair.start(restored.outdoors,restored.kitchen.stock.pantry,'shed',thihan,savedInventory).ok);
  assert.deepEqual([...Repair.tick(restored.outdoors,8)].map(entry=>entry.id),['shed']);
  assert.equal(restored.outdoors.spent.wood,7);
  assert.equal(Kitchen.recipeStock(restored.kitchen,savedContext,'wood'),4);
  assert.equal(Repair.tick(restored.outdoors,90).length,0);
  assert(Repair.start(restored.outdoors,restored.kitchen.stock.pantry,'doghouse',thihan,savedInventory).ok);
  assert.equal(Repair.doghouseReady(restored.outdoors),false);
  assert.equal(Repair.tick(restored.outdoors,8).length,0);
  assert.equal(Repair.tick(restored.outdoors,7)[0].id,'doghouse');
  assert(Repair.doghouseReady(OutdoorProgress.restore(JSON.parse(JSON.stringify(restored.outdoors)))));
  assert.equal(Kitchen.recipeStock(restored.kitchen,savedContext,'wood'),0);
  assert.equal(Kitchen.recipeStock(restored.kitchen,savedContext,'nails'),0);
});

test('legacy repair flags preserve their old wood and stone balances and every site has a walking route',()=>{
  const {OutdoorProgress,Repair,WorldScenes}=load();
  const outdoors=OutdoorProgress.restore({cleared:WorldScenes.debris.map(item=>item.id),repaired:{fence:true,doghouse:true},supplies:{wood:4,stone:2}});
  assert.deepEqual({...OutdoorProgress.materials(outdoors)},{wood:4,stone:2,nails:0});
  assert(outdoors.repaired.fence);
  assert(Repair.doghouseReady(outdoors));
  assert(!outdoors.repaired.shed);
  const garden=WorldScenes.maps.garden;
  for(const site of Repair.tasks) {
    const start=WorldScenes.arrival('garden','porch');
    const path=garden.findPath(start,garden.center(site),null,site);
    assert(path?.length>0,site.id);
    assert(garden.canInteract(path.at(-1),site));
  }
});

test('a legacy seven-day chapter funds rent, adopts Lucky, and saves the evening and actual results',()=>{
  const {Farm,Fishing,GameTime,Economy,Kitchen,DailyRoutine,OutdoorProgress,Repair,WorldScenes,ChapterStory,Lucky,LocalGame,Laundry,Plates,Housekeeping,state,buy,sell}=merchantFixture();
  state.economy=Economy.initial(1);
  let chapter=ChapterStory.initial();
  const lucky=Lucky.restore({stage:'waiting',rescueMorning:4});
  const clothing=Laundry.restore(null,1);
  const plates=Plates.initial();
  const done=new Set();
  const housekeeping=Housekeeping.restore(null,done);
  const facts=()=>({paid:state.story.rentPaid,money:state.farm.money,introStep:state.economy.introStep,luckyStage:lucky.stage});
  const checkpoint=()=>{
    const snapshot={...state,time,chapterProgress:chapter,lucky,people:{juju:{},thithi:{}},done:[...done],housekeeping,plates,laundryState:clothing};
    assert(LocalGame.write(0,snapshot));
    const loaded=LocalGame.read(0);
    assert.equal(loaded.time.minutes,time.minutes);
    assert.equal(loaded.farm.money,state.farm.money);
    chapter=loaded.chapterProgress;
    return loaded;
  };
  const read=id=>{
    assert.equal(chapter.events[id].state,'queued');
    assert(ChapterStory.begin(chapter,id));
    assert(ChapterStory.advance(chapter,id,state.story.luckyAdopted));
    checkpoint();
    assert.equal(chapter.events[id].line,1);
    while(chapter.events[id].state==='in progress') assert(ChapterStory.advance(chapter,id,state.story.luckyAdopted));
    assert(!ChapterStory.begin(chapter,id));
  };
  const titles=['Our New Home','Planting Hope','Our First Business','A Lucky Encounter','Growing Together','Almost There','A Dream Worth Building'];
  const {farm,kitchen,outdoors,context}=state;
  const time=GameTime.initial();
  const people=[{id:'juju',energy:100},{id:'thithi',energy:100}];
  const crops=['tomato','tomato','potato','potato','carrot','carrot','cucumber','chili'];
  const at=minute=>{
    const target=(state.day-1)*1440+minute;
    Farm.tick(farm,(target-time.minutes)/GameTime.clockRate('normal'));
    Laundry.tick(clothing,time.minutes,target);
    time.minutes=state.minutes=target;
    ChapterStory.cross(chapter,state.day,target,facts());
  };
  const work=(index,tool,crop=crops[index])=>Farm.apply(farm,index,tool,crop,100,'thithi');
  const water=index=>{
    if(!farm.water) farm.water=6;
    assert(work(index,'water').milestone);
  };
  let routine=DailyRoutine.initial(1,GameTime.config.firstMorning);
  const eatMeals=day=>{
    for(const id of ['lunch','dinner']) {
      const recipe=day===1&&id==='lunch'?'stew':'rice';
      const offset=(day-1)*1440;
      if(id==='dinner') at(DailyRoutine.config.meals.dinner.prep);
      DailyRoutine.cross(routine,time.minutes);
      assert(Kitchen.start(kitchen,context,recipe,'juju',id),`day ${day} ${id}`);
      assert(Kitchen.progress(kitchen.job,Kitchen.recipes[recipe].seconds));
      assert(Kitchen.finish(kitchen,context));
      assert.equal(kitchen.ready.place,'stove');
      if(id==='dinner') at(DailyRoutine.config.meals.dinner.at);
      DailyRoutine.cross(routine,time.minutes);
      assert(time.minutes>=offset+DailyRoutine.config.meals[id].at);
      if(!Plates.ready(plates,2)) washDishes();
      assert(Kitchen.collect(kitchen,'juju'));
      assert(Kitchen.serve(kitchen,routine,plates,id,'juju'));
      routine.meals[id].attendance=['juju','thithi'];
      assert(Kitchen.completeMeal(routine,id,people));
      Plates.leaveUsed(plates);
      routine.dining=null;
    }
  };

  const washClothes=()=>{
    assert(Laundry.step(clothing,null,'fill',100));
    for(const outfit of Laundry.dirty(clothing)) {
      for(const action of ['collect','soak','soap']) assert(Laundry.step(clothing,outfit,action,100));
      outfit.marks=[1,1,1,1];
      outfit.phase='scrubbed';
      for(const action of ['rinse','squeeze']) assert(Laundry.step(clothing,outfit,action,100));
    }
    const count=Laundry.take(clothing,'juju');
    assert.equal(Laundry.hang(clothing,'juju',100).count,count);
    assert.equal(Laundry.dirty(clothing).length,0);
    done.add('laundry');
  };
  const washDishes=()=>{
    Plates.collectUsed(plates,'juju');
    Plates.unload(plates,'juju');
    for(const item of Plates.at(plates,'sink')) rackPlate(Plates,plates,item);
    Plates.collectClean(plates,'juju');
    Plates.store(plates,'juju');
    done.add('dishes');
  };

  for(let day=1;day<=6;day++) {
    state.day=day;
    Economy.advanceDay(state.economy,day);
    Lucky.worldMorning(lucky,day);
    Laundry.change(clothing,day);
    at(day===1?480:360);
    assert.equal(ChapterStory.byId[`day-${day}`].title,titles[day-1]);
    assert.equal(GameTime.title(day),titles[day-1]);
    if(day===6) assert.match(ChapterStory.lines(chapter,'day-6',true)[0][1],/saved enough/);
    read(`day-${day}`);
    if(day===1) {
      assert(Farm.discover(farm));
      state.fishing.rod=true;
      assert(Fishing.start(state.fishing,'thithi',()=>0));
      assert.equal(Fishing.tick(state.fishing,2,()=>0),'bite');
      for(let i=0;i<3;i++) Fishing.reel(state.fishing,'thithi',day,time.minutes);
      assert(Fishing.move(state.fishing,Fishing.held(state.fishing,'thithi').id,'hands','juju'));
      assert.equal(Fishing.total(checkpoint().fishing),1);
      for(let i=0;i<crops.length;i++) {
        assert(work(i,'hoe').milestone);
        assert(work(i,'seed').milestone);
      }
      outdoors.cleared.push(...WorldScenes.debris.map(item=>item.id));
      assert(OutdoorProgress.takeStarterKit(outdoors));
      assert(Kitchen.deposit(kitchen,context,'juju','nails',2));
      assert(Kitchen.deposit(kitchen,context,'juju','wood',4));
      assert(Repair.start(outdoors,kitchen.stock.pantry,'fence',people[1],{kitchen,context}).ok);
      Repair.tick(outdoors,6);
    }
    for(const [i,plot] of farm.plots.entries()) if(plot.crop&&!plot.moisture&&day>=(i>=2&&i<=5?2:3)) water(i);
    at(720);
    if(day===2) {
      assert.equal(chapter.events['merchant-intro'].state,'available');
      for(const _line of Economy.speakers) {
        state.economy.introStep++;
        ChapterStory.cross(chapter,state.day,time.minutes,facts());
      }
      assert.equal(checkpoint().chapterProgress.events['merchant-intro'].state,'completed');
      assert(buy('rice',2).ok);
      assert(buy('wood',7).ok);
      assert(buy('nails',8).ok);
      assert(buy('dish-soap',1).ok);
      assert(buy('laundry-soap',1).ok);
      assert(Repair.start(outdoors,kitchen.stock.pantry,'shed',people[1],{kitchen,context}).ok);
      Repair.tick(outdoors,8);
    }
    if(day===2) {
      assert(buy('seed-potato',1).ok);
      assert(Kitchen.withdraw(kitchen,context,'juju','seed-potato',1));
      farm.seeds.potato++;
    }
    if(day>=3&&day<=5) assert(buy('rice',2).ok);
    for(const [i,plot] of farm.plots.entries()) {
      if(day===1||Farm.stage(plot)!=='harvestable') continue;
      const id=plot.crop;
      const harvest=work(i,'hands');
      assert(Kitchen.deposit(kitchen,context,'juju',id,harvest.yield));
      assert(sell(id,harvest.yield).ok);
      if(day===2&&i===2) {
        assert(work(i,'seed','potato').milestone);
        water(i);
      }
    }
    if(day===4) {
      assert(Repair.start(outdoors,kitchen.stock.pantry,'doghouse',people[1],{kitchen,context}).ok);
      Repair.tick(outdoors,Repair.facilities.doghouse.seconds);
    }
    eatMeals(day);
    if(day===4) {
      assert.equal(chapter.events['lucky-rescue'].state,'queued');
      assert(Lucky.startRescue(lucky));
      while(lucky.stage==='rescue') Lucky.nextLine(lucky,true);
      assert.equal(lucky.stage,'adopted');
      state.story.luckyAdopted=true;
      const happiness=lucky.happiness;
      assert(Lucky.interact(lucky,'play'));
      Lucky.tick(lucky,Lucky.navigation(),{dt:.05,seconds:10,minute:900,ready:true,people:[]});
      assert(lucky.happiness>happiness);
    }
    const dishesLeft=()=>Plates.backlog(plates).total;
    if(day===3) assert.equal(Plates.backlog(plates).dirty,4);
    if(day>=3) {
      Laundry.dry(clothing,'juju');
      Laundry.store(clothing,'juju');
      washClothes();
      washDishes();
    }
    at(1440);
    assert(GameTime.overnight(time,farm,people,day));
    routine=DailyRoutine.morning(routine,Laundry.dirty(clothing).length,dishesLeft());
  }
  assert(Repair.doghouseReady(outdoors));
  assert.equal(farm.money,717);
  state.day=7;
  Economy.advanceDay(state.economy,7);
  at(360);
  assert.equal(ChapterStory.byId['day-7'].title,titles[6]);
  read('day-7');
  assert.equal(chapter.events['lucky-rescue'].state,'completed');
  assert(!ChapterStory.landlordHere(7,time.minutes,false));
  at(ChapterStory.config.landlordAt);
  assert(ChapterStory.landlordHere(7,time.minutes,false));
  assert(Economy.payRent(state).ok);
  assert(!Economy.payRent(state).ok);
  assert.equal(farm.money,17);
  assert.equal(state.economy.history.filter(entry=>entry.kind==='rent').length,1);
  at(ChapterStory.config.celebrationAt-1);
  assert.equal(chapter.events.ending,undefined);
  at(ChapterStory.config.celebrationAt);
  read('ending');
  chapter.report=ChapterStory.report({...state,done,plates,housekeeping,clothing});
  const loaded=checkpoint();
  assert(loaded.chapterProgress.complete);
  assert(LocalGame.read(0).chapterProgress.complete);
  assert.deepEqual([...ChapterStory.summary(loaded.chapterProgress.report)].map(row=>row[1]),
    ['700 kyat','7','408 kyat','35','1','12','30','3 / 3','Yes']);
  assert(!ChapterStory.cross(chapter,7,time.minutes+60,facts()));
});

test('shortfall keeps the ending locked, late sales can fund rent, and old saves preserve progress',()=>{
  const {LocalGame,Economy,ChapterStory,state,sell}=merchantFixture();
  const day6=5*1440+360;
  const migrated=LocalGame.decode({version:9,time:{minutes:day6,lastOvernight:6},farm:{money:675,harvest:{tomato:2}},
    story:{introSeen:true},done:['cook'],economy:{introStep:4,history:[{kind:'sell',id:'tomato',day:5,count:2,total:30}]}});
  const chapter=migrated.chapterProgress;
  assert.equal(chapter.events['day-5'].state,'completed');
  assert.equal(migrated.kitchen.stock.juju.tomato,2);
  assert.equal(migrated.farm.totalHarvested,2);
  assert.equal(migrated.economy.lifetimeIncome,30);
  assert.equal(migrated.kitchen.cooked,1);
  assert(migrated.story.statsPartial);
  assert(ChapterStory.cross(chapter,6,day6,{paid:false,money:675,introStep:4,luckyStage:'waiting'}));
  assert.match(ChapterStory.lines(chapter,'day-6',false)[0][1],/save a little more/);
  state.day=7;
  state.minutes=6*1440+1140;
  state.farm.money=675;
  ChapterStory.cross(chapter,7,state.minutes,{paid:false,money:675});
  assert(!Economy.payRent(state).ok);
  assert.equal(chapter.events.ending,undefined);
  state.day=8;
  state.minutes=7*1440+720;
  state.kitchen.stock.juju.tomato=2;
  Economy.advanceDay(state.economy,8);
  assert(ChapterStory.landlordHere(8,state.minutes,false));
  assert(sell('tomato',2).ok);
  assert(Economy.payRent(state).ok);
  assert.equal(state.farm.money,5);
  ChapterStory.cross(chapter,8,7*1440+1140,{paid:true,money:5});
  assert.equal(chapter.events.ending.state,'queued');
  assert.match(ChapterStory.lines(chapter,'ending',false)[2][1],/room here/);
});

test('Uncle Ben and his cart keep separate positions on the farm route and restore an old introduction',()=>{
  const {MerchantNPC,LocalGame,WorldScenes,Economy}=load();
  const at=1440;
  const early=MerchantNPC.visit(2,at+651.5);
  const open=MerchantNPC.visit(2,at+660);
  const preparing=MerchantNPC.visit(2,at+990);
  const leaving=MerchantNPC.visit(2,at+1028);
  assert.equal(open.zone,'garden');
  assert(early.cart.y>open.cart.y);
  assert(leaving.cart.y>open.cart.y);
  assert.notDeepEqual(open.person,open.cart);
  assert.equal(open.activity,'idle');
  assert.equal(preparing.activity,'prepare');
  assert.equal(leaving.activity,'push');
  assert.equal(MerchantNPC.visit(2,at+1029),null);
  assert.equal(MerchantNPC.visit(1,660),null);
  assert.equal(LocalGame.decode({version:8,time:{minutes:at+660,lastOvernight:2},economy:{introStep:4}}).economy.introStep,Economy.speakers.length);
  assert.equal(WorldScenes.cartRoute.arrival[0].x,WorldScenes.cartRoute.departure.at(-1).x);
});

test('Lucky requires a balance achievement on any day, resumes the rescue, and adopts once without a doghouse',()=>{
  const {Lucky,LocalGame,WorldScenes}=load();
  const late=LocalGame.decode({version:8,time:{minutes:6*1440+480,lastOvernight:7}}).lucky;
  assert(!Lucky.worldMorning(late,7));
  assert.equal(late.stage,'waiting');
  assert.equal(Lucky.restore({stage:'adopted',x:'12',y:'17'}).x,Lucky.spots.porch.x);
  const state=Lucky.initial();
  assert(!Lucky.scheduleRescue(state,1,999));
  assert(Lucky.scheduleRescue(state,1,1000));
  assert(!Lucky.scheduleRescue(state,1,50));
  assert(!Lucky.worldMorning(state,1));
  assert(Lucky.worldMorning(state,2));
  assert.equal(state.stage,'queued');
  assert(!Lucky.worldMorning(state,2));
  assert(Lucky.startRescue(state));
  assert(!Lucky.startRescue(state));
  assert(Lucky.nextLine(state));
  const snapshot={farm:{money:50},done:[],people:{juju:{},thithi:{}},time:{minutes:1800,lastOvernight:2},lucky:state};
  assert(LocalGame.write(0,snapshot));
  const restored=LocalGame.read(0).lucky;
  assert.equal(restored.stage,'rescue');
  assert.equal(restored.line,1);
  assert.equal(restored.balanceDay,1);
  const skipped=Lucky.restore(restored);
  assert(Lucky.adopt(skipped,false));
  while(restored.stage==='rescue') Lucky.nextLine(restored);
  assert.equal(restored.stage,'adopted');
  assert.equal(restored.rescueCompleted,true);
  assert.deepEqual({...restored.care},{pet:true,food:true,water:true});
  assert.equal(restored.x,Lucky.spots.porch.x);
  assert(WorldScenes.maps.garden.canStand(restored.x,restored.y));
  assert.deepEqual(restored,skipped);
  assert(!Lucky.adopt(restored,true));
  assert(!Lucky.worldMorning(restored,3));
  assert(LocalGame.write(0,{...snapshot,lucky:restored}));
  const adopted=LocalGame.read(0);
  assert.equal(adopted.story.luckyAdopted,true);
  assert.equal(adopted.farm.money,50);
  assert.equal(adopted.lucky.balanceDay,1);
});

test('a saved legacy in-progress rescue can still lead Lucky to his safe porch spot',()=>{
  const {Lucky,LocalGame,WorldScenes}=load();
  const saved=LocalGame.decode({version:24,lucky:{stage:'care',care:{food:true}},
    time:{minutes:3*1440+900,lastOvernight:4}}).lucky;
  assert(saved.care.food);
  for(const action of ['water','pet','lead']) assert(Lucky.interact(saved,action));
  const nav=Lucky.navigation();
  for(let i=0;i<450&&saved.stage==='leading';i++) {
    Lucky.tick(saved,nav,{dt:.04,seconds:.04,minute:905,ready:false,people:[]});
    assert(WorldScenes.maps.garden.canStand(saved.x,saved.y));
  }
  assert.equal(saved.stage,'welcome');
  while(saved.stage==='welcome') Lucky.nextLine(saved);
  assert.equal(saved.stage,'adopted');
});

test('Lucky follows the chosen character, eats once per serving, and sleeps at the repaired doghouse',()=>{
  const {Lucky,LocalGame,WorldScenes}=load();
  const state=Lucky.restore(null,true);
  const nav=Lucky.navigation();
  const juju={id:'juju',zone:'garden',x:13.8,y:18.8};
  const thihan={id:'thithi',zone:'garden',x:8.1,y:18.5};
  const people=[juju,thihan];
  const tick=(minute=600)=>Lucky.tick(state,nav,{dt:.04,seconds:.04,minute,ready:true,people});
  assert(Lucky.interact(state,'follow',{person:'juju'}));
  for(let i=0;i<220;i++) tick();
  assert.equal(state.follow,'juju');
  const separation=Math.hypot(state.x-juju.x,state.y-juju.y);
  assert(separation>1&&separation<2);
  assert(WorldScenes.maps.garden.canStand(state.x,state.y));
  const happy=state.happiness;
  assert(Lucky.interact(state,'pet'));
  assert.equal(state.happiness,happy);
  assert(!Lucky.interact(state,'play'));
  for(let i=0;i<76;i++) tick();
  assert(state.happiness>happy);
  assert.equal(state.friendship,5);
  assert(!Lucky.interact(state,'pet'));
  let servings=0,water=0;
  state.hunger=30;
  assert(Lucky.interact(state,'feed',{food:()=>++servings}));
  assert(!Lucky.interact(state,'feed',{food:()=>++servings}));
  assert(Lucky.interact(state,'water',{water:()=>++water}));
  assert.equal(servings,1);
  assert.equal(water,1);
  let ate=false,drank=false;
  for(let i=0;i<480;i++) {
    tick(1260);
    ate||=state.activity==='eat';
    drank||=state.activity==='drink';
  }
  assert(ate&&drank);
  assert.equal(state.hunger,78);
  assert.equal(state.activity,'sleep');
  assert.equal(state.bowls.water,false);
  assert.equal(state.bowls.food,false);
  assert(Math.hypot(state.x-Lucky.spots.doghouse.x,state.y-Lucky.spots.doghouse.y)<.3);
  assert(Lucky.insideDoghouse(state,true));
  assert.equal(state.friendship,13);
  Lucky.advanceNeeds(state,100000);
  assert.equal(state.hunger,0);
  assert(state.happiness>happy);
  assert.equal(state.stage,'adopted');
  assert(LocalGame.write(1,{farm:{},done:[],people:{juju,thithi:thihan},time:{minutes:4*1440+481,lastOvernight:5},lucky:state}));
  const restored=LocalGame.read(1).lucky;
  assert.equal(restored.activity,'sleep');
  assert.equal(restored.follow,'juju');
  assert.equal(restored.friendship,13);
  assert.equal(restored.x,state.x);
});

test('Lucky takes a safe daytime nap after exercise and dog food stocks unlock only after adoption',()=>{
  const {Lucky,Economy,Kitchen,state,buy}=merchantFixture();
  const pet=Lucky.restore(null,true);
  const nav=Lucky.navigation();
  pet.restLoad=.8;
  assert(Lucky.interact(pet,'play'));
  let napped=false;
  for(let i=0;i<550;i++) {
    Lucky.tick(pet,nav,{dt:.04,seconds:.04,minute:840,ready:false,people:[]});
    napped||=pet.activity==='sleep';
  }
  assert(napped);
  assert(pet.restLoad<.2);
  assert(!buy('dog-food',1).ok);
  state.story.luckyAdopted=true;
  assert(buy('dog-food',1).ok);
  assert.equal(state.farm.money,490);
  assert.equal(Kitchen.amount(state.kitchen,state.context,'juju','dog-food'),1);
  assert(Lucky.interact(pet,'feed',{food:()=>Kitchen.withdraw(state.kitchen,state.context,'juju','dog-food',1)}));
  assert.equal(Kitchen.amount(state.kitchen,state.context,'juju','dog-food'),0);
  assert.equal(Economy.sell['dog-food'],undefined);
});

test('a full bag keeps a placed harvest in hand, and cooking refunds escrow on cancellation',()=>{
  const {state,Kitchen,CarryItems,DailyRoutine,LocalGame}=merchantFixture();
  const {farm,fishing,kitchen,context,carriedItems}=state;
  kitchen.stock.juju.potato=28;
  const tomato=CarryItems.addHarvest(carriedItems,'thithi','tomato',5);
  assert.equal(CarryItems.addHarvest(carriedItems,'thithi','tomato',5),null);
  assert(!CarryItems.store(carriedItems,kitchen,context,'thithi','juju'));
  assert.equal(CarryItems.held(carriedItems,'thithi')[0].id,tomato.id);
  assert.equal(farm.harvest.tomato,0);
  assert(Kitchen.transfer(kitchen,context,'juju','pantry','potato',28));
  assert(CarryItems.store(carriedItems,kitchen,context,'thithi','juju'));
  assert(!CarryItems.store(carriedItems,kitchen,context,'thithi','juju'));
  assert(Kitchen.transfer(kitchen,context,'juju','fridge','tomato',5));
  kitchen.stock.pantry.chili=1;
  assert(!Kitchen.start(kitchen,context,'tomatoSalad','thithi',null));
  assert(Kitchen.start(kitchen,context,'tomatoSalad','juju',null));
  assert.equal(kitchen.stock.pantry.tomato,4);
  assert.equal(Kitchen.amount(kitchen,context,'fridge','tomato'),4);
  assert(Kitchen.cancel(kitchen,context,'juju'));
  assert.equal(Kitchen.amount(kitchen,context,'fridge','tomato'),6);
  assert(Kitchen.start(kitchen,context,'tomatoSalad','juju',null));
  assert(Kitchen.progress(kitchen.job,Kitchen.recipes.tomatoSalad.seconds));
  assert(Kitchen.finish(kitchen,context));
  assert.equal(kitchen.stock.pantry.tomato,4);
  assert.equal(kitchen.stock.pantry.chili,0);
  assert.equal(kitchen.ready.recipe,'tomatoSalad');
  assert(LocalGame.write(0,{farm,kitchen,fishing,carriedItems,time:{minutes:2100,lastOvernight:2},people:{juju:{},thithi:{}},done:[]}));
  assert.equal(LocalGame.read(0).kitchen.stock.pantry.tomato,4);
});

test('individual fish keep weight and identity through storage, cancellation, sale, cooking and reload',()=>{
  const {state,Fishing,Kitchen,CarryItems,Economy,DailyRoutine,LocalGame}=merchantFixture();
  let {farm,fishing,kitchen,carriedItems}=state;
  const {context}=state;
  fishing.rod=true;
  const land=(roll,weight)=>{
    assert(Fishing.start(fishing,'thithi',()=>0));
    const random=[0,roll,weight];
    assert.equal(Fishing.tick(fishing,2,()=>random.shift()),'bite');
    const clicks=Fishing.effort(fishing.attempt);
    for(let i=1;i<clicks;i++) assert(!Fishing.reel(fishing,'thithi',2,state.minutes).item);
    return Fishing.reel(fishing,'thithi',2,state.minutes).item;
  };
  const tilapia=land(0,0);
  kitchen.stock.juju.potato=30;
  assert(!CarryItems.store(carriedItems,kitchen,context,'thithi','juju'));
  assert.equal(Fishing.held(fishing,'thithi').id,tilapia.id);
  assert(Kitchen.transfer(kitchen,context,'juju','pantry','potato',30));
  assert(CarryItems.store(carriedItems,kitchen,context,'thithi','juju'));
  assert(Kitchen.moveFish(kitchen,context,tilapia.id,'juju','fridge'));
  assert(!Kitchen.moveFish(kitchen,context,tilapia.id,'juju','pantry'));
  const catfish=land(.30,.5);
  assert.equal(catfish.species,'catfish');
  assert.equal(catfish.weight,90);
  assert.equal(catfish.value,50);
  assert(CarryItems.store(carriedItems,kitchen,context,'thithi','juju'));
  assert(Kitchen.moveFish(kitchen,context,catfish.id,'juju','fridge'));
  assert(Kitchen.start(kitchen,context,'grilled','juju',null,catfish.id));
  const command={kind:'sell',id:'catfish',place:'pantry',count:1,specimenId:catfish.id};
  assert(!Economy.trade(state,command).ok);
  assert(Kitchen.cancel(kitchen,context,'juju'));
  assert.equal(Fishing.find(fishing,catfish.id).weight,90);
  assert(Economy.trade(state,command).ok);
  assert(!Economy.trade(state,command).ok);
  assert.equal(farm.money,550);
  assert(Kitchen.start(kitchen,context,'grilled','juju',null,tilapia.id));
  const snapshot={...state,time:{minutes:state.minutes,lastOvernight:2},done:[],people:{juju:{},thithi:{}}};
  assert(LocalGame.write(0,snapshot));
  ({fishing,kitchen}=LocalGame.read(0));
  assert.equal(Fishing.find(fishing,catfish.id).place,'sold');
  assert.equal(Fishing.find(fishing,tilapia.id).place,'cooking');
  assert(Kitchen.progress(kitchen.job,Kitchen.recipes.grilled.seconds));
  assert(Kitchen.finish(kitchen,{farm,fishing}));
  assert.equal(Fishing.find(fishing,tilapia.id).place,'consumed');
  assert.equal(Fishing.find(fishing,tilapia.id).weight,20);
});

test('version 11 migration keeps one copy of physical produce and individualizes fish at each location',()=>{
  const {LocalGame,Fishing,Farm}=load({version:11,time:{minutes:1937,lastOvernight:2},
    farm:{money:147,harvest:{tomato:5,chili:6},plots:[{soil:'tilled',crop:'tomato',growth:2160,moisture:0}]},
    carriedItems:{serial:2,entries:[{id:'item-1',kind:'harvest',place:'hand',owner:'thithi',crops:{tomato:5}},
      {id:'item-2',kind:'harvest',place:'chest',crops:{chili:6}}]},
    fishing:{rod:true,totalCaught:5,inventory:{common:1}},
    kitchen:{stock:{fridge:{large:2},pantry:{golden:1},basket:{}}}});
  const slot=LocalGame.read(0);
  assert.equal(slot.farm.harvest.tomato,0);
  assert.equal(slot.farm.harvest.chili,0);
  assert.equal(slot.farm.plots[0].growth,Farm.duration('tomato')/2);
  assert.equal(slot.farm.plots[0].moisture,1);
  assert.equal(slot.kitchen.stock.thithi.tomato,5);
  assert.equal(slot.carriedItems.entries.length,0);
  assert.equal(slot.kitchen.stock.pantry.chili,6);
  assert.equal(Fishing.at(slot.fishing,'juju').length,1);
  assert.equal(Fishing.at(slot.fishing,'pantry').length,3);
  assert.equal(slot.farm.money,147);
  assert(LocalGame.write(0,slot));
  assert.equal(LocalGame.read(0).fishing.items.length,4);
});

test('shared sleep preserves a caught fish and a suspended bite without spending or awarding again',()=>{
  const {state,Fishing,Kitchen,CarryItems,GameTime,LocalGame}=merchantFixture();
  const {farm,fishing,kitchen,carriedItems,context}=state;
  const people={juju:{energy:24},thithi:{energy:18}};
  const time={minutes:GameTime.midnight(2),lastOvernight:2};
  fishing.rod=true;
  assert(Fishing.start(fishing,'thithi',()=>0));
  assert.equal(Fishing.tick(fishing,2,()=>0),'bite');
  for(let i=0;i<3;i++) Fishing.reel(fishing,'thithi',2,2420);
  const catchId=Fishing.held(fishing,'thithi').id;
  assert(CarryItems.store(carriedItems,kitchen,context,'thithi','juju'));
  assert(Kitchen.moveFish(kitchen,context,catchId,'juju','fridge'));
  assert(Fishing.start(fishing,'thithi',()=>0));
  assert.equal(Fishing.tick(fishing,2,()=>0),'bite');
  assert.equal(Fishing.reel(fishing,'thithi').progress,1);
  Fishing.suspend(fishing);
  assert(GameTime.overnight(time,farm,Object.values(people),2));
  assert(LocalGame.write(0,{farm,fishing,kitchen,carriedItems,time,people,done:[]}));
  const loaded=LocalGame.read(0);
  assert.equal(loaded.time.lastOvernight,3);
  assert.equal(loaded.people.thithi.energy,100);
  assert.equal(loaded.fishing.attempt.progress,1);
  assert.equal(Fishing.reel(loaded.fishing,'thithi'),null);
  assert.equal(Fishing.total(loaded.fishing),1);
  assert.equal(Fishing.find(loaded.fishing,catchId).place,'pantry');
  assert(Fishing.move(loaded.fishing,catchId,'pantry','hands','juju'));
  assert.equal(Fishing.held(loaded.fishing,'juju').id,catchId);
});

test('bathroom fixtures block movement and both visits share a reachable door approach',()=>{
  const {House,Bathroom,WorldScenes}=load();
  const start={x:9.8,y:5.4};
  for(const visit of ['toilet','bath']) {
    const target=Bathroom.targets[visit];
    const route=House.findPath(start,House.center(target),null,target);
    assert(route?.length);
    assert(House.canInteract(route.at(-1),target));
  }
  const front={x:13.92,y:10.79},inside={x:13.92,y:12.15};
  assert(House.clearSegment(front,inside,null));
  House.setPrivacy(true);
  assert(!House.clearSegment(front,inside,null));
  assert.equal(House.findPath(front,inside,null),null);
  House.setPrivacy(false);
  assert(WorldScenes.restorePoint('house',{x:14.85,y:12.7},false));
  for(const id of ['bathroom-toilet','bath-bucket','washstand','laundry-basket']) {
    const point=House.center({target:id});
    assert(!House.canStand(point.x,point.y,null));
  }
});

test('independent needs track food, drinks and work without an overnight refill',()=>{
  const {PersonalNeeds,GameTime,Farm}=load();
  const juju={energy:40,needs:PersonalNeeds.restore(null)};
  const thithi={energy:33,needs:PersonalNeeds.restore({hunger:85,hygiene:76,bladder:31})};
  PersonalNeeds.eat(thithi.needs);
  assert.equal(thithi.needs.hunger,49);
  assert.equal(thithi.needs.bladder,31);
  PersonalNeeds.advance(thithi.needs,60);
  assert(thithi.needs.bladder>37);
  assert(PersonalNeeds.drink(thithi.needs,500));
  assert(!PersonalNeeds.drink(thithi.needs,507));
  PersonalNeeds.exert(thithi.needs,10);
  assert(thithi.needs.hygiene<70);
  assert.equal(juju.needs.hygiene,90);
  const before={...thithi.needs};
  assert(GameTime.overnight({minutes:1440,lastOvernight:1},Farm.initial(),[juju,thithi],1));
  assert.deepEqual({...thithi.needs},before);
  assert.equal(thithi.energy,100);
});

test('toilet and bath checkpoints survive reload and only a completed visit restores its own need',()=>{
  const {Bathroom,PersonalNeeds,Farm,LocalGame}=load();
  let state=Bathroom.restore(null);
  const juju=PersonalNeeds.restore({bladder:88,hygiene:20});
  const thithi=PersonalNeeds.restore({bladder:80,hygiene:18});
  assert(Bathroom.begin(state,'juju','toilet'));
  assert(!Bathroom.begin(state,'thithi','bath'));
  assert(!Bathroom.advance(state,1));
  assert(!Bathroom.step(state,'juju','flush',juju,1080));
  assert(LocalGame.write(0,{farm:Farm.initial(),bathroom:state,done:[],time:{minutes:1080,lastOvernight:1},
    people:{juju:{needs:juju},thithi:{needs:thithi}}}));
  state=LocalGame.read(0).bathroom;
  assert.equal(state.privacy,null);
  assert(Bathroom.begin(state,'juju','toilet'));
  assert(Bathroom.advance(state,1));
  assert(Bathroom.step(state,'juju','flush',juju,1080));
  assert(!Bathroom.step(state,'juju','flush',juju,1080));
  assert(Bathroom.step(state,'juju','hands',juju,1080));
  assert(Bathroom.advance(state,2));
  assert.equal(juju.bladder,88);
  assert(Bathroom.step(state,'juju','exit',juju,1080));
  assert.equal(juju.bladder,3);
  assert.equal(thithi.bladder,80);
  assert(Bathroom.begin(state,'thithi','bath'));
  assert(Bathroom.step(state,'thithi','soap',thithi,1081));
  Bathroom.leave(state);
  assert(Bathroom.begin(state,'thithi','bath'));
  assert(Bathroom.step(state,'thithi','water',thithi,1082));
  assert(Bathroom.advance(state,4));
  assert(Bathroom.step(state,'thithi','towel',thithi,1083));
  assert.equal(state.care.thithi.towel,1083);
  assert(Bathroom.step(state,'thithi','exit',thithi,1084));
  assert.equal(thithi.hygiene,100);
  assert.equal(juju.hygiene,20);
  assert.equal(state.care.thithi.bath,1084);
  assert.equal(state.fixtures.flushes,1);
});

test('toothbrushes are independent, need real strokes, and continue after midnight and reload',()=>{
  const {Bathroom,PersonalNeeds,Bedtime,GameTime,LocalGame,Plates,Farm,DailyRoutine}=load();
  const state=Bathroom.restore(null);
  const minutes=1439.95;
  const juju={id:'juju',name:'Juju',energy:30,needs:PersonalNeeds.restore({oral:24})};
  const thithi={id:'thithi',name:'Thihan',energy:20,needs:PersonalNeeds.restore({oral:20})};
  const people=[juju,thithi];
  const plates=Plates.initial();
  const routine=DailyRoutine.initial(1);
  Object.assign(routine.meals.dinner,{status:'completed',attendance:['juju','thithi'],completedAt:1300});
  state.care.juju.bath=1090;
  state.care.thithi.bath=1096;
  const doBrush=(person,action,amount)=>Bathroom.brush(state,person.id,action,person.needs,minutes,amount,1);
  assert(!doBrush(juju,'stroke',4));
  assert(!doBrush(juju,'rinse'));
  for(const person of people) {
    assert(doBrush(person,'pick'));
    assert(doBrush(person,'paste'));
  }
  assert.equal(state.fixtures.toothpasteUses,2);
  assert(!doBrush(juju,'stroke',0));
  for(let i=0;i<6;i++) assert(doBrush(juju,'stroke',.18));
  assert(doBrush(juju,'rinse'));
  assert.equal(juju.needs.oral,24);
  assert(doBrush(juju,'return'));
  assert.equal(juju.needs.oral,100);
  assert(doBrush(thithi,'stroke',.16));
  assert.deepEqual(Array.from(Bedtime.status(routine,state,people,minutes).steps,step=>step.owner),['thithi']);
  Bathroom.leave(state);
  const time={minutes:1440,lastOvernight:1},farm=Farm.initial();
  assert(GameTime.advance(time,50,'normal','normal')>0);
  assert.equal(GameTime.format(time.minutes),'1:00 AM');
  assert(LocalGame.write(0,{farm,bathroom:state,plates,time,routine,done:[],people:{juju,thithi}}));
  const reload=LocalGame.read(0);
  assert.equal(reload.time.lastOvernight,1);
  assert.equal(reload.bathroom.care.thithi.brush,null);
  assert.equal(reload.bathroom.care.juju.brush,minutes);
  assert.equal(reload.bathroom.brushes.thithi.progress,.16);
  assert.equal(reload.people.thithi.needs.oral,20);
  assert.equal(reload.people.thithi.energy,20);
});

test('the carrier brings the same harvest home for shared storage, cooking and bedtime rollover',()=>{
  const {CarryItems,Farm,Fishing,Kitchen,LocalGame,DailyRoutine,GameTime,Plates}=load();
  const farm=Farm.initial(),fishing=Fishing.initial(),kitchen=Kitchen.initial();
  const context={farm,fishing};
  const carry=CarryItems.restore(null,new Set());
  const juju={id:'juju',zone:'house',x:9,y:10,energy:100};
  const thithi={id:'thithi',zone:'garden',x:16,y:7,energy:100};
  farm.plots[0]={soil:'tilled',crop:'tomato',growth:Farm.duration('tomato'),moisture:1};
  farm.plots[1]={soil:'tilled',crop:'chili',growth:Farm.duration('chili'),moisture:1};
  const first=harvestToHands(CarryItems,Farm,carry,farm,0,thithi);
  assert.equal(first.yield,5);
  assert.equal(farm.plots[0].crop,null);
  assert(!harvestToHands(CarryItems,Farm,carry,farm,0,thithi).yield);
  assert(!harvestToHands(CarryItems,Farm,carry,farm,1,thithi).yield);
  assert.equal(farm.plots[1].crop,'chili');
  assert(CarryItems.store(carry,kitchen,context,'thithi','juju'));
  Object.assign(thithi,{zone:'house',x:9.7,y:10});
  assert(Kitchen.transfer(kitchen,context,'juju','fridge','tomato',5));
  assert.equal(farm.harvest.tomato,0);
  assert.equal(kitchen.stock.pantry.tomato,6);
  kitchen.stock.pantry.chili=1;
  assert(Kitchen.start(kitchen,context,'tomatoSalad','juju',null));
  const time={minutes:1440,lastOvernight:1};
  assert(GameTime.overnight(time,farm,[juju,thithi],1));
  const plates=Plates.initial();
  assert(LocalGame.write(0,{farm,kitchen,plates,carriedItems:carry,fishing,time,done:[],people:{juju,thithi}}));
  const saved=LocalGame.read(0);
  assert.equal(saved.carriedItems.entries.length,0);
  assert.equal(saved.farm.plots[0].crop,null);
  assert.equal(saved.kitchen.stock.pantry.tomato,4);
  assert(Kitchen.progress(saved.kitchen.job,Kitchen.recipes.tomatoSalad.seconds));
  assert(Kitchen.finish(saved.kitchen,{farm:saved.farm,fishing:saved.fishing}));
  assert.equal(saved.kitchen.stock.pantry.tomato,4);
  assert.equal(saved.kitchen.ready.recipe,'tomatoSalad');
  assert(Plates.serve(saved.plates,2,'dinner','juju'));
  Plates.leaveUsed(saved.plates);
  assert.equal(saved.plates.items.length,4);
  assert.equal(Plates.dinnerBacklog(saved.plates).dirty,2);
});

test('seven consecutive mornings rotate four cleaning opportunities on existing objects and preserve neglect',()=>{
  const {Housekeeping,Laundry,GameTime,LocalGame,Farm}=load();
  const done=new Set(Housekeeping.work.map(task=>task.id));
  let household=Housekeeping.restore(null,done),clothes=Laundry.restore(null,1);
  const allIds=Object.keys(household.dirt).sort();
  const originalWardrobe=Array.from(clothes.items,item=>item.id).sort();
  const time=GameTime.initial(),farm=Farm.initial();
  const people={juju:{energy:100},thithi:{energy:100}};
  const recurring=()=>Housekeeping.work.filter(item=>household.dirt[item.id]>0);
  for(let day=1;day<=7;day++) {
    time.minutes=GameTime.midnight(day);
    assert(GameTime.overnight(time,farm,Object.values(people),day));
    assert(Housekeeping.morning(household,day+1));
    assert(!Housekeeping.morning(household,day+1));
    assert.equal(recurring().length,4);
    assert(recurring().some(task=>task.id==='bedmake'));
    assert.equal(household.dirt['wipe-stove'],0);
    Laundry.change(clothes,day+1);
    assert(LocalGame.write(0,{farm,time,people,done:[...done],housekeeping:household,laundryState:clothes}));
    const loaded=LocalGame.read(0);
    household=Housekeeping.restore(loaded.housekeeping,done);
    clothes=loaded.laundryState;
    assert.deepEqual(Array.from(clothes.items,item=>item.id).sort(),originalWardrobe);
    assert.deepEqual(Object.keys(household.dirt).sort(),allIds);
    for(const task of recurring()) {
      assert(Housekeeping.clean(household,done,task));
      assert(Housekeeping.completed(done,household).has(task.id));
      assert(!Housekeeping.clean(household,done,task));
    }
  }
  const maintained=Housekeeping.progress(done,household).basic;
  for(let day=9;day<=16;day++) Housekeeping.morning(household,day);
  assert(Housekeeping.progress(done,household).basic<maintained);
  assert.equal(household.dirt.bedmake,Housekeeping.config.maxDirt);
  assert(recurring().length<=8);
  assert(Housekeeping.addDirt(household,'wipe-stove'));
  assert(Housekeeping.addDirt(household,'wipe-dining'));
  assert(household.dirt['wipe-stove']&&household.dirt['wipe-dining']);
});

test('shared lunch and dinner retain the same meals and plates through interrupted cooking and serving',()=>{
  const {Kitchen,DailyRoutine,LocalGame,Plates,Farm,Fishing,PersonalNeeds}=load();
  const people={juju:{energy:53,needs:PersonalNeeds.restore({hunger:70})},
    thithi:{energy:42,needs:PersonalNeeds.restore({hunger:48})}};
  const data={people,farm:Farm.initial(),fishing:Fishing.initial(),plates:Plates.initial(),kitchen:Kitchen.initial(),done:[]};
  const context={farm:data.farm,fishing:data.fishing};
  let total=0;
  for(let day=1;day<=7;day++) {
    data.routine=DailyRoutine.initial(day);
    data.kitchen.stock.pantry.rice=2;
    for(const meal of DailyRoutine.mealIds) {
      const minutes=(day-1)*1440+DailyRoutine.config.meals[meal].at;
      data.time={minutes,lastOvernight:day};
      DailyRoutine.cross(data.routine,minutes);
      assert(Kitchen.start(data.kitchen,context,'rice','juju',meal));
      assert(!Kitchen.progress(data.kitchen.job,1.25));
      assert(LocalGame.write(0,data));
      data.kitchen=LocalGame.read(0).kitchen;
      assert.equal(data.kitchen.job.progress,1.25);
      assert.equal(Kitchen.amount(data.kitchen,context,'pantry','rice'),1-total%2);
      assert(Kitchen.progress(data.kitchen.job,2.25));
      const batch=Kitchen.finish(data.kitchen,context);
      assert(batch);
      total++;
      assert.equal(Kitchen.amount(data.kitchen,context,'pantry','rice'),meal==='lunch'?1:0);
      assert.equal(Kitchen.finish(data.kitchen,context),null);
      assert(LocalGame.write(0,data));
      data.kitchen=LocalGame.read(0).kitchen;
      assert.equal(data.kitchen.ready.id,batch.id);
      assert(!Kitchen.collect(data.kitchen,'thithi'));
      assert(Kitchen.collect(data.kitchen,'juju'));
      assert(LocalGame.write(0,data));
      data.kitchen=LocalGame.read(0).kitchen;
      assert.equal(data.kitchen.ready.place,'hand');
      assert(Kitchen.serve(data.kitchen,data.routine,data.plates,meal,'juju'));
      assert(!Kitchen.serve(data.kitchen,data.routine,data.plates,meal,'juju'));
      assert(LocalGame.write(0,data));
      const restored=LocalGame.read(0);
      data.routine=restored.routine;
      data.plates=restored.plates;
      assert.equal(data.routine.dining.phase,'gather');
      assert.equal(Plates.setting(data.plates).length,2);
      assert(Plates.setting(data.plates).every(item=>item.meal===meal));
      data.routine.meals[meal].attendance=['juju','thithi'];
      const hunger=[people.juju.needs.hunger,people.thithi.needs.hunger];
      assert(Kitchen.completeMeal(data.routine,meal,Object.values(people)));
      assert.deepEqual(Object.values(people).map(person=>person.needs.hunger),hunger.map(value=>Math.max(0,value-PersonalNeeds.config.mealRelief)));
      assert(!Kitchen.completeMeal(data.routine,meal,Object.values(people)));
      Plates.leaveUsed(data.plates);
      assert.equal(Plates.dirtyAt(data.plates,'table').length,meal==='lunch'?2:4);
      data.routine.dining=null;
    }
    assert.equal(Plates.collectUsed(data.plates,'thithi'),0);
    assert.equal(Plates.collectUsed(data.plates,'juju'),4);
    assert.equal(Plates.unload(data.plates,'thithi'),0);
    assert.equal(Plates.unload(data.plates,'juju'),4);
    const [plate]=Plates.at(data.plates,'sink');
    assert(!Plates.wash(data.plates,plate,'soaped','thithi'));
    for(const plate of Plates.at(data.plates,'sink')) rackPlate(Plates,data.plates,plate);
    assert.equal(Plates.collectClean(data.plates,'thithi'),0);
    assert.equal(Plates.collectClean(data.plates,'juju'),4);
    assert.equal(Plates.store(data.plates,'thithi'),0);
    assert.equal(Plates.store(data.plates,'juju'),4);
  }
  assert.equal(data.kitchen.cooked,14);
  assert.equal(data.plates.washed,28);
  assert.deepEqual(Array.from(Plates.at(data.plates,'cupboard'),item=>item.id),['plate-01','plate-02','plate-03','plate-04']);
});

test('legacy carried plates keep their identity and wash progress when Thihan switches back to outdoor work',()=>{
  const {ContextActions,Plates,LocalGame,Farm,Fishing}=load();
  const plates=Plates.initial();
  Object.assign(plates.items[0],{location:Plates.hand('thithi'),stage:'soaped',marks:[.4,.2,0,0],meal:'dinner'});
  Object.assign(plates.items[1],{location:Plates.hand('thithi'),meal:'lunch'});
  const original={version:14,time:{minutes:1440+970,lastOvernight:2},plates,farm:Farm.initial(),
    fishing:{rod:true},people:{juju:{},thithi:{}},active:'thithi',done:[]};
  assert(LocalGame.importSlot(0,original));
  const data=LocalGame.read(0);
  const [dirty,clean]=data.plates.items;
  assert.equal(dirty.id,'plate-01');
  assert.equal(dirty.location,'sink');
  assert.equal(dirty.stage,'soaped');
  assert.equal(dirty.marks[0],.4);
  assert.equal(dirty.meal,'dinner');
  assert.equal(clean.id,'plate-02');
  assert.equal(clean.location,'rack');
  assert.equal(clean.stage,'clean');
  assert.equal(data.active,'thithi');
  assert.equal(Plates.at(data.plates,Plates.hand('thithi')).length,0);
  assert.equal(data.plates.items.length,4);
  assert(!Plates.serve(data.plates,2,'dinner','thithi'));
  assert(!ContextActions.allowed('thithi','plates'));
  assert(Fishing.start(data.fishing,'thithi',()=>.5));
  assert(Farm.apply(data.farm,0,'hoe',null,100,'thithi').milestone);
  assert(LocalGame.write(0,data));
  const saved=LocalGame.read(0);
  assert.deepEqual(saved.plates,data.plates);
  assert.equal(saved.fishing.attempt.owner,'thithi');
});

test('legacy meals retain food while the new lunch and dinner boundaries replace the previous schedule',()=>{
  const {DailyRoutine,Kitchen,LocalGame,Plates}=load();
  const raw={version:14,time:{lastOvernight:2,minutes:1440+690},plates:Plates.initial(),kitchen:Kitchen.initial(),
    routine:{day:2,fired:['morning','prepBreakfast','breakfast','prepLunch','lunch','merchantOpen'],
      meals:{breakfast:{status:'available',recipe:'rice',portions:2},lunch:{status:'required',recipe:'soup',portions:2},
        dinner:{status:'upcoming'}}}};
  const snapshot=LocalGame.decode(raw);
  assert(!('breakfast' in snapshot.routine.meals));
  assert(!snapshot.routine.fired.includes('lunch'));
  assert.equal(snapshot.kitchen.ready.recipe,'rice');
  assert.equal(snapshot.kitchen.stock.pantry['meal-soup'],2);
  assert.equal(snapshot.routine.meals.lunch.portions,0);
  assert(DailyRoutine.cross(snapshot.routine,1440+720).includes('lunch'));
  assert.equal(snapshot.routine.meals.lunch.status,'available');
});

test('ground placement and handover preserve the same catch and harvested batch',()=>{
  const {CarryItems,Fishing,Farm,WorldScenes,Kitchen,LocalGame}=load();
  const c=CarryItems.restore(null,new Set()), f=Fishing.initial();
  Fishing.addLegacy(f,'common','juju',1);
  const specimen=Fishing.at(f,'juju')[0];
  assert(CarryItems.takePhysical(c,f,specimen,'thithi','juju'));
  const from={x:7.35,y:15.3};
  const point=CarryItems.dropPoint(WorldScenes.maps.garden,from,null,[],'sw');
  assert(point);
  assert(!CarryItems.drop(c,f,specimen,'thithi','garden',{x:-1,y:1}));
  assert(CarryItems.drop(c,f,specimen,'thithi','garden',point));
  assert(!CarryItems.drop(c,f,specimen,'thithi','garden',point));
  assert.equal(CarryItems.onFloor(c,'garden',f)[0].id,specimen.id);
  const farm=Farm.initial();
  assert(LocalGame.write(0,{done:[],farm,fishing:f,kitchen:Kitchen.initial(),carriedItems:c,time:{minutes:710,lastOvernight:1},people:{juju:{},thithi:{}}}));
  const saved=LocalGame.read(0);
  const restored=Fishing.find(saved.fishing,specimen.id);
  assert.deepEqual([restored.place,restored.weight,restored.zone,restored.owner,restored.x,restored.y],['floor',50,'garden','thithi',point.x,point.y]);
  assert(CarryItems.takePhysical(saved.carriedItems,saved.fishing,restored,'juju','floor'));
  assert(!CarryItems.takePhysical(saved.carriedItems,saved.fishing,restored,'thithi','floor'));
  const batch=CarryItems.addHarvest(saved.carriedItems,'thithi','tomato',5);
  assert(!CarryItems.give(saved.carriedItems,saved.fishing,batch,'thithi','juju'));
  assert(CarryItems.drop(saved.carriedItems,saved.fishing,restored,'juju','garden',point));
  assert(CarryItems.give(saved.carriedItems,saved.fishing,batch,'thithi','juju'));
  assert(!CarryItems.give(saved.carriedItems,saved.fishing,batch,'thithi','juju'));
  assert.equal(CarryItems.held(saved.carriedItems,'juju')[0],batch);
  assert.equal(batch.crops.tomato,5);
});

test('a legacy equipped basket is removed while tools and bag contents stay available',()=>{
  const {ContextActions,Farm,LocalGame}=load();
  const snapshot={version:28,done:[],farm:Farm.initial(),time:{minutes:710,lastOvernight:1},
    people:{juju:{zone:'house'},thithi:{zone:'garden'}},active:'juju',
    kitchen:{stock:{basket:{carrot:3},pantry:{rice:2},fridge:{tomato:4}}},
    carriedItems:{basketOwner:'thithi',basketStowed:false,entries:[
      {id:'shared-harvest-basket',kind:'basket',place:'hand',owner:'thithi'},
    ]},
    toolSet:{juju:{house:'broom'},thithi:{garden:'basket'}}};
  assert(LocalGame.importSlot(0,snapshot));
  const loaded=LocalGame.read(0);
  assert.equal(loaded.carriedItems.entries.length,0);
  assert.equal(Object.hasOwn(loaded.carriedItems,'basketOwner'),false);
  assert.equal(loaded.toolSet.juju.house,'broom');
  assert.equal(loaded.toolSet.thithi.garden,'hands');
  assert(ContextActions.canEquip('thithi','water'));
  assert(ContextActions.canEquip('thithi','rod'));
  assert(!ContextActions.canEquip('juju','rod'));
  loaded.toolSet.thithi.garden='water';
  assert(LocalGame.write(0,loaded));
  const saved=LocalGame.read(0);
  assert.equal(saved.toolSet.thithi.garden,'water');
  assert.equal(saved.kitchen.stock.thithi.carrot,3);
  assert.equal(saved.kitchen.stock.pantry.tomato,4);
  assert.equal(saved.kitchen.stock.juju.carrot,undefined);
  assert.equal(LocalGame.exportSlot(0).includes('shared-harvest-basket'),false);
});

test('take one, carry, refuse a full refrigerator, then store the same fish exactly once',()=>{
  const {CarryItems,Fishing,Kitchen,LocalGame,Farm}=load();
  const c=CarryItems.restore(null,new Set()), f=Fishing.initial(), farm=Farm.initial(), kitchen=Kitchen.initial();
  const context={farm,fishing:f};
  Fishing.addLegacy(f,'large','pantry',1);
  const fish=Fishing.at(f,'pantry')[0];
  kitchen.stock.pantry={tomato:100};
  assert(CarryItems.takeStock(c,kitchen,context,'juju','pantry',fish.id));
  assert(!CarryItems.takeStock(c,kitchen,context,'thithi','pantry',fish.id));
  assert(!CarryItems.store(c,kitchen,context,'juju','fridge',fish.id));
  assert.equal(fish.owner,'juju');
  assert.equal(fish.place,'hands');
  assert(Kitchen.withdraw(kitchen,context,'fridge','tomato',1));
  assert(CarryItems.store(c,kitchen,context,'juju','fridge',fish.id));
  assert(!CarryItems.store(c,kitchen,context,'juju','fridge',fish.id));
  assert(CarryItems.takeStock(c,kitchen,context,'thithi','fridge',fish.id));
  assert(CarryItems.store(c,kitchen,context,'thithi','pantry',fish.id));
  kitchen.stock.pantry['dog-food']=2;
  assert(CarryItems.takeStock(c,kitchen,context,'thithi','pantry','dog-food'));
  assert.equal(kitchen.stock.pantry['dog-food'],1);
  const can=CarryItems.held(c,'thithi')[0];
  assert(CarryItems.spendGoods(c,can,1));
  assert(!CarryItems.spendGoods(c,can,1));
  assert(Kitchen.withdraw(kitchen,context,'pantry','tomato',1));
  assert(CarryItems.takeStock(c,kitchen,context,'juju','fridge','tomato'));
  assert(CarryItems.store(c,kitchen,context,'juju','pantry'));
  assert.equal(kitchen.stock.pantry.tomato,98);
  const data={done:[],farm,fishing:f,kitchen,carriedItems:c,time:{minutes:710,lastOvernight:1},people:{juju:{},thithi:{}}};
  assert(LocalGame.write(0,data));
  const reloaded=LocalGame.read(0);
  assert.deepEqual(Array.from(Fishing.at(reloaded.fishing,'pantry'),item=>[item.id,item.weight]),[[fish.id,100]]);
});

test('an autonomous gift recipe uses the exact donated ingredient and leaves the remainder or cancelled ingredient intact',()=>{
  const {CarryItems,Fishing,Kitchen,LocalGame,Farm,Plates,DailyRoutine}=load();
  const c=CarryItems.restore(null,new Set()), f=Fishing.initial(), farm=Farm.initial(), k=Kitchen.initial();
  const context={farm,fishing:f,carriedItems:c};
  const tomato=CarryItems.addHarvest(c,'thithi','tomato',5);
  assert(CarryItems.give(c,f,tomato,'thithi','juju'));
  const recipe=Kitchen.giftRecipe(k,context,tomato);
  assert.equal(recipe,'soup');
  assert(Kitchen.start(k,context,recipe,'juju','lunch',null,tomato));
  assert(Kitchen.cancel(k,context,'juju'));
  assert.equal(tomato.crops.tomato,5);
  assert.equal(k.stock.pantry.carrot,1);
  k.gift=tomato.id;
  assert(Kitchen.reservedGift(k,tomato.id));
  const data={done:[],farm,fishing:f,kitchen:k,carriedItems:c,time:{minutes:720,lastOvernight:1},people:{juju:{},thithi:{}}};
  assert(LocalGame.write(0,data));
  let saved=LocalGame.read(0);
  assert.equal(saved.kitchen.gift,tomato.id);
  const restored=()=>({farm:saved.farm,fishing:saved.fishing,carriedItems:saved.carriedItems});
  assert(Kitchen.start(saved.kitchen,restored(),recipe,'juju','lunch',null,CarryItems.get(saved.carriedItems,tomato.id)));
  assert(!Kitchen.progress(saved.kitchen.job,1));
  assert(LocalGame.write(0,saved));
  saved=LocalGame.read(0);
  assert(Kitchen.progress(saved.kitchen.job,4));
  assert(Kitchen.finish(saved.kitchen,restored()));
  assert(!Kitchen.finish(saved.kitchen,restored()));
  assert.equal(CarryItems.get(saved.carriedItems,tomato.id).crops.tomato,4);
  assert.equal(Kitchen.amount(saved.kitchen,restored(),'pantry','carrot'),0);
  assert.equal(saved.kitchen.stock.pantry.tomato,1);
  assert(saved.kitchen.ready.shared);
  const routine=DailyRoutine.initial(1,720),plates=Plates.initial();
  assert(Kitchen.collect(saved.kitchen,'juju'));
  assert(Kitchen.serve(saved.kitchen,routine,plates,'lunch','juju'));
  assert.equal(Plates.setting(plates).length,2);
  assert.equal(Plates.at(plates,Plates.hand('thithi')).length,0);
  assert(!Kitchen.giftRecipe(saved.kitchen,restored(),CarryItems.get(saved.carriedItems,tomato.id)));
});

test('gift fish and held sales spend only the selected specimen or quantity',()=>{
  const {CarryItems,Fishing,Kitchen,Economy,LocalGame,Farm}=load();
  const c=CarryItems.restore(null,new Set()), f=Fishing.initial(), farm=Farm.initial(), k=Kitchen.initial();
  const context={farm,fishing:f,carriedItems:c,owner:'thithi'};
  Fishing.addLegacy(f,'common','juju',2);
  const [gift,sale]=Fishing.at(f,'juju');
  assert(CarryItems.takeStock(c,k,context,'thithi','juju',gift.id));
  assert(CarryItems.give(c,f,gift,'thithi','juju'));
  const recipe=Kitchen.giftRecipe(k,context,gift);
  assert.equal(recipe,'grilled');
  assert(Kitchen.start(k,context,recipe,'juju','dinner',null,gift));
  assert(Kitchen.progress(k.job,6));
  assert(Kitchen.finish(k,context));
  assert.equal(gift.place,'consumed');
  assert.equal(sale.place,'juju');
  assert(CarryItems.takeStock(c,k,context,'thithi','juju',sale.id));
  const state={economy:Economy.initial(2),farm,kitchen:k,context,story:{},day:2,minutes:1440+720};
  const command={kind:'sell',id:sale.species,place:'hands',count:1,specimenId:sale.id};
  assert(Economy.offers(state.economy,k,context,false,'sell').some(row=>row.specimen?.id===sale.id&&row.place==='hands'));
  assert(Economy.trade(state,command).ok);
  assert(!Economy.trade(state,command).ok);
  assert.equal(farm.money,sale.value);
  const crop=CarryItems.addHarvest(c,'thithi','chili',4);
  assert(Economy.trade(state,{kind:'sell',id:'chili',place:'hands',count:2}).ok);
  assert.equal(crop.crops.chili,2);
  assert.equal(Fishing.find(f,gift.id).place,'consumed');
});

test('version 15 inventory migrates without respawning harvests or changing the older basket contents',()=>{
  const {CarryItems,Kitchen,Farm,Fishing,LocalGame,Plates}=load();
  const raw={version:15,done:[],farm:Farm.initial(),kitchen:Kitchen.initial(),fishing:Fishing.initial(),plates:Plates.initial(),
    time:{minutes:1720,lastOvernight:2},people:{juju:{},thithi:{}},carriedItems:{basketOwner:'thithi',serial:2,entries:[
      {id:'item-1',kind:'harvest',crops:{tomato:4},place:'garden-cache'},
      {id:'item-2',kind:'harvest',crops:{carrot:3},place:'hand',owner:'thithi'},
    ]}};
  raw.farm.harvest.tomato=2;
  raw.kitchen={stock:{basket:{},pantry:{},fridge:{}}};
  Fishing.addLegacy(raw.fishing,'golden','thithi',1);
  raw.fishing.items[0].place='basket';
  assert(LocalGame.importSlot(0,raw));
  let data=LocalGame.read(0);
  assert.equal(data.kitchen.stock.thithi.tomato,2);
  assert.equal(data.kitchen.stock.pantry.tomato,4);
  assert.equal(data.carriedItems.entries.length,0);
  assert.equal(data.kitchen.stock.thithi.carrot,3);
  assert.equal(Fishing.at(data.fishing,'thithi')[0].id,raw.fishing.items[0].id);
  assert(LocalGame.write(0,data));
  data=LocalGame.read(0);
  assert.equal(data.kitchen.stock.pantry.tomato,4);
  assert.equal(data.kitchen.stock.thithi.tomato,2);
  assert.equal(data.plates.items.length,4);
});

test('shared sleep keeps a grounded crop, a held donated fish, and Juju’s pending recipe',()=>{
  const {CarryItems,GameTime,WorldScenes,Kitchen,LocalGame,Fishing,Farm}=load();
  const c=CarryItems.restore(null,new Set()), f=Fishing.initial(), farm=Farm.initial(), kitchen=Kitchen.initial();
  const juju={id:'juju',zone:'house',x:6.6,y:8.25,energy:45};
  const thithi={id:'thithi',zone:'garden',x:7.35,y:15.3,energy:57};
  const crop=CarryItems.addHarvest(c,'thithi','tomato',2);
  Fishing.addLegacy(f,'common','juju',1);
  const [fish]=Fishing.at(f,'juju');
  assert(CarryItems.takePhysical(c,f,fish,'juju','juju'));
  kitchen.gift=fish.id;
  const point=CarryItems.dropPoint(WorldScenes.maps.garden,thithi,null,[],'sw');
  assert(CarryItems.drop(c,f,crop,'thithi','garden',point));
  const data={done:[],farm,kitchen,fishing:f,carriedItems:c,people:{juju,thithi},time:{minutes:1440,lastOvernight:1}};
  assert(GameTime.overnight(data.time,farm,[juju,thithi],1));
  assert(LocalGame.write(0,data));
  const saved=LocalGame.read(0);
  assert.equal(saved.time.lastOvernight,2);
  assert.equal(saved.kitchen.gift,fish.id);
  assert.equal(Fishing.held(saved.fishing,'juju').weight,50);
  assert.equal(CarryItems.get(saved.carriedItems,crop.id).x,point.x);
  assert.equal(CarryItems.get(saved.carriedItems,crop.id).crops.tomato,2);
  assert.equal(saved.people.thithi.energy,100);
});

test('companion queues only real unfinished work and manual takeover preserves timer and ingredients',()=>{
  const {Companion,Housekeeping,LocalGame,Kitchen,Farm,Fishing,Plates}=load();
  const done=new Set(Housekeeping.work.map(item=>item.id));
  const household=Housekeeping.restore(null,done);
  Housekeeping.addDirt(household,'dust');
  const state=Companion.initial();
  assert(Companion.remind(state,3));
  assert(!Companion.remind(state,3));
  Companion.assign(state,'clean',done,household);
  assert.deepEqual([...state.queue],['dust']);
  const dust=Housekeeping.work.find(item=>item.id==='dust');
  const kitchen=Kitchen.initial(),farm=Farm.initial(),fishing=Fishing.initial();
  const data={companion:state,kitchen,housekeeping:household,farm,fishing,plates:Plates.initial(),done:[...done],
    people:{juju:{action:{id:'dust',remaining:440,companion:true}},thithi:{}},time:{minutes:3*1440-2,lastOvernight:3}};
  assert(LocalGame.write(0,data));
  const restored=LocalGame.read(0);
  assert.deepEqual([...restored.companion.queue],['dust']);
  assert(restored.people.juju.action.companion);
  assert(Companion.suspend(restored.companion,{item:dust,end:1000,companion:true},560,restored.kitchen));
  assert.equal(restored.companion.partial.dust,440);
  assert.equal(restored.companion.mode,null);
  assert(!Companion.suspend(restored.companion,null,561,restored.kitchen));
  const context={farm,fishing};
  assert(Kitchen.start(kitchen,context,'rice','juju','dinner'));
  kitchen.job.autonomous=true;
  Kitchen.progress(kitchen.job,1);
  Companion.assign(state,'cook',done,household,'rice');
  assert(Companion.suspend(state,null,0,kitchen));
  assert.equal(kitchen.job.progress,1);
  assert(!Kitchen.progress(kitchen.job,60));
  assert.equal(kitchen.stock.pantry.rice,2);
  kitchen.job.paused=false;
  assert(Kitchen.progress(kitchen.job,2.5));
  assert(Kitchen.finish(kitchen,context));
  assert.equal(kitchen.stock.pantry.rice,2);
  assert(!Kitchen.finish(kitchen,context));
});

test('autonomous sink stages preserve partial scrubbing and use Juju’s plate permissions',()=>{
  const {Companion,Plates}=load();
  const c=Companion.initial(),plates=Plates.initial();
  assert(Plates.serve(plates,2,'dinner','juju'));
  Plates.leaveUsed(plates);
  assert.equal(Plates.collectUsed(plates,'juju'),2);
  assert.equal(Plates.unload(plates,'juju'),2);
  const [dish]=Plates.at(plates,'sink');
  assert.equal(Companion.wash(c,plates,dish,'thithi',20),null);
  assert.equal(Companion.wash(c,plates,dish,'juju',.7),'soaped');
  assert.equal(Companion.wash(c,plates,dish,'juju',.6),null);
  const state=Companion.restore(c),saved=Plates.restore(plates),plate=Plates.at(saved,'sink')[0];
  assert(plate.marks.every(mark=>mark>0&&mark<1));
  assert.equal(state.dish.elapsed,.6);
  assert.equal(Companion.wash(state,saved,plate,'juju',1.51),'scrubbed');
  assert.equal(Companion.wash(state,saved,plate,'juju',.9),'rinsed');
  assert.equal(Companion.wash(state,saved,plate,'juju',.65),'clean');
  assert.equal(saved.washed,1);
  assert.equal(Plates.collectClean(saved,'juju'),1);
  assert.equal(Plates.store(saved,'juju'),1);
  assert.equal(saved.items.length,4);
});

test('Lucky watches a live line from solid ground without changing the hooked fish',()=>{
  const {Lucky,Fishing,WorldScenes,LocalGame}=load();
  const pet=Lucky.restore(null,true),nav=Lucky.navigation(),fishing=Fishing.initial();
  const angler={id:'thithi',zone:'garden',x:7.25,y:17.6};
  fishing.rod=true;
  assert(Fishing.start(fishing,'thithi',()=>0));
  assert.equal(Fishing.tick(fishing,5,()=>0),'bite');
  const cast=JSON.stringify(fishing);
  let watched=false;
  for(let i=0;i<300;i++) {
    Lucky.tick(pet,nav,{dt:.05,seconds:.05,minute:960,ready:false,people:[angler],fishing:angler});
    assert(WorldScenes.maps.garden.canStand(pet.x,pet.y));
    watched||=pet.activity==='watch';
  }
  assert(watched);
  assert.equal(JSON.stringify(fishing),cast);
  assert(Lucky.interact(pet,'stay'));
  const spot=[pet.x,pet.y];
  for(let i=0;i<80;i++) Lucky.tick(pet,nav,{dt:.05,seconds:.05,minute:970,ready:false,people:[angler]});
  assert.deepEqual([pet.x,pet.y],spot);
  assert(LocalGame.write(0,{lucky:pet,fishing,done:[],farm:{},time:{minutes:4*1440+970,lastOvernight:5},people:{juju:{},thithi:angler}}));
  assert(LocalGame.read(0).lucky.stay);
  assert.equal(LocalGame.read(0).fishing.misses,2);
});

test('chosen fish feeding consumes one weighed specimen and resumes the active care timer after reload',()=>{
  const {Lucky,Fishing,LocalGame}=load();
  const pet=Lucky.restore(null,true),fish=Fishing.initial();
  pet.happiness=29;
  pet.hunger=35;
  Fishing.addLegacy(fish,'common','pantry',2);
  const [first,second]=Fishing.at(fish,'pantry');
  const feed=()=>Fishing.move(fish,second.id,'pantry','consumed')&&second.id;
  assert(Lucky.interact(pet,'feed',{food:feed}));
  assert(!Lucky.interact(pet,'feed',{food:feed}));
  assert.equal(first.place,'pantry');
  assert.equal(second.place,'consumed');
  assert.equal(pet.feedHistory.servings,1);
  assert(LocalGame.write(0,{lucky:pet,fishing:fish,done:[],farm:{},time:{minutes:4*1440+970,lastOvernight:5},people:{juju:{},thithi:{}}}));
  const saved=LocalGame.read(0);
  assert.equal(saved.lucky.action.command,'feed');
  assert.equal(saved.lucky.action.remaining,5);
  assert.equal(saved.lucky.feedHistory.last,second.id);
  assert.equal(Fishing.find(saved.fishing,second.id).weight,50);
  const nav=Lucky.navigation();
  for(let i=0;i<101;i++) Lucky.tick(saved.lucky,nav,{dt:.05,seconds:.05,minute:980,ready:false,people:[]});
  assert.equal(saved.lucky.action,null);
  assert.equal(saved.lucky.friendship,8);
  assert.equal(saved.lucky.happiness,38);
  assert.equal(saved.lucky.hunger,83);
});

test('Lucky friendship is capped and care cooldowns survive reload and apply to either character',()=>{
  const {Lucky}=load();
  const lucky=Lucky.restore(null,true);
  lucky.friendship=99;
  const nav=Lucky.navigation();
  const work=seconds=>Lucky.tick(lucky,nav,{dt:.05,seconds,minute:720,ready:false,people:[]});
  assert(Lucky.interact(lucky,'pet',{person:'juju'}));
  assert(!Lucky.interact(lucky,'pet',{person:'thithi'}));
  work(2.9);
  assert.equal(lucky.friendship,99);
  work(.11);
  assert.equal(Lucky.friendshipLevel(lucky),5);
  assert.equal(lucky.friendship,100);
  assert.match(Lucky.careProblem(Lucky.restore(lucky),'pet'),/45s/);
  const happiness=lucky.happiness;
  work(45);
  assert(Lucky.interact(lucky,'play',{person:'thithi'}));
  work(10);
  assert.equal(lucky.friendship,100);
  assert(lucky.happiness>=happiness);
});

test('crossing midnight and reloading leaves farming, fishing, cooking and the household day running',()=>{
  const {GameTime,DailyRoutine,LocalGame,Kitchen,Farm,Fishing,Economy}=load();
  const day=3,time={minutes:day*1440-.5,lastOvernight:day},farm=Farm.initial();
  const routine=DailyRoutine.initial(day,1439),fishing=Fishing.initial(),kitchen=Kitchen.initial();
  const context={farm,fishing};
  farm.plots[0]={crop:'tomato',soil:'tilled',growth:2,moisture:1};
  fishing.rod=true;
  assert(Fishing.start(fishing,'thithi',()=>0));
  assert(Kitchen.start(kitchen,context,'rice','juju','dinner'));
  const saved={time,farm,routine,kitchen,fishing,done:[],people:{juju:{},thithi:{}}};
  assert(GameTime.advance(time,1,'normal','normal')>0);
  assert(DailyRoutine.cross(routine,time.minutes).includes('midnight'));
  Farm.tick(farm,1);
  Fishing.tick(fishing,1,()=>0);
  Kitchen.progress(kitchen.job,1);
  assert(LocalGame.write(0,saved));
  const midway=LocalGame.read(0);
  assert.equal(midway.time.lastOvernight,day);
  assert.equal(midway.farm.plots[0].growth,3);
  assert.equal(midway.fishing.attempt.remaining,1);
  assert.equal(midway.kitchen.job.progress,1);
  assert(GameTime.advance(midway.time,100,'normal','normal')>0);
  assert.equal(GameTime.format(midway.time.minutes),'2:00 AM');
  assert.equal(DailyRoutine.mealFor(midway.routine,midway.time.minutes,'lunch'),'dinner');
  assert.equal(Economy.market(day,day*1440+700).phase,'open');
  assert.equal(Economy.market(1,700),null);
  assert.equal(Economy.market(1,1440+700).phase,'open');
});

test('thirty consecutive shared nights preserve the household, pet, carried objects and unique plates',()=>{
  const {GameTime,DailyRoutine,Bedtime,Bathroom,PersonalNeeds,Companion,Lucky,House,Housekeeping,
    LocalGame,Plates,Kitchen,Farm,Fishing,CarryItems,Laundry}=load();
  let data={time:GameTime.initial(),routine:DailyRoutine.initial(1,480),bedtime:Bedtime.initial(),bathroom:Bathroom.restore(null),
    kitchen:Kitchen.initial(),farm:Farm.initial(),fishing:Fishing.initial(),lucky:Lucky.initial(),companion:Companion.initial(),
    laundryState:Laundry.restore(null,1),plates:Plates.initial(),done:[],people:{
      juju:{...House.sleepPlaces.juju,id:'juju',name:'Juju',energy:100,zone:'house',needs:PersonalNeeds.restore(null)},
      thithi:{...House.sleepPlaces.thithi,id:'thithi',name:'Thihan',energy:100,zone:'house',needs:PersonalNeeds.restore(null)},
    }};
  data.housekeeping=Housekeeping.restore(null,new Set());
  data.carriedItems=CarryItems.restore(null,new Set());
  data.farm.money=412;
  const reservedCrop=CarryItems.addHarvest(data.carriedItems,'thithi','chili',3);
  Fishing.addLegacy(data.fishing,'common','pantry',2);
  const adoptedFish=Fishing.at(data.fishing,'pantry')[0].id;
  const wardrobe=Array.from(data.laundryState.items,item=>item.id);
  let previousElapsed=0,peakDirt=0;
  for(let day=1;day<=30;day++) {
    const {time,farm,routine,kitchen,plates,bathroom,people,companion,lucky}=data;
    const actors=Object.values(people);
    const priorDone=new Set(data.done);
    if(day===4) {
      assert(Lucky.scheduleRescue(lucky,3,1000));
      assert(Lucky.worldMorning(lucky,4));
      assert(Lucky.startRescue(lucky));
      assert(Lucky.adopt(lucky,false));
      assert.equal(lucky.stage,'adopted');
      assert(Lucky.interact(lucky,'feed',{food:()=>Fishing.move(data.fishing,adoptedFish,'pantry','consumed')&&adoptedFish}));
      assert.equal(lucky.feedHistory.servings,1);
    }
    if(day>=4) {
      assert.equal(lucky.stage,'adopted');
      assert.equal(Fishing.find(data.fishing,adoptedFish).place,'consumed');
    }
    const before=Housekeeping.progress(priorDone,data.housekeeping).basic;
    if(day===5) peakDirt=Object.values(data.housekeeping.dirt).reduce((sum,count)=>sum+count,0);
    if(day>=5) {
      Companion.assign(companion,'clean',priorDone,data.housekeeping);
      const queue=[...companion.queue];
      for(const id of queue) {
        const item=Housekeeping.work.find(entry=>entry.id===id);
        assert(Housekeeping.clean(data.housekeeping,priorDone,item));
        if(item.category==='trash') data.housekeeping.trash[item.id]='juju';
      }
      Housekeeping.dispose(data.housekeeping,'juju');
      assert(Housekeeping.progress(priorDone,data.housekeeping).basic>=before);
      Companion.stop(companion);
    }
    if(Plates.at(plates,'cupboard').length<2) {
      Plates.collectUsed(plates,'juju');
      Plates.unload(plates,'juju');
      for(const dish of Plates.at(plates,'sink')) rackPlate(Plates,plates,dish);
      Plates.collectClean(plates,'juju');
      Plates.store(plates,'juju');
    }
    const start=(day-1)*1440;
    const target=start+(day%3===0?1500:1330);
    GameTime.advance(time,(target-time.minutes)/GameTime.clockRate('normal'),'normal','normal');
    assert.equal(time.lastOvernight,day);
    assert(time.elapsed>=previousElapsed);
    DailyRoutine.cross(routine,time.minutes);
    kitchen.stock.pantry.tomato=1;
    kitchen.stock.pantry.carrot=1;
    const context={farm,fishing:data.fishing,carriedItems:data.carriedItems};
    assert(Kitchen.start(kitchen,context,'soup','juju','dinner'));
    assert(Kitchen.progress(kitchen.job,Kitchen.recipes.soup.seconds));
    assert(Kitchen.finish(kitchen,context));
    assert.equal(kitchen.stock.pantry.tomato,0);
    assert.equal(kitchen.stock.pantry.carrot,0);
    assert(Kitchen.collect(kitchen,'juju'));
    assert(Kitchen.serve(kitchen,routine,plates,'dinner','juju'));
    routine.meals.dinner.attendance=['juju','thithi'];
    assert(Kitchen.completeMeal(routine,'dinner',actors,time.minutes));
    Plates.leaveUsed(plates);
    routine.dining=null;
    assert(!Bedtime.status(routine,bathroom,actors,time.minutes).ready);
    for(const person of actors) {
      const act=(command,amount)=>Bathroom.brush(bathroom,person.id,command,person.needs,time.minutes+.5,amount,day);
      assert(act('pick'));
      assert(act('paste'));
      for(let index=0;index<6;index++) assert(act('stroke',.18));
      assert(act('rinse'));
      assert(act('return'));
    }
    GameTime.advance(time,2,'normal','normal');
    const ready=Bedtime.status(routine,bathroom,actors,time.minutes).ready;
    assert(ready);
    assert(Plates.backlog(plates).dirty>0);
    assert(Bedtime.begin(data.bedtime,day,ready));
    assert(!Bedtime.begin(data.bedtime,day,ready));
    assert(!Bedtime.occupy(data.bedtime,'thithi',false));
    assert(Bedtime.occupy(data.bedtime,'juju',House.canInteract(people.juju,House.sleepPlaces.juju)));
    assert(!Bedtime.settle(data.bedtime,day,90));
    assert(LocalGame.write(0,{...data,done:[...priorDone]}));
    const reloaded=LocalGame.read(0);
    assert.deepEqual([...reloaded.bedtime.occupants],['juju']);
    assert(reloaded.time.minutes>=target);
    assert(Bedtime.occupy(reloaded.bedtime,'thithi',House.canInteract(people.thithi,House.sleepPlaces.thithi)));
    assert(Bedtime.settle(reloaded.bedtime,day,2));
    assert(GameTime.overnight(reloaded.time,reloaded.farm,Object.values(reloaded.people),day));
    assert(!GameTime.overnight(reloaded.time,reloaded.farm,Object.values(reloaded.people),day));
    assert.equal(GameTime.format(reloaded.time.minutes),'6:00 AM');
    reloaded.routine=DailyRoutine.morning(reloaded.routine,true,true);
    reloaded.bedtime=Bedtime.initial();
    reloaded.housekeeping=Housekeeping.restore(reloaded.housekeeping,new Set(reloaded.done));
    Housekeeping.morning(reloaded.housekeeping,day+1);
    assert.deepEqual(Array.from(reloaded.plates.items,item=>item.id),['plate-01','plate-02','plate-03','plate-04']);
    Laundry.change(reloaded.laundryState,day+1);
    assert.deepEqual(Array.from(reloaded.laundryState.items,item=>item.id),wardrobe);
    assert.equal(CarryItems.get(reloaded.carriedItems,reservedCrop.id).crops.chili,3);
    assert.equal(Object.hasOwn(reloaded.carriedItems,'basketStowed'),false);
    assert.equal(reloaded.farm.money,412);
    assert(Object.values(reloaded.people).every(person=>person.energy===100));
    previousElapsed=reloaded.time.elapsed;
    data=reloaded;
  }
  assert(peakDirt>Housekeeping.config.morningSurfaces+1);
  assert.equal(data.time.lastOvernight,31);
  assert.equal(data.lucky.feedHistory.servings,1);
});

test('sofa routes and bounded passive recovery work for two characters and survive save/load',()=>{
  const {Companion,House,ChapterStory,LocalGame,PersonalNeeds}=load();
  const people={juju:{id:'juju',x:6.4,y:8,zone:'house',energy:45,needs:PersonalNeeds.restore({happiness:49})},
    thithi:{id:'thithi',x:5.7,y:9.1,zone:'house',energy:70,needs:PersonalNeeds.restore({happiness:37})}};
  for(const person of Object.values(people)) {
    const seat=House.relaxSeats[person.id];
    assert(House.canStand(seat.x,seat.y));
    const route=House.findPath(person,seat,null,seat);
    assert(route?.length);
    assert(House.canInteract(route.at(-1),seat));
    Companion.relax(person,10);
  }
  const chapterProgress=ChapterStory.initial();
  chapterProgress.together={kind:'relax',phase:'perform',owner:'juju',zone:'house',remaining:14};
  assert(LocalGame.write(0,{chapterProgress,people,time:{minutes:600,lastOvernight:1},done:[],farm:{}}));
  const loaded=LocalGame.read(0);
  assert.equal(loaded.chapterProgress.together.remaining,14);
  assert.equal(loaded.people.juju.energy,49.8);
  assert.equal(loaded.people.thithi.needs.happiness,44);
  assert.equal(loaded.kitchen.cooked,0);
});

test('every resource plant has a reachable fresh action and a collectible ground pile',()=>{
  const {WorldScenes,WorldTargets,PlantResources}=load();
  assert.equal(Object.keys(PlantResources.species).length,6);
  for(const [zone,sites] of Object.entries(WorldScenes.resourceSites)) {
    const map=WorldScenes.maps[zone];
    const start=zone==='road'?WorldScenes.arrival('road','farmGate'):WorldScenes.arrival('garden','porch');
    assert(start,zone);
    for(const site of Object.values(sites)) {
      assert(site.fallen,site.id);
      for(const item of [site.ready,site.fallen]) {
        assert(map.objects.includes(item),item.id);
        const route=map.findPath(start,map.center(item),null,item);
        assert(route,item.id);
        assert(map.canInteract(route.at(-1)??start,item),item.id);
      }
      const point=map.project(site.fallen.x,site.fallen.y,4);
      assert.equal(WorldTargets.objectAt(point,map,[site.fallen])[0]?.id,site.fallen.id);
    }
  }
});

test('daily plant yields, shared capacity and atomic bamboo batches use existing storage',()=>{
  const {Farm,Fishing,Kitchen,CarryItems,WorldScenes,PlantResources}=load();
  const stock=Kitchen.initial();
  const context={farm:Farm.initial(),fishing:Fishing.initial()};
  const state=PlantResources.restore(null,WorldScenes.plants,1);
  const expected={mango:{mango:3},banana:{banana:3},palm:{coconut:2},padauk:{'padauk-flower':3},
    bamboo:{'bamboo-shoot':2,'bamboo-material':1},hibiscus:{'hibiscus-flower':2}};
  for(const [species,contents] of Object.entries(expected)) {
    const site=Object.values(WorldScenes.plants).find(entry=>entry.species===species);
    assert.deepEqual({...site.contents},contents);
    assert(PlantResources.collect(state,site,'ready',1,stock,context).ok);
    assert.equal(state.entries[site.id].lastHarvestDay,1);
    assert(!PlantResources.collect(state,site,'ready',1,stock,context).ok);
    for(const [id,count] of Object.entries(contents)) {
      assert.equal(Kitchen.amount(stock,context,'juju',id),count);
      assert(Kitchen.transfer(stock,context,'juju','pantry',id,count));
    }
  }
  const carry=CarryItems.restore({},new Set());
  const mango=CarryItems.takeStock(carry,stock,context,'juju','pantry','mango');
  assert(mango);
  assert(CarryItems.store(carry,stock,context,'juju','fridge'));
  assert.equal(Kitchen.amount(stock,context,'fridge','mango'),3);
  assert.equal(Kitchen.amount(stock,context,'pantry','mango'),3);

  PlantResources.morning(state,2);
  const bamboo=WorldScenes.plants['back-bamboo'];
  stock.stock.juju.chili=28;
  assert(!PlantResources.collect(state,bamboo,'ready',2,stock,context).ok);
  assert.equal(state.entries[bamboo.id].phase,'ready');
  assert.equal(Kitchen.amount(stock,context,'juju','bamboo-shoot'),0);
  assert.equal(Kitchen.amount(stock,context,'juju','bamboo-material'),0);
  stock.stock.juju.chili=27;
  assert(PlantResources.collect(state,bamboo,'ready',2,stock,context).ok);
  assert.equal(Kitchen.produceUsed(stock,context,'juju'),30);
});

test('plant cycle follows seven household mornings and survives saved or missed collections',()=>{
  const {GameTime,Farm,Fishing,Kitchen,WorldScenes,PlantResources,LocalGame}=load();
  const farm=Farm.initial(),fishing=Fishing.initial(),kitchen=Kitchen.initial();
  const context={farm,fishing};
  const mango=WorldScenes.plants['pond-tree'], banana=WorldScenes.plants['porch-banana'];
  const pa=WorldScenes.plants['shady-tree'];
  const slot={version:17,time:{lastOvernight:1,minutes:360},done:[],farm,fishing,kitchen,
    people:{juju:{x:6,y:8},thithi:{x:8,y:5}}};
  assert(LocalGame.importSlot(0,slot));
  let {plantResources:state,time}=LocalGame.read(0);
  assert.equal(state.entries[mango.id].phase,'ready');
  assert(PlantResources.collect(state,banana,'ready',1,kitchen,context).ok);
  GameTime.advance(time,1000,'normal','normal');
  assert(GameTime.day(time.minutes)>time.lastOvernight);
  assert.equal(state.day,1);
  const series=['fallen','expired','ready','fallen','expired','ready','fallen'];
  for(const [index,phase] of series.entries()) {
    const day=index+2;
    assert(GameTime.overnight(time,farm,[],day-1));
    PlantResources.morning(state,time.lastOvernight);
    PlantResources.morning(state,time.lastOvernight);
    assert.equal(state.day,day);
    assert.equal(state.entries[mango.id].phase,phase);
    if(day===2) {
      assert.equal(state.entries[banana.id].phase,'ready');
      assert(!PlantResources.collect(state,pa,'fallen',1,kitchen,context).ok);
      assert(PlantResources.collect(state,pa,'fallen',2,kitchen,context).ok);
      assert(!PlantResources.collect(state,pa,'fallen',2,kitchen,context).ok);
    }
    if(day===3) {
      assert.equal(state.entries[pa.id].phase,'ready');
      assert.equal(state.entries[mango.id].expiredDay,3);
      assert(!PlantResources.collect(state,mango,'expired',day,kitchen,context).ok);
    }
    assert(LocalGame.write(0,{...slot,time,plantResources:state}));
    const saved=LocalGame.read(0);
    assert.deepEqual(saved.plantResources,state);
    assert.equal(Kitchen.amount(saved.kitchen,context,'juju','banana'),3);
    assert.equal(Kitchen.amount(saved.kitchen,context,'juju','padauk-flower'),3);
    ({plantResources:state,time}=saved);
  }
  assert.equal(state.entries[mango.id].expiredDay,6);
});

test('all five gift rewards use one actual item and keep happiness within bounds',()=>{
  const {Relationships,Kitchen,Farm,Fishing,CarryItems,PersonalNeeds}=load();
  const expected={'padauk-flower':[15,10],'hibiscus-flower':[10,8],mango:[8,5],banana:[5,3],coconut:[5,3]};
  assert.deepEqual(Object.keys(Relationships.rewards),Object.keys(expected));
  for(const [id,[happiness,points]] of Object.entries(expected)) {
    const kitchen=Kitchen.initial(),needs=PersonalNeeds.restore({happiness:50});
    const context={farm:Farm.initial(),fishing:Fishing.initial(),carriedItems:CarryItems.restore({},new Set())};
    const state=Relationships.restore(null,1);
    assert(Kitchen.deposit(kitchen,context,'juju',id,2));
    const [offer]=Relationships.offerings('thithi',kitchen,context,['juju']);
    assert.deepEqual({...offer},{id,place:'juju',count:2});
    const args={giver:'thithi',recipient:'juju',day:1,gift:{...offer,count:99},needs,kitchen,context,places:['juju']};
    const result=Relationships.give(state,args);
    assert.deepEqual({...result},{ok:true,happiness,points});
    assert.equal(needs.happiness,50+happiness);
    assert.equal(state.points,points);
    assert.equal(Kitchen.amount(kitchen,context,'juju',id),1);
    assert(!Relationships.give(state,args).ok);
    assert.equal(Kitchen.amount(kitchen,context,'juju',id),1);
  }
});

test('gift ownership and daily limits are per recipient, including across midnight and reload',()=>{
  const {Relationships,LocalGame,Kitchen,Farm,Fishing,CarryItems,PersonalNeeds,GameTime}=load();
  const farm=Farm.initial(),fishing=Fishing.initial(),kitchen=Kitchen.initial();
  const carriedItems=CarryItems.restore({},new Set());
  const context={farm,fishing,carriedItems};
  const people={juju:{x:6,y:8,needs:PersonalNeeds.restore({happiness:97})},
    thithi:{x:8,y:5,needs:PersonalNeeds.restore({happiness:60})}};
  const time={minutes:1439,elapsed:1439,lastOvernight:1};
  assert(LocalGame.importSlot(0,{version:18,farm,kitchen,people,done:[],time}));
  let {relationship}=LocalGame.read(0);
  assert.equal(relationship.points,0);
  assert.equal(relationship.history.length,0);

  assert(Kitchen.deposit(kitchen,context,'fridge','mango',2));
  assert(Kitchen.deposit(kitchen,context,'pantry','hibiscus-flower',2));
  assert(CarryItems.takeStock(carriedItems,kitchen,context,'thithi','fridge','mango',2));
  const held=Relationships.offerings('thithi',kitchen,context,[])[0];
  assert.equal(held.place,'hand');
  assert.equal(held.count,2);
  assert.equal(Relationships.offerings('juju',kitchen,context,[]).length,0);
  const offer=(giver,recipient,gift,places)=>Relationships.give(relationship,{
    giver,recipient,gift,day:time.lastOvernight,needs:people[recipient].needs,kitchen,context,places,
  });
  assert(!offer('juju','thithi',held,[]).ok);
  const hibiscus={id:'hibiscus-flower',place:'pantry'};
  assert(!offer('juju','thithi',hibiscus,[]).ok);
  assert(!offer('juju','juju',hibiscus,['pantry']).ok);
  assert.equal(offer('thithi','juju',held,[]).happiness,3);
  assert.equal(people.juju.needs.happiness,100);
  assert.equal(CarryItems.get(carriedItems,held.itemId).count,1);

  GameTime.advance(time,1800,'normal','normal');
  assert(GameTime.day(time.minutes)>time.lastOvernight);
  assert(!offer('thithi','juju',held,[]).ok);
  assert(offer('juju','thithi',hibiscus,['pantry']).ok);
  assert.equal(relationship.points,13);
  assert.equal(Kitchen.amount(kitchen,context,'pantry','hibiscus-flower'),1);
  assert.equal(people.thithi.needs.happiness,70);
  assert(LocalGame.write(0,{farm,kitchen,fishing,carriedItems,relationship,people,done:[],time}));
  const loaded=LocalGame.read(0);
  assert.deepEqual(loaded.relationship,relationship);
  assert.equal(loaded.people.juju.needs.happiness,100);
  assert.equal(loaded.people.thithi.needs.happiness,70);
  assert.equal(CarryItems.get(loaded.carriedItems,held.itemId).count,1);
  assert(Relationships.receivedToday(loaded.relationship,'juju',1));
  assert(Relationships.receivedToday(loaded.relationship,'thithi',1));

  relationship=loaded.relationship;
  assert(GameTime.overnight(time,farm,[],1));
  assert(offer('thithi','juju',held,[]).ok);
  assert.equal(relationship.points,18);
  assert.equal(CarryItems.get(carriedItems,held.itemId),undefined);
  assert(!Relationships.receivedToday(relationship,'thithi',2));
});

test('invalid gift requests and rejected slot writes do not consume an item or award points',()=>{
  let reject=false;
  const {Relationships,LocalGame,Kitchen,Farm,Fishing,CarryItems,PersonalNeeds}=load(null,{rejectWrite:()=>reject});
  const farm=Farm.initial(),fishing=Fishing.initial(),kitchen=Kitchen.initial();
  const carriedItems=CarryItems.restore({},new Set());
  const context={farm,fishing,carriedItems};
  const people={juju:{x:6,y:8,needs:PersonalNeeds.restore({happiness:40})},thithi:{x:8,y:5}};
  const relationship=Relationships.restore(null,1);
  assert(Kitchen.deposit(kitchen,context,'juju','padauk-flower',2));
  const args={giver:'thithi',recipient:'juju',day:1,needs:people.juju.needs,kitchen,context,places:['juju']};
  assert(!Relationships.give(relationship,{...args,gift:{id:'coconut',place:'juju'}}).ok);
  assert(!Relationships.give(relationship,{...args,gift:{id:'bamboo-material',place:'juju'}}).ok);
  assert(!Relationships.give(relationship,{...args,day:-1,gift:{id:'padauk-flower',place:'juju'}}).ok);
  const original={farm,fishing,kitchen,carriedItems,people,relationship,done:[],time:{minutes:500,lastOvernight:1}};
  assert(LocalGame.write(0,original));
  const copy=structuredClone(original);
  const staged=Relationships.give(copy.relationship,{...args,needs:copy.people.juju.needs,kitchen:copy.kitchen,
    context:{farm:copy.farm,fishing:copy.fishing,carriedItems:copy.carriedItems},gift:{id:'padauk-flower',place:'juju'}});
  assert(staged.ok);
  reject=true;
  assert.equal(LocalGame.commit(0,copy,LocalGame.revision(0)),null);
  const restored=LocalGame.read(0);
  assert.equal(restored.relationship.points,0);
  assert.equal(restored.people.juju.needs.happiness,40);
  assert.equal(restored.kitchen.stock.juju['padauk-flower'],2);
});

test('V2 phases stay independent of activity time, trading and repeat advancement',()=>{
  const {GameTime,Farm,DailyRoutine,Economy,CharacterEnergy,WorldScenes}=load();
  const farm=Farm.initial(Farm.startingPlots);
  const time=GameTime.world();
  const routine=DailyRoutine.restore(null,time);
  const worker={energy:15,rest:null}, other={energy:23,rest:null};
  worker.rest=CharacterEnergy.startRest({pose:'sit'},worker.energy);
  assert.equal(Farm.startingPlots,8);
  assert.equal(time.phase,'morning');
  assert.equal(GameTime.format(time.minutes),'6:00 AM');
  assert.equal(routine.meals.breakfast.status,'available');
  assert(!Economy.market(1,time.minutes,time.phase));
  farm.plots[0]={soil:'tilled',crop:'carrot',growth:0,moisture:1};
  time.elapsed+=GameTime.activityMinutes(30);
  Farm.tick(farm,30);
  CharacterEnergy.tickRest(worker,30);
  assert.notEqual(Farm.stage(farm.plots[0]),'harvestable');
  Farm.tick(farm,5);
  assert.equal(Farm.stage(farm.plots[0]),'harvestable');
  assert.equal(worker.energy,100);
  assert.equal(other.energy,23);
  assert.equal(time.minutes,360);
  const road=WorldScenes.maps.road;
  const approach=road.objects.find(item=>item.id==='town-entrance');
  const start=WorldScenes.arrival('road','farmGate');
  assert(road.findPath(start,road.center(approach),null,approach));
  assert(road.canStand(approach.x,approach.y));
  assert.equal(time.phase,'morning');
  assert(GameTime.step(time,'morning'));
  assert(!GameTime.step(time,'morning'));
  DailyRoutine.enterPhase(routine,time);
  DailyRoutine.enterPhase(routine,time);
  assert.equal(routine.merchant,true);
  assert.equal(routine.notices.filter(id=>id==='merchantOpen').length,1);
  assert.equal(routine.meals.lunch.status,'available');
  assert.equal(GameTime.format(time.minutes),'12:00 PM');
  assert(!GameTime.overnight(time,farm,[worker,other],1));
  assert(GameTime.step(time,'afternoon'));
  DailyRoutine.enterPhase(routine,time);
  assert.equal(routine.merchant,false);
  assert.equal(GameTime.format(time.minutes),'5:00 PM');
  assert(GameTime.step(time,'evening'));
  assert.equal(GameTime.format(time.minutes),'9:00 PM');
  assert(GameTime.overnight(time,farm,[worker,other],1));
  assert(!GameTime.overnight(time,farm,[worker,other],1));
  assert.equal(time.lastOvernight,2);
  assert.equal(time.phase,'morning');
});

test('V2 old saves map to a phase without losing ownership, clock day, or productive expansion plots',()=>{
  const {GameTime,LocalGame,Farm,Fishing,Kitchen,DailyRoutine,Plates}=load();
  const farm=Farm.initial();
  delete farm.plotCount;
  farm.money=814;
  farm.plots[9]={soil:'tilled',crop:'tomato',growth:11,moisture:1};
  const kitchen=Kitchen.initial();
  kitchen.stock.pantry.mango=3;
  const plates=Plates.initial();
  assert(Plates.serve(plates,2,'dinner','juju'));
  const routine=DailyRoutine.initial(7,1320);
  Object.assign(routine.meals.dinner,{recipe:'rice',portions:2,status:'served',attendance:['juju','thithi']});
  routine.dining={id:'dinner',phase:'eat',remaining:1};
  const people={juju:{x:6,y:8,energy:42},thithi:{x:8,y:5,energy:57}};
  const time={minutes:7*1440+60,lastOvernight:7,elapsed:7*1440+60};
  const legacy={version:19,time,people,routine,plates,farm,fishing:Fishing.initial(),kitchen,done:['dust'],
    story:{introSeen:true,luckyAdopted:true,rentPaid:true},lucky:{stage:'adopted'}};
  assert(LocalGame.importSlot(0,legacy));
  const slot=LocalGame.read(0);
  const world=GameTime.world(slot.time);
  const next=DailyRoutine.restore(slot.routine,world);
  assert.equal(world.lastOvernight,7);
  assert.equal(world.phase,'night');
  assert.equal(slot.farm.money,814);
  assert.equal(slot.farm.plotCount,10);
  assert.equal(slot.farm.plots[9].growth,24.75);
  assert.equal(slot.people.juju.energy,42);
  assert.equal(slot.kitchen.stock.pantry.mango,3);
  assert.equal(slot.lucky.stage,'adopted');
  assert.equal(next.dining.phase,'served');
  assert.equal(next.meals.dinner.attendance.length,0);
  assert.equal(next.meals.dinner.portions,2);
  assert(LocalGame.write(0,{...slot,time:world,routine:next}));
  const loaded=LocalGame.read(0);
  assert.deepEqual(loaded.time,world);
  assert.equal(loaded.routine.dining.phase,'served');
  assert.equal(Plates.setting(loaded.plates).length,2);
  const backup=LocalGame.parseImport(LocalGame.exportBeforeV2(0));
  assert.equal(backup.version,19);
  assert.equal(backup.farm.money,814);
  assert.equal(Farm.restoreField(undefined,Farm.initial().plots),8);
});

test('V2 Lucky milestone latches until the next morning and adopted pets are safe',()=>{
  const {Lucky,Economy}=load();
  const state=Lucky.initial();
  assert(!Lucky.scheduleRescue(state,4,Economy.config.luckyBalance-1));
  assert(!Lucky.worldMorning(state,8));
  assert(Lucky.scheduleRescue(state,8,Economy.config.luckyBalance));
  const saved=Lucky.restore(state);
  assert(!Lucky.scheduleRescue(saved,8,7));
  assert(!Lucky.worldMorning(saved,8));
  assert(Lucky.worldMorning(saved,9));
  assert(!Lucky.worldMorning(saved,9));
  assert.equal(saved.stage,'queued');
  assert(!Lucky.scheduleRescue(Lucky.restore(null,true),9,1500));
});

test('V2 serving offers optional eating and uses only the participating character’s plate',()=>{
  const {GameTime,DailyRoutine,Kitchen,Plates}=load();
  const time=GameTime.world(),routine=DailyRoutine.restore(null,time);
  const kitchen=Kitchen.initial(),plates=Plates.initial();
  const juju={id:'juju',energy:40},thithi={id:'thithi',energy:35};
  Kitchen.recoverPortions(kitchen,'rice','breakfast');
  assert(Kitchen.collect(kitchen,'juju'));
  assert(Kitchen.serve(kitchen,routine,plates,'breakfast','juju'));
  assert.equal(routine.dining.phase,'served');
  assert.equal(Plates.setting(plates).length,2);
  assert(Kitchen.completeMeal(routine,'breakfast',[thithi],time.elapsed));
  Plates.leaveUsed(plates,1);
  assert.equal(Plates.setting(plates).length,1);
  assert.equal(Plates.dirtyAt(plates,'table').length,1);
  assert.equal(routine.meals.breakfast.portions,1);
  assert.equal(thithi.energy,55);
  assert.equal(juju.energy,40);
  assert(!Kitchen.completeMeal(routine,'breakfast',[thithi],time.elapsed));
  assert(Kitchen.completeMeal(routine,'breakfast',[juju],time.elapsed));
  Plates.leaveUsed(plates,1);
  assert.equal(juju.energy,60);
  assert.equal(Plates.dirtyAt(plates,'table').length,2);
});

test('dynamic farm has reachable stable tiles and protects fixtures, paths and future reserves',()=>{
  const {WorldScenes,FarmTerrain,Farm}=load();
  const map=WorldScenes.maps.garden;
  const farm=Farm.initial();
  Farm.convertTerrain(farm);
  Farm.setField(farm);
  const cells=Object.values(FarmTerrain.cells);
  assert(cells.length>=40);
  assert.equal(new Set(cells.map(cell=>cell.id)).size,cells.length);
  assert.equal(new Set(cells.filter(cell=>cell.cover).map(cell=>cell.cover)).size,5);
  const porch=WorldScenes.arrival('garden','porch');
  for(const region of WorldScenes.layout.garden.fields) {
    assert(cells.some(cell=>cell.zone===region.id),region.id);
    for(const cover of [true,false]) {
      const target=cells.find(cell=>cell.zone===region.id&&!!cell.cover===cover);
      const item=target.obstacle??target.target;
      const route=map.findPath(porch,map.center(item),null,item);
      assert(route, item.id);
      assert(map.canInteract(route.at(-1)??porch,item),item.id);
    }
  }
  for(const region of WorldScenes.layout.garden.reserves.filter(reserve=>
    ['production','livestock','warehousing'].includes(reserve.id))) {
    assert(region.w>=7&&region.d>=5,region.id);
    assert.equal(FarmTerrain.targetAt(region.x+region.w/2,region.y+region.d/2),null);
  }
  for(const item of map.furniture.filter(item=>['pond','village-house','fence-panel','tropical'].includes(item.type))) {
    assert.equal(FarmTerrain.targetAt(item.x+item.w/2,item.y+item.d/2),null,item.id);
  }
  for(const [points] of WorldScenes.layout.garden.paths) for(const [x,y] of points) {
    assert.equal(FarmTerrain.targetAt(x,y),null,`path ${x},${y}`);
  }
});

test('field obstacles require the correct tool, energy and bag space and pay out only once',()=>{
  const {FarmTerrain,Farm,ContextActions,WorldScenes,Kitchen,OutdoorProgress,Fishing,CarryItems}=load();
  const farm=Farm.initial();
  Farm.convertTerrain(farm);
  const action=key=>ContextActions.resolve(key.obstacle,farm);
  const totals={};
  const outdoors=OutdoorProgress.initial();
  const kitchen=Kitchen.initial();
  const context={farm,fishing:Fishing.initial(),carriedItems:CarryItems.restore(null,new Set()),
    materials:()=>OutdoorProgress.materials(outdoors),addMaterial:(id,count)=>OutdoorProgress.addMaterial(outdoors,id,count)};
  const deposit=(id,count)=>{
    if(!Kitchen.deposit(kitchen,context,'juju',id,count)) return false;
    totals[id]=(totals[id]??0)+count;
    return true;
  };
  for(const [cover,{tool,energy,material,count}] of Object.entries(FarmTerrain.obstacles)) {
    const tile=Object.values(FarmTerrain.cells).find(cell=>cell.cover===cover);
    const tools=WorldScenes.maps.garden.tools;
    for(const id of ['juju','thithi']) {
      const context={person:{id},tools,farm,hammer:true};
      assert.equal(ContextActions.blocked(action(tile),context),'');
      if(tool==='hammer') assert.match(ContextActions.blocked(action(tile),{...context,hammer:false}),/storage shed/);
    }
    assert(Farm.apply(farm,tile.id,'hoe',null,100,'juju').error);
    assert(!FarmTerrain.clear(farm.terrain,tile.id,'rod',100,deposit).ok);
    assert(!FarmTerrain.clear(farm.terrain,tile.id,tool,energy-1,deposit).ok);
    assert(!FarmTerrain.clear(farm.terrain,tile.id,tool,energy,()=>false).ok);
    assert(!FarmTerrain.open(farm.terrain,tile.id));
    const before=totals[material]??0;
    assert(FarmTerrain.clear(farm.terrain,tile.id,tool,energy,deposit).ok);
    assert(FarmTerrain.open(farm.terrain,tile.id));
    assert(!FarmTerrain.clear(farm.terrain,tile.id,tool,100,deposit).ok);
    assert.equal(totals[material],before+count);
    Farm.finishDay(farm);
    farm.terrain=FarmTerrain.restore(JSON.parse(JSON.stringify(farm.terrain)));
    assert(FarmTerrain.open(farm.terrain,tile.id));
  }
  assert.equal(Kitchen.amount(kitchen,context,'juju','grass'),3);
  assert.equal(Kitchen.amount(kitchen,context,'juju','wood'),4);
  assert.equal(Kitchen.amount(kitchen,context,'juju','stone'),2);
});

test('five crops can occupy forty simultaneous dynamic plots and harvest releases the right slot',()=>{
  const {Farm,FarmTerrain,ContextActions,CarryItems}=load();
  const farm=Farm.initial();
  Farm.convertTerrain(farm);
  const cells=Object.values(FarmTerrain.cells).slice(0,41);
  for(const tile of cells) {
    if(tile.cover) assert(FarmTerrain.clear(farm.terrain,tile.id,tile.obstacle.tool,100,()=>true).ok);
    assert.equal(Farm.apply(farm,tile.id,'hoe',null,100,'juju').milestone,'till');
    assert(ContextActions.canEquip('juju','seed',true));
  }
  const yields={potato:3,carrot:3,tomato:5,cucumber:4,chili:6};
  const owners=['juju','thithi'];
  for(const [index,crop] of Object.keys(yields).entries()) {
    farm.seeds[crop]=9;
    for(const [i,tile] of cells.slice(index*8,index*8+8).entries()) {
      const owner=owners[i%2];
      assert.equal(Farm.apply(farm,tile.id,'seed',crop,100,owner).milestone,'plant');
      if(i===0) {
        Farm.tick(farm,100);
        assert.equal(Farm.plotAt(farm,tile.id).growth,0);
      }
      farm.water=6;
      assert.equal(Farm.apply(farm,tile.id,'water',null,100,owner).milestone,'water');
    }
    assert.equal(Farm.planted(farm,crop),8);
    assert.match(Farm.apply(farm,cells[40].id,'seed',crop,100,'juju').text,/Harvest one or choose another/);
    assert.equal(farm.seeds[crop],1);
  }
  assert.equal(Farm.entries(farm).filter(([,plot])=>plot.crop).length,40);
  Farm.tick(farm,60);
  for(const [index,[crop,yieldCount]] of Object.entries(yields).entries()) {
    const {id}=cells[index*8];
    const items=CarryItems.restore(null,new Set());
    const person={id:'juju',energy:100};
    assert(!FarmTerrain.remove(farm.terrain,id));
    assert.equal(harvestToHands(CarryItems,Farm,items,farm,id,person,false).yield,yieldCount);
    assert.equal(Farm.planted(farm,crop),7);
    assert.equal(Farm.planted(farm,Object.keys(yields)[(index+1)%5]),index===4?7:8);
    assert.equal(Farm.describe(Farm.plotAt(farm,id)).title,'Harvested soil');
    assert.equal(Farm.apply(farm,id,'hands',null,100,'juju').yield,undefined);
    assert(FarmTerrain.remove(farm.terrain,id));
    assert.equal(Farm.plotAt(farm,id).soil,'untilled');
  }
  assert.equal(Farm.apply(farm,cells[40].id,'seed','chili',100,'thithi').milestone,'plant');
});

test('version 20 field migration keeps cultivated slots 9 and 10, progress and original backup',()=>{
  const {Farm,FarmTerrain,Fishing,Kitchen,LocalGame,Lucky,OutdoorProgress}=load();
  const farm=Farm.initial(10);
  farm.money=862;
  farm.seeds.chili=7;
  farm.plots[8]={soil:'tilled',crop:'tomato',growth:8,moisture:1};
  farm.plots[9]={soil:'tilled',crop:'chili',growth:0,moisture:0};
  const fishing=Fishing.initial();
  fishing.rod=true;
  assert(Fishing.addLegacy(fishing,Object.keys(Fishing.legacy)[0],'juju',1));
  const kitchen={stock:{basket:{},pantry:{},fridge:{}}};
  kitchen.stock.pantry.mango=3;
  const outdoors=OutdoorProgress.initial();
  outdoors.repaired.shed=true;
  const people={juju:{x:6,y:8,energy:42},thithi:{x:8,y:5,energy:57}};
  const legacy={version:20,people,farm,fishing,kitchen,outdoors,time:{minutes:360},done:[],lucky:{stage:'adopted'},story:{introSeen:true}};
  assert(LocalGame.importSlot(0,legacy));
  const before=LocalGame.read(0);
  Farm.convertTerrain(before.farm);
  assert.equal(Farm.entries(before.farm).length,2);
  const entries=new Map(Farm.entries(before.farm).map(([id,plot])=>[plot.crop,{id,plot}]));
  assert.equal(entries.get('tomato').plot.growth,18);
  assert.equal(entries.get('tomato').plot.moisture,1);
  assert.equal(entries.get('chili').plot.moisture,0);
  assert(LocalGame.write(0,before));
  const saved=LocalGame.read(0);
  Farm.convertTerrain(saved.farm);
  assert.equal(saved.version,LocalGame.version);
  assert.deepEqual(Object.keys(saved.farm.terrain),Object.keys(before.farm.terrain));
  assert.equal(saved.farm.money,862);
  assert.equal(saved.kitchen.stock.juju['seed-chili'],7);
  assert.equal(saved.farm.totalHarvested,0);
  assert.equal(saved.people.juju.energy,42);
  assert.equal(saved.kitchen.stock.pantry.mango,3);
  assert.equal(saved.outdoors.repaired.shed,true);
  assert.equal(saved.fishing.rod,true);
  assert.equal(Fishing.at(saved.fishing,'juju').length,1);
  assert.equal(saved.lucky.stage,'adopted');
  assert.equal(FarmTerrain.record(saved.farm.terrain,entries.get('tomato').id).plot.growth,18);
  const backup=LocalGame.parseImport(LocalGame.exportBeforeTerrain(0));
  assert.equal(backup.version,20);
  assert.equal(backup.farm.plots[9].crop,'chili');
  assert(LocalGame.write(0,saved));
  assert.equal(LocalGame.parseImport(LocalGame.exportBeforeTerrain(0)).version,20);
});

test('quick housekeeping uses configured real seconds and independently reserves two actors',()=>{
  const {QuickHousekeeping:Quick,Housekeeping,Plates,Laundry}=load();
  const done=new Set();
  const world={done,housekeeping:Housekeeping.restore(null,done),plates:Plates.initial(),clothing:Laundry.restore(null,1)};
  const state=Quick.initial(1);
  const expected={dust:8,spill:10,'collect-clothes':5,dishes:15,laundry:20,'hang-clothes':8,bedmake:5};
  for(const [id,seconds] of Object.entries(expected)) assert.equal(Quick.seconds(Quick.task(id)),seconds);
  const sweep=Quick.assign(state,'thithi','dust');
  assert(Quick.assign(state,'juju','spill'));
  assert.equal(Quick.assign(state,'thithi','bedmake'),null);
  assert.equal(Quick.assign(state,'juju','dust'),null);
  assert(!Quick.advance(sweep,60));
  sweep.items=['dust'];
  assert(!Quick.advance(sweep,6));
  sweep.paused=true;
  assert(!Quick.advance(sweep,120));
  assert.equal(sweep.remaining,2);
  const restored=Quick.restore(JSON.parse(JSON.stringify(state)),1);
  assert.equal(restored.jobs.thithi.remaining,2);
  assert(restored.jobs.thithi.paused);
  assert.equal(restored.jobs.juju.remaining,10);
  restored.jobs.thithi.paused=false;
  assert(!Quick.advance(restored.jobs.thithi,1.99));
  assert.equal(Quick.finish(restored,'thithi',world,1,100),null);
  assert(Quick.advance(restored.jobs.thithi,.01));
  assert.equal(Quick.finish(restored,'thithi',world,1,4),null);
  assert.equal(world.housekeeping.dirt.dust,1);
  assert.equal(Quick.finish(restored,'thithi',world,1,100).charge,5);
  assert.equal(world.housekeeping.dirt.dust,0);
  assert.equal(Quick.finish(restored,'thithi',world,1,100),null);
  assert(!Housekeeping.soilAfterUse(world.housekeeping,'dust',1));
  assert(!Housekeeping.morning(world.housekeeping,1));
});

test('quick dish and laundry batches conserve physical IDs and retain manual dish handling permissions',()=>{
  const {QuickHousekeeping:Quick,Housekeeping,Plates,Laundry}=load();
  const state=Quick.initial(1),done=new Set();
  const world={done,housekeeping:Housekeeping.restore(null,done),plates:Plates.initial(),clothing:Laundry.restore(null,1)};
  const {plates,clothing}=world;
  const plateIds=plates.items.map(item=>item.id);
  const outfitIds=clothing.items.map(item=>item.id);
  assert(Plates.serve(plates,2,'lunch','juju'));
  Plates.leaveUsed(plates,2);
  assert.equal(Plates.collectUsed(plates,'thithi'),0);
  const run=(owner,id,{washAfter=false}={})=>{
    const job=state.jobs[owner]??Quick.assign(state,owner,id,{washAfter});
    assert.equal(job.task,id);
    job.items=Quick.candidates(Quick.task(id),owner,world).map(item=>item.id);
    assert(job.items.length);
    if(id==='hang-clothes') Laundry.take(clothing,owner,job.items);
    assert(Quick.advance(job,Quick.seconds(Quick.task(id))));
    return Quick.finish(state,owner,world,1,100);
  };
  const wash=run('thithi','dishes');
  assert.equal(wash.charge,4);
  assert.equal(plates.washed,2);
  assert.equal(Plates.at(plates,'rack').length,2);
  assert.equal(Plates.at(plates,'hand:thithi').length,0);
  assert.equal(Plates.quickCandidates(plates,'thithi').length,0);
  assert.deepEqual(plates.items.map(item=>item.id),plateIds);
  assert.equal(run('juju','collect-clothes',{washAfter:true}).charge,2);
  assert(Quick.reserved(state,'laundry'));
  assert.equal(Quick.assign(state,'thithi','hang-clothes'),null);
  assert.equal(run('juju','laundry').charge,6);
  assert.equal(clothing.items.filter(item=>item.location==='washed-basket').length,2);
  assert.equal(run('thithi','hang-clothes').charge,2);
  assert.equal(Laundry.line(clothing).length,2);
  assert.equal(Laundry.dirty(clothing).length,0);
  assert.deepEqual(clothing.items.map(item=>item.id),outfitIds);
  assert.equal(world.plates.items.length,4);
});

test('quick housekeeping nudges once on the third day, and a slot keeps the assignment and backlog',()=>{
  const {QuickHousekeeping:Quick,Housekeeping,LocalGame,Farm,Laundry}=load();
  const state=Quick.initial(1),done=new Set();
  const housekeeping=Housekeeping.restore(null,done);
  assert(!Quick.reminder(state,true));
  assert(Quick.morning(state,2,true));
  assert(!Quick.reminder(state,true));
  assert(!Quick.morning(state,2,true));
  assert(Quick.morning(state,3,true));
  assert(Quick.reminder(state,true));
  assert(!Quick.reminder(state,true));
  assert(Quick.morning(state,4,true));
  assert(!Quick.reminder(state,true));
  Quick.worked(state,4);
  assert(Quick.morning(state,5,true));
  assert(!Quick.reminder(state,true));
  const job=Quick.assign(state,'thithi','bedmake');
  job.items=['bedmake'];
  Quick.advance(job,1.5);
  Quick.morning(state,6,true);
  assert.equal(job.remaining,3.5);
  const time={minutes:5*1440+360,lastOvernight:6};
  const clothing=Laundry.restore(null,6);
  const people={juju:{x:6,y:8,energy:49},thithi:{x:8,y:5,energy:84}};
  assert(LocalGame.write(0,{farm:Farm.initial(),done:[],people,time,quick:state,housekeeping,laundryState:clothing}));
  const restored=LocalGame.read(0);
  assert.equal(restored.quick.lastMorning,6);
  assert.equal(restored.quick.jobs.thithi.remaining,3.5);
  assert.equal(restored.quick.jobs.thithi.items[0],'bedmake');
  assert.equal(restored.people.thithi.energy,84);
  assert.equal(restored.housekeeping.dirt.bedmake,1);
  assert.equal(Laundry.dirty(restored.laundryState).length,2);
});

test('ten watering uses apply only to dry planted tiles and a refill respects capacity',()=>{
  const {Farm,FarmTerrain}=load();
  const farm=Farm.initial();
  Farm.convertTerrain(farm);
  const clear=Object.values(FarmTerrain.cells).filter(cell=>!cell.cover).slice(0,11);
  assert.equal(Farm.waterStatus(farm).capacity,10);
  assert.equal(Farm.waterStatus(farm).remaining,10);
  assert.equal(Farm.watering.refillSeconds,3);
  assert(!Farm.refillWater(farm));
  farm.seeds.potato=8;
  farm.seeds.carrot=3;
  for(const [i,cell] of clear.entries()) {
    const crop=i<8?'potato':'carrot';
    assert.equal(Farm.apply(farm,cell.id,'hoe',crop,100,'thithi').milestone,'till');
    assert.equal(Farm.apply(farm,cell.id,'seed',crop,100,'thithi').milestone,'plant');
  }
  for(const [i,cell] of clear.slice(0,10).entries()) {
    assert.equal(Farm.apply(farm,cell.id,'water',null,0,'thithi').needsEnergy,true);
    assert.equal(farm.water,10-i);
    assert.equal(Farm.apply(farm,cell.id,'water',null,100,'thithi').milestone,'water');
    assert(!Farm.apply(farm,cell.id,'water',null,100,'thithi').milestone);
    assert.equal(farm.water,9-i);
    assert.equal(Farm.waterStatus(farm).low,i>=7);
  }
  const dry=clear.at(-1);
  assert.match(Farm.apply(farm,dry.id,'water',null,100,'thithi').text,/empty/);
  assert(!Farm.apply(farm,'field-99-99','water',null,100,'thithi').milestone);
  assert.equal(Farm.plotAt(farm,dry.id).moisture,0);
  assert.equal(farm.water,0);
  assert(Farm.refillWater(farm));
  assert(!Farm.refillWater(farm));
  assert.equal(farm.water,10);
  assert.equal(Farm.apply(farm,dry.id,'water',null,100,'thithi').milestone,'water');
  Farm.tick(farm,29.5);
  assert.equal(Farm.describe(Farm.plotAt(farm,clear[0].id)).remaining,1);
  assert.equal(Farm.describe(Farm.plotAt(farm,dry.id)).remaining,6);
  assert(!Farm.apply(farm,clear[0].id,'hands',null,100,'thithi').yield);
  Farm.tick(farm,.5);
  assert.equal(Farm.apply(farm,clear[0].id,'hands',null,100,'thithi').yield,3);
  assert(!Farm.apply(farm,clear[0].id,'hands',null,100,'thithi').yield);
});

test('version 22 timing migration preserves capacity, crop stage and quick work percentage once',()=>{
  const {Farm,FarmTerrain,LocalGame,QuickHousekeeping:Quick}=load();
  const farm=Farm.initial();
  Farm.convertTerrain(farm);
  farm.water=6;
  const [first,second,third]=Object.values(FarmTerrain.cells).filter(cell=>!cell.cover);
  farm.terrain[first.id]={plot:{soil:'tilled',crop:'tomato',growth:10,moisture:1}};
  farm.terrain[second.id]={plot:{soil:'tilled',crop:'chili',growth:15,moisture:1}};
  farm.terrain[third.id]={plot:{soil:'tilled',crop:'carrot',growth:0,moisture:0}};
  const quick=Quick.initial(1);
  quick.jobs.juju={task:'laundry',remaining:30,items:['wardrobe-juju-1'],paused:false};
  quick.jobs.thithi={task:'dust',remaining:7.5,items:['dust'],paused:true};
  const old={version:22,farm,quick,done:[],time:{minutes:360},
    people:{juju:{x:6,y:8},thithi:{x:8,y:5}}};
  assert(LocalGame.importSlot(0,old));
  const migrated=LocalGame.read(0);
  assert.equal(migrated.farm.water,6);
  assert.equal(Farm.plotAt(migrated.farm,first.id).growth,22.5);
  assert.equal(Farm.stage(Farm.plotAt(migrated.farm,second.id)),'harvestable');
  assert.equal(Farm.plotAt(migrated.farm,third.id).moisture,0);
  assert.equal(migrated.quick.jobs.juju.remaining,10);
  assert.equal(migrated.quick.jobs.thithi.remaining,4);
  assert(migrated.quick.jobs.thithi.paused);
  assert(LocalGame.write(0,migrated));
  const saved=LocalGame.read(0);
  assert.equal(saved.version,LocalGame.version);
  assert.deepEqual(saved.quick,migrated.quick);
  assert.deepEqual(saved.farm.terrain,migrated.farm.terrain);
});

test('V2.3 equipment catalog charges once and delivers a Rice Mill on the very next morning',()=>{
  const {Economy,Farm,Lucky}=load();
  const economy=Economy.initial(1),farm=Farm.initial();
  farm.money=Economy.config.startingMoney;
  const config={riceMill:10000,chickenCoop:5000,chicken:1000,storageUpgrade:3000,oilPress:10000,riceGrinder:4500,noodlePress:6500};
  assert.deepEqual({...Economy.config.equipmentPrices},config);
  assert.equal(Economy.config.startingMoney,500);
  assert.equal(Economy.config.luckyBalance,1000);
  for(const id of Object.keys(config).filter(id=>id!=='riceMill')) {
    assert(!Economy.orderEquipment({economy,farm,day:1},id).ok);
  }
  assert(Economy.selectGoal(economy,'riceMill').ok);
  assert.equal(farm.money,500);
  assert.equal(Economy.savings(economy,farm.money).remaining,9500);
  for(const id of ['chickenCoop','chicken','storageUpgrade','riceGrinder','noodlePress']) {
    assert(Economy.selectGoal(economy,id).ok);
    assert(!Economy.orderEquipment({economy,farm,day:1},id).ok);
  }
  assert(!Economy.equipmentStock(economy).some(item=>item.id==='storageUpgrade'));
  assert(Economy.selectGoal(economy,'riceMill').ok);
  assert.equal(Object.keys(economy.equipment).length,0);
  farm.money=9999;
  assert.match(Economy.orderEquipment({economy,farm,day:1},'riceMill').message,/1 coins/);
  assert.equal(farm.money,9999);
  farm.money=10000;
  const lucky=Lucky.initial();
  assert(Lucky.scheduleRescue(lucky,1,farm.money));
  assert.equal(Economy.savings(economy,farm.money).fraction,1);
  const context={economy,farm,day:1};
  assert(Economy.orderEquipment(context,'riceMill').ok);
  assert(!Economy.orderEquipment(context,'riceMill').ok);
  assert.equal(farm.money,0);
  assert.equal(economy.history.length,1);
  assert.equal(economy.history[0].total,10000);
  assert.equal(economy.totals.expenses,10000);
  assert.equal(Economy.savings(economy,farm.money).remaining,0);
  assert.equal(economy.equipment.riceMill.dueDay,2);
  assert(!Economy.installed(economy,'riceMill'));
  Economy.advanceDay(economy,1);
  assert(!Economy.installed(economy,'riceMill'));
  Economy.advanceDay(economy,2);
  Economy.advanceDay(economy,2);
  assert(Economy.installed(economy,'riceMill'));
  assert.equal(economy.equipment.riceMill.installedDay,2);
  assert.match(Economy.takeDeliveryNotice(economy),/Rice Mill/);
  Economy.advanceDay(economy,3);
  assert.equal(Economy.takeDeliveryNotice(economy),null);
  assert(Lucky.worldMorning(lucky,2));
  assert.equal(farm.money,0);
  assert(Economy.selectGoal(economy,null).ok);
  assert.equal(Economy.savings(economy,farm.money),null);
});

test('equipment saves retain older paid prices and pending or installed ownership without charging again',()=>{
  const {Economy,Farm,Fishing,Kitchen,Lucky,LocalGame,WorldScenes}=load();
  const economy=Economy.initial(4),farm=Farm.initial();
  farm.money=6250;
  farm.seeds.tomato=4;
  economy.goal='riceMill';
  economy.equipment.riceMill={paid:1200,orderedDay:4,dueDay:5,installedDay:null,noticePending:false};
  economy.history.push({id:'riceMill',kind:'equipment',count:1,day:4,total:1200});
  const kitchen={stock:{basket:{},pantry:{},fridge:{}}};
  kitchen.stock.pantry.tomato=7;
  const lucky=Lucky.initial();
  Lucky.scheduleRescue(lucky,4,farm.money);
  const data={version:23,people:{juju:{x:6,y:8,energy:40},thithi:{x:8,y:5}},done:[],farm,economy,kitchen,lucky,
    fishing:Fishing.initial(),time:{minutes:3*1440+360,lastOvernight:4}};
  assert(LocalGame.importSlot(0,data));
  const saved=LocalGame.read(0);
  assert.equal(saved.farm.money,6250);
  assert.equal(saved.kitchen.stock.juju['seed-tomato'],4);
  assert.equal(saved.kitchen.stock.pantry.tomato,7);
  assert.equal(saved.people.juju.energy,40);
  assert.equal(saved.lucky.rescueMorning,5);
  assert.equal(Economy.savings(saved.economy,saved.farm.money).target,1200);
  assert(!Economy.orderEquipment({...saved,day:4},'riceMill').ok);
  const garden=WorldScenes.maps.garden;
  const shop=garden.objects.find(item=>item.kind==='merchant');
  const arrival=WorldScenes.arrival('garden','roadGate');
  assert(garden.findPath(arrival,garden.center(shop),null,shop));
  const mill=garden.center({target:WorldScenes.riceMill.id});
  WorldScenes.setEquipment(saved.economy);
  assert(garden.canStand(mill.x,mill.y));
  Economy.advanceDay(saved.economy,5);
  assert(!garden.canStand(mill.x,mill.y));
  const marker=garden.objects.find(item=>item.id==='installed-rice-mill');
  assert(garden.findPath(WorldScenes.arrival('garden','porch'),mill,null,marker));
  saved.time.minutes+=1440;
  saved.time.lastOvernight=5;
  assert(LocalGame.write(0,saved));
  const restored=LocalGame.read(0);
  assert.equal(restored.version,LocalGame.version);
  assert.equal(restored.farm.money,6250);
  assert.equal(restored.economy.equipment.riceMill.paid,1200);
  assert.equal(restored.economy.history[0].total,1200);
  assert(!Economy.orderEquipment({...restored,day:5},'riceMill').ok);
  assert.match(Economy.takeDeliveryNotice(restored.economy),/Rice Mill/);
  assert(LocalGame.write(0,restored));
  assert.equal(Economy.takeDeliveryNotice(LocalGame.read(0).economy),null);
});

test('farming strategy estimates use real crop, inventory and trade rules with configurable playtest cadences',()=>{
  const {CarryItems,Economy,Farm,FarmTerrain,Fishing,Kitchen}=load();
  const strategies=[
    {crops:{potato:3,carrot:3},cycleMinutes:4,net:168,firstThousand:12,riceMill:228},
    {crops:{potato:1,carrot:1,tomato:2,cucumber:1,chili:1},cycleMinutes:5,net:266,firstThousand:10,riceMill:180},
    {crops:{tomato:6},cycleMinutes:6,net:390,firstThousand:12,riceMill:150},
  ];
  const preserved={potato:[5,10,3,30],carrot:[5,12,3,35],tomato:[10,15,5,45],cucumber:[8,12,4,50],chili:[8,8,6,35]};
  for(const [id,values] of Object.entries(preserved)) {
    assert.deepEqual([Economy.buy[`seed-${id}`].price,Economy.sell[id].price,Farm.crops[id].yield,Farm.duration(id)],values);
  }
  for(const strategy of strategies) {
    const farm=Farm.initial(),economy=Economy.initial(1),kitchen=Kitchen.initial();
    Farm.convertTerrain(farm);
    farm.money=Economy.config.startingMoney;
    const field=Object.values(FarmTerrain.cells).filter(tile=>!tile.cover).slice(0,6);
    const crops=Object.entries(strategy.crops).flatMap(([id,n])=>Array(n).fill(id));
    const carriedItems=CarryItems.restore(null,new Set());
    const context={farm,fishing:Fishing.initial(),carriedItems};
    let firstThousand=null,minutes=0;
    for(let day=1;farm.money<Economy.config.equipmentPrices.riceMill;day++) {
      assert(day<80);
      Economy.advanceDay(economy,day);
      Farm.refillWater(farm);
      const ledger={economy,farm,kitchen,context,story:{},day,minutes:(day-1)*1440+720,phase:'afternoon'};
      const before=farm.money;
      for(const [id,count] of Object.entries(strategy.crops)) {
        assert(Economy.trade(ledger,{kind:'buy',id:`seed-${id}`,place:'juju',count}).ok);
      }
      for(const [i,tile] of field.entries()) {
        const crop=crops[i];
        const plot=Farm.plotAt(farm,tile.id);
        if(plot.soil==='untilled') assert(Farm.apply(farm,tile.id,'hoe',null,100,'juju').milestone);
        assert(Farm.apply(farm,tile.id,'seed',crop,100,'juju',0,Kitchen.seeds(kitchen,context)).milestone);
        assert(Farm.apply(farm,tile.id,'water',null,100,'thithi').milestone);
      }
      Farm.tick(farm,Math.max(...crops.map(Farm.duration)));
      for(const tile of field) {
        const crop=Farm.plotAt(farm,tile.id).crop;
        const caught=Farm.apply(farm,tile.id,'hands',crop,100,'thithi');
        assert(Kitchen.deposit(kitchen,context,'juju',crop,caught.yield));
        assert.equal(caught.yield,Farm.crops[crop].yield);
        assert(Economy.trade(ledger,{kind:'sell',id:crop,place:'juju',count:caught.yield}).ok);
      }
      assert.equal(farm.money-before,strategy.net);
      minutes+=strategy.cycleMinutes;
      if(firstThousand===null&&farm.money>=1000) firstThousand=minutes;
    }
    assert.equal(firstThousand,strategy.firstThousand);
    assert.equal(minutes,strategy.riceMill);
    assert(Economy.orderEquipment({farm,economy,day:economy.stockDay},'riceMill').ok);
  }
});

test('paddy only unlocks after delivery and rice milling preserves one batch on reload',()=>{
  const {Farm,Economy,Kitchen,Fishing,Production,LocalGame}=load();
  const farm=Farm.initial();
  const economy=Economy.initial(1);
  const kitchen=Kitchen.initial();
  const context={farm,fishing:Fishing.initial()};
  const production=Production.initial();
  const state={farm,economy,kitchen,context,production};
  const buy=()=>Economy.offers(economy,kitchen,context,false,'buy').some(item=>item.id==='seed-paddy');
  farm.money=15000;
  assert(!buy());
  assert(Economy.orderEquipment({...state,day:1},'riceMill').ok);
  assert(!buy());
  assert(!Production.start(production,'riceMill','mill',state).ok);
  Economy.advanceDay(economy,2);
  assert(buy());
  assert(Kitchen.deposit(kitchen,context,'pantry','paddy',1));
  assert(Kitchen.deposit(kitchen,context,'pantry','paddy',2));
  assert(Production.start(production,'riceMill','mill',state).ok);
  assert(!Production.start(production,'riceMill','mill',state).ok);
  assert.equal(Kitchen.amount(kitchen,context,'pantry','paddy'),0);
  assert.equal(Kitchen.amount(kitchen,context,'juju','paddy'),0);
  assert(!Production.tick(production,15));
  const saved=LocalGame.decode({version:LocalGame.version,farm,economy,kitchen,production,time:{minutes:1800,lastOvernight:2}});
  assert.equal(saved.production.jobs.riceMill.remaining,25);
  assert(Production.tick(saved.production,25));
  const stock={farm:saved.farm,fishing:saved.fishing};
  assert(Kitchen.deposit(saved.kitchen,stock,'pantry','tomato',92));
  assert(!Production.collect(saved.production,'riceMill',{kitchen:saved.kitchen,context:stock}).ok);
  assert(Kitchen.withdraw(saved.kitchen,stock,'pantry','tomato',3));
  assert(Production.collect(saved.production,'riceMill',{kitchen:saved.kitchen,context:stock}).ok);
  assert.equal(Kitchen.amount(saved.kitchen,stock,'pantry','rice'),5);
  assert.equal(Kitchen.amount(saved.kitchen,stock,'pantry','broken-rice'),1);
  assert(!Production.collect(saved.production,'riceMill',{kitchen:saved.kitchen,context:stock}).ok);
});

test('coop prerequisites, delivery and flock capacity protect one paid serving per egg',()=>{
  const {Farm,Economy,Kitchen,Fishing,Production}=load();
  const farm=Farm.initial(),economy=Economy.initial(1),kitchen=Kitchen.initial();
  farm.money=50000;
  const state={farm,economy,kitchen,context:{farm,fishing:Fishing.initial()},day:1};
  const order=id=>Economy.orderEquipment(state,id).ok;
  assert(!order('chickenCoop'));
  assert(order('riceMill'));
  assert(!order('chickenCoop'));
  Economy.advanceDay(economy,++state.day);
  assert(order('chickenCoop'));
  assert(!order('chicken'));
  Economy.advanceDay(economy,++state.day);
  assert.equal(Economy.hens(economy).length,0);
  for(let i=0;i<Economy.coopCapacity();i++) assert(order('chicken'));
  assert(!order('chicken'));
  const production=Production.initial();
  assert(Kitchen.deposit(kitchen,state.context,'pantry','broken-rice',2));
  assert(!Production.start(production,'hen-1','eggs',state).ok);
  Economy.advanceDay(economy,++state.day);
  assert.equal(Economy.hens(economy).length,Economy.coopCapacity());
  assert(Production.start(production,'hen-1','eggs',state).ok);
  assert(!Production.start(production,'hen-1','eggs',state).ok);
  assert.equal(Kitchen.amount(kitchen,state.context,'pantry','broken-rice'),0);
  assert(!Production.tick(production,59));
  const saved=Production.restore(production);
  assert(Production.tick(saved,1));
  assert(Production.collect(saved,'hen-1',state).ok);
  assert.equal(Kitchen.amount(kitchen,state.context,'pantry','egg'),1);
});

test('Bean and Oil Machine recipes validate ingredients and collect both press products together',()=>{
  const {Farm,Economy,Kitchen,Fishing,Production}=load();
  const farm=Farm.initial(),economy=Economy.initial(1),kitchen=Kitchen.initial();
  const state={farm,economy,kitchen,context:{farm,fishing:Fishing.initial()},day:1};
  const production=Production.initial();
  farm.money=10000;
  assert(Economy.orderEquipment(state,'oilPress').ok);
  Economy.advanceDay(economy,2);
  const deposit=(id,n)=>Kitchen.deposit(kitchen,state.context,'pantry',id,n);
  assert(deposit('peanut',2));
  assert(!Production.start(production,'oilPress','pressPeanuts',state).ok);
  assert.equal(Kitchen.amount(kitchen,state.context,'pantry','peanut'),2);
  assert(deposit('peanut',1));
  assert(Production.start(production,'oilPress','pressPeanuts',state).ok);
  assert(Production.tick(production,45));
  assert(Production.collect(production,'oilPress',state).ok);
  assert.equal(Kitchen.amount(kitchen,state.context,'pantry','peanut-oil'),1);
  assert.equal(Kitchen.amount(kitchen,state.context,'pantry','peanut-cake'),1);
  assert.deepEqual(Array.from(Production.recipesFor('oilPress'),([id])=>id),['grindChickpeas','pressPeanuts','pressSesame']);
});

test('grinder and noodle press are paid upgrades and use shared rice stocks',()=>{
  const {Farm,Economy,Kitchen,Fishing,Production}=load();
  const farm=Farm.initial(),economy=Economy.initial(1),kitchen=Kitchen.initial(),production=Production.initial();
  farm.money=80000;
  const state={farm,economy,kitchen,context:{farm,fishing:Fishing.initial(),connected:true},day:1};
  assert(Economy.orderEquipment(state,'riceMill').ok);
  Economy.advanceDay(economy,++state.day);
  assert(!Production.start(production,'riceGrinder','riceFlour',state).ok);
  assert(Economy.orderEquipment(state,'riceGrinder').ok);
  assert(!Economy.orderEquipment(state,'noodlePress').ok);
  Economy.advanceDay(economy,++state.day);
  assert(Economy.orderEquipment(state,'noodlePress').ok);
  assert(Production.start(production,'riceGrinder','riceFlour',state).ok);
  assert(Production.tick(production,30));
  assert(Production.collect(production,'riceGrinder',state).ok);
  assert(!Production.start(production,'noodlePress','riceNoodles',state).ok);
  Economy.advanceDay(economy,++state.day);
  assert(Production.start(production,'noodlePress','riceNoodles',state).ok);
  assert(Production.tick(production,30));
  assert(Production.collect(production,'noodlePress',state).ok);
  assert.equal(Kitchen.amount(kitchen,state.context,'pantry','rice-noodles'),2);
});

test('Myanmar recipes preserve shared fish specimens, ingredient reservations and cooked rice',()=>{
  const {Farm,Kitchen,Fishing,Production}=load();
  const farm=Farm.initial(),fishing=Fishing.initial(),kitchen=Kitchen.initial();
  const context={farm,fishing,connected:true};
  assert.equal(Object.keys(Production.meals).length,13);
  assert(Kitchen.deposit(kitchen,context,'juju','rice-noodles',2));
  assert(Kitchen.deposit(kitchen,context,'pantry','chickpea-flour',1));
  Fishing.addLegacy(fishing,'common','juju',1);
  const fish=Fishing.at(fishing,'juju')[0];
  assert(Kitchen.canCook(kitchen,context,'mohinga'));
  assert(Kitchen.start(kitchen,context,'mohinga','juju','lunch',fish.id));
  assert.equal(Kitchen.amount(kitchen,context,'juju','rice-noodles'),1);
  assert.equal(fish.place,'cooking');
  assert(Kitchen.cancel(kitchen,context,'juju'));
  assert.equal(fish.place,'juju');
  assert(Kitchen.start(kitchen,context,'mohinga','juju','lunch',fish.id));
  assert(Kitchen.progress(kitchen.job,60));
  assert.equal(Kitchen.finish(kitchen,context).recipe,'mohinga');
  assert.equal(fish.place,'consumed');
  kitchen.ready=null;
  assert(!Kitchen.start(kitchen,context,'steamed','juju','dinner'));
  assert(Kitchen.fillCookingWater(kitchen,context));
  assert(Kitchen.start(kitchen,context,'steamed','juju','dinner'));
  assert.equal(Kitchen.amount(kitchen,context,'pantry','water'),0);
  assert(Kitchen.progress(kitchen.job,30));
  assert(Kitchen.finish(kitchen,context));
  assert(Kitchen.storeCookedRice(kitchen,context));
  assert(Kitchen.deposit(kitchen,context,'fridge','egg',1));
  assert(Kitchen.deposit(kitchen,context,'pantry','sesame-oil',1));
  assert(Kitchen.start(kitchen,context,'friedRice','juju','dinner'));
  assert(Kitchen.progress(kitchen.job,25));
  assert(Kitchen.finish(kitchen,context));
  assert.equal(Kitchen.amount(kitchen,context,'fridge','cooked-rice'),1);
  assert.equal(Kitchen.amount(kitchen,context,'pantry','sesame-oil'),0);
});

test('a purchased paddy seed uses the normal till, plant, water and physical harvest path',()=>{
  const {Farm,FarmTerrain,Economy,Kitchen,Fishing,CarryItems,WorldScenes}=load();
  const farm=Farm.initial(),economy=Economy.initial(2),kitchen=Kitchen.initial(),items=CarryItems.restore(null,new Set());
  Farm.convertTerrain(farm);
  farm.money=500;
  for(const id of Object.keys(WorldScenes.stations)) economy.equipment[id]={orderedDay:1,dueDay:2,installedDay:2};
  WorldScenes.setEquipment(economy);
  const garden=WorldScenes.maps.garden;
  const entrance=WorldScenes.arrival('garden','porch');
  for(const item of garden.objects.filter(item=>item.kind==='production')) {
    assert(garden.findPath(entrance,garden.center(item),null,item),item.id);
  }
  const context={farm,fishing:Fishing.initial(),carriedItems:items};
  assert(Economy.trade({economy,farm,kitchen,context,day:2,phase:'afternoon',story:{}},
    {kind:'buy',id:'seed-paddy',place:'juju',count:1}).ok);
  const cell=Object.values(FarmTerrain.cells).find(item=>!item.cover).id;
  assert(Farm.apply(farm,cell,'hoe',null,100,'thithi').milestone);
  assert(Farm.apply(farm,cell,'seed','paddy',100,'thithi',0,Kitchen.seeds(kitchen,context)).milestone);
  assert(Farm.apply(farm,cell,'water',null,100,'thithi').milestone);
  Farm.tick(farm,59);
  assert.notEqual(Farm.stage(Farm.plotAt(farm,cell)),'harvestable');
  Farm.tick(farm,1);
  const result=harvestToHands(CarryItems,Farm,items,farm,cell,{id:'thithi',energy:100});
  assert.equal(result.yield,6);
  assert.equal(CarryItems.held(items,'thithi')[0].crops.paddy,6);
  assert.equal(Farm.plotAt(farm,cell).crop,null);
});

test('upgrade ledger charges once, enforces prerequisites, sequential levels and two active jobs',()=>{
  const {Farm,Fishing,Economy,Upgrades,LocalGame}=load();
  const farm=Farm.initial(),economy=Economy.initial(1),fishing=Fishing.initial(),upgrades=Upgrades.initial();
  const state={farm,economy,fishing,upgrades,day:1};
  const start=(id,level=1)=>Upgrades.start(upgrades,id,level,state);
  farm.money=500;
  assert(!start('watering').ok);
  farm.money=20000;
  assert(!start('riceMill-speed').ok);
  assert(!start('rod').ok);
  assert(start('watering').ok);
  assert(start('juju-energy').ok);
  assert(!start('watering').ok);
  assert(!start('thithi-energy').ok);
  assert(!start('hoe',2).ok);
  assert.equal(farm.money,17200);
  assert.equal(economy.totals.expenses,2800);
  assert.equal(Upgrades.value(upgrades,'watering'),10);
  assert(!Upgrades.elapse(upgrades,10));
  const restored=LocalGame.decode({version:LocalGame.version,farm,economy,fishing,upgrades,time:{minutes:360,lastOvernight:1}});
  assert.equal(restored.upgrades.jobs.watering.remaining,10);
  assert.equal(restored.economy.history[0].kind,'upgrade');
  assert(Upgrades.elapse(restored.upgrades,10));
  assert.deepEqual([...Upgrades.complete(restored.upgrades)],['juju-energy','watering']);
  assert.equal(Upgrades.value(restored.upgrades,'watering'),20);
  assert.equal(restored.farm.money,17200);
  assert.equal(Upgrades.complete(restored.upgrades).length,0);
  assert(!Upgrades.start(restored.upgrades,'watering',1,{...restored,day:1}).ok);
  assert(Upgrades.start(restored.upgrades,'watering',2,{...restored,day:1}).ok);
  assert.equal(restored.upgrades.jobs.watering.remaining,40);
});

test('character, tool and storage stats apply independently and keep previously started timers',()=>{
  const {Upgrades,CharacterEnergy,Farm,FarmTerrain,Kitchen,Fishing,QuickHousekeeping}=load();
  const upgrades=Upgrades.initial();
  const juju={...Upgrades.character(upgrades,'juju'),energy:40};
  const thihan={...Upgrades.character(upgrades,'thithi'),energy:100};
  juju.rest=CharacterEnergy.startRest({},juju.energy,juju);
  upgrades.levels={'juju-energy':3,'juju-recovery':2,'thithi-farming':2,watering:2,storage:2,'juju-housekeeping':2,'juju-cooking':2};
  Object.assign(juju,Upgrades.character(upgrades,'juju'));
  Object.assign(thihan,Upgrades.character(upgrades,'thithi'));
  assert.equal(juju.maxEnergy,150);
  assert.equal(thihan.maxEnergy,100);
  assert.equal(juju.rest.remaining,30);
  assert(CharacterEnergy.tickRest(juju,30));
  assert.equal(juju.energy,100);
  juju.rest=CharacterEnergy.startRest({},juju.energy,juju);
  assert.equal(juju.rest.remaining,25);
  assert(CharacterEnergy.tickRest(juju,25));
  assert.equal(juju.energy,150);
  const farm=Farm.initial();
  farm.waterCapacity=Upgrades.value(upgrades,'watering');
  assert.equal(Farm.waterStatus(farm).remaining,10);
  assert(Farm.refillWater(farm));
  assert.equal(Farm.waterStatus(farm).remaining,20);
  Farm.convertTerrain(farm);
  const cell=Object.values(FarmTerrain.cells).find(item=>!item.cover).id;
  assert.equal(Farm.apply(farm,cell,'hoe',null,100,'thithi',thihan.farmingReduction).cost,4.5);
  const kitchen=Kitchen.initial(),context={farm,fishing:Fishing.initial(),upgrades,connected:true};
  assert.equal(Kitchen.produceLimit(context,'pantry'),150);
  assert.equal(Kitchen.produceLimit(context,'fridge'),150);
  assert.equal(Kitchen.produceLimit(context,'juju'),30);
  assert(Kitchen.fillCookingWater(kitchen,context));
  assert(Kitchen.start(kitchen,context,'steamed','juju','lunch'));
  assert.equal(Kitchen.jobDuration(kitchen.job),27);
  const job=QuickHousekeeping.assign(QuickHousekeeping.initial(1),'juju','dishes',{reduction:juju.houseReduction});
  assert.equal(job.total,12.75);
  assert.equal(Upgrades.duration(4,Upgrades.reduction(upgrades,'hoe')),4);
  upgrades.levels.hoe=4;
  assert.equal(Upgrades.duration(4,Upgrades.reduction(upgrades,'hoe')),2);
});

test('V2.4 fishing thresholds are independent of previous misses and frozen per cast',()=>{
  const {Fishing,Upgrades}=load();
  const fishing=Fishing.initial();
  fishing.rod=true;
  for(const [level,chance] of [[1,.6],[2,.7],[3,.8],[4,.9]]) {
    const upgrades={levels:{rod:level}};
    for(const roll of [chance,.99]) {
      assert(Fishing.start(fishing,'thithi',()=>0,Upgrades.reduction(upgrades,'rod')));
      assert.equal(Fishing.tick(fishing,2,()=>roll),'empty');
    }
    assert(Fishing.start(fishing,'thithi',()=>0,Upgrades.reduction(upgrades,'rod')));
    const saved=Fishing.restore(fishing);
    assert.equal(saved.attempt.chance,chance);
    assert.equal(Fishing.tick(saved,2,()=>chance-.01),'bite');
    fishing.attempt=null;
  }
});

test('machine slots keep separate inputs, frozen timers and outputs across reload',()=>{
  const {Farm,Economy,Upgrades,Production,Kitchen,Fishing,LocalGame}=load();
  const farm=Farm.initial(),economy=Economy.initial(2),kitchen=Kitchen.initial(),production=Production.initial();
  const upgrades=Upgrades.initial(),fishing=Fishing.initial();
  const context={farm,fishing,upgrades,connected:true};
  const state={farm,economy,kitchen,production,upgrades,fishing,context,day:2};
  for(const id of ['riceMill','chickenCoop','oilPress']) economy.equipment[id]={orderedDay:1,dueDay:2,installedDay:2,paid:5000};
  assert(Kitchen.deposit(kitchen,context,'pantry','paddy',6));
  assert(Production.start(production,'riceMill','mill',state).ok);
  upgrades.levels['riceMill-slots']=2;
  upgrades.levels['riceMill-speed']=2;
  assert(Production.start(production,'riceMill','mill',state).ok);
  assert(!Production.start(production,'riceMill','mill',state).ok);
  assert.equal(Production.atStation(production,'riceMill').length,2);
  assert.equal(production.jobs.riceMill.total,40);
  assert.equal(production.jobs['riceMill:2'].total,25);
  assert.equal(Kitchen.amount(kitchen,context,'pantry','paddy'),0);
  assert(Production.tick(production,25));
  const saved=LocalGame.decode({version:LocalGame.version,...state,time:{lastOvernight:2,minutes:1800}});
  const stock={farm:saved.farm,fishing:saved.fishing,upgrades:saved.upgrades};
  const collect=key=>Production.collect(saved.production,key,{kitchen:saved.kitchen,context:stock}).ok;
  assert.equal(saved.production.jobs.riceMill.remaining,15);
  assert(!collect('riceMill'));
  assert(collect('riceMill:2'));
  assert(!collect('riceMill:2'));
  assert(Production.tick(saved.production,15));
  assert(collect('riceMill'));
  assert.equal(Kitchen.amount(saved.kitchen,stock,'pantry','rice'),7);
  assert.equal(Kitchen.amount(saved.kitchen,stock,'pantry','broken-rice'),2);
  assert.equal(Upgrades.machineSeconds({levels:{'oilPress-speed':4}},Production.machines.pressPeanuts),22.5);
});

test('coop upgrades preserve legacy birds and improve later egg batches without granting chickens',()=>{
  const {Farm,Economy,Upgrades,Production,Kitchen,Fishing}=load();
  const farm=Farm.initial(),economy=Economy.initial(2),kitchen=Kitchen.initial(),production=Production.initial();
  const upgrades=Upgrades.initial(),context={farm,fishing:Fishing.initial(),upgrades};
  const state={farm,economy,kitchen,context,upgrades,day:2};
  economy.equipment.chickenCoop={orderedDay:1,dueDay:2,installedDay:2,paid:5000};
  economy.flock=Array.from({length:4},(_,index)=>({id:`hen-${index+1}`,orderedDay:1,dueDay:2,installedDay:2,paid:1000}));
  economy.henSerial=4;
  farm.money=8000;
  assert.equal(Economy.hens(Economy.restore(economy,2)).length,4);
  assert(!Economy.orderEquipment(state,'chicken').ok);
  assert(Kitchen.deposit(kitchen,context,'pantry','broken-rice',4));
  assert(Production.start(production,'hen-1','eggs',state).ok);
  upgrades.levels['coop-size']=2;
  upgrades.levels['egg-speed']=3;
  assert.equal(Economy.hens(economy).length,4);
  assert.equal(Economy.coopCapacity(upgrades),6);
  assert(Economy.orderEquipment(state,'chicken').ok);
  assert(Production.start(production,'hen-2','eggs',state).ok);
  assert.equal(production.jobs['hen-1'].total,60);
  assert.equal(production.jobs['hen-2'].total,40);
  assert.equal(Kitchen.amount(kitchen,context,'pantry','broken-rice'),0);
});

test('three kitchen slots reserve individual fish and shared stock, restore jobs and serve outputs once',()=>{
  const {Farm,Kitchen,Fishing,Upgrades,LocalGame,DailyRoutine,Plates}=load();
  const farm=Farm.initial(),kitchen=Kitchen.initial(),fishing=Fishing.initial(),upgrades=Upgrades.initial();
  const context={farm,fishing,upgrades,connected:true};
  assert(Kitchen.deposit(kitchen,context,'pantry','oil',2));
  assert(Fishing.addLegacy(fishing,'common','juju',2));
  const [first,second]=Fishing.at(fishing,'juju');
  assert(Kitchen.fillCookingWater(kitchen,context));
  assert(Kitchen.start(kitchen,context,'friedFish','juju','lunch',first.id));
  assert(!Kitchen.start(kitchen,context,'steamed','juju','dinner'));
  upgrades.levels['kitchen-slots']=3;
  upgrades.levels['juju-cooking']=2;
  assert(!Kitchen.start(kitchen,context,'friedFish','juju','dinner',first.id));
  assert(Kitchen.start(kitchen,context,'friedFish','juju','dinner',second.id));
  assert(Kitchen.start(kitchen,context,'steamed','juju','dinner'));
  const [a,b,c]=Kitchen.jobs(kitchen);
  assert.equal(Kitchen.amount(kitchen,context,'pantry','oil'),0);
  assert.equal(Kitchen.produceUsed(kitchen,context,'juju'),2);
  assert.equal(a.duration,20);
  assert.equal(b.duration,18);
  assert(!Kitchen.start(kitchen,context,'steamed','juju','dinner'));
  assert(Kitchen.cancel(kitchen,context,'juju',b.id));
  assert.equal(second.place,'juju');
  assert.equal(Kitchen.amount(kitchen,context,'pantry','oil'),1);
  assert(Kitchen.progress(c,c.duration));
  assert.equal(Kitchen.finish(kitchen,context,c.id).recipe,'steamed');
  assert(Kitchen.progress(a,10)===false);
  const saved=LocalGame.decode({version:LocalGame.version,farm,kitchen,fishing,upgrades,time:{lastOvernight:1,minutes:720}});
  const stock={farm:saved.farm,fishing:saved.fishing,upgrades:saved.upgrades,connected:true};
  assert.equal(saved.kitchen.job.id,a.id);
  assert.equal(saved.kitchen.job.progress,10);
  assert.equal(saved.kitchen.ready.recipe,'steamed');
  assert(Kitchen.progress(saved.kitchen.job,10));
  assert.equal(Kitchen.finish(saved.kitchen,stock,a.id).recipe,'friedFish');
  assert(!Kitchen.finish(saved.kitchen,stock,a.id));
  assert.equal(Fishing.find(saved.fishing,first.id).place,'consumed');
  assert.equal(Fishing.find(saved.fishing,second.id).place,'juju');
  assert.equal(Kitchen.amount(saved.kitchen,stock,'pantry','oil'),1);
  const ready=Kitchen.restore(saved.kitchen);
  assert.equal(Kitchen.readyBatches(ready).length,2);
  const leftovers=Kitchen.restore(saved.kitchen);
  const otherBatch=Kitchen.readyBatches(leftovers)[1];
  assert(Kitchen.storeMeal(leftovers,stock,otherBatch.id));
  assert(!Kitchen.storeMeal(leftovers,stock,otherBatch.id));
  assert.equal(leftovers.stock.pantry['meal-friedFish'],2);
  assert.equal(leftovers.ready.recipe,'steamed');
  assert(Kitchen.storeCookedRice(ready,stock));
  const routine=DailyRoutine.initial(1),plates=Plates.initial();
  assert(Kitchen.collect(ready,'juju'));
  assert(Kitchen.serve(ready,routine,plates,'lunch','juju'));
  assert.equal(routine.meals.lunch.portions,2);
  assert(!Kitchen.serve(ready,routine,plates,'lunch','juju'));
  assert.equal(Kitchen.readyBatches(ready).length,0);
});

test('V2.3 saves retain paid deliveries, wallet and ongoing work under default V2.4 levels',()=>{
  const {LocalGame,Upgrades,Kitchen}=load({
    version:26,farm:{money:7132,water:4},time:{lastOvernight:4,minutes:5040,phase:'afternoon'},
    economy:{equipment:{riceMill:{orderedDay:1,dueDay:2,installedDay:2,paid:5000},
      oilPress:{orderedDay:4,dueDay:5,installedDay:null,paid:10000}}},
    production:{jobs:{riceMill:{id:'mill',remaining:4,total:30,outputs:{rice:2,'broken-rice':1}}}},
    kitchen:{stock:{pantry:{rice:3},fridge:{},basket:{}},job:{recipe:'steamed',progress:6,worker:'juju',
      reserved:[{id:'rice',place:'pantry',count:1}]}},
  });
  const data=LocalGame.read(0);
  assert.equal(data.farm.money,7132);
  assert.equal(data.farm.water,4);
  assert.equal(data.economy.equipment.riceMill.paid,5000);
  assert.equal(data.economy.equipment.oilPress.dueDay,5);
  assert.equal(data.economy.equipment.oilPress.installedDay,null);
  assert.equal(data.production.jobs.riceMill.remaining,4);
  assert.equal(Upgrades.level(data.upgrades,'storage'),1);
  assert.equal(Upgrades.level(data.upgrades,'riceMill-speed'),1);
  assert.equal(Kitchen.jobs(data.kitchen).length,1);
  assert.equal(data.kitchen.job.progress,6);
  assert.equal(Kitchen.jobDuration(data.kitchen.job),15);
  assert(LocalGame.write(0,data));
  const after=LocalGame.read(0);
  assert.equal(after.version,LocalGame.version);
  assert.equal(after.farm.money,7132);
  assert.equal(after.kitchen.job.id,data.kitchen.job.id);
  assert.equal(after.economy.equipment.riceMill.paid,5000);
});

test('redesigned farm keeps the major entrances reachable and moves village houses across the gate',()=>{
  const {Farm,WorldScenes,Economy}=load();
  const farm=Farm.initial(),economy=Economy.initial(1);
  Farm.convertTerrain(farm);
  Farm.setField(farm);
  WorldScenes.setFarmLayout({});
  const {garden,road}=WorldScenes.maps;
  assert(!garden.furniture.some(item=>item.type==='village-house'));
  assert(road.furniture.some(item=>item.id==='orchard-homestead'));
  assert(road.furniture.some(item=>item.id==='distant-homestead'));
  assert.equal(WorldScenes.portals.garden.find(item=>item.to==='road').label,'Road to Village');
  const nav=WorldScenes.farmNavigation({},economy,farm.terrain);
  const start=WorldScenes.arrival('garden','porch');
  for(const item of garden.objects.filter(item=>['portal','pond','merchant','storage','supplies','repair','clothesline'].includes(item.kind))) {
    assert(nav.findPath(start,nav.center(item),null,item),item.id);
  }
  const doghouse=WorldScenes.doghouseFoot(WorldScenes.movable.doghouse);
  assert(nav.canStand(doghouse.x,doghouse.y));
  assert(nav.findPath(start,doghouse,null));
});

test('farm placement validates its full footprint, protected paths, ownership, ground objects and saved positions',()=>{
  const {Farm,WorldScenes,FarmLayout,Economy,LocalGame,FarmTerrain,PlantResources}=load();
  const farm=Farm.initial(),economy=Economy.initial(2);
  Farm.convertTerrain(farm);
  Farm.setField(farm);
  const {movable,originalPositions}=WorldScenes;
  const model={farm,economy,positions:{}};
  assert.match(FarmLayout.validate('cottage',{x:10,y:24},model),/fixed/);
  assert.match(FarmLayout.validate('rice-mill',{x:39,y:17},model),/fixed/);
  assert.match(FarmLayout.validate('doghouse',{x:45,y:24},model),/boundary/);
  assert.match(FarmLayout.validate('doghouse',{x:13.5,y:24},model),/path or entrance/);
  assert.match(FarmLayout.validate('doghouse',{x:1,y:3},model),/Not enough space/);
  assert.match(FarmLayout.validate('doghouse',{x:10,y:24},{...model,people:[{x:10.5,y:24.5}]}),/character/);
  assert.match(FarmLayout.validate('doghouse',{x:10,y:24},{...model,loose:[{x:10.5,y:24.5}]}),/item on the ground/);
  assert.match(FarmLayout.validate('doghouse',{x:10,y:24},{...model,busy:true}),/current interaction/);
  assert.equal(FarmLayout.validate('doghouse',{x:10,y:24},model),'');
  assert.equal(FarmLayout.validate('shady-tree',{x:9,y:23},model),'');
  const plantResources=PlantResources.restore(null,WorldScenes.plants,2);
  plantResources.entries['shady-tree'].phase='harvested';
  plantResources.entries['shady-tree'].lastHarvestDay=2;
  const save=LocalGame.decode({version:LocalGame.version,farm,economy,plantResources,time:{lastOvernight:2,minutes:2160},
    farmLayout:{positions:{doghouse:{x:10,y:24},'shady-tree':{x:9,y:23},'left-pot':{x:14,y:24}}}});
  assert.equal(save.farmLayout.positions.doghouse.x,10);
  assert.equal(save.farmLayout.positions['shady-tree'].y,23);
  assert.equal(save.farmLayout.positions['left-pot'],undefined);
  assert.equal(save.plantResources.entries['shady-tree'].phase,'harvested');
  assert.equal(movable.doghouse.x,originalPositions.doghouse.x);
  const site=WorldScenes.resourceSites.garden['shady-tree'];
  const oldSpot={x:site.fallen.x,y:site.fallen.y};
  WorldScenes.setFarmLayout(save.farmLayout.positions);
  assert.equal(movable.doghouse.x,10);
  assert.notEqual(site.fallen.x,oldSpot.x);
  assert(!WorldScenes.maps.garden.canStand(10.9,24.8));
  assert(WorldScenes.maps.garden.canStand(originalPositions.doghouse.x+.65,originalPositions.doghouse.y+.7));
  const soil=Object.values(FarmTerrain.cells).find(cell=>!cell.cover&&
    !FarmLayout.validate('left-pot',{x:cell.x+.4,y:cell.y+.4},{...model,routes:false}));
  assert(soil);
  farm.terrain[soil.id]={cleared:true,plot:{soil:'tilled',crop:'tomato',growth:17,moisture:1}};
  assert.match(FarmLayout.validate('left-pot',{x:soil.x+.4,y:soil.y+.4},model),/cultivated soil/);
  assert(FarmLayout.coversCell(soil,{'left-pot':{x:soil.x+.4,y:soil.y+.4}},economy));
});

test('paid equipment waits for placement and keeps its identity, batch and upgrades after relocation',()=>{
  const {Farm,WorldScenes,FarmLayout,Economy,Upgrades,Production,Kitchen,Fishing,LocalGame}=load();
  const farm=Farm.initial(),economy=Economy.initial(1),upgrades=Upgrades.initial(),production=Production.initial();
  const kitchen=Kitchen.initial(),fishing=Fishing.initial();
  Farm.convertTerrain(farm);
  farm.money=15000;
  assert(Economy.orderEquipment({farm,economy,day:1},'riceMill').ok);
  Economy.advanceDay(economy,2,true);
  assert(Economy.placementPending(economy,'riceMill'));
  assert(!Economy.installed(economy,'riceMill'));
  assert.match(Economy.takeDeliveryNotice(economy),/Edit Farm/);
  assert.equal(Economy.takeDeliveryNotice(economy),null);
  const pending=LocalGame.decode({version:LocalGame.version,farm,economy,time:{lastOvernight:2,minutes:1800}});
  assert(Economy.placementPending(pending.economy,'riceMill'));
  assert.equal(pending.farm.money,5000);
  const model={farm,economy,install:true};
  assert.match(FarmLayout.validate('rice-mill',{x:7,y:15},model),/path or entrance/);
  const station=WorldScenes.stations.riceMill;
  assert.equal(FarmLayout.validate(station.id,station,model),'');
  assert(Economy.installEquipment(economy,'riceMill',2));
  assert(!Economy.installEquipment(economy,'riceMill',2));
  assert.equal(farm.money,5000);
  assert.equal(economy.history.length,1);
  upgrades.levels['riceMill-speed']=2;
  const context={farm,fishing,upgrades,connected:true};
  assert(Kitchen.deposit(kitchen,context,'pantry','paddy',3));
  assert(Production.start(production,'riceMill','mill',{economy,kitchen,context,upgrades}).ok);
  Production.tick(production,8);
  const positions={'rice-mill':{x:26.5,y:24}};
  assert.equal(FarmLayout.validate('rice-mill',positions['rice-mill'],{farm,economy,positions}),'');
  const restored=LocalGame.decode({version:LocalGame.version,economy,farm,upgrades,production,kitchen,fishing,farmLayout:{positions},
    time:{lastOvernight:2,minutes:1800}});
  assert.equal(restored.farmLayout.positions['rice-mill'].x,26.5);
  assert.equal(restored.production.jobs.riceMill.remaining,17);
  assert.equal(restored.upgrades.levels['riceMill-speed'],2);
  assert.equal(restored.economy.equipment.riceMill.paid,10000);
});

test('loading a different farm layout keeps the saved coordinates and identities of ground items',()=>{
  const {Farm,LocalGame,WorldScenes}=load();
  const farm=Farm.initial();
  Farm.convertTerrain(farm);
  WorldScenes.setFarmLayout({doghouse:{x:10,y:24}});
  const x=10.75,y=24.75;
  assert(!WorldScenes.maps.garden.canStand(x,y));
  const drop={zone:'garden',x,y};
  const saved=LocalGame.decode({version:LocalGame.version,time:{lastOvernight:1,minutes:360},farm,
    carriedItems:{basketGround:drop,entries:[{...drop,id:'item-1',kind:'goods',stockId:'tomato',count:2,place:'floor'}]},
    fishing:{items:[{...drop,id:'fish-1',species:'tilapia',weight:50,place:'floor'}]},
  });
  assert.equal(Object.hasOwn(saved.carriedItems,'basketGround'),false);
  assert.equal(saved.carriedItems.entries[0].x,x);
  assert.equal(saved.carriedItems.entries[0].count,2);
  assert.equal(saved.fishing.items[0].id,'fish-1');
  assert.equal(saved.fishing.items[0].x,x);
});

test('expanded Village Road connects all twelve homes and three village landmarks to the farm gate',()=>{
  const {WorldScenes,MerchantNPC}=load();
  const {road,garden}=WorldScenes.maps;
  assert(road.width*road.depth>132*30);
  assert.equal(WorldScenes.villageHomes.length,12);
  assert.equal(WorldScenes.villageStops.length,3);
  assert.equal(new Set(WorldScenes.villageHomes.map(home=>home.id)).size,12);
  const entrance=WorldScenes.arrival('road','farmGate');
  assert(entrance&&road.canStand(entrance.x,entrance.y));
  for(const home of WorldScenes.villageHomes) {
    const door=WorldScenes.villageDoor(home);
    const path=road.findPath(entrance,door,null,door);
    assert(path,home.id);
    assert(road.canInteract(path.at(-1)??entrance,door),home.id);
  }
  const stops=road.objects.filter(item=>['village-stop','road-note'].includes(item.kind));
  for(const item of stops) {
    const finish=road.findPath(entrance,road.center(item),null,item);
    assert(finish,item.id);
    assert(road.canInteract(finish.at(-1)??entrance,item),item.id);
  }
  assert(!garden.furniture.some(item=>item.type==='village-house'));
  assert(!road.objects.some(item=>item.kind==='merchant'));
  assert.equal(MerchantNPC.visit(2,2160,'afternoon').zone,'garden');
});

test('the approved village animal roster stays in bounded habitats without blocking travel',()=>{
  const {WorldScenes,VillageLayout,VillageLife,WorldTargets}=load();
  const {animals,maps:{road}}=WorldScenes;
  const home=WorldScenes.arrival('road','farmGate');
  const water=(x,y)=>VillageLayout.waters.some(body=>VillageLayout.contains(body,x,y));
  assert.equal(animals.length,27);
  assert.equal(new Set(animals.map(site=>site.sprite)).size,20);
  assert.equal(new Set(animals.map(site=>site.id)).size,27);
  for(const {id,artItem,at,medium,target,poses} of animals) {
    assert.equal(artItem.blocks(),false,id);
    assert.deepEqual(Object.keys(poses),['idle'],id);
    assert.equal(poses.idle.frames.length,1,id);
    assert.equal(poses.idle.frames[0],artItem.asset,id);
    assert.equal(water(...at),medium==='water',id);
    if(medium==='ground'||medium==='daylight') {
      const {x,y}=VillageLayout.point(at);
      assert(road.canStand(x,y),id);
      assert(!road.objects.filter(item=>item!==target&&['portal','resident','pond'].includes(item.kind)).some(item=>road.distance({x,y},item)<.65),id);
    }
    if(target) {
      const route=road.findPath(home,target,null,target);
      assert(route&&road.canInteract(route.at(-1)??home,target),id);
      const hit=target.screenHit;
      assert(WorldTargets.objectAt({x:hit.x+hit.width*.5,y:hit.y+hit.height*.5},road,road.objects).includes(target),id);
    }
  }
  const state=VillageLife.create(animals);
  const ground=JSON.stringify(road.furniture.filter(item=>item.art==='animal'));
  const morning=VillageLife.visibleActors(state,true);
  assert.equal(morning.length,9);
  assert.equal(VillageLife.visibleActors(state,true,{x:0,y:0,width:50,height:50}).length,0);
  const reduced=JSON.stringify(VillageLife.visibleActors(state,false));
  for(let i=0;i<110;i++) {
    VillageLife.tick(state,'afternoon',.25);
    for(const actor of VillageLife.visibleActors(state,true).filter(actor=>actor.underwater)) {
      const site=animals.find(entry=>entry.artItem.id===actor.id);
      assert(VillageLayout.contains(VillageLayout[site.habitat],...actor.at),actor.id);
    }
  }
  assert.equal(JSON.stringify(VillageLife.visibleActors(state,false)),reduced);
  assert.notEqual(JSON.stringify(VillageLife.visibleActors(state,true)),JSON.stringify(morning));
  VillageLife.tick(state,'night',.1);
  assert.equal(VillageLife.visibleActors(state,true).length,4);
  assert.equal(JSON.stringify(road.furniture.filter(item=>item.art==='animal')),ground);
});

test('Pearl draft roaming preserves the pet identity, walks four headings, and anchors safe stops',()=>{
  const {WorldScenes,VillageLayout,VillageLife}=load();
  const {model}=require('../dev/world-studio/validation.cjs');
  const doc=model.empty();
  doc.animals['veranda-cat']={roam:{speed:1.12,radius:1.35,rest:2.2}};
  assert.equal(model.schema(doc).length,0);
  doc.animals['field-goat']={roam:{}};
  assert(model.schema(doc).length);
  delete doc.animals['field-goat'];
  const {road,animals}=WorldScenes.createRoad({...VillageLayout,animalPlacement:doc.animals});
  const site=animals.find(animal=>animal.id==='veranda-cat');
  const origin=road.unproject(...site.at);
  assert.equal(animals.filter(animal=>animal.roam).length,1);
  assert.equal(site.target.id,'village-pet-veranda-cat');
  assert.equal(site.artItem.asset,'village-final/animals/cat_white');
  assert(!road.furniture.some(item=>item.id===site.artItem.id));
  let available=false;
  const state=VillageLife.create(animals,road,()=>available);
  const actor=state.roamers[0],headings=new Map(),poses=new Set();
  VillageLife.tick(state,'afternoon',1);
  assert.equal(actor.pose,'sit');
  assert(!VillageLife.visibleActors(state,true)[0].animalFrame);
  available=true;
  for(let i=0;i<1600;i++) {
    const previous=actor.point,phase=actor.phase;
    VillageLife.tick(state,'afternoon',.025);
    assert(Math.hypot(actor.point.x-origin.x,actor.point.y-origin.y)<=1.35001);
    assert(road.clearSegment(previous,actor.point));
    poses.add(actor.pose);
    if(actor.pose==='stand') {
      const frame=VillageLife.visibleActors(state,true)[0].animalFrame;
      assert(frame.path.endsWith('_stand_'+actor.direction+'_01.png'));
      assert(fs.existsSync(path.join(__dirname,'..',frame.path)),frame.path);
    }
    if(actor.pose==='walk'&&phase!==actor.phase) {
      const frames=headings.get(actor.direction)??new Set();
      frames.add(Math.floor(actor.phase));
      headings.set(actor.direction,frames);
      const frame=VillageLife.visibleActors(state,true)[0].animalFrame;
      assert(frame.path.includes('_walk_'+actor.direction));
      assert.equal(frame.anchor.join(','),'192,496');
    }
    assert(Math.abs(site.target.x-actor.point.x)<1e-8&&Math.abs(site.target.y-actor.point.y)<1e-8);
  }
  assert.deepEqual([...headings.keys()].sort(),['ne','nw','se','sw']);
  for(const frames of headings.values()) assert.equal(frames.size,6);
  assert.deepEqual([...poses].sort(),['sit','stand','walk']);
  const point=actor.point;
  VillageLife.tick(state,'afternoon',5,{holdId:site.id});
  assert.equal(actor.point,point);
  assert.equal(actor.pose,'sit');
  VillageLife.tick(state,'afternoon',5,{motion:false});
  assert.equal(actor.point,point);
  assert(!VillageLife.visibleActors(state,true)[0].animalFrame);
  const reloaded=VillageLife.create(animals,road,()=>true);
  assert.equal(reloaded.roamers[0].point.x,origin.x);
  assert.equal(site.target.x,site.authoredTarget.x);
});

test('Ginger and Pearl use independent clips and holds in the same village draft',()=>{
  const {WorldScenes,VillageLayout,VillageLife}=load();
  const {model}=require('../dev/world-studio/validation.cjs');
  const doc=model.empty();
  doc.animals={'veranda-cat':{roam:{}},'orchard-cat':{roam:{}}};
  assert.equal(model.schema(doc).length,0);
  const {road,animals}=WorldScenes.createRoad({...VillageLayout,animalPlacement:doc.animals});
  const state=VillageLife.create(animals,road,()=>true);
  const [pearl,ginger]=state.roamers;
  assert.equal(ginger.site.target.id,'village-pet-orchard-cat');
  assert.equal(ginger.site.artItem.asset,'village-final/animals/cat_orange');
  const headings=new Map(),idle=new Set();
  for(let i=0;i<2000;i++) {
    const previous=ginger.point;
    VillageLife.tick(state,'afternoon',.025,{heldPets:new Set(['veranda-cat'])});
    assert.equal(pearl.pose,'sit');
    assert(road.clearSegment(previous,ginger.point));
    assert(Math.hypot(ginger.point.x-ginger.origin.x,ginger.point.y-ginger.origin.y)<=1.15001);
    idle.add(ginger.pose);
    if(ginger.pose==='walk'&&previous!==ginger.point) {
      const frames=headings.get(ginger.direction)??new Set();
      frames.add(Math.floor(ginger.phase));headings.set(ginger.direction,frames);
      const art=VillageLife.visibleActors(state,true).find(item=>item.id==='animal-orchard-cat');
      assert(art.animalFrame.path.includes('/ginger/cat_orange_walk_'));
    }
  }
  assert.deepEqual([...headings.keys()].sort(),['ne','nw','se','sw']);
  assert.deepEqual([...idle].sort(),['sit','stand','walk']);
  for(const frames of headings.values()) assert.equal(frames.size,6);
  const position=ginger.point;
  VillageLife.tick(state,'afternoon',2,{careOpen:true});
  assert.equal(ginger.pose,'sit');assert.equal(ginger.point,position);
});

test('Patch keeps its sitting sprite and walks all four directions at the calibrated size',()=>{
  const {WorldScenes,VillageLayout,VillageLife}=load();
  const {model}=require('../dev/world-studio/validation.cjs');
  const doc=model.empty();
  doc.animals={'veranda-cat':{roam:{}},'orchard-cat':{roam:{}},'garden-cat':{roam:{}}};
  assert.equal(model.schema(doc).length,0);
  const {road,animals}=WorldScenes.createRoad({...VillageLayout,animalPlacement:doc.animals});
  const state=VillageLife.create(animals,road,()=>true);
  const patch=state.roamers.find(actor=>actor.site.id==='garden-cat');
  const getArt=()=>VillageLife.visibleActors(state,true).find(item=>item.id==='animal-garden-cat');
  assert.equal(state.roamers.length,3);
  assert.equal(getArt().asset,'village-final/animals/cat_calico');
  assert.equal(patch.site.target.id,'village-pet-garden-cat');
  assert.equal(getArt().animalFrame,null);
  const clips=new Map();
  for(let i=0;i<1800;i++) {
    const before=patch.point;
    VillageLife.tick(state,'afternoon',.025);
    assert(road.clearSegment(before,patch.point));
    if(patch.pose==='walk'&&before!==patch.point) {
      const frame=getArt().animalFrame;
      assert(frame.path.includes('/patch/cat_calico_walk_'+patch.direction));
      assert.equal(frame.scale,24/300);
      const frames=clips.get(patch.direction)??new Set();
      frames.add(Math.floor(patch.phase));clips.set(patch.direction,frames);
    }
  }
  assert.deepEqual([...clips.keys()].sort(),['ne','nw','se','sw']);
  for(const frames of clips.values()) assert.equal(frames.size,6);
  const at=patch.point;
  VillageLife.tick(state,'afternoon',2,{holdId:'garden-cat'});
  assert.equal(patch.point,at);
  assert.equal(getArt().animalFrame,null);
});

test('Tamarind roams with all four six-frame clips and retains the original 33px sitting art',()=>{
  const {WorldScenes,VillageLife}=load();
  const {model}=require('../dev/world-studio/validation.cjs');
  const doc=model.empty();
  doc.animals={'lane-dog':{roam:{}}};
  assert.equal(model.schema(doc).length,0);
  const {road,animals}=WorldScenes.createRoad(model.compile(doc));
  let ready=false;
  const state=VillageLife.create(animals,road,()=>ready);
  assert.equal(state.roamers.length,1);
  const [dog]=state.roamers;
  assert.equal(dog.site.target.id,'village-pet-lane-dog');
  assert.equal(dog.site.artItem.asset,'village-final/animals/dog_tan');
  assert.equal(dog.site.artItem.size,33);
  const art=()=>VillageLife.visibleActors(state,true).find(item=>item.id==='animal-lane-dog');
  VillageLife.tick(state,'afternoon',1);
  assert.equal(art().animalFrame,null);
  assert.equal(dog.images.length,28);
  const files=new Set();
  for(const frame of dog.images) {
    const png=fs.readFileSync(path.join(__dirname,'..',frame.path));
    assert.equal(png.readUInt32BE(16),384);
    assert.equal(png.readUInt32BE(20),512);
    assert.equal(png[25],6);
    assert.equal(frame.anchor.join(','),'192,496');
    files.add(frame.path);
  }
  assert.equal(files.size,28);
  ready=true;
  const poses=new Set(),directions=new Map();
  for(let i=0;i<2400;i++) {
    const before=dog.point;
    VillageLife.tick(state,'afternoon',.025);
    assert(road.clearSegment(before,dog.point));
    assert(Math.hypot(dog.point.x-dog.origin.x,dog.point.y-dog.origin.y)<=dog.site.roam.radius+.0001);
    poses.add(dog.pose);
    const frame=art().animalFrame;
    if(dog.pose==='walk'&&before!==dog.point) {
      const frames=directions.get(dog.direction)??new Set();
      frames.add(frame.path);
      directions.set(dog.direction,frames);
      assert.equal(frame.scale,33/300);
    }
    if(dog.pose==='stand') assert(frame.path.endsWith('_stand_'+dog.direction+'_01.png'));
  }
  assert.deepEqual([...directions.keys()].sort(),['ne','nw','se','sw']);
  for(const frames of directions.values()) assert.equal(frames.size,6);
  assert.deepEqual([...poses].sort(),['sit','stand','walk']);
  const point=dog.point;
  VillageLife.tick(state,'afternoon',5,{heldPets:new Set(['lane-dog'])});
  assert.equal(dog.point,point);
  assert.equal(art().animalFrame,null);
  VillageLife.tick(state,'afternoon',5,{careOpen:true});
  assert.equal(dog.point,point);
  for(let i=0;i<200;i++) VillageLife.tick(state,'afternoon',.025);
  assert.notEqual(dog.point,point);
  assert(animals.find(animal=>animal.id==='veranda-dog').roam===null);
  assert(!model.schema(model.empty()).length);
  assert(!WorldScenes.createRoad(model.compile(model.empty())).animals.find(animal=>animal.id==='lane-dog').roam);
});

test('Pip takes a clear northwest return leg while both village dogs roam',()=>{
  const {WorldScenes,VillageLife}=load();
  const {model}=require('../dev/world-studio/validation.cjs');
  const doc=model.empty();
  doc.animals={'lane-dog':{roam:{}},'veranda-dog':{roam:{}}};
  assert.equal(model.schema(doc).length,0);
  const {road,animals}=WorldScenes.createRoad(model.compile(doc));
  const state=VillageLife.create(animals,road,()=>true);
  const [tamarind,pip]=state.roamers;
  assert.equal(pip.site.id,'veranda-dog');
  assert.equal(pip.site.artItem.asset,'village-final/animals/dog_spotted');
  assert.equal(pip.site.artItem.size,32);
  const {x,y}=pip.origin;
  assert.equal(road.clearSegment(pip.origin,{x:x-.24,y}),false);
  const frames=new Map(),poses=new Set();
  for(let i=0;i<2000;i++) {
    const before=pip.point;
    VillageLife.tick(state,'afternoon',.025);
    assert(road.clearSegment(before,pip.point));
    assert(Math.hypot(pip.point.x-x,pip.point.y-y)<=1.15+.0001);
    poses.add(pip.pose);
    const art=VillageLife.visibleActors(state,true).find(item=>item.id==='animal-veranda-dog');
    if(pip.pose==='walk'&&before!==pip.point) {
      const visited=frames.get(pip.direction)??new Set();
      visited.add(art.animalFrame.path);
      frames.set(pip.direction,visited);
      assert.equal(art.animalFrame.scale,32/296);
      if(pip.direction==='nw') assert(before.x>pip.point.x);
    }
    if(pip.pose==='sit') assert.equal(art.animalFrame,null);
  }
  assert.deepEqual([...frames.keys()].sort(),['ne','nw','se','sw']);
  for(const visited of frames.values()) assert.equal(visited.size,6);
  assert.deepEqual([...poses].sort(),['sit','stand','walk']);
  assert(tamarind.legs>0);
  assert.equal(pip.images.length,28);
  for(const frame of pip.images) {
    const png=fs.readFileSync(path.join(__dirname,'..',frame.path));
    assert.equal(png.readUInt32BE(16),384);
    assert.equal(png.readUInt32BE(20),512);
    assert.equal(png[25],6);
    assert.equal(frame.anchor.join(','),'192,496');
  }
});

test('a dog can move away from a player who finishes care inside its roaming clearance',()=>{
  const {WorldScenes,VillageLife}=load();
  const {model}=require('../dev/world-studio/validation.cjs');
  const doc=model.empty();
  doc.animals={'veranda-dog':{roam:{}}};
  const {road,animals}=WorldScenes.createRoad(model.compile(doc));
  const state=VillageLife.create(animals,road,()=>true);
  const [pip]=state.roamers,{x,y}=pip.origin,peer={x:x+.18,y};
  const gap=point=>Math.hypot(point.x-peer.x,point.y-peer.y);
  assert(!road.canStand(x,y,peer));
  VillageLife.tick(state,'afternoon',1,{careOpen:true,peer});
  assert.equal(pip.point.x,x);
  for(let i=0;i<120&&!road.canStand(pip.point.x,pip.point.y,peer);i++) {
    const before=pip.point;
    VillageLife.tick(state,'afternoon',.025,{peer});
    assert(gap(pip.point)>=gap(before)-1e-8);
    assert(road.clearSegment(before,pip.point));
  }
  assert(road.canStand(pip.point.x,pip.point.y,peer));
});

test('village pet feeding uses the active bag and rewards each action once per animal each day',()=>{
  const {VillageLife,Kitchen,Fishing,Farm,LocalGame,WorldScenes}=load();
  const farm=Farm.initial();
  const old=LocalGame.decode({version:28,farm,people:{juju:{zone:'road',...WorldScenes.arrival('road','farmGate')},thithi:{zone:'house',x:6,y:8}}});
  assert.equal(Object.keys(old.villagePets).length,0);
  const {villagePets,kitchen,fishing}=old;
  const source={kitchen,fishing,context:{owner:'juju',farm,fishing,upgrades:old.upgrades,carriedItems:old.carriedItems}};
  const cat='veranda-cat',dog='lane-dog';
  const attempt=(id,kind,day,owner='juju')=>VillageLife.reward(villagePets,id,'feed',day,
    ()=>VillageLife.foodPortion(source,owner,kind)?.());
  assert(!attempt(cat,'cat',1).ok);
  assert(Fishing.addLegacy(fishing,'common','juju',2));
  assert(Kitchen.deposit(kitchen,source.context,'juju','dog-food',2));
  assert(!attempt(dog,'dog',1,'thithi').ok);
  assert(attempt(dog,'dog',1).ok);
  assert(!attempt(dog,'dog',1).ok);
  assert.equal(Kitchen.amount(kitchen,source.context,'juju','dog-food'),1);
  assert(attempt(cat,'cat',1).ok);
  assert(!attempt(cat,'cat',1).ok);
  assert.equal(Fishing.at(fishing,'juju').length,1);
  assert(VillageLife.reward(villagePets,cat,'pet',1).ok);
  assert(!VillageLife.reward(villagePets,cat,'pet',1).ok);
  assert(VillageLife.reward(villagePets,cat,'play',1).ok);
  assert.equal(VillageLife.progress(villagePets,cat).friendship,10);
  assert.equal(VillageLife.progress(villagePets,dog).friendship,5);
  assert(attempt(cat,'cat',2).ok);
  assert(!attempt(cat,'cat',1).ok);
  assert(LocalGame.importSlot(0,old));
  const saved=LocalGame.read(0);
  assert.equal(saved.villagePets[cat].friendship,15);
  assert.equal(saved.villagePets[cat].days.feed,2);
  assert.equal(saved.farm.money,farm.money);
  assert.equal(saved.lucky.stage,old.lucky.stage);
  assert.equal(JSON.stringify(saved.production),JSON.stringify(old.production));
  assert.equal(Fishing.at(saved.fishing,'juju').length,0);
  const full=VillageLife.restorePets({[cat]:{friendship:98}});
  assert(VillageLife.reward(full,cat,'play',5).ok);
  assert.equal(full[cat].friendship,100);
  assert(!VillageLife.reward(full,cat,'feed',5,()=>{throw Error('No extra food should be consumed');}).ok);
});

test('a V2.5 save resumes the expanded village edge and retains independent locations and farm state',()=>{
  const {Farm,LocalGame,WorldScenes,Economy,Upgrades}=load();
  const farm=Farm.initial();
  Farm.convertTerrain(farm);
  farm.money=8940;
  const economy=Economy.initial(3);
  economy.equipment.riceMill={orderedDay:1,dueDay:2,installedDay:2,paid:10000};
  const upgrades=Upgrades.initial();
  upgrades.levels['riceMill-speed']=2;
  const source={farm,economy,upgrades,active:'juju',done:[],
    people:{juju:{zone:'road',x:42.75,y:7.94,energy:64},thithi:{zone:'garden',x:9,y:23,energy:91}},
    time:{lastOvernight:3,minutes:4140,phase:'night'},
    farmLayout:{positions:{doghouse:{x:10,y:24}}},
    production:{jobs:{riceMill:{id:'mill',total:25,remaining:7,outputs:{rice:2,'broken-rice':1}}}},
  };
  assert(LocalGame.write(0,source));
  const saved=LocalGame.read(0);
  assert.equal(saved.version,LocalGame.version);
  assert.equal(saved.time.phase,'night');
  assert.equal(saved.people.juju.zone,'road');
  assert.equal(saved.people.thithi.zone,'garden');
  assert.equal(WorldScenes.restorePoint('road',saved.people.juju).x,42.75);
  assert.equal(saved.farm.money,8940);
  assert.equal(saved.farmLayout.positions.doghouse.y,24);
  assert.equal(saved.upgrades.levels['riceMill-speed'],2);
  assert.equal(saved.production.jobs.riceMill.remaining,7);
});

test('shoulder-bag migration conserves overflow, distinct fish, held items and paid upgrades once',()=>{
  const {BagInventory,CarryItems,Farm,Fishing,Kitchen,LocalGame,OutdoorProgress,Upgrades}=load();
  const farm=Farm.initial(),fishing=Fishing.initial(),kitchen=Kitchen.initial(),outdoors=OutdoorProgress.initial();
  const carriedItems=CarryItems.restore(null,new Set());
  const upgrades=Upgrades.initial(),people={juju:{},thithi:{}};
  upgrades.levels.storage=2;
  upgrades.jobs['juju-bag']={target:2,remaining:10,total:20,paid:800};
  farm.money=821;
  farm.seeds.tomato=26;
  farm.harvest.tomato=8;
  kitchen.stock={basket:{'dog-food':11},pantry:{rice:160,wood:2},fridge:{tomato:6}};
  delete kitchen.bags;
  OutdoorProgress.addMaterial(outdoors,'wood',5);
  carriedItems.basketOwner='thithi';
  const hand=CarryItems.addHarvest(carriedItems,'juju','potato',2);
  const grounded=CarryItems.addHarvest(carriedItems,'thithi','carrot',3);
  CarryItems.move(carriedItems,grounded,{place:'floor',zone:'house',x:6,y:8});
  assert(Fishing.addLegacy(fishing,'common','basket',1));
  assert(Fishing.addLegacy(fishing,'common','fridge',1));
  const [personal,shared]=fishing.items;
  const snapshot={farm,fishing,kitchen,outdoors,carriedItems,upgrades,active:'juju',people,done:[],time:{minutes:720,lastOvernight:1}};
  assert(LocalGame.importSlot(0,{...snapshot,version:28}));
  const loaded=LocalGame.read(0);
  assert(LocalGame.write(0,loaded));
  const saved=LocalGame.read(0);
  assert.equal(saved.farm.money,821);
  assert.equal(saved.kitchen.stock.thithi['seed-tomato'],26);
  assert.equal(saved.kitchen.stock.thithi.tomato,8);
  assert.equal(saved.kitchen.stock.thithi.wood,3);
  assert.equal(saved.kitchen.stock.pantry.wood,2);
  assert.equal(saved.kitchen.stock.pantry.tomato,6);
  assert.equal(saved.kitchen.stock.juju.potato,2);
  assert.equal(saved.kitchen.stock.pantry.rice,160);
  assert.equal(saved.fishing.items.length,2);
  assert.equal(Fishing.find(saved.fishing,personal.id).place,'thithi');
  assert.equal(Fishing.find(saved.fishing,shared.id).place,'pantry');
  assert.equal(Fishing.find(saved.fishing,shared.id).weight,shared.weight);
  assert.equal(CarryItems.get(saved.carriedItems,hand.id),undefined);
  assert.equal(CarryItems.get(saved.carriedItems,grounded.id).crops.carrot,3);
  assert.equal(Object.hasOwn(saved.carriedItems,'basketOwner'),false);
  assert.equal(Upgrades.value(saved.upgrades,'storage'),150);
  assert.equal(saved.upgrades.jobs['juju-bag'].paid,800);
  assert.equal(BagInventory.room(saved.kitchen,saved,'thithi'),0);
  assert.equal(JSON.parse(LocalGame.exportBeforeInventory(0)).data.version,28);
});

test('quantity-based bags, filtered fridge and partial shared deposits preserve every item',()=>{
  const {BagInventory,CarryItems,Farm,Fishing,Kitchen,OutdoorProgress,Upgrades}=load();
  const farm=Farm.initial(), fishing=Fishing.initial(), kitchen=Kitchen.initial(),upgrades=Upgrades.initial();
  const context={farm,fishing,upgrades,bags:true,connected:true,owner:'thithi'};
  assert(Kitchen.deposit(kitchen,context,'pantry','wood',88));
  assert(Kitchen.deposit(kitchen,context,'thithi','seed-tomato',4));
  assert(Kitchen.deposit(kitchen,context,'thithi','tomato',25));
  assert(Fishing.addLegacy(fishing,'common','thithi',1));
  assert.equal(BagInventory.total(kitchen,context,'thithi'),30);
  assert.equal(BagInventory.total(kitchen,context,'juju'),0);
  assert(!Kitchen.deposit(kitchen,context,'thithi','nails',1));
  assert(!Kitchen.deposit(kitchen,context,'fridge','wood',1));
  assert(Kitchen.deposit(kitchen,context,'fridge','tomato',1));
  assert.equal(kitchen.stock.pantry.tomato,2);
  assert.equal(BagInventory.transferAll(kitchen,context,'thithi',id=>Kitchen.items[id].fridge),3);
  assert.equal(BagInventory.total(kitchen,context,'pantry'),100);
  assert.equal(kitchen.stock.thithi['seed-tomato'],4);
  assert.equal(kitchen.stock.thithi.tomato,22);
  assert.equal(Fishing.at(fishing,'thithi').length,1);
  assert.equal(BagInventory.transferAll(kitchen,context,'thithi'),0);
  assert(Kitchen.transfer(kitchen,context,'pantry','juju','wood',3));
  assert.equal(BagInventory.total(kitchen,context,'juju'),3);
  assert.equal(BagInventory.transferAll(kitchen,context,'thithi'),3);
});

test('kitchen, production and merchant keep the workshop on Main Storage and protect the other shoulder bag',()=>{
  const {BagInventory,CarryItems,Economy,Farm,Fishing,Kitchen,OutdoorProgress,Production,Upgrades}=load();
  const farm=Farm.initial(),fishing=Fishing.initial(),kitchen=Kitchen.initial(),upgrades=Upgrades.initial();
  const production=Production.initial(),economy=Economy.initial(2);
  farm.money=1000;
  economy.equipment.riceMill={orderedDay:1,dueDay:2,installedDay:2,paid:5000};
  const context={farm,fishing,upgrades,bags:true,connected:true,owner:'juju'};
  const state={kitchen,farm,context,upgrades,economy,day:2,phase:'afternoon',story:{}};
  assert(Kitchen.deposit(kitchen,context,'thithi','paddy',9));
  assert(Kitchen.deposit(kitchen,context,'pantry','paddy',2));
  assert(!Production.start(production,'riceMill','mill',state).ok);
  assert(Kitchen.deposit(kitchen,context,'juju','paddy',1));
  assert(!Production.start(production,'riceMill','mill',state).ok);
  assert(Kitchen.transfer(kitchen,context,'juju','pantry','paddy',1));
  assert(Production.start(production,'riceMill','mill',state).ok);
  assert.equal(Kitchen.amount(kitchen,context,'thithi','paddy'),9);
  assert.equal(Kitchen.amount(kitchen,context,'pantry','paddy'),0);
  assert(!Economy.offers(economy,kitchen,context,false,'sell').some(offer=>offer.place==='thithi'));
  assert(!Economy.trade(state,{kind:'sell',place:'thithi',id:'paddy',count:1}).ok);
  assert(Production.tick(production,40));
  assert(Kitchen.deposit(kitchen,context,'pantry','wood',92));
  assert(!Production.collect(production,'riceMill',state).ok);
  assert.equal(production.jobs.riceMill.remaining,0);
  assert(Kitchen.transfer(kitchen,context,'pantry','juju','wood',3));
  assert(Production.collect(production,'riceMill',state).ok);
  assert.equal(Kitchen.amount(kitchen,context,'pantry','rice'),5);
  assert(!Production.collect(production,'riceMill',state).ok);
  assert(Kitchen.transfer(kitchen,context,'pantry','juju','wood',1));
  assert(Kitchen.fillCookingWater(kitchen,context));
  assert(Kitchen.start(kitchen,context,'steamed','juju','lunch'));
  assert.equal(Kitchen.amount(kitchen,context,'pantry','rice'),4);
  assert.equal(BagInventory.total(kitchen,context,'juju'),4);
  assert(Kitchen.cancel(kitchen,context,'juju'));
  assert.equal(Kitchen.amount(kitchen,context,'pantry','rice'),5);
  assert(Kitchen.start(kitchen,context,'steamed','juju','lunch'));
  assert(Kitchen.progress(kitchen.job,30));
  assert(Kitchen.finish(kitchen,context));
  assert.equal(Kitchen.amount(kitchen,context,'pantry','rice'),4);
  assert(!Kitchen.finish(kitchen,context));
});

test('a full-bag fish waits across reload and can only be moved into storage once',()=>{
  const {BagInventory,CarryItems,Farm,Fishing,Kitchen,OutdoorProgress,Upgrades}=load();
  const farm=Farm.initial(),fishing=Fishing.initial(),kitchen=Kitchen.initial(),upgrades=Upgrades.initial();
  const context={farm,fishing,upgrades,bags:true,connected:true,owner:'thithi'};
  fishing.rod=true;
  assert(Kitchen.deposit(kitchen,context,'thithi','wood',30));
  assert(Fishing.start(fishing,'thithi',()=>0));
  assert.equal(Fishing.tick(fishing,3,()=>0),'bite');
  let catchItem;
  while(!catchItem) catchItem=Fishing.reel(fishing,'thithi',1,720,'pending').item;
  const restored=Fishing.restore(fishing);
  context.fishing=restored;
  assert.equal(Fishing.pending(restored,'thithi').id,catchItem.id);
  assert(!Fishing.start(restored,'thithi',()=>0));
  assert(!Kitchen.moveFish(kitchen,context,catchItem.id,'pending','thithi'));
  assert(Kitchen.transfer(kitchen,context,'thithi','pantry','wood',1));
  assert(Kitchen.moveFish(kitchen,context,catchItem.id,'pending','thithi'));
  assert(!Kitchen.moveFish(kitchen,context,catchItem.id,'pending','thithi'));
  assert.equal(Fishing.find(restored,catchItem.id).weight,catchItem.weight);
});

test('inventory upgrades price and advance shoulder bags and Main Storage independently',()=>{
  const {BagInventory,Economy,Farm,Fishing,Upgrades}=load();
  const farm=Farm.initial(),upgrades=Upgrades.initial(),economy=Economy.initial(1),fishing=Fishing.initial();
  const context={farm,economy,fishing,day:1};
  farm.money=500;
  assert.match(Upgrades.offers(upgrades,context).find(offer=>offer.id==='thithi-bag').reason,/300 more coins/);
  farm.money=10000;
  assert(Upgrades.start(upgrades,'thithi-bag',1,context).ok);
  assert(Upgrades.start(upgrades,'storage',1,context).ok);
  assert(!Upgrades.start(upgrades,'juju-bag',1,context).ok);
  assert.equal(farm.money,6200);
  assert(!Upgrades.elapse(upgrades,19));
  assert.equal(BagInventory.capacity('thithi',upgrades),30);
  assert(Upgrades.elapse(upgrades,1));
  Upgrades.complete(upgrades);
  assert.equal(BagInventory.capacity('thithi',upgrades),50);
  assert.equal(BagInventory.capacity('juju',upgrades),30);
  assert.equal(BagInventory.capacity('pantry',upgrades),150);
});

test('farm onion unlocks both curries while cooking water remains separate from the can',()=>{
  const {Farm,Fishing,Kitchen,Production}=load();
  const farm=Farm.initial(),fishing=Fishing.initial(),kitchen=Kitchen.initial();
  const context={farm,fishing,connected:true};
  assert.deepEqual(Object.entries(Production.meals.steamed.needs),[['rice',1],['water',1]]);
  assert.equal(Production.meals.steamed.seconds,30);
  assert.equal(Production.meals.mohinga.needs['rice-noodles'],1);
  assert.equal(Production.meals.mohinga.seconds,60);
  assert.equal(Production.meals.fishCurry.seconds,45);
  assert.equal(Production.meals.chickpeaCurry.seconds,45);
  assert.equal(Kitchen.start(kitchen,context,'steamed','juju','dinner'),false);
  assert(Kitchen.fillCookingWater(kitchen,context));
  assert(Kitchen.deposit(kitchen,context,'pantry','peanut-oil',2));
  assert(Kitchen.deposit(kitchen,context,'pantry','chickpea',2));
  assert(Fishing.addLegacy(fishing,'common','pantry',1));
  for(const id of ['fishCurry','chickpeaCurry']) {
    assert.equal(Kitchen.canCook(kitchen,context,id),false);
    assert.equal(Kitchen.start(kitchen,context,id,'juju','dinner'),false);
  }
  assert(Kitchen.deposit(kitchen,context,'pantry','onion',2));
  for(const id of ['fishCurry','chickpeaCurry']) assert(Kitchen.canCook(kitchen,context,id));
  assert.equal(Kitchen.amount(kitchen,context,'pantry','onion'),2);
  assert(Kitchen.start(kitchen,context,'steamed','juju','dinner'));
  assert.equal(Kitchen.amount(kitchen,context,'pantry','water'),0);
  assert.equal(farm.water,Farm.watering.capacity);
  assert(Kitchen.cancel(kitchen,context,'juju'));
  assert.equal(Kitchen.amount(kitchen,context,'pantry','water'),1);
  assert.equal(Kitchen.amount(kitchen,context,'pantry','rice'),3);
});

test('stored portions are selected by recipe and serve once after reload, with a shared-meal happiness bonus',()=>{
  const {Farm,Fishing,Kitchen,Plates,DailyRoutine,GameTime,PersonalNeeds,LocalGame}=load();
  const farm=Farm.initial(),fishing=Fishing.initial(),kitchen=Kitchen.initial();
  const context={farm,fishing,connected:true};
  assert(Kitchen.deposit(kitchen,context,'pantry','meal-mohinga',2));
  assert(Kitchen.deposit(kitchen,context,'pantry','meal-steamed',2));
  assert(Kitchen.fromFridge(kitchen,'breakfast','steamed',1));
  assert(!Kitchen.fromFridge(kitchen,'breakfast','steamed',1));
  const saved=LocalGame.decode({version:LocalGame.version,farm,kitchen,fishing});
  const ready=saved.kitchen;
  assert.equal(ready.ready.recipe,'steamed');
  assert.equal(ready.ready.portions,1);
  assert.equal(ready.stock.pantry['meal-steamed'],1);
  assert.equal(ready.stock.pantry['meal-mohinga'],2);
  const routine=DailyRoutine.restore(null,GameTime.world());
  const plates=Plates.initial();
  assert(Kitchen.collect(ready,'juju'));
  assert(Kitchen.serve(ready,routine,plates,'breakfast','juju'));
  assert(!Kitchen.serve(ready,routine,plates,'breakfast','juju'));
  assert.equal(Plates.setting(plates).length,1);
  const juju={id:'juju',energy:70,needs:PersonalNeeds.restore({hunger:80,happiness:70})};
  const thihan={id:'thithi',energy:70,needs:PersonalNeeds.restore({hunger:80,happiness:70})};
  assert(Kitchen.completeMeal(routine,'breakfast',[juju]));
  assert.equal(juju.needs.happiness,74);
  Plates.leaveUsed(plates,1);
  routine.dining=null;
  assert(Kitchen.fromFridge(ready,'lunch','mohinga',2));
  assert(Kitchen.collect(ready,'juju'));
  assert(Kitchen.serve(ready,routine,plates,'lunch','juju'));
  assert(Kitchen.completeMeal(routine,'lunch',[juju,thihan]));
  assert.equal(juju.needs.happiness,80);
  assert.equal(thihan.needs.happiness,76);
  assert(thihan.needs.hunger<80);
});

test('a timed bath resumes from saved elapsed time and only freshens the bather at completion',()=>{
  const {Bathroom,PersonalNeeds,House,Housekeeping,QuickHousekeeping}=load();
  const juju=PersonalNeeds.restore({hygiene:22});
  const thihan=PersonalNeeds.restore({hygiene:29});
  const start=Bathroom.restore(null);
  assert(House.findPath(Bathroom.entry,Bathroom.bathingSpot,null,Bathroom.bathingSpot)?.length);
  assert(Bathroom.startSoak(start,'juju'));
  assert(!Bathroom.startSoak(start,'thithi'));
  assert(!Bathroom.begin(start,'thithi','toilet'));
  assert(!Bathroom.tickSoak(start,4,juju,460));
  const resumed=Bathroom.restore(start);
  assert.equal(resumed.soak.remaining,8);
  assert.equal(resumed.fixtures.bathDraws,1);
  assert.equal(juju.hygiene,22);
  assert(Bathroom.tickSoak(resumed,8,juju,461));
  assert(!Bathroom.tickSoak(resumed,20,juju,462));
  assert.equal(juju.hygiene,100);
  assert.equal(thihan.hygiene,29);
  assert.equal(resumed.care.juju.towel,461);
  assert(!Bathroom.restore(resumed).soak);

  const done=new Set();
  const chores=Housekeeping.restore(null,done);
  const floor=QuickHousekeeping.task('stain-bathroom');
  assert(Housekeeping.soilAfterUse(chores,floor.id,1));
  assert(Housekeeping.clean(chores,done,floor));
  assert(!Housekeeping.soilAfterUse(chores,floor.id,1));
  assert.equal(QuickHousekeeping.seconds(QuickHousekeeping.task('bedmake'),100),5);
});

test('shared tea preflights all portions before spending from the active bag and household storage',()=>{
  const {Kitchen,ChapterStory}=load();
  const food=Kitchen.initial();
  const context={owner:'juju'};
  food.stock.juju['milk-tea']=1;
  food.stock.thithi['milk-tea']=3;
  food.stock.pantry['milk-tea']=2;
  food.stock.pantry['tea-snack']=1;
  assert.equal(Kitchen.teaStock(food,context),3);
  assert(!Kitchen.serveTea(food,context,2,true));
  assert.equal(Kitchen.teaStock(food,context),3);
  assert.equal(Kitchen.teaStock(food,context,'tea-snack'),1);
  food.stock.pantry['tea-snack']=2;
  assert(Kitchen.serveTea(food,context,2,true));
  assert.equal(Kitchen.teaStock(food,context),1);
  assert.equal(Kitchen.teaStock(food,context,'tea-snack'),0);
  assert.equal(food.stock.thithi['milk-tea'],3);
  assert.equal(Kitchen.teaStock(Kitchen.restore(food),context),1);
  const tea=ChapterStory.restore({together:{kind:'tea',phase:'perform',owner:'juju',zone:'house',remaining:6,shared:true,snack:true}},2).together;
  assert.equal(tea.remaining,6);
  assert.equal(tea.phase,'perform');
  assert(tea.shared&&tea.snack);
});

test('indoor Lucky retains his farm coordinates and care cooldowns while using indoor sleep and play states',()=>{
  const {Lucky,House}=load();
  const nav=Lucky.navigation();
  const pet=Lucky.restore({...Lucky.initial(),...Lucky.spots.porch,stage:'adopted'});
  assert(House.canStand(Lucky.spots.livingRoom.x,Lucky.spots.livingRoom.y));
  assert(Lucky.interact(pet,'inside'));
  assert(Lucky.interact(pet,'play',{person:'thithi'}));
  const restored=Lucky.restore(pet);
  assert(restored.indoor);
  assert.equal(restored.action.actor,'thithi');
  const frame={dt:1,seconds:10,minute:800,ready:false,people:[]};
  assert(Lucky.tick(restored,nav,frame));
  assert.equal(restored.friendship,Lucky.careActions.play.friendship);
  assert(!Lucky.interact(restored,'play'));
  assert(Lucky.interact(restored,'indoor-rest'));
  Lucky.tick(restored,nav,frame);
  assert.equal(restored.activity,'sleep');
  Lucky.tick(restored,nav,{...frame,minute:1300,seconds:30});
  assert.equal(restored.activity,'sleep');
  Lucky.tick(restored,nav,{...frame,minute:420});
  assert.equal(restored.activity,'sit');
  assert(Lucky.interact(restored,'outside'));
  assert(!restored.indoor);
  assert.equal(restored.x,Lucky.spots.porch.x);
  assert.equal(restored.y,Lucky.spots.porch.y);
});

test('the nine illustrated crops follow the supplied timings and migrate older progress and harvested soil',()=>{
  const {Farm,FarmTerrain,Economy,LocalGame}=load();
  const pack=require('../assets/packs/farming/gameplay_config.json');
  for(const [crop,seconds] of Object.entries(pack.crop_growth_seconds)) {
    const id=crop.replaceAll('_','-');
    assert.equal(Farm.duration(id),seconds);
    assert.equal(FarmTerrain.limits[id],8);
    assert(Economy.buy[`seed-${id}`]);
  }
  for(const [id,seconds] of Object.entries({chili:60,peanut:55,chickpea:50,sesame:60})) {
    const old={crop:id,soil:'tilled',growth:seconds/2,moisture:1};
    assert.equal(Farm.restorePlot(old,30).growth,Farm.duration(id)/2);
    assert.equal(Farm.stage(Farm.restorePlot({...old,growth:seconds},30)),'harvestable');
  }
  const harvested=Farm.restorePlot({soil:'tilled',harvested:true,lastCrop:'paddy'},LocalGame.version);
  assert.equal(harvested.lastCrop,'paddy');
  assert.equal(Farm.describe(harvested).title,'Harvested soil');
});

test('workshop recipes match the supplied machine config and keep secondary outputs from older sesame batches',()=>{
  const {Economy,Production}=load();
  const pack=require('../assets/packs/farming/gameplay_config.json');
  const ids={rice_mill:'riceMill',bean_oil_machine:'oilPress',rice_flour_grinder:'riceGrinder',noodle_press:'noodlePress'};
  for(const offer of pack.shop.equipment.filter(offer=>ids[offer.id])) {
    const id=ids[offer.id];
    assert(Economy.atWorkshop(id));
    assert.equal(Economy.config.equipmentPrices[id],offer.price);
    assert.equal(Economy.equipment[id].requires,ids[offer.requires[0]]);
  }
  assert(Economy.atWorkshop('chickenCoop'));
  assert(Economy.atWorkshop('chicken'));
  const recipes={mill:'mill',grind_rice:'riceFlour',press_noodles:'riceNoodles',press_peanut:'pressPeanuts',grind_chickpea:'grindChickpeas',press_sesame:'pressSesame'};
  const keys=record=>Object.fromEntries(Object.entries(record).map(([id,count])=>[id.replaceAll('_','-'),count]));
  for(const recipe of pack.recipes.filter(recipe=>recipes[recipe.id])) {
    const runtime=Production.machines[recipes[recipe.id]];
    assert.equal(runtime.seconds,recipe.seconds);
    assert.deepEqual({...runtime.needs},keys(recipe.inputs));
    assert.deepEqual({...runtime.outputs},keys(recipe.outputs));
  }
  const saved=Production.restore({jobs:{oilPress:{id:'pressSesame',total:46,remaining:7,outputs:{'sesame-oil':1,'sesame-cake':1}}}});
  assert.deepEqual({...saved.jobs.oilPress.outputs},{'sesame-oil':1,'sesame-cake':1});
  assert.equal(saved.jobs.oilPress.remaining,7);
});

test('coop work and legacy eggs survive a reload without repeating a feed withdrawal',()=>{
  const {Production,Farm,Fishing,Kitchen,Economy}=load();
  const farm=Farm.initial(),economy=Economy.initial(3),kitchen=Kitchen.initial();
  const context={farm,fishing:Fishing.initial()};
  economy.equipment.chickenCoop={orderedDay:1,dueDay:2,installedDay:2,paid:5000};
  economy.flock=[{id:'hen-1',orderedDay:2,dueDay:3,installedDay:3,paid:1000}];
  const production=Production.restore({jobs:{'hen-1':{id:'eggs',total:60,remaining:18,outputs:{egg:1}}}});
  Production.coopMorning(production,2,true);
  Production.coopMorning(production,3,true);
  Production.coopMorning(production,3,true);
  assert.equal(production.coop.cleanliness,80);
  assert(Production.cleanCoop(production,'thithi'));
  assert(!Production.cleanCoop(production,'juju'));
  assert(!Production.tick(production,7));
  const resumed=Production.restore(production);
  assert.equal(resumed.coop.cleaning.owner,'thithi');
  assert.equal(resumed.coop.cleaning.remaining,8);
  assert(Production.tick(resumed,8));
  assert.equal(resumed.coop.cleanliness,100);
  assert(Production.tick(resumed,3));
  kitchen.stock.pantry={wood:100};
  assert(!Production.collect(resumed,'hen-1',{kitchen,context}).ok);
  assert.equal(resumed.jobs['hen-1'].remaining,0);
  assert(Kitchen.withdraw(kitchen,context,'pantry','wood',1));
  assert(Production.collect(resumed,'hen-1',{kitchen,context}).ok);
  assert(!Production.collect(resumed,'hen-1',{kitchen,context}).ok);
  assert.equal(Kitchen.amount(kitchen,context,'pantry','egg'),1);
  assert(Kitchen.withdraw(kitchen,context,'pantry','wood',2));
  assert(Kitchen.deposit(kitchen,context,'juju','broken-rice',2));
  assert(!Production.start(resumed,'hen-1','eggs',{economy,kitchen,context}).ok);
  assert(Kitchen.transfer(kitchen,context,'juju','pantry','broken-rice',1));
  assert(!Production.start(resumed,'hen-1','eggs',{economy,kitchen,context}).ok);
  assert(Kitchen.transfer(kitchen,context,'juju','pantry','broken-rice',1));
  assert(Production.start(resumed,'hen-1','eggs',{economy,kitchen,context}).ok);
  assert.equal(Kitchen.amount(kitchen,context,'pantry','broken-rice'),0);
});

test('hens use distinct authored activity poses within the relocated coop footprint',()=>{
  const {Production,WorldScenes,FarmLayout}=load();
  const coop={...WorldScenes.stations.chickenCoop,x:26.5,y:24};
  const bounds=FarmLayout.footprint(coop,coop);
  const poses=new Set();
  for (let index=0;index<12;index++) for(let ms=0;ms<37000;ms+=173) {
    const pose=Production.henState(coop,index,12,null,ms,false,true);
    assert(pose.x>=coop.x&&pose.x<bounds.x+bounds.w);
    assert(pose.y>coop.y+coop.d&&pose.y<bounds.y+bounds.d);
    poses.add(pose.activity);
  }
  for(const activity of ['idle','walking','pecking','drinking','resting']) assert(poses.has(activity));
  assert.equal(Production.henState(coop,0,1,{total:60,remaining:59},0,false,true).activity,'eating');
  assert.equal(Production.henState(coop,0,1,{remaining:0},0,false,true).activity,'egg-ready');
  assert.equal(Production.henState(coop,0,1,null,0,true,true).cel,'Sleep');
});

test('every approved resident has one passive sprite and one reachable dialogue target',()=>{
  const {WorldScenes,VillageNPCs,WorldTargets}=load();
  const {road}=WorldScenes.maps;
  const arrival=WorldScenes.arrival('road','farmGate');
  const residents=road.objects.filter(item=>item.kind==='resident');
  assert.equal(residents.length,18);
  for(const item of residents) {
    const npc=VillageNPCs.byId[item.resident];
    const art=road.byId['resident-'+npc.id];
    assert.equal(art.asset,npc.asset);
    assert.equal(art.blocks(),false);
    assert(road.canStand(item.x,item.y),npc.id);
    const route=road.findPath(arrival,item,null,item);
    assert(route&&road.canInteract(route.at(-1)??arrival,item),npc.id);
    const {x,y,width,height}=item.screenHit;
    assert.equal(WorldTargets.objectAt({x:x+width/2,y:y+height*.42},road,road.objects)[0]?.id,item.id,npc.id);
    assert.notEqual(VillageNPCs.line(npc,1),VillageNPCs.line(npc,2),npc.id);
  }
});

test('approved service identities reuse the legacy workshop, tea and market targets',()=>{
  const {WorldScenes,VillageNPCs,LocalGame,Farm}=load();
  const {road}=WorldScenes.maps;
  for(const [id,service] of [['ko_phone','carpenter-workshop'],['ko_ye','tea-shop'],['daw_khin','village-market']]) {
    const resident=road.objects.find(item=>item.resident===id);
    const site=road.objects.find(item=>item.building===service);
    assert.equal(VillageNPCs.byId[id].service,service);
    assert(VillageNPCs.canUseService(road,resident,site,resident));
    assert(VillageNPCs.serviceActions[service]);
  }
  const farm=Farm.initial();
  farm.money=827;
  const slot=LocalGame.decode({version:28,farm,people:{juju:{zone:'road',x:42.75,y:7.94}},time:{lastOvernight:2,minutes:1800}});
  assert.equal(slot.farm.money,827);
  assert.equal(slot.people.juju.zone,'road');
  assert(road.canStand(slot.people.juju.x,slot.people.juju.y));
});

test('Day 1, 2 and 5 slots restore stable scene IDs and usable routes after each overnight',()=>{
  const {LocalGame,WorldScenes,GameTime,Farm}=load();
  let slot=LocalGame.decode({version:LocalGame.version,farm:Farm.initial(),done:[],active:'juju',
    people:{juju:{zone:'road',x:4.27,y:3.23},thithi:{zone:'house',x:7.7,y:9.7}},
    time:{lastOvernight:1,minutes:360,phase:'morning'}});
  slot.farm.money=725;
  for(let day=1;day<=5;day++) {
    assert(LocalGame.write(0,slot));
    slot=LocalGame.read(0);
    assert.equal(slot.time.lastOvernight,day);
    assert.equal(slot.farm.money,725);
    if([1,2,5].includes(day)) {
      for(const [id,zone] of [['juju','road'],['thithi','house']]) {
        const point=WorldScenes.restorePoint(zone,slot.people[id]);
        assert.equal(slot.people[id].zone,zone);
        const map=WorldScenes.maps[zone];
        assert(map.findPath(point,{x:point.x+.32,y:point.y}));
      }
    }
    if(day===5) break;
    slot.time.minutes=GameTime.midnight(day);
    slot.time.phase='night';
    assert(GameTime.overnight(slot.time,slot.farm,Object.values(slot.people),day));
  }
});

test('the broad village has one connected walkable surface near triple the original usable area',()=>{
  const {WorldScenes,VillageLayout}=load();
  const {road}=WorldScenes.maps;
  assert(road.width/road.depth<1.2);
  assert(road.view.bounds.width/road.view.bounds.height<2);
  assert(VillageLayout.homeGate.at[1]<VillageLayout.homes[0].at[1]);
  const school=road.byId['west-school'],monastery=road.byId['west-monastery'];
  assert(school.at[0]<VillageLayout.homeGate.at[0]&&monastery.at[0]>VillageLayout.homeGate.at[0]);
  assert(school.size>road.byId['village-house-a'].size*2.5);
  const step=.25,cols=road.width/step,rows=road.depth/step;
  const point=index=>({x:road.minX+(index%cols+.5)*step,y:(Math.floor(index/cols)+.5)*step});
  const standable=Uint8Array.from({length:cols*rows},(_,index)=>{
    const {x,y}=point(index);
    return road.canStand(x,y);
  });
  const {x,y}=WorldScenes.arrival('road','farmGate');
  const start=Math.floor(y/step)*cols+Math.floor((x-road.minX)/step);
  const reached=new Set([start]),queue=[start];
  for(let i=0;i<queue.length;i++) {
    const index=queue[i],from=point(index),col=index%cols;
    const neighbors=[index-cols,index+cols];
    if(col>0) neighbors.push(index-1);
    if(col<cols-1) neighbors.push(index+1);
    for(const next of neighbors) {
      if(!standable[next]||reached.has(next)||!road.clearSegment(from,point(next))) continue;
      reached.add(next);
      queue.push(next);
    }
  }
  assert.equal(reached.size,standable.reduce((sum,cell)=>sum+cell,0));
  assert(Math.abs(reached.size*step**2-2986)<150);
  assert.deepEqual(Array.from(WorldScenes.portals.road,gate=>gate.id),['farm-gate']);
  assert.equal(road.objects.find(item=>item.id==='east-city-limit').kind,'road-note');
});

test('both bridge decks and both dock approaches connect while pond, stream, river and walls block movement',()=>{
  const {WorldScenes,VillageLayout}=load();
  const {road}=WorldScenes.maps;
  for(const deck of [...VillageLayout.bridges,VillageLayout.dock,VillageLayout.stairs]) {
    const from=VillageLayout.point(deck.near),to=VillageLayout.point(deck.far);
    assert(road.canStand(from.x,from.y),deck.id+' near landing');
    assert(road.clearSegment(from,to),deck.id+' uninterrupted deck');
    const route=road.findPath(from,to);
    assert(route?.length,deck.id);
    assert.equal(route.at(-1),to);
  }
  for(const screen of [[985,1015],[2505,1142],[2180,1780],[2570,1691],[2025,153]]) {
    const {x,y}=VillageLayout.point(screen);
    assert(!road.canStand(x,y),screen.join(','));
  }
  assert(VillageLayout.contains(VillageLayout.river,2570,1691));
  assert(VillageLayout.contains(VillageLayout.stream,2570,1691));
  assert(!road.clearSegment(VillageLayout.point([2440,1177]),VillageLayout.point([2640,1177])));
  for(const id of ['west-monastery','west-school','east-mohinga','east-restaurant','east-grocery','east-snacks']) {
    const box=road.byId[id];
    assert(!road.canStand(box.x+box.w/2,box.y+box.d/2),id);
  }
});

test('the rebuilt village keeps legacy arrival IDs and recovers unsafe positions while valid coordinates round-trip',()=>{
  const {LocalGame,WorldScenes,VillageLayout,GameTime,Farm}=load();
  const {road}=WorldScenes.maps;
  const legacy=LocalGame.decode({version:28,farm:Farm.initial(),done:[],active:'juju',
    people:{juju:{zone:'road',x:42.75,y:7.94},thithi:{zone:'road',x:4.27,y:3.23}},
    time:{lastOvernight:1,minutes:360,phase:'morning'}});
  assert.equal(legacy.people.juju.x,42.75);
  const home=WorldScenes.arrival('road','farmGate');
  const fallback=WorldScenes.restorePoint('road',legacy.people.thithi);
  assert.equal(fallback.x,home.x);
  assert.equal(fallback.y,home.y);
  for(const portal of VillageLayout.portals) {
    const arrival=WorldScenes.arrival('road',portal.arrival);
    assert(arrival&&road.canStand(arrival.x,arrival.y),portal.id);
    assert(road.findPath(home,portal,null,portal),portal.id);
    assert(!WorldScenes.portals.road.includes(portal));
  }
  const current=['school','village3'].map(key=>WorldScenes.arrival('road',key));
  let slot={...legacy,people:{juju:{...legacy.people.juju,...current[0]},thithi:{...legacy.people.thithi,...current[1]}}};
  for(let day=1;day<=5;day++) {
    if([1,2,5].includes(day)) {
      assert(LocalGame.write(1,slot));
      slot=LocalGame.read(1);
      assert.equal(slot.time.lastOvernight,day);
      for(const [i,id] of ['juju','thithi'].entries()) {
        const person=slot.people[id];
        assert.equal(person.zone,'road');
        const point=WorldScenes.restorePoint('road',person);
        assert.equal(point.x,current[i].x);
        assert.equal(point.y,current[i].y);
      }
    }
    if(day===5) break;
    slot.time.phase='night';
    slot.time.minutes=GameTime.midnight(day);
    assert(GameTime.overnight(slot.time,slot.farm,Object.values(slot.people),day));
  }
});

test('the village dock shares the same fishing state and restores the original pond as the default',()=>{
  const {Fishing,WorldScenes,VillageLayout,LocalGame}=load();
  const state=Fishing.initial();
  state.rod=true;
  const dock=WorldScenes.maps.road.objects.find(item=>item.id==='river-fishing');
  assert.equal(dock.pondAction,'fish');
  assert(WorldScenes.maps.road.canStand(dock.x,dock.y));
  const water=WorldScenes.maps.road.project(VillageLayout.fishingWater.x,VillageLayout.fishingWater.y);
  assert(VillageLayout.contains(VillageLayout.river,water.x,water.y));
  assert(Fishing.start(state,'thithi',()=>.5,1,'road'));
  assert(!Fishing.start(state,'thithi',()=>.5,1));
  assert.equal(LocalGame.decode({version:LocalGame.version,fishing:state}).fishing.attempt.zone,'road');
  assert.equal(Fishing.tick(state,6,()=>.5),'bite');
  const garden=Fishing.initial();
  garden.rod=true;
  assert(Fishing.start(garden,'thithi',()=>.5,1));
  assert.equal(LocalGame.decode({version:LocalGame.version,fishing:garden}).fishing.attempt.zone,undefined);
});

test('authored village decoration leaves every house approach and reserved gathering place reachable',()=>{
  const {VillageLayout,WorldScenes}=load();
  const {road}=WorldScenes.maps;
  const arrival=WorldScenes.arrival('road','farmGate');
  for(const item of road.furniture.filter(item=>item.type==='village-house')) {
    const door=VillageLayout.door(item);
    const route=road.findPath(arrival,door,null,door);
    assert(route,item.id);
    assert(road.canInteract(route.at(-1)??arrival,door),item.id);
  }
  for(const [name,position] of Object.entries(VillageLayout.gatheringSpots)) {
    const target=VillageLayout.point(position);
    assert(road.canStand(target.x,target.y),name);
    assert(road.findPath(arrival,target),name);
  }
});

test('decorated banks leave solid props on dry land and low planting out of collision',()=>{
  const {VillageLayout,WorldScenes}=load();
  const {road}=WorldScenes.maps;
  const detail=road.furniture.filter(item=>item.id.startsWith('detail-'));
  assert.equal(new Set(detail.map(item=>item.id)).size,detail.length);
  for(const item of detail) {
    assert(item.asset.startsWith('village-final/'),item.id);
    if(item.id.startsWith('detail-verge-')||item.id.startsWith('detail-plant-')) {
      assert.equal(item.blocks(),false,item.id);
    }
    if(item.blocks?.()??true) {
      assert(VillageLayout.contains(VillageLayout.land,...item.at),item.id);
      assert(!VillageLayout.waters.some(body=>VillageLayout.contains(body,...item.at)),item.id);
      assert(!road.canStand(item.x+item.w/2,item.y+item.d/2),item.id);
    }
  }
  assert(VillageLayout.fields.filter(field=>field.garden).length>=6);
});

test('village routes reach negative coordinates, field-house doors and both directions on every landing',()=>{
  const {VillageLayout,WorldScenes}=load();
  const road=WorldScenes.maps.road;
  const home=WorldScenes.arrival('road','farmGate');
  const negative=VillageLayout.point([536,716]);
  assert(negative.x<0&&road.inBounds(negative.x,negative.y));
  assert(road.findPath(home,negative));
  assert(!road.inBounds(road.minX+road.width+.01,1));
  for(const id of ['field-house-west','field-house-east']) {
    const door=VillageLayout.door(road.byId[id]);
    const route=road.findPath(home,door,null,door);
    assert(route&&road.canInteract(route.at(-1),door),id);
  }
  for(const deck of [...VillageLayout.bridges,VillageLayout.dock,VillageLayout.stairs]) {
    const a=VillageLayout.point(deck.near),b=VillageLayout.point(deck.far);
    assert(road.clearSegment(a,b)&&road.clearSegment(b,a),deck.id);
  }
  const water=VillageLayout.point([975,1010]);
  assert(VillageLayout.blocksGroundTap({x:975,y:1010}));
  assert.equal(road.findPath(home,water),null);
  assert.equal(road.nearbyStanding(water,null,.75),null);
});

test('village save restoration moves a blocked actor within its lane and keeps stored progress',()=>{
  const {VillageLayout,WorldScenes,LocalGame,Farm}=load();
  const road=WorldScenes.maps.road, original=road.byId['village-canopy-5'];
  const blocked={x:original.x+original.w/2,y:original.y+original.d/2};
  const farm=Farm.initial();
  farm.money=1764;
  const decoded=LocalGame.decode({version:28,farm,people:{juju:{...blocked,zone:'road'},thithi:{x:5,y:7,zone:'house'}}});
  const restored=WorldScenes.restorePoint('road',decoded.people.juju);
  assert.equal(decoded.farm.money,1764);
  assert(!road.canStand(blocked.x,blocked.y));
  assert(road.canStand(restored.x,restored.y));
  assert(Math.hypot(restored.x-blocked.x,restored.y-blocked.y)<=2);
  assert(road.findPath(WorldScenes.arrival('road','farmGate'),restored));
  const screen=road.project(restored.x,restored.y),roundTrip=road.unproject(screen.x,screen.y);
  assert(Math.hypot(roundTrip.x-restored.x,roundTrip.y-restored.y)<1e-8);
});

test('village catalog uses existing items and seed prices, with producible orders and no direct arbitrage',()=>{
  const {Economy,Kitchen,Farm,Production,VillageNPCs}=load();
  const cheapest=new Map();
  for(const catalog of [Economy.buy,...Object.values(Economy.villageShops).map(shop=>shop.buy)]) {
    for(const [id,item] of Object.entries(catalog)) {
      assert(Object.hasOwn(Kitchen.items,id),id);
      assert(Number.isSafeInteger(item.price)&&item.price>0&&item.stock>0,id);
      if(id.startsWith('seed-')) assert.equal(item.price,Farm.catalog[id.slice(5)].seedPrice,id);
      cheapest.set(id,Math.min(cheapest.get(id)??Infinity,item.price));
    }
  }
  assert.equal(Economy.villageShops['tea-shop'].buy['milk-tea'].price,Kitchen.tea.prices['milk-tea']);
  for(const [id,shop] of Object.entries(Economy.villageShops)) {
    assert(Object.hasOwn(VillageNPCs.byId,shop.npc));
    assert.equal(Economy.shopForNpc(shop.npc),id);
    for(const item of shop.sell) {
      assert(Object.hasOwn(Kitchen.items,item)&&Object.hasOwn(Economy.villageSale,item),item);
      const sale=Economy.villageSale[item];
      if(!sale.individual) assert(sale.price<=(cheapest.get(item)??Infinity)*sale.units,item);
    }
  }
  const outputIds=new Set(Object.values(Production.machines).flatMap(recipe=>Object.keys(recipe.outputs)));
  for(const [id,order] of Object.entries(Economy.villageOrderCatalog)) {
    assert(Object.hasOwn(Economy.villageShops,order.shop),id);
    assert(Number.isSafeInteger(order.reward)&&order.reward>0,id);
    const directCost=Object.entries(order.needs).reduce((sum,[item,count])=>{
      assert(Object.hasOwn(Kitchen.items,item)&&Number.isSafeInteger(count)&&count>0,item);
      assert(item==='fish'||Object.hasOwn(Farm.catalog,item)||outputIds.has(item)||cheapest.has(item),item);
      return sum+count*(cheapest.get(item==='fish'?'common':item)??Infinity);
    },0);
    assert(order.reward<=directCost,id);
  }
});

function villageFixture({money=500}={}) {
  const kits=load();
  const day=1;
  const {WorldScenes,Farm,LocalGame,Economy}=kits;
  const farm=Farm.initial();
  farm.money=money;
  const raw={version:28,farm,done:[],active:'juju',time:{minutes:360,lastOvernight:day,phase:'morning'},
    people:{juju:{...WorldScenes.arrival('road','farmGate'),zone:'road'},thithi:{...WorldScenes.arrival('garden','roadGate'),zone:'garden'}}};
  assert(LocalGame.importSlot(0,raw));
  const slot=LocalGame.read(0);
  const state={...slot,day,phase:'afternoon',context:{farm:slot.farm,fishing:slot.fishing,carriedItems:slot.carriedItems,
    owner:'juju',upgrades:slot.upgrades,connected:true}};
  assert.equal(state.economy.village.prepared,true);
  assert.equal(Economy.citySavings(state.economy,money).target,50000);
  return {state,kits};
}

test('village trades share the wallet, honor stock and capacity, reject stale quotes, and restock at dawn only',()=>{
  const {state,kits:{Economy,LocalGame,Kitchen}}=villageFixture();
  const revision=()=>Economy.villageQuote(state.economy);
  const trade=(kind,id,place,count,quote=revision(),shop='village-market')=>Economy.villageTrade(state,shop,{kind,id,place,count},quote);
  const before=JSON.stringify(state);
  assert(!trade('buy','tomato','juju',6).ok);
  assert(!trade('buy','tomato','juju',0).ok);
  assert(!trade('buy','tomato','juju',1.5).ok);
  assert(!trade('buy','onion','juju',1).ok);
  assert(!trade('buy','tomato','thithi',1).ok);
  assert(!trade('sell','cucumber','pantry',1).ok);
  assert(!trade('buy','tomato','juju',1,revision(),'constructor').ok);
  assert.equal(JSON.stringify(state),before);
  const quote=revision();
  assert(trade('buy','tomato','juju',2,quote).ok);
  assert(!trade('buy','tomato','juju',2,quote).ok);
  assert.equal(state.farm.money,460);
  assert.equal(state.kitchen.stock.juju.tomato,2);
  assert.equal(state.economy.village.stock['village-market'].tomato,3);
  state.context.owner='thithi';
  assert(trade('buy','tomato','thithi',1).ok);
  assert(trade('sell','tomato','thithi',1).ok);
  assert(!trade('sell','tomato','juju',1).ok);
  assert.equal(state.farm.money,455);
  assert.equal(state.kitchen.stock.juju.tomato,2);
  assert(Kitchen.deposit(state.kitchen,state.context,'thithi','carrot',30));
  assert(!trade('buy','tomato','thithi',1).ok);
  const cost=state.farm.money;
  state.farm.money=0;
  assert(!trade('buy','tomato','juju',1).ok);
  state.farm.money=cost;
  assert.equal(state.economy.village.stock['village-market'].tomato,2);
  assert(LocalGame.importSlot(0,state));
  const reloaded=LocalGame.read(0);
  assert.equal(reloaded.farm.money,455);
  assert.equal(reloaded.economy.village.stock['village-market'].tomato,2);
  Economy.advanceDay(reloaded.economy,2,true);
  Economy.prepareVillage(reloaded.economy,2,{fishing:reloaded.fishing});
  assert.equal(reloaded.economy.village.stock['village-market'].tomato,5);
  assert.equal(reloaded.economy.village.orders.length,3);
  reloaded.economy.village.stock['village-market'].tomato=4;
  Economy.advanceDay(reloaded.economy,2,true);
  Economy.prepareVillage(reloaded.economy,2,{fishing:reloaded.fishing});
  assert.equal(reloaded.economy.village.stock['village-market'].tomato,4);
});

test('morning gate and business orders persist independently and pay once with actual stock',()=>{
  const {state,kits:{Economy,WorldScenes,LocalGame,Kitchen,VillageLife}}=villageFixture();
  const {garden}=WorldScenes.maps;
  const target=WorldScenes.farmCustomer;
  const entry=WorldScenes.arrival('garden','roadGate');
  assert(garden.canStand(target.x,target.y));
  const route=garden.findPath(entry,target,null,target);
  assert(route&&garden.canInteract(route.at(-1)??entry,target));
  const gate=state.economy.village.gate;
  const market=Economy.villageOrderCatalog[gate.id];
  assert.equal(market.shop,'village-market');
  assert.equal(Economy.morningCustomer(state.economy,'morning'),'daw_khin');
  assert.equal(Economy.morningCustomer(state.economy,'afternoon'),null);
  const change=(source,id,action,quote=Economy.villageQuote(state.economy))=>Economy.changeVillageOrder(state,source,id,action,quote);
  assert(!change('gate',gate.id,'accept').ok);
  state.phase='morning';
  assert(!change('gate',gate.id,'complete').ok);
  assert(change('gate',gate.id,'accept').ok);
  assert.equal(gate.status,'accepted');
  assert(LocalGame.importSlot(0,state));
  assert.equal(LocalGame.read(0).economy.village.gate.status,'accepted');
  assert(!change('gate',gate.id,'complete').ok);
  assert.equal(state.farm.money,500);
  assert(Kitchen.deposit(state.kitchen,state.context,'juju','tomato',1));
  assert(change('gate',gate.id,'complete').ok);
  assert(!change('gate',gate.id,'complete').ok);
  assert.equal(state.farm.money,548);
  assert.equal(state.kitchen.stock.juju.tomato,0);
  assert.equal(state.kitchen.stock.pantry.carrot,0);
  assert.equal(Economy.morningCustomer(state.economy,'morning'),null);
  const mohinga=state.economy.village.orders.find(entry=>entry.id==='mohinga-rice');
  assert(mohinga);
  assert(change('shop',mohinga.id,'complete').ok);
  assert(!change('shop',mohinga.id,'complete').ok);
  assert.equal(state.farm.money,566);
  assert.equal(state.economy.totals.income,66);
  assert(VillageLife.reward(state.villagePets,'veranda-cat','pet',1).ok);
  assert(LocalGame.importSlot(0,state));
  const saved=LocalGame.read(0);
  assert.equal(saved.economy.village.history.length,2);
  assert.equal(saved.economy.history.filter(entry=>entry.kind==='order').length,2);
  assert.equal(saved.villagePets['veranda-cat'].days.pet,1);
  const expiredQuote=Economy.villageQuote(state.economy);
  Economy.advanceDay(state.economy,2,true);
  Economy.prepareVillage(state.economy,2,{fishing:state.fishing});
  state.day=2;
  assert(!change('gate',state.economy.village.gate.id,'accept',expiredQuote).ok);
  assert(change('gate',state.economy.village.gate.id,'decline').ok);
  assert.equal(state.farm.money,566);
  assert.equal(state.economy.village.history.length,2);
});

test('daily village requests rotate across eligible professions and unlock only after acquisition',()=>{
  const {Economy}=load();
  const seen=new Set();
  for(let day=1;day<=60;day++) {
    const early=Economy.initial(day);
    Economy.prepareVillage(early,day,{fishing:{rod:false}});
    for(const {id} of [...early.village.orders,early.village.gate]) {
      assert.equal(Economy.villageOrderCatalog[id].requires,null,id);
    }
    const developed=Economy.initial(day);
    const installed={orderedDay:1,dueDay:2,installedDay:Math.min(day,2),paid:1};
    for(const id of ['riceMill','riceGrinder','noodlePress','oilPress','chickenCoop']) developed.equipment[id]=installed;
    developed.flock.push({id:'hen-1',...installed});
    Economy.prepareVillage(developed,day,{fishing:{rod:true}});
    const orders=[...developed.village.orders,developed.village.gate];
    assert.equal(new Set(orders.map(({id})=>Economy.villageOrderCatalog[id].shop)).size,orders.length);
    for(const {id} of orders) seen.add(id);
  }
  assert.deepEqual([...seen].sort(),Object.keys(Economy.villageOrderCatalog).sort());
});

test('village production and catch sales preserve progress, historical equipment payments and city savings',()=>{
  const {state,kits:{Economy,Production,Fishing,Kitchen,LocalGame}}=villageFixture({money:49980});
  state.economy.equipment.riceMill={orderedDay:1,installedDay:1,dueDay:2,paid:5000};
  assert(Kitchen.deposit(state.kitchen,state.context,'pantry','paddy',3));
  assert(Production.start(state.production,'riceMill','mill',state).ok);
  assert(!Production.collect(state.production,'riceMill',state).ok);
  assert(Production.tick(state.production,40));
  assert(Production.collect(state.production,'riceMill',state).ok);
  assert(!Production.collect(state.production,'riceMill',state).ok);
  assert.equal(Kitchen.amount(state.kitchen,state.context,'pantry','paddy'),0);
  const sell=(shop,id,place,count,specimenId)=>Economy.villageTrade(state,shop,{kind:'sell',id,place,count,specimenId},Economy.villageQuote(state.economy));
  assert(sell('east-mohinga','rice','pantry',2).ok);
  assert(sell('field-trade','broken-rice','pantry',1).ok);
  assert.equal(state.farm.money,50005);
  Economy.noteCityMilestone(state.economy,state.farm.money);
  assert(Economy.citySavings(state.economy,state.farm.money).reached);
  assert(Fishing.addLegacy(state.fishing,'common','juju',1));
  const fish=Fishing.at(state.fishing,'juju')[0];
  assert(sell('fish-trade','common','juju',1,fish.id).ok);
  assert(!sell('fish-trade','common','juju',1,fish.id).ok);
  state.farm.money=49000;
  assert(LocalGame.importSlot(0,state));
  const saved=LocalGame.read(0);
  assert.equal(saved.economy.equipment.riceMill.paid,5000);
  assert.equal(saved.economy.village.stock['village-market'].tomato,5);
  assert.equal(saved.economy.cityReached,true);
  assert.equal(saved.farm.money,49000);
  assert.equal(Fishing.at(saved.fishing,'juju').length,0);
});

test('loaded scene lighting follows the saved day and phase without a separate clock',()=>{
  const {WorldLighting,GameTime,LocalGame,WorldScenes,Farm}=load();
  const farm=Farm.initial();
  farm.money=1785;
  for(const [day,zone,phase,preset] of [[1,'road','morning','dawn'],[2,'garden','afternoon','day'],
    [5,'house','night','night']]) {
    const minute=(day-1)*GameTime.config.minutesPerDay+GameTime.phaseOf(phase).at;
    const juju=zone==='house'?{x:6,y:8}:WorldScenes.arrival(zone,zone==='road'?'farmGate':'porch');
    assert(LocalGame.importSlot(0,{version:28,done:[],farm,active:'juju',
      people:{juju:{...juju,zone},thithi:{x:6,y:5,zone:'house'}},time:{lastOvernight:day,phase,minutes:minute}}));
    const saved=LocalGame.read(0);
    assert.equal(saved.time.minutes,minute);
    assert.equal(saved.people.juju.zone,zone);
    assert.equal(saved.farm.money,1785);
    assert.equal(WorldLighting.controller().update(saved.time.minutes,0).id,preset);
  }
});

test('each village residence and field house has an audited sprite-local light layout',()=>{
  const {WorldScenes,NightLighting,SweetHomePackData,VillageLayout}=load();
  const homes=WorldScenes.maps.road.furniture.filter(item=>item.type==='village-house'||item.art==='field_house');
  assert.equal(homes.length,23);
  const descriptors=homes.map(item=>{
    assert(Object.hasOwn(NightLighting.occupancy,item.id),item.id);
    const art=SweetHomePackData.assets[item.asset];
    const fit={scale:item.size/(art.bounds[2]-art.bounds[0])};
    const source=NightLighting.sources(item,art,fit,...item.at);
    assert(source.house&&source.windows.length,item.id);
    const [ax,ay]=item.anchor??art.anchor;
    const [x,y]=item.at;
    for(const [left,top,width,height,tilt] of [...source.windows,...(source.door?[source.door]:[])]) {
      const px=(left-x)/fit.scale+ax,py=(top-y)/fit.scale+ay;
      assert(px>=0&&px+width/fit.scale<=art.size[0],item.id);
      assert(py+Math.min(0,tilt)/fit.scale>=0&&py+(height+Math.max(0,tilt))/fit.scale<=art.size[1],item.id);
    }
    const moved=NightLighting.sources(item,art,fit,x+18,y-32);
    assert(Math.abs(moved.windows[0][0]-source.windows[0][0]-18)<1e-9);
    assert(Math.abs(moved.windows[0][1]-source.windows[0][1]+32)<1e-9);
    return source;
  });
  assert.equal(descriptors.filter(source=>source.strength>0).length,19);
  assert(new Set(descriptors.map(source=>source.strength)).size>8);
  assert.notDeepEqual(descriptors[0].windows[0],descriptors[1].windows[0]);
  const [upper,lower]=VillageLayout.bridges.map(({object})=>object);
  const bridgeLight=item=>NightLighting.sources(item,SweetHomePackData.assets[item.asset],{scale:.2},...item.at);
  assert.equal(bridgeLight(upper),null);
  assert.equal(bridgeLight(lower).windows.length,2);
});
