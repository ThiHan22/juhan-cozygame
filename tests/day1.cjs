const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');

function load(save=null) {
  const root=path.resolve(__dirname,'..');
  let raw=save?JSON.stringify(save):null;
  const context=vm.createContext({
    localStorage:{getItem:()=>raw,setItem:(_key,value)=>{raw=value;}},
  });
  const modules=['systems/energy','systems/world','systems/housekeeping','systems/fishing',
    'systems/farm','systems/scenes','systems/outdoors','scenes/dishes','systems/save'];
  for(const module of modules) {
    const file=path.join(root,'src',module+'.js');
    vm.runInContext(fs.readFileSync(file,'utf8'),context,{filename:file});
  }
  return vm.runInContext('({Farm,Fishing,Housekeeping,DishScene,LocalGame,WorldScenes,CharacterEnergy})',context);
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
    const loaded=LocalGame.read();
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
  assert.equal(LocalGame.read().dishes.filter(state=>state==='clean').length,6);
});

test('save version 4 restores dish values using stable IDs',()=>{
  const {LocalGame}=load({
    version:4,dishIds:['tea-cup','soup-plate'],dishes:['rinsed','soaped'],
    dishScrub:[[1,1,1,1],[.2,.3,0,0]],dishSelection:'soup-plate',
  });
  const state=LocalGame.read();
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
    const state=LocalGame.read();
    assert.equal(state.fishing.rod,false);
    assert.equal(Fishing.start(state.fishing,'thithi'),false);
    state.fishing.rod=true;
    assert.equal(LocalGame.write(state),true);
    const restored=LocalGame.read();
    assert.equal(restored.fishing.rod,true);
    assert.equal(restored.farm.money,42);
    assert(restored.done.includes('dust'));
    assert.equal(Fishing.start(restored.fishing,'thithi',()=>0),true);
  }
});

test('legacy casts retain their remaining time and empty hooks never add fish',()=>{
  const {Fishing,LocalGame}=load({version:4,fishing:{rod:true,inventory:{common:2},totalCaught:2,
    attempt:{owner:'thithi',result:'none',phase:'waiting',remaining:2.1}}});
  const {fishing}=LocalGame.read();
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
