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
  const modules=['systems/time','systems/laundry','systems/options','systems/energy','systems/world','systems/housekeeping','systems/fishing',
    'systems/farm','systems/kitchen','systems/repair','systems/merchant','systems/economy','systems/plates','systems/routine','systems/onboarding','systems/scenes','systems/outdoors','systems/carry','scenes/dishes','systems/lucky','systems/chapter','systems/save','ui/world-targets'];
  for(const module of modules) {
    const file=path.join(root,'src',module+'.js');
    vm.runInContext(fs.readFileSync(file,'utf8'),context,{filename:file});
  }
  return vm.runInContext('({Farm,Fishing,Housekeeping,DishScene,Plates,LocalGame,WorldScenes,CharacterEnergy,GameTime,GameOptions,Onboarding,DailyRoutine,Laundry,Kitchen,House,WorldTargets,Economy,MerchantNPC,OutdoorProgress,Repair,CarryItems,Lucky,ChapterStory})',context);
}

test('the Day 1 pouch, crop durations and yields match the approved settings',()=>{
  const {Farm}=load();
  const rows=[
    ['tomato',3,10,5,15],['potato',2,5,3,10],['carrot',2,5,3,12],
    ['cucumber',3,8,4,12],['chili',3,8,6,8],
  ];
  const farm=Farm.initial();
  assert.equal(farm.plots.length,8);
  assert.equal(Object.values(farm.seeds).reduce((a,b)=>a+b),0);
  assert.equal(Farm.discover(farm),true);
  assert.equal(Farm.discover(farm),false);
  assert.deepEqual({...farm.seeds},{tomato:2,potato:2,carrot:2,cucumber:1,chili:1,eggplant:0});
  for(const [index,[id,days,seedPrice,qty,price]] of rows.entries()) {
    const crop=Farm.crops[id];
    assert.deepEqual([crop.days,crop.seedPrice,crop.yield,crop.price],[days,seedPrice,qty,price]);
    Farm.apply(farm,index,'hoe',id);
    Farm.apply(farm,index,'seed',id);
    farm.water=6;
    for(let day=1;day<=days;day++) {
      Farm.apply(farm,index,'water',id);
      Farm.tick(farm,1440);
      assert.equal(Farm.stage(farm.plots[index])==='harvestable',day===days);
    }
    const results=Farm.apply(farm,index,'hands',id);
    assert.equal(results.yield,qty);
    assert.equal(farm.harvest[id],qty);
    assert.equal(farm.plots[index].crop,null);
    assert.equal(Farm.apply(farm,index,'hands',id).yield,undefined);
    assert.equal(farm.harvest[id],qty);
  }
});

test('a cast resolves once and holds its bite while its owner is away',()=>{
  const {Fishing}=load();
  const fish=Fishing.initial();
  fish.rod=true;
  const rolls=[.3,.70];
  assert.equal(Fishing.start(fish,'thithi',()=>rolls.shift()),true);
  assert.equal(rolls.length,0);
  assert.equal(Fishing.start(fish,'juju'),false);
  assert.equal(Fishing.tick(fish,10,false),'bite');
  assert.equal(Fishing.tick(fish,20,false),null);
  const restored=Fishing.restore(fish);
  assert.equal(restored.attempt.remaining,4.5);
  assert.equal(Fishing.reel(restored,'juju'),null);
  assert.equal(Fishing.reel(restored,'thithi'),'golden');
  assert.equal(Fishing.reel(restored,'thithi'),null);
  assert.equal(restored.inventory.golden,1);
  assert.equal(Fishing.total(restored),1);
  restored.inventory.golden=0;
  assert.equal(Fishing.total(Fishing.restore(restored)),1);
  for(const [roll,result] of [[.549,'common'],[.55,'large'],[.70,'golden'],[.75,'none']]) {
    assert.equal(Fishing.outcome(()=>roll),result);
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
    assert.equal(loaded.farm.plots[0].moisture,720);
    assert.equal(loaded.farm.seeds.eggplant,3);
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

test('legacy casts retain their remaining time and empty hooks never add fish',()=>{
  const {Fishing,LocalGame}=load({version:4,fishing:{rod:true,inventory:{common:2},totalCaught:2,
    attempt:{owner:'thithi',result:'none',phase:'waiting',remaining:2.1}}});
  const {fishing}=LocalGame.read(0);
  assert.equal(fishing.attempt.remaining,2.1);
  assert.equal(fishing.attempt.wait,Fishing.duration.max);
  assert.equal(Fishing.tick(fishing,2.5,false),'bite');
  assert.equal(Fishing.tick(fishing,8,false),null);
  assert.equal(Fishing.reel(fishing,'thithi'),'none');
  assert.equal(Fishing.total(fishing),2);
  assert.equal(fishing.inventory.common,2);
  assert.equal(fishing.attempt,null);

  assert.equal(Fishing.start(fishing,'thithi',()=>.2),true);
  assert.equal(fishing.attempt.wait,6);
  Fishing.tick(fishing,1,true);
  const restored=Fishing.restore(fishing);
  assert.equal(restored.attempt.wait,6);
  assert.equal(restored.attempt.remaining,5);
  assert.equal(Fishing.tick(restored,5,true),'bite');
  assert.equal(Fishing.tick(restored,Fishing.duration.bite,true),'escaped');
  assert.equal(Fishing.total(restored),2);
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

test('overnight applies only unseen watered minutes, restores energy, and is idempotent after reload',()=>{
  const {Farm,GameTime,LocalGame}=load();
  const farm=Farm.initial();
  farm.money=19;
  farm.harvest.potato=3;
  farm.milestones.push('water');
  farm.plots[0]={crop:'tomato',soil:'tilled',growth:192,moisture:720};
  farm.plots[1]={crop:'potato',soil:'tilled',growth:713,moisture:0};
  farm.plots[2]={crop:'carrot',soil:'tilled',growth:Farm.duration('carrot'),moisture:0};
  const time={minutes:1440,lastOvernight:1};
  const people=[{energy:27,sleeping:true,rest:null},{energy:51,rest:{remaining:12},sleeping:false}];
  assert(GameTime.overnight(time,farm,people,1));
  assert.equal(time.minutes,1800);
  assert.equal(farm.plots[0].growth,552);
  assert.equal(farm.plots[0].moisture,0);
  assert.equal(farm.plots[1].growth,713);
  assert.equal(Farm.stage(farm.plots[2]),'harvestable');
  assert.equal(farm.milestones.length,0);
  assert.deepEqual(people.map(person=>person.energy),[100,100]);
  assert(people.every(person=>!person.sleeping&&!person.rest));
  assert(LocalGame.write(0,{farm,time,done:['dust'],people:{juju:{x:6,y:8},thithi:{x:8,y:5}}}));
  const restored=LocalGame.read(0);
  assert.equal(GameTime.overnight(restored.time,restored.farm,people,1),false);
  assert.equal(restored.farm.plots[0].growth,552);
  assert.equal(restored.farm.harvest.potato,3);
  assert.equal(restored.farm.money,19);
  assert(restored.done.includes('dust'));
});

function rackPlate(Plates,inventory,item) {
  if(item.stage==='dirty') assert(Plates.wash(inventory,item,'soaped'));
  if(item.stage==='soaped') {
    item.marks=[1,1,1,1];
    assert(Plates.wash(inventory,item,'scrubbed'));
  }
  if(item.stage==='scrubbed') assert(Plates.wash(inventory,item,'rinsed'));
  assert(Plates.wash(inventory,item,'clean'));
  assert(!Plates.wash(inventory,item,'clean'));
}

test('manual bedtime updates exact dirty and clean plate requirements as each physical plate is put away',()=>{
  const {Plates,Laundry,DailyRoutine}=load();
  const routine=DailyRoutine.initial(3,1200);
  routine.meals.lunch.status='completed';
  routine.dishSkips=2;
  routine.laundrySkips=2;
  const minute=2*1440+1200;
  const plates=Plates.initial();
  assert(Plates.serve(plates,2));
  Plates.leaveUsed(plates);
  assert.equal(Plates.collectUsed(plates,'thithi'),2);
  assert(Plates.serve(plates,2));
  Plates.leaveUsed(plates);
  const clothes=Laundry.restore(null,3);
  clothes.items[0].phase='squeezed';
  clothes.items[0].location='hand:juju';
  clothes.items[1].phase='soaped';
  clothes.items[1].location='basin';
  const remaining=()=>[...DailyRoutine.bedtime(routine,clothes,Plates.backlog(plates),minute).requirements];
  assert.deepEqual(remaining(),['Share dinner at 9:00 PM.','Wash and hang 1 outfit.','Hang 1 damp outfit.',
    'Wash 4 plates (2 on the table, 2 with Thihan).']);
  routine.meals.dinner.status='completed';
  for(const outfit of clothes.items) outfit.phase='hung';
  assert.equal(Plates.collectUsed(plates,'juju'),2);
  assert.equal(Plates.unload(plates,'juju'),2);
  assert.equal(Plates.unload(plates,'thithi'),2);
  assert.deepEqual(remaining(),['Wash 4 plates (4 at the sink).']);
  for(const item of Plates.at(plates,'sink')) rackPlate(Plates,plates,item);
  assert.deepEqual(remaining(),['Put away 4 plates (4 on the rack).']);
  assert.equal(Plates.store(plates,'juju'),0);
  assert.equal(Plates.collectClean(plates,'juju'),4);
  assert.deepEqual(remaining(),['Put away 4 plates (4 with Juju).']);
  assert.equal(Plates.store(plates,'thithi'),0);
  assert.equal(Plates.store(plates,'juju'),4);
  assert.deepEqual(remaining(),[]);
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
  assert.equal(migrated.farm.harvest.tomato,5);
  assert.equal(migrated.people.thithi.energy,55);
  assert.equal(migrated.fishing.inventory.common,1);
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
  assert.equal(LocalGame.read(0).version,11);
});

test('seven consecutive midnight checkpoints advance once with pending household work',()=>{
  const {GameTime,DailyRoutine,LocalGame,Laundry,Plates,Farm,Fishing,Kitchen}=load();
  let data={farm:Farm.initial(),time:GameTime.initial(),done:['paper'],laundryState:Laundry.restore(null,1),
    plates:Plates.initial(),
    routine:DailyRoutine.initial(1,480),people:{juju:{energy:13},thithi:{energy:24}},fishing:Fishing.initial(),kitchen:Kitchen.initial()};
  assert(Plates.serve(data.plates,2));
  Plates.leaveUsed(data.plates);
  Plates.collectUsed(data.plates,'juju');
  Plates.unload(data.plates,'juju');
  const [partial,rinsed]=Plates.at(data.plates,'sink');
  assert(Plates.wash(data.plates,partial,'soaped'));
  partial.marks=[.6,.25,0,0];
  rackPlate(Plates,data.plates,rinsed);
  data.farm.money=271;
  data.farm.harvest.tomato=5;
  data.farm.plots[0]={soil:'tilled',crop:'potato',growth:80,moisture:500};
  data.fishing.inventory.common=2;
  const garment=data.laundryState.items[0];
  data.laundryState.basin=true;
  data.laundryState.soap=true;
  Object.assign(garment,{phase:'soaped',location:'basin',marks:[.3,0,0,0]});
  Object.assign(data.routine.meals.dinner,{recipe:'rice',portions:2});
  assert(Kitchen.start(data.kitchen,{farm:data.farm,fishing:data.fishing},'rice','juju','manual',null));
  assert(Kitchen.progress(data.kitchen.job,.8));
  Kitchen.progress(data.kitchen.job,.25);
  for(let day=1;day<=7;day++) {
    data.time.minutes=GameTime.midnight(day);
    assert(GameTime.atMidnight(data.time));
    assert(!GameTime.overnight(data.time,data.farm,Object.values(data.people),day+1));
    assert(DailyRoutine.bedtime(data.routine,data.laundryState,Plates.backlog(data.plates),data.time.minutes).requirements.length);
    const raw={...data,routine:{...data.routine,grace:true},version:10};
    assert.equal(LocalGame.decode(raw).routine.grace,undefined);
    assert(GameTime.overnight(data.time,data.farm,Object.values(data.people),day));
    data.routine=DailyRoutine.morning(data.routine,true,true);
    Laundry.change(data.laundryState,day+1);
    assert(LocalGame.write(0,data));
    const loaded=LocalGame.read(0);
    assert.equal(loaded.time.lastOvernight,day+1);
    assert.equal(GameTime.format(loaded.time.minutes),'6:00 AM');
    assert(!GameTime.atMidnight(loaded.time));
    assert(!GameTime.overnight(loaded.time,loaded.farm,Object.values(loaded.people),day));
    assert.equal(loaded.farm.money,271);
    assert.equal(loaded.farm.harvest.tomato,5);
    assert.equal(loaded.farm.plots[0].growth,440);
    assert.equal(loaded.fishing.inventory.common,2);
    assert.equal(loaded.plates.items[0].marks[0],.6);
    assert.equal(loaded.plates.items[1].location,'rack');
    assert.deepEqual(Array.from(loaded.plates.items,item=>item.id),['plate-01','plate-02','plate-03','plate-04']);
    assert.equal(loaded.laundryState.items[0].marks[0],.3);
    assert(loaded.laundryState.basin);
    assert(loaded.laundryState.soap);
    assert.equal(loaded.laundryState.items.length,2*(day+1));
    assert.equal(loaded.kitchen.job.step,1);
    assert.equal(loaded.kitchen.job.progress,.25);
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
  assert.equal(LocalGame.list()[0].time,'11:58 PM');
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

test('routine crosses event boundaries once, and Day 1 skips expired breakfast',()=>{
  const {DailyRoutine,GameTime,Laundry}=load();
  const state=DailyRoutine.initial(1,480);
  assert.equal(state.meals.breakfast.status,'completed');
  assert.equal(DailyRoutine.cross(state,539).length,0);
  assert.equal(DailyRoutine.cross(state,540).join(),'prepLunch');
  assert.equal(state.meals.lunch.status,'queued');
  assert.equal(DailyRoutine.cross(state,661).join(),'lunch');
  assert.equal(state.meals.lunch.status,'required');
  assert.equal(DailyRoutine.cross(state,661).length,0);
  assert(DailyRoutine.cross(state,1120).includes('laundry'));
  assert(!state.merchant);
  assert(DailyRoutine.cross(state,1261).includes('dinner'));
  assert(!state.merchant);
  const restored=DailyRoutine.restore(JSON.parse(JSON.stringify(state)),{minutes:1261,lastOvernight:1});
  assert.equal(DailyRoutine.cross(restored,1261).length,0);
  assert.equal(GameTime.clockRate('normal','slow'),.3);
  assert.equal(GameTime.clockRate('relaxed','paused'),0);
  const clothes=Laundry.restore(null,1);
  assert.equal(Laundry.dirty(clothes).length,2);
  assert(!Laundry.change(clothes,1));
  assert(Laundry.change(clothes,2));
  assert.equal(clothes.outfits.juju,1);
  assert.equal(Laundry.dirty(clothes).length,4);
  const next=DailyRoutine.morning(DailyRoutine.morning(state,true,true),true,true);
  assert.equal(next.laundrySkips,2);
  const bedtime=DailyRoutine.bedtime(next,clothes,{total:1,sink:1},360+2*1440);
  assert(bedtime.requirements.includes('Wash and hang 4 outfits.'));
});

test('handwashing saves each garment and charges only collection, squeezing and hanging',()=>{
  const {Laundry}=load();
  const state=Laundry.restore(null,1);
  const item=state.items[0];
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
  context.farm.harvest.tomato=2;
  assert(Kitchen.transfer(kitchen,context,'basket','pantry','tomato',2));
  assert.equal(context.farm.harvest.tomato,0);
  assert.equal(Kitchen.amount(kitchen,context,'pantry','tomato'),2);
  assert.equal(Kitchen.transfer(kitchen,context,'pantry','fridge','tomato',3),false);
  assert(Kitchen.start(kitchen,context,'soup','juju','auto','lunch'));
  assert.equal(Kitchen.start(kitchen,context,'soup','thithi','manual','lunch'),false);
  const restored=Kitchen.restore(JSON.parse(JSON.stringify(kitchen)));
  assert.equal(Kitchen.amount(restored,context,'fridge','tomato'),0);
  const routine=DailyRoutine.initial(1,660);
  for(let i=0;i<Kitchen.phases.length;i++) assert(Kitchen.progress(restored.job,30));
  assert(Kitchen.finish(restored,routine));
  assert.equal(Kitchen.finish(restored,routine),null);
  assert.equal(routine.meals.lunch.portions,2);
  assert.equal(routine.meals.lunch.status,'required');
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
      assert(Plates.serve(plates,2));
      assert(!Plates.serve(plates,2));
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
    assert(!Plates.serve(plates,2));
    for(const item of Plates.at(plates,'sink')) rackPlate(Plates,plates,item);
    assert.equal(Plates.at(plates,'rack').length,4);
    assert(!Plates.serve(plates,2));
    assert.equal(Plates.collectClean(plates,'thithi'),4);
    assert.equal(Plates.collectClean(plates,'thithi'),0);
    assert.equal(Plates.at(plates,'rack').length,0);
    const time={minutes:GameTime.midnight(day),lastOvernight:day};
    const people={juju:{},thithi:{}};
    assert(GameTime.overnight(time,Farm.initial(),Object.values(people),day));
    assert(LocalGame.write(0,{time,routine:DailyRoutine.morning(routine,false,true),farm:{},people,done:[],plates}));
    plates=LocalGame.read(0).plates;
    assert.deepEqual(Array.from(Plates.cleanHeld(plates,'thithi'),item=>item.id),ids);
    assert.equal(Plates.store(plates,'thithi'),4);
    assert.equal(Plates.store(plates,'thithi'),0);
    assert.deepEqual(Array.from(Plates.at(plates,'cupboard'),item=>item.id),ids);
  }
  assert.equal(plates.washed,32);
});

test('a cast suspended during a meal keeps its bite and resumes without charging for a new attempt',()=>{
  const {Fishing}=load();
  const raw={rod:true,attempt:{owner:'thithi',phase:'bite',remaining:4,result:'common',suspended:true}};
  const restored=Fishing.restore(raw);
  assert.equal(Fishing.tick(restored,150,true),null);
  assert.equal(Fishing.reel(restored,'thithi'),null);
  assert.equal(restored.attempt.remaining,4);
  restored.attempt.suspended=false;
  assert.equal(Fishing.reel(restored,'thithi'),'common');
  assert.equal(restored.inventory.common,1);
  assert.equal(Fishing.reel(restored,'thithi'),null);
});

test('repair materials use one aggregate balance across the storage transfer UI',()=>{
  const {Kitchen,Farm,Fishing}=load();
  let wood=4;
  const context={farm:Farm.initial(),fishing:Fishing.initial(),materials:()=>({wood,stone:2})};
  const kitchen=Kitchen.initial();
  assert(Kitchen.transfer(kitchen,context,'basket','pantry','wood',3));
  assert.equal(Kitchen.amount(kitchen,context,'pantry','wood'),3);
  assert.equal(Kitchen.amount(kitchen,context,'basket','wood'),1);
  assert.equal(Kitchen.transfer(kitchen,context,'pantry','fridge','wood',1),false);
  wood=1;
  assert.equal(Kitchen.amount(kitchen,context,'pantry','wood'),1);
  assert(Kitchen.transfer(kitchen,context,'pantry','basket','wood',1));
  assert.equal(Kitchen.amount(kitchen,context,'basket','wood'),1);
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
  for(const [zone,id,point] of [
    ['house','garden-door',[5.3,WorldScenes.maps.house.depth+.53,-16]],
    ['garden','house-door',[7.35,13.48,40]],
    ['garden','yard-gate',[13.3,21.77,60]],
    ['road','farm-gate',[4.3,2.03,55]],
  ]) {
    const map=WorldScenes.maps[zone];
    const portals=WorldScenes.portals[zone];
    const artwork=map.project(...point);
    assert.equal(WorldTargets.objectAt(artwork,map,portals)[0]?.id,id);
  }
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

test('the heart can request a daily meal before schedule and keep the request through saves',()=>{
  const {DailyRoutine}=load();
  const state=DailyRoutine.initial(1,480);
  assert.equal(DailyRoutine.requestMeal(state),'lunch');
  assert.equal(state.meals.lunch.status,'queued');
  const restored=DailyRoutine.restore(JSON.parse(JSON.stringify(state)),{minutes:480,lastOvernight:1});
  assert.equal(restored.requestedMeal,'lunch');
  assert.equal(DailyRoutine.readyMeal(restored),undefined);
  restored.meals.lunch.portions=2;
  assert.equal(DailyRoutine.readyMeal(restored), 'lunch');
  assert.equal(DailyRoutine.readyMeal(restored,659),undefined);
  assert.equal(DailyRoutine.readyMeal(restored,660),'lunch');
});

test('automatic cooks approach the burners from the working side of the stove',()=>{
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
    addHammer:count=>OutdoorProgress.addHammer(outdoors,count),hasHammer:()=>outdoors.hammer,
    takeCrop:(id,count)=>CarryItems.takeCrop(carriedItems,id,count,'thithi')};
  const state={day,minutes,economy:Economy.initial(day),farm,fishing,kitchen,outdoors,carriedItems,context,
    story:{rentPaid:false,luckyAdopted:false}};
  return {...systems,state,buy:(id,count)=>Economy.trade(state,{kind:'buy',id,count,place:'basket'}),
    sell:(id,count,place='basket')=>Economy.trade(state,{kind:'sell',id,count,place})};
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
  const {road}=WorldScenes.maps;
  const stall=road.objects.find(item=>item.kind==='merchant');
  const arrival=WorldScenes.arrival('road','farmGate');
  const path=road.findPath(arrival,road.center(stall),null,stall);
  assert(path?.length>0);
  assert(road.canInteract(path.at(-1),stall));
});

test('shop checks hours, funds, stock, quantities, capacity and Lucky before changing the basket',()=>{
  const {Economy,state,buy}=merchantFixture();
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
  state.farm.seeds.tomato=98;
  assert.equal(buy('seed-tomato',2).ok,false);
  assert.equal(state.economy.stock['seed-tomato'],10);
  assert.equal(state.economy.history.length,0);
  assert.equal(buy('seed-tomato',1).ok,true);
  assert.equal(state.farm.seeds.tomato,99);
  assert.equal(state.economy.stock['seed-tomato'],9);
  assert.equal(state.farm.money,490);
  assert.equal(state.economy.totals.expenses,10);
  state.story.luckyAdopted=true;
  assert(buy('dog-food',1).ok);
});

test('market sells from each real inventory and deducts matching carried baskets',()=>{
  const {Economy,CarryItems,state,sell}=merchantFixture();
  state.farm.harvest.tomato=2;
  CarryItems.addHarvest(state.carriedItems,'thithi','tomato',2);
  state.fishing.inventory.golden=1;
  state.kitchen.stock.pantry.potato=2;
  state.kitchen.stock.fridge['meal-soup']=2;
  state.kitchen.stock.fridge['meal-market']=2;
  const options=Economy.offers(state.economy,state.kitchen,state.context,false,'sell');
  assert(options.some(row=>row.id==='tomato'&&row.place==='basket'&&row.available===2));
  assert(options.some(row=>row.id==='potato'&&row.place==='pantry'));
  assert(options.some(row=>row.id==='meal-soup'&&row.place==='fridge'&&row.available===1&&row.units===2));
  assert.equal(sell('potato',1).ok,false);
  assert.equal(sell('tomato',3).ok,false);
  assert.equal(sell('meal-market',1,'fridge').ok,false);
  assert.equal(sell('meal-emergency',1,'fridge').ok,false);
  assert(sell('tomato',2).ok);
  assert(sell('golden',1).ok);
  assert(sell('potato',1,'pantry').ok);
  assert(sell('meal-soup',1,'fridge').ok);
  assert.equal(sell('meal-soup',1,'fridge').ok,false);
  assert.equal(state.farm.money,640);
  assert.equal(state.economy.totals.income,140);
  assert.equal(state.farm.harvest.tomato,0);
  assert.equal(state.carriedItems.entries.length,0);
  assert.equal(state.fishing.inventory.golden,0);
  assert.equal(state.kitchen.stock.pantry.potato,1);
  assert.equal(state.kitchen.stock.fridge['meal-soup'],0);
});

test('grocery and material purchases feed the existing kitchen, storage and repair ledgers',()=>{
  const {state,buy,Kitchen,DailyRoutine,OutdoorProgress,Repair,sell}=merchantFixture();
  assert(buy('common',1).ok);
  assert(buy('wood',2).ok);
  assert(buy('stone',1).ok);
  assert(buy('meal-market',2).ok);
  assert(buy('dish-soap',1).ok);
  assert(Kitchen.transfer(state.kitchen,state.context,'basket','pantry','dish-soap',1));
  assert.equal(state.kitchen.stock.pantry['dish-soap'],1);
  assert.equal(OutdoorProgress.materials(state.outdoors).wood,2);
  assert(buy('nails',2).ok);
  assert(buy('hammer',1).ok);
  assert(!buy('hammer',1).ok);
  assert(Repair.start(state.outdoors,state.kitchen.stock.pantry,'fence',{id:'thithi',energy:100},2).ok);
  assert.equal(Repair.tick(state.outdoors,6)[0].id,'fence');
  assert.equal(OutdoorProgress.materials(state.outdoors).wood,0);
  assert(Kitchen.start(state.kitchen,state.context,'grilled','juju','auto','dinner'));
  assert.equal(Kitchen.amount(state.kitchen,state.context,'basket','common'),0);
  assert.equal(sell('common',1).ok,false);
  assert(Kitchen.transfer(state.kitchen,state.context,'basket','fridge','meal-market',2));
  const day=DailyRoutine.initial(2,1200);
  assert(Kitchen.fromFridge(state.kitchen,day,'lunch'));
  assert.equal(day.meals.lunch.portions,2);
  assert.equal(state.kitchen.stock.fridge['meal-market'],0);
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
  assert.equal(restored.kitchen.stock.basket.rice,2);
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
  assert.equal(Farm.apply(farm,0,'hands',null).yield,5);
  assert.equal(farm.money,500);
  assert.equal(farm.harvest.tomato,5);
});

test('market notifications cross skipped minutes once and survive pending or delivered reloads',()=>{
  const {DailyRoutine,Economy,LocalGame}=load();
  const day=2,offset=1440;
  const state=DailyRoutine.initial(day,658);
  const open=DailyRoutine.cross(state,offset+668);
  assert.deepEqual([...open],['lunch','merchantOpen']);
  assert.equal(state.meals.lunch.status,'required');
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
  state.kitchen.stock={basket:{},pantry:{},fridge:{tomato:1,carrot:1}};
  state.farm.plots[0]={soil:'tilled',crop:'potato',growth:Farm.duration('potato'),moisture:0};
  const harvest=Farm.apply(state.farm,0,'hands',null);
  CarryItems.addHarvest(state.carriedItems,'thithi','potato',harvest.yield);
  assert.equal(harvest.yield,3);
  assert.equal(Economy.saleRisksMeal(state.kitchen,state.context,routine,{id:'carrot',units:1},1),true);
  assert.equal(Economy.saleRisksMeal(state.kitchen,state.context,routine,{id:'potato',units:1},2),false);
  assert(Kitchen.start(state.kitchen,state.context,'stew','juju','auto','dinner'));
  assert.equal(Kitchen.amount(state.kitchen,state.context,'basket','potato'),2);
  assert.equal(sell('potato',3).ok,false);
  assert(sell('potato',2).ok);
  assert.equal(state.farm.harvest.potato,0);
  assert.equal(state.carriedItems.entries.length,0);
  assert.equal(state.farm.money,520);
  assert.equal(state.kitchen.job.reserved.find(item=>item.id==='potato').count,1);
});

test('an older ripe crop adopts the new yield and already harvested stock is unchanged',()=>{
  const {LocalGame,Farm}=load({version:7,time:{minutes:480},farm:{harvest:{chili:4},plots:[{soil:'tilled',crop:'chili',growth:4320}]}});
  const {farm}=LocalGame.read(0);
  assert.equal(farm.harvest.chili,4);
  assert.equal(Farm.apply(farm,0,'hands',null).cost,5);
  assert.equal(farm.harvest.chili,10);
});

test('repairs validate story, hammer, goods and energy, then persist separate real-time jobs and reservations',()=>{
  const {Repair,OutdoorProgress,Kitchen,WorldScenes,LocalGame,state,buy}=merchantFixture();
  const {outdoors,kitchen,context}=state;
  const thihan={id:'thithi',energy:80},juju={id:'juju',energy:80};
  const start=(id,person,day=2)=>Repair.start(outdoors,kitchen.stock.pantry,id,person,day);
  const allDebris=WorldScenes.debris.map(item=>item.id);
  assert.match(start('doghouse',thihan,3).message,/Day 4/);
  assert.match(start('doghouse',thihan,4).message,/weed/);
  assert.match(start('fence',thihan).message,/hammer/);
  assert(OutdoorProgress.takeStarterKit(outdoors));
  assert(!OutdoorProgress.takeStarterKit(outdoors));
  assert.match(start('fence',thihan).message,/missing materials/);
  outdoors.cleared.push(...allDebris);
  assert.match(start('fence',{...thihan,energy:9}).message,/energy/);
  assert.equal(OutdoorProgress.materials(outdoors).wood,4);
  assert(Kitchen.transfer(kitchen,context,'basket','pantry','wood',3));
  assert.equal(start('fence',thihan).energy,10);
  assert.equal(kitchen.stock.pantry.wood,2);
  assert.equal(OutdoorProgress.materials(outdoors).nails,0);
  assert.equal(outdoors.spent.wood,0);
  assert(!start('fence',juju).ok);
  assert(buy('wood',7).ok);
  assert(buy('nails',8).ok);
  assert.equal(start('shed',thihan).ok,false);
  assert.equal(start('shed',juju).energy,15);
  assert.equal(Repair.tick(outdoors,3).length,0);
  const snapshot={...state,time:{minutes:state.minutes,lastOvernight:2},done:[],
    people:{juju:{zone:'garden',energy:65},thithi:{zone:'garden',energy:70}}};
  assert(LocalGame.write(0,snapshot));
  const restored=LocalGame.read(0);
  assert.equal(restored.people.thithi.energy,70);
  assert.equal(restored.outdoors.repairs.fence.remaining,3);
  assert.equal(restored.outdoors.repairs.shed.remaining,5);
  assert.equal(OutdoorProgress.materials(restored.outdoors).wood,4);
  assert.deepEqual([...Repair.tick(restored.outdoors,3)].map(entry=>entry.id),['fence']);
  assert.equal(restored.outdoors.spent.wood,2);
  assert.deepEqual([...Repair.tick(restored.outdoors,2)].map(entry=>entry.id),['shed']);
  assert.equal(restored.outdoors.spent.wood,7);
  assert.equal(OutdoorProgress.materials(restored.outdoors).wood,4);
  assert.equal(Repair.tick(restored.outdoors,90).length,0);
  assert(Repair.start(restored.outdoors,restored.kitchen.stock.pantry,'doghouse',thihan,4).ok);
  assert.equal(Repair.doghouseReady(restored.outdoors),false);
  assert.equal(Repair.tick(restored.outdoors,8)[0].id,'doghouse');
  assert(Repair.doghouseReady(OutdoorProgress.restore(JSON.parse(JSON.stringify(restored.outdoors)))));
  assert.equal(OutdoorProgress.materials(restored.outdoors).wood,0);
  assert.equal(OutdoorProgress.materials(restored.outdoors).nails,0);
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

test('a fresh seven-day chapter funds rent, adopts Lucky, and saves the evening and actual results',()=>{
  const {Farm,Fishing,GameTime,Economy,Kitchen,DailyRoutine,OutdoorProgress,Repair,WorldScenes,ChapterStory,Lucky,LocalGame,Laundry,Plates,Housekeeping,state,buy,sell}=merchantFixture();
  state.economy=Economy.initial(1);
  let chapter=ChapterStory.initial();
  const lucky=Lucky.initial();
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
    Farm.tick(farm,target-time.minutes);
    Lucky.clock(lucky,state.day,time.minutes,target);
    Laundry.tick(clothing,time.minutes,target);
    time.minutes=state.minutes=target;
    ChapterStory.cross(chapter,state.day,target,facts());
  };
  const work=(index,tool,crop=crops[index])=>Farm.apply(farm,index,tool,crop);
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
      assert(Kitchen.start(kitchen,context,recipe,'juju','auto',id),`day ${day} ${id}`);
      for(const interval of Kitchen.recipes[recipe].seconds) Kitchen.progress(kitchen.job,interval);
      assert(Kitchen.finish(kitchen,routine));
      assert.equal(routine.meals[id].portions,2);
      if(id==='dinner') at(DailyRoutine.config.meals.dinner.at);
      DailyRoutine.cross(routine,time.minutes);
      assert.equal(DailyRoutine.readyMeal(routine,time.minutes),id);
      assert(time.minutes>=offset+DailyRoutine.config.meals[id].at);
      routine.meals[id].attendance=['juju','thithi'];
      if(!Plates.ready(plates,2)) washDishes();
      assert(Plates.serve(plates,2));
      assert(Kitchen.completeMeal(routine,id,people));
      Plates.leaveUsed(plates);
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
    Laundry.change(clothing,day);
    at(day===1?480:360);
    assert.equal(ChapterStory.byId[`day-${day}`].title,titles[day-1]);
    assert.equal(GameTime.title(day),titles[day-1]);
    if(day===6) assert.match(ChapterStory.lines(chapter,'day-6',true)[0][1],/saved enough/);
    read(`day-${day}`);
    if(day===1) {
      assert(Farm.discover(farm));
      state.fishing.rod=true;
      const rolls=[.4,.2];
      assert(Fishing.start(state.fishing,'thithi',()=>rolls.shift()));
      assert.equal(Fishing.tick(state.fishing,10,false),'bite');
      assert.equal(Fishing.reel(state.fishing,'thithi'),'common');
      assert.equal(Fishing.total(checkpoint().fishing),1);
      for(let i=0;i<crops.length;i++) {
        assert(work(i,'hoe').milestone);
        assert(work(i,'seed').milestone);
      }
      outdoors.cleared.push(...WorldScenes.debris.map(item=>item.id));
      assert(OutdoorProgress.takeStarterKit(outdoors));
      assert(Repair.start(outdoors,kitchen.stock.pantry,'fence',people[1],day).ok);
      Repair.tick(outdoors,6);
    }
    for(const [i,plot] of farm.plots.entries()) if(plot.crop&&Farm.stage(plot)!=='harvestable') water(i);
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
      assert(Repair.start(outdoors,kitchen.stock.pantry,'shed',people[1],day).ok);
      Repair.tick(outdoors,8);
    }
    if(day===3) assert(buy('seed-potato',1).ok);
    if(day>=3&&day<=5) assert(buy('rice',2).ok);
    for(const [i,plot] of farm.plots.entries()) {
      if(Farm.stage(plot)!=='harvestable') continue;
      const id=plot.crop;
      const harvest=work(i,'hands');
      assert(sell(id,harvest.yield).ok);
      if(day===3&&i===2) {
        assert(work(i,'seed','potato').milestone);
        water(i);
      }
    }
    if(day===4) {
      assert(Repair.start(outdoors,kitchen.stock.pantry,'doghouse',people[1],day).ok);
      Repair.tick(outdoors,8);
    }
    eatMeals(day);
    if(day===4) {
      assert.equal(chapter.events['lucky-rescue'].state,'queued');
      assert(Lucky.startRescue(lucky));
      while(lucky.stage==='rescue') Lucky.nextLine(lucky);
      for(const action of ['feed','water','pet','lead']) assert(Lucky.interact(lucky,action));
      const navigation=Lucky.navigation();
      for(let i=0;i<450&&lucky.stage==='leading';i++) Lucky.tick(lucky,navigation,{dt:.04,seconds:.04,minute:901,ready:true,people:[]});
      assert.equal(lucky.stage,'welcome');
      while(lucky.stage==='welcome') Lucky.nextLine(lucky);
      state.story.luckyAdopted=true;
      const happiness=lucky.happiness;
      assert(Lucky.interact(lucky,'play'));
      assert(lucky.happiness>happiness);
    }
    const dishesLeft=()=>Plates.backlog(plates).total;
    const required=()=>[...DailyRoutine.bedtime(routine,clothing,Plates.backlog(plates),time.minutes).requirements];
    if(day===3) assert.deepEqual(required(),['Wash and hang 6 outfits.','Wash 4 plates (4 on the table).']);
    if(day>=3) {
      Laundry.dry(clothing,'juju');
      Laundry.store(clothing,'juju');
      washClothes();
      washDishes();
    }
    assert.deepEqual(required(),[]);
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
  assert(LocalGame.list()[0].chapterComplete);
  assert.deepEqual([...ChapterStory.summary(loaded.chapterProgress.report)].map(row=>row[1]),
    ['700 kyat','7','408 kyat','35','1','12','36','3 / 3','Yes']);
  assert(!ChapterStory.cross(chapter,7,time.minutes+60,facts()));
});

test('shortfall keeps the ending locked, late sales can fund rent, and old saves preserve progress',()=>{
  const {LocalGame,Economy,ChapterStory,state,sell}=merchantFixture();
  const day6=5*1440+360;
  const migrated=LocalGame.decode({version:9,time:{minutes:day6,lastOvernight:6},farm:{money:675,harvest:{tomato:2}},
    story:{introSeen:true},done:['cook'],economy:{introStep:4,history:[{kind:'sell',id:'tomato',day:5,count:2,total:30}]}});
  const chapter=migrated.chapterProgress;
  assert.equal(chapter.events['day-5'].state,'completed');
  assert.equal(migrated.farm.harvest.tomato,2);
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
  state.farm.harvest.tomato=2;
  Economy.advanceDay(state.economy,8);
  assert(ChapterStory.landlordHere(8,state.minutes,false));
  assert(sell('tomato',2).ok);
  assert(Economy.payRent(state).ok);
  assert.equal(state.farm.money,5);
  ChapterStory.cross(chapter,8,7*1440+1140,{paid:true,money:5});
  assert.equal(chapter.events.ending.state,'queued');
  assert.match(ChapterStory.lines(chapter,'ending',false)[2][1],/room here/);
});

test('Uncle Ben and his cart keep separate positions on the town route and restore an old introduction',()=>{
  const {MerchantNPC,LocalGame,WorldScenes,Economy}=load();
  const at=1440;
  const early=MerchantNPC.visit(2,at+651.5);
  const open=MerchantNPC.visit(2,at+660);
  const preparing=MerchantNPC.visit(2,at+990);
  const leaving=MerchantNPC.visit(2,at+1028);
  assert(early.cart.x>open.cart.x);
  assert(leaving.cart.x>open.cart.x);
  assert.notDeepEqual(open.person,open.cart);
  assert.equal(open.activity,'idle');
  assert.equal(preparing.activity,'prepare');
  assert.equal(leaving.activity,'push');
  assert.equal(MerchantNPC.visit(2,at+1029),null);
  assert.equal(MerchantNPC.visit(1,660),null);
  assert.equal(LocalGame.decode({version:8,time:{minutes:at+660,lastOvernight:2},economy:{introStep:4}}).economy.introStep,Economy.speakers.length);
  assert.equal(WorldScenes.cartRoute.arrival[0].x,WorldScenes.cartRoute.departure.at(-1).x);
});

test('Lucky queues once at the Day 4 crossing, resumes after save, and accepts care without a repaired doghouse',()=>{
  const {Lucky,LocalGame,WorldScenes}=load();
  const late=LocalGame.decode({version:8,time:{minutes:6*1440+480,lastOvernight:7}}).lucky;
  assert(Lucky.clock(late,7,6*1440+480,6*1440+481));
  assert.equal(late.stage,'queued');
  assert.equal(Lucky.restore({stage:'adopted',x:'12',y:'17'}).x,Lucky.spots.porch.x);
  const state=Lucky.initial();
  const start=3*1440;
  assert(!Lucky.clock(state,4,start+850,start+899));
  assert(Lucky.clock(state,4,start+899,start+903));
  assert.equal(state.stage,'queued');
  assert(!Lucky.clock(state,4,start+903,start+921));
  assert(Lucky.startRescue(state));
  assert(!Lucky.startRescue(state));
  assert(Lucky.nextLine(state));
  const snapshot={farm:{},done:[],people:{juju:{},thithi:{}},time:{minutes:start+903,lastOvernight:4},lucky:state};
  assert(LocalGame.write(0,snapshot));
  const restored=LocalGame.read(0).lucky;
  assert.equal(restored.stage,'rescue');
  assert.equal(restored.line,1);
  while(restored.stage==='rescue') Lucky.nextLine(restored);
  assert(!Lucky.interact(restored,'lead'));
  let foodCharges=0;
  for(const action of ['feed','water','pet']) assert(Lucky.interact(restored,action,{food:()=>++foodCharges,water:()=>++foodCharges}));
  assert.equal(foodCharges,0);
  assert(!Lucky.interact(restored,'feed'));
  assert(Lucky.interact(restored,'lead'));
  const nav=Lucky.navigation();
  const garden=WorldScenes.maps.garden;
  for(let i=0;i<450&&restored.stage==='leading';i++) {
    Lucky.tick(restored,nav,{dt:.04,seconds:.04,minute:905,ready:false,people:[]});
    assert(garden.canStand(restored.x,restored.y));
  }
  assert.equal(restored.stage,'welcome');
  assert(Math.hypot(restored.x-Lucky.spots.porch.x,restored.y-Lucky.spots.porch.y)<.3);
  while(restored.stage==='welcome') Lucky.nextLine(restored);
  assert.equal(restored.stage,'adopted');
  assert(!Lucky.nextLine(restored));
  assert(!Lucky.clock(restored,4,start+907,start+922));
  assert(LocalGame.write(0,{...snapshot,lucky:restored}));
  assert.equal(LocalGame.read(0).story.luckyAdopted,true);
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
  assert(state.happiness>happy);
  let servings=0,water=0;
  state.hunger=30;
  assert(Lucky.interact(state,'feed',{food:()=>++servings}));
  assert(!Lucky.interact(state,'feed',{food:()=>++servings}));
  assert(Lucky.interact(state,'water',{water:()=>++water}));
  assert.equal(servings,1);
  assert.equal(water,1);
  let ate=false,drank=false;
  for(let i=0;i<480;i++) {
    tick(1150);
    ate||=state.activity==='eat';
    drank||=state.activity==='drink';
  }
  assert(ate&&drank);
  assert.equal(state.hunger,78);
  assert.equal(state.activity,'sleep');
  assert.equal(state.bowls.water,false);
  assert.equal(state.bowls.food,false);
  assert(Math.hypot(state.x-Lucky.spots.doghouse.x,state.y-Lucky.spots.doghouse.y)<.3);
  state.hunger=42;
  assert(Lucky.clock(state,5,4*1440+477,4*1440+480));
  assert(state.reminderPending);
  assert(!Lucky.clock(state,5,4*1440+478,4*1440+481));
  assert(LocalGame.write(1,{farm:{},done:[],people:{juju,thithi:thihan},time:{minutes:4*1440+481,lastOvernight:5},lucky:state}));
  const restored=LocalGame.read(1).lucky;
  assert.equal(restored.activity,'sleep');
  assert.equal(restored.follow,'juju');
  assert.equal(restored.reminderDay,5);
  assert(restored.reminderPending);
  assert.equal(restored.x,state.x);
});

test('Lucky takes a safe daytime nap after exercise and dog food stocks unlock only after adoption',()=>{
  const {Lucky,Economy,Kitchen,state,buy}=merchantFixture();
  const pet=Lucky.restore(null,true);
  const nav=Lucky.navigation();
  for(let i=0;i<3;i++) assert(Lucky.interact(pet,'play'));
  let napped=false;
  for(let i=0;i<250;i++) {
    Lucky.tick(pet,nav,{dt:.04,seconds:.04,minute:840,ready:false,people:[]});
    napped||=pet.activity==='sleep';
  }
  assert(napped);
  assert(pet.restLoad<.2);
  assert(!buy('dog-food',1).ok);
  state.story.luckyAdopted=true;
  assert(buy('dog-food',1).ok);
  assert.equal(state.farm.money,490);
  assert.equal(Kitchen.amount(state.kitchen,state.context,'basket','dog-food'),1);
  assert(Lucky.interact(pet,'feed',{food:()=>Kitchen.withdraw(state.kitchen,state.context,'basket','dog-food',1)}));
  assert.equal(Kitchen.amount(state.kitchen,state.context,'basket','dog-food'),0);
  assert.equal(Economy.sell['dog-food'],undefined);
});
