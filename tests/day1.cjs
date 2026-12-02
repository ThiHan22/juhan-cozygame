const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');

function load(save=null) {
  const root=path.resolve(__dirname,'..');
  const legacyKey='juju-thithi-home-garden-v1';
  const storage=new Map();
  if(save) storage.set(legacyKey,JSON.stringify({people:{juju:{x:6,y:8},thithi:{x:8,y:5}},farm:{},done:[],...save}));
  let now=1000;
  const context=vm.createContext({
    localStorage:{getItem:key=>storage.get(key)??null,setItem:(key,value)=>{storage.set(key,value);}},
    Date:{now:()=>now++},
  });
  const modules=['systems/time','systems/routine','systems/laundry','systems/options','systems/onboarding','systems/energy','systems/world','systems/housekeeping','systems/fishing',
    'systems/farm','systems/kitchen','systems/scenes','systems/outdoors','scenes/dishes','systems/save'];
  for(const module of modules) {
    const file=path.join(root,'src',module+'.js');
    vm.runInContext(fs.readFileSync(file,'utf8'),context,{filename:file});
  }
  return vm.runInContext('({Farm,Fishing,Housekeeping,DishScene,LocalGame,WorldScenes,CharacterEnergy,GameTime,GameOptions,Onboarding,DailyRoutine,Laundry,Kitchen})',context);
}

test('the Day 1 pouch, crop durations and yields match the approved settings',()=>{
  const {Farm}=load();
  const rows=[
    ['tomato',3,10,3,15],['potato',2,5,2,10],['carrot',2,5,2,12],
    ['cucumber',3,8,3,12],['chili',3,8,4,8],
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
    assert.deepEqual(Array.from(loaded.dishes),['clean','soaped','rinsed','dirty','dirty','dirty']);
    assert.equal(loaded.dishScrub[1][0],.4);
    assert.equal(Housekeeping.restore(undefined,new Set(loaded.done)).trash.rubbish,'disposed');
  }
});

test('a previously completed sink remains complete after migration',()=>{
  const {LocalGame}=load({version:3,done:['dishes'],dishes:['clean','clean','clean']});
  assert.equal(LocalGame.read(0).dishes.filter(state=>state==='clean').length,6);
});

test('save version 4 restores dish values using stable IDs',()=>{
  const {LocalGame}=load({
    version:4,dishIds:['tea-cup','soup-plate'],dishes:['rinsed','soaped'],
    dishScrub:[[1,1,1,1],[.2,.3,0,0]],dishSelection:'soup-plate',
  });
  const state=LocalGame.read(0);
  assert.equal(state.dishes[0],'soaped');
  assert.equal(state.dishScrub[0][1],.3);
  assert.equal(state.dishes[5],'rinsed');
  assert.equal(state.dishSelection,'soup-plate');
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
  assert.equal(GameTime.title(7),'The Beginning of Something Bigger');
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
  assert(state.merchant);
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
  assert(DailyRoutine.unresolved(next,1,1).includes('Wash and hang the laundry'));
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
