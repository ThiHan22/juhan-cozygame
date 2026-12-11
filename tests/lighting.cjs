const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');

const root=path.resolve(__dirname,'..');
const read=name=>fs.readFileSync(path.join(root,name),'utf8');

function load(overrides={}) {
  class Path2D {
    moveTo(x,y) { this.start={x,y}; }
    lineTo() {}
    closePath() { this.closed=true; }
  }
  const project=(x,y)=>({x:x*20,y:y*20});
  const context=vm.createContext({Path2D,VillageLayout:{bridges:[]},House:{project,rooms:[
    {id:'bedroom',x:0,y:0,w:8,d:7},{id:'living',x:0,y:7,w:8,d:7},{id:'kitchen',x:8,y:0,w:8,d:7},
  ]},VillageTerrain:{clipWater:ctx=>ctx.clip('water')},WorldScenes:{
    maps:{road:{project,furniture:[{id:'dock-lamp',art:'lantern',at:[1851,1585]}]},garden:{project,furniture:[]}},
    pond:{x:0,y:0,w:6,d:4,outline:[[-20,0],[0,-14],[20,0],[0,14]]},
  },...overrides});
  for(const file of ['src/systems/time.js','src/scenes/world-lighting.js','src/scenes/night-lighting.js']) vm.runInContext(read(file),context,{filename:file});
  return vm.runInContext('({WorldLighting,NightLighting,GameTime})',context);
}

test('lighting reads the clock continuously through all presets and midnight',()=>{
  const {WorldLighting}=load();
  for(const [minutes,id] of [[0,'night'],[360,'dawn'],[450,'morning'],[660,'day'],
    [992,'late-afternoon'],[1050,'golden-hour'],[1125,'evening'],[1260,'night']]) {
    const look=WorldLighting.sample(minutes);
    assert.equal(look.id,id);
    assert.equal(look.minute,minutes);
    assert.equal(JSON.stringify(WorldLighting.sample(minutes+1440)),JSON.stringify(look));
  }
  for(const property of ['sun','mist','lamps','water','shadow']) {
    for(let i=1;i<2880;i++) assert(Math.abs(WorldLighting.sample(i)[property]-WorldLighting.sample(i-1)[property])<.06,property);
  }
  assert.deepEqual([...WorldLighting.sample(-1).outside],[...WorldLighting.sample(1439).outside]);
  assert(WorldLighting.sample(360).mist>WorldLighting.sample(660).mist);
  assert(WorldLighting.sample(1050).shadow>WorldLighting.sample(660).shadow);
  assert(WorldLighting.sample(1260).inside[3]<WorldLighting.sample(1260).outside[3]);
});

test('visual phase transitions interpolate, and reduced motion keeps the final lighting',()=>{
  const {WorldLighting}=load();
  const clock=WorldLighting.controller();
  const daylight=clock.update(720,100);
  const initial=clock.update(1260,200);
  assert.equal(initial.outside[3],daylight.outside[3]);
  const intermediate=clock.update(1260,900);
  const final=clock.update(1260,2000);
  assert(daylight.outside[3]<intermediate.outside[3]&&intermediate.outside[3]<final.outside[3]);
  assert.equal(clock.update(1260,2200),final);
  assert.equal(clock.update(360,2300,false).id,'dawn');
  assert.equal(clock.update(360,2301,false).lamps,WorldLighting.sample(360).lamps);
  clock.reset();
  assert.equal(clock.update(1260,2305).outside[3],.55);
  assert.equal(WorldLighting.disabled.lamps,0);
});

test('lantern sources use world positions and cull by the current scene and world viewport',()=>{
  const {WorldLighting}=load();
  const night=WorldLighting.sample(1260);
  const wide={x:1700,y:1470,width:310,height:220};
  const zoom={x:1830,y:1550,width:76,height:92};
  const pan={x:2020,y:1480,width:90,height:90};
  const lamp=WorldLighting.visibleSources('road',wide,night).find(item=>item.id==='dock-lamp');
  assert.equal(lamp.scene,'road');
  assert.equal(lamp.x,1859);
  assert.equal(lamp.y,1589);
  assert.equal(WorldLighting.visibleSources('road',zoom,night)[0],lamp);
  assert.equal(WorldLighting.visibleSources('road',pan,night).length,0);
  assert.equal(WorldLighting.visibleSources('road',wide,WorldLighting.sample(660)).length,0);
  assert(WorldLighting.visibleSources('house',null,night).every(item=>item.scene==='house'&&item.room));
  assert(!WorldLighting.visibleSources('garden',null,night).length);
});

test('water accents draw within the same clip as the actual water and skip offscreen work',()=>{
  const {WorldLighting}=load();
  const look=WorldLighting.sample(1260,'previous');
  let clips=[],clipsSeen=[],saveCount=0;
  const ctx={
    save(){saveCount++;},restore(){saveCount--;clips.pop();},
    clip(path){clips.push(path);},beginPath(){},moveTo(){},quadraticCurveTo(){},lineTo(){},
    stroke(){assert.equal(saveCount,1);clipsSeen.push(clips.at(-1));},
  };
  WorldLighting.water(ctx,'road',{x:1830,y:1595,width:205,height:145},look,0);
  assert(clipsSeen.length>5);
  assert(clipsSeen.every(clip=>clip==='water'));
  assert.equal(saveCount,0);
  clipsSeen=[];
  WorldLighting.water(ctx,'road',{x:3300,y:30,width:25,height:25},look,0);
  assert.equal(clipsSeen.length,0);
  WorldLighting.water(ctx,'garden',{x:0,y:0,width:120,height:120},look,0);
  assert(clipsSeen.length>0&&clipsSeen.every(clip=>clip.closed));
  assert.equal(saveCount,0);
});

test('the atmosphere pass is confined to the world canvas below gameplay effects and the HUD',()=>{
  const {WorldLighting}=load();
  const calls=[];
  WorldLighting.atmosphere({save(){},restore(){},fillRect(...area){calls.push(area);}},
    'house',{x:531,y:519,width:81,height:49},WorldLighting.sample(1260));
  assert.deepEqual(calls,[[531,519,81,49]]);
  const art=read('src/scenes/world-art.js');
  assert(art.indexOf('WorldLighting.atmosphere')<art.indexOf('for(const effect of effects)'));
  const html=read('index.html');
  assert(!html.includes('id="world-light"'));
  assert(!html.includes('dev/lighting.html'));
  assert(!read('src/scenes/world-lighting.js').includes('SweetHome_Lighting'));
});

test('revised night activation and variants blend smoothly without changing game time',()=>{
  const {WorldLighting}=load();
  const base=WorldLighting.sample(1260,'previous');
  const soft=WorldLighting.sample(1260);
  const cinematic=WorldLighting.sample(1260,'cinematic');
  assert.equal(base.night,0);
  assert.equal(soft.night,1);
  assert.equal(soft.mode,'soft');
  assert.equal(cinematic.night,1);
  assert.equal(cinematic.mode,'cinematic');
  assert.equal(soft.minute,base.minute);
  assert.equal(soft.lamps,base.lamps);
  assert.equal(WorldLighting.sample(660).night,0);
  assert(WorldLighting.sample(1125).night>WorldLighting.sample(1050).night);
  assert.equal(WorldLighting.sample(0).night,WorldLighting.sample(1440).night);
  const controller=WorldLighting.controller();
  controller.update(1020,100);
  assert.equal(controller.update(1260,200).night,0);
  const blended=controller.update(1260,900);
  assert(blended.night>0&&blended.night<1);
  assert.equal(controller.update(1260,1800).night,1);
  controller.reset();
  assert.equal(controller.update(1260,2000).night,1);
});

test('revised cool and amber reflections share a water clip and ambient motion is deterministic',()=>{
  const {WorldLighting,NightLighting}=load();
  const night=WorldLighting.sample(1260);
  const frame={x:1800,y:1570,width:220,height:190},sites=[[1920,1690,55,25]];
  let clip;
  const calls=[];
  const ctx={
    save(){},restore(){clip=null;},clip(value){clip=value;},beginPath(){},
    moveTo(x,y){this.at=[x,y];},quadraticCurveTo(){},
    stroke(){assert.equal(clip,'water');calls.push([this.strokeStyle,...this.at]);},
  };
  const snapshot=seconds=>{
    calls.length=0;
    NightLighting.reflections(ctx,'road',frame,night,seconds,sites);
    return calls.slice();
  };
  const stable=snapshot(0);
  assert(stable.some(([color])=>color==='#a5c6e8'));
  assert(stable.some(([color])=>color==='#ffc67c'));
  for(const [color,x,y] of stable) {
    if(color==='#ffc67c') assert(Math.abs(x-1859)<35&&y>=1630&&y<1710);
  }
  assert.deepEqual(snapshot(0),stable);
  assert.notDeepEqual(snapshot(10),stable);
  calls.length=0;
  NightLighting.reflections(ctx,'road',{x:0,y:0,width:30,height:30},night,1,sites);
  assert.deepEqual(calls,[]);
});

test('residential lights remain in world space across overview, pan, zoom and scene changes',()=>{
  const transforms=[],composite=[],blendModes=[];
  const drawing={
    resetTransform(){},clearRect(){},setTransform(...m){transforms.push(m);},
    save(){},restore(){},drawImage(){},createRadialGradient(){return {addColorStop(){}};},
    fillRect(){},
  };
  const cottage={doorX:7.35,x:1.35,y:1.45,w:14,d:12};
  const {WorldLighting,NightLighting:layer}=load({document:{createElement:()=>({width:0,height:0,getContext:()=>drawing})},
    WorldScenes:{cottage,maps:{garden:{project:(x,y)=>({x:x*10,y:y*10})}}},
    VillageLayout:{bridges:[]}});
  const main={
    save(){},restore(){},drawImage(...args){composite.push(args.slice(5));},
    set globalCompositeOperation(value){blendModes.push(value);},
  };
  const night=WorldLighting.sample(1260);
  for(const frame of [{x:-300,y:-200,width:1220,height:800},{x:0,y:70,width:470,height:230}]) {
    layer.begin('garden',frame,night);
    assert(layer.stats().emitters>0);
    layer.finish(main);
    const [scale,,,,offsetX,offsetY]=transforms.at(-1);
    assert.equal(offsetX||0,-frame.x*scale||0);
    assert.equal(offsetY||0,-frame.y*scale||0);
    const [x,y,w,h]=composite.at(-1);
    assert.equal(x,frame.x);
    assert.equal(y,frame.y);
    assert(w>=frame.width&&h>=frame.height);
    assert(layer.stats().width<=720&&layer.stats().height<=450);
  }
  const frame={x:0,y:70,width:470,height:230};
  layer.begin('house',frame,night);
  layer.finish(main);
  layer.begin('garden',frame,WorldLighting.sample(660));
  layer.finish(main);
  assert.equal(layer.stats().emitters,0);
  assert.deepEqual(blendModes,['screen','screen']);

});
