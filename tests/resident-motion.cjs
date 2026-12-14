'use strict';

const {test}=require('node:test');
const assert=require('node:assert/strict');
const {readFileSync,mkdtempSync,rmSync}=require('node:fs');
const path=require('node:path');
const os=require('node:os');
const vm=require('node:vm');
const {model,scenes}=require('../dev/world-studio/validation.cjs');
const {validatePng,npcFrames}=require('../dev/world-studio/modules/npc-frames.cjs');
const {openWorldStore}=require('../dev/world-studio/world-store.cjs');
const {world}=require('../dev/world-studio/modules/world.cjs');
const files=['systems/energy','systems/world','systems/movement-settings','systems/resident-motion','scenes/depth'];
const source=files.map(file=>readFileSync(path.join(__dirname,'../src',file+'.js'),'utf8')).join('\n');
const {ResidentMotion:motion,IsometricDepth:depth,makeNavigation}=vm.runInNewContext(source+'\n;({ResidentMotion,IsometricDepth,makeNavigation})');
const frame=(n)=>n.toString(16).padStart(64,'0');
const walking=Object.fromEntries(motion.directions.map((dir,i)=>[dir,Array.from({length:6},(_,j)=>frame(i*6+j))]));
const config={mode:'animated',walk:walking,anchor:[192,496],speed:1.6,fps:8,work:[8,3],schedule:{morning:'stay'}};
function fixture(settings={},ready=()=>true,blocked=[]) {
  const map={...makeNavigation(14,12,blocked),project:(x,y)=>({x,y}),unproject:(x,y)=>({x,y})};
  const screenHit={x:1,y:2,width:1,height:2};
  const actor={npc:{id:'ko_phone',at:[2,3],home:[2,5],motion:{...config,...settings},waypoints:[[3,4],[3,5]]},
    artItem:{id:'resident-ko_phone',art:'resident',at:[2,3],w:.26,d:.26},item:{x:2,y:3,screenHit},screenHit};
  return {map,actor,state:motion.create([actor],map,{},ready)};
}
function advance(state,phase,seconds,extra={}) {
  for(let time=0;time<seconds;time+=.02) motion.tick(state,{phase,dt:.02,...extra});
}

test('resident clips require six distinct, ordered identifiers in all four directions and a valid ground anchor',()=>{
  assert(motion.complete(config));
  const files=[6,4,3,1,2,5].map(n=>({name:'ko_phone_se_0'+n+'.png'}));
  assert.deepEqual(Array.from(motion.orderedFiles(files,'se'),file=>file.name),files.map(file=>file.name).sort());
  assert.equal(motion.orderedFiles(files,'sw'),null);
  assert.equal(motion.orderedFiles([...files.slice(1),files[1]],'se'),null);
  assert(!motion.complete({...config,walk:{se:walking.se}}));
  assert(!motion.complete({...config,walk:{...walking,se:walking.se.slice(1)}}));
  assert(!motion.valid({...config,walk:{...walking,sw:Array(6).fill(frame(1))}}));
  assert(!motion.valid({...config,walk:{...walking,south:walking.se}}));
  assert(!motion.valid({...config,anchor:[384,496]}));
  assert(!motion.valid({...config,fps:20}));
  for(const [x,y,direction] of [[1,0,'se'],[-1,0,'nw'],[0,1,'sw'],[0,-1,'ne']]) assert.equal(motion.facing(x,y),direction);
});

test('unassigned, static, or unloaded cels hold the appearance and interaction position',()=>{
  for(const input of [fixture({walk:{se:walking.se}}),fixture({mode:'static'}),fixture({},()=>false)]) {
    advance(input.state,'afternoon',9);
    assert.equal(input.actor.item.x,2);
    assert(!motion.actors(input.state).some(art=>art.residentFrame));
  }
});

test('scheduled residents accelerate, decelerate, face travel, hold dialogue, and retain playback independence',()=>{
  const fast=fixture({fps:12}),slow=fixture({fps:6});
  for(const sample of [fast,slow]) advance(sample.state,'morning',1);
  advance(fast.state,'afternoon',.12);
  advance(slow.state,'afternoon',.12);
  assert(fast.state.actors[0].speed>0&&fast.state.actors[0].speed<config.speed);
  advance(fast.state,'afternoon',.4);
  advance(slow.state,'afternoon',.4);
  assert.equal(fast.actor.item.x,slow.actor.item.x);
  assert.notEqual(fast.state.actors[0].frame,slow.state.actors[0].frame);
  assert.equal(fast.state.actors[0].facing,'se');
  const held=fast.actor.item.x;
  advance(fast.state,'afternoon',2,{holdId:'ko_phone'});
  assert.equal(fast.actor.item.x,held);
  advance(fast.state,'afternoon',10);
  assert(Math.abs(fast.actor.item.x-8)<.01);
  assert.equal(fast.state.actors[0].speed,0);
  assert.equal(fast.state.actors[0].status,'idle');
  advance(fast.state,'night',10);
  assert(Math.abs(fast.actor.item.x-2)<.01);
  assert(Math.abs(fast.actor.item.y-5)<.01);
});

test('calibrated resident clips preserve frame order, per-frame sole anchors, and uniform clip scale',()=>{
  const sw={scale:1.1,soleY:[482,481,481,483,484,484],timing:[1.05,.8,1.05,.95,1,1.15]};
  const walk={...walking,sw:[0,2,3,4,5,1].map(index=>walking.sw[index])};
  const calibrated={...config,gait:{sw},walk};
  assert(motion.complete(calibrated));
  assert(!motion.valid({...calibrated,gait:{sw:{...sw,timing:[1,1]}}}));
  assert(!motion.valid({...calibrated,gait:{sw:{...sw,scale:2}}}));
  assert(!motion.valid({...calibrated,gait:{sw:{...sw,soleY:[482,481,481,483,484,512]}}}));
  const sample=[1.02,1.1,1.9,3,4,5,6.01].map(phase=>motion.frameAt(calibrated,'sw',phase));
  assert.deepEqual(sample,[0,1,2,3,4,5,0]);
  sw.soleY.forEach((sole,index)=>{
    const pose=motion.pose(calibrated,'sw',index);
    assert.equal(pose.anchor[0],192);
    assert.equal(pose.anchor[1],sole);
    assert.equal(pose.scale,1.1);
    assert(pose.path.endsWith(walk.sw[index]+'.png'));
  });
  assert.equal(motion.pose(calibrated,'se',0).scale,1);
});

test('calibrated gait follows distance during acceleration and braking and blends into a stationary idle',()=>{
  const gait={se:{scale:1.085,soleY:[493,493,489,491,488,488]}};
  const calibrated=fixture({gait}),legacy=fixture();
  const state=calibrated.state,actor=state.actors[0];
  let started=false,stopped=false;
  for(let i=0;i<240;i++) {
    const before=actor.point.x,phase=actor.phase,moving=actor.status==='walking';
    motion.tick(state,{phase:'afternoon',dt:.02});
    motion.tick(legacy.state,{phase:'afternoon',dt:.02});
    const {residentFrame,residentBakedShadow}=motion.actors(state)[0];
    assert.equal(actor.point.x,legacy.state.actors[0].point.x);
    if(moving&&actor.point.x>before) {
      const advanced=(actor.phase-phase+6)%6;
      assert(Math.abs(advanced-(actor.point.x-before)*config.fps/config.speed)<1e-10);
    }
    if(residentFrame?.blend>0&&residentFrame.blend<1) {
      assert.equal(residentFrame.blend,residentBakedShadow);
      if(actor.status==='walking') started=true;
      else stopped=true;
    }
  }
  assert(started&&stopped);
  assert.equal(actor.point.x,8);
  assert.equal(actor.status,'idle');
  assert.equal(motion.actors(state)[0].residentFrame,null);
});

test('calibrated clips without baked shadows retain shared ground shadows while stationary assignments stay still',()=>{
  const gait={se:{scale:1.025,soleY:[491,491,490,489,490,491]}};
  const live=fixture({gait,bakedShadow:false});
  const staticNpc=fixture({gait,bakedShadow:false,mode:'static'});
  advance(live.state,'afternoon',.4);
  advance(staticNpc.state,'afternoon',.4);
  const actor=motion.actors(live.state)[0];
  assert(actor.residentFrame);
  assert.equal(actor.residentBakedShadow,0);
  assert.equal(staticNpc.actor.item.x,2);
  assert.equal(staticNpc.state.actors.length,0);
  assert(!motion.valid({...config,bakedShadow:'false'}));
});

test('resident navigation follows swept routes around solids and rejects out-of-bounds destinations',()=>{
  const wall={x:4,y:1,w:1,d:5};
  const {state,actor,map}=fixture({},()=>true,[wall]);
  for(let i=0;i<650;i++) {
    const before={x:actor.item.x,y:actor.item.y};
    motion.tick(state,{phase:'afternoon',dt:.02});
    assert(map.clearSegment(before,actor.item));
  }
  assert(Math.abs(actor.item.x-8)<.01);
  const constrained=fixture({bounds:[1,1,4,4]},()=>true,[wall]);
  advance(constrained.state,'afternoon',10);
  assert.equal(constrained.actor.item.x,2);
});

test('moving resident render entries use the shared dynamic depth graph',()=>{
  const {state}=fixture();
  advance(state,'afternoon',1);
  const resident=motion.actors(state)[0];
  assert.equal(resident.id,'resident-ko_phone');
  assert(resident.residentFrame);
  assert.equal(resident.residentFrame.anchor[1],496);
  const behind={id:'tree-north',x:1,y:0,w:.5,d:.5};
  const front={id:'fence-south',x:6,y:6,w:.5,d:.5};
  assert.deepEqual(Array.from(depth.prepare([front,behind])([resident]),x=>x.id),[behind.id,resident.id,front.id]);
});

test('NPC imports preserve transparent original bytes and reject malformed or wrong-sized PNGs',t=>{
  const directory=mkdtempSync(path.join(os.tmpdir(),'sweet-npc-test-'));
  t.after(()=>rmSync(directory,{recursive:true,force:true}));
  const bytes=readFileSync(path.join(__dirname,'../assets/packs/village-final/npc/ko_phone.png'));
  validatePng(bytes);
  assert.throws(()=>validatePng(bytes.subarray(0,28)));
  const wrong=Buffer.from(bytes);wrong.writeUInt32BE(512,16);
  assert.throws(()=>validatePng(wrong),/384/);
  const store=npcFrames(directory),body={png:bytes.toString('base64')};
  const [,first]=store.actions.upload(body),[,second]=store.actions.upload(body);
  assert.equal(first.id,second.id);
  assert.deepEqual(readFileSync(path.join(store.folder,first.id+'.png')),bytes);
});

test('resident schedules survive serialized drafts and Play Draft without touching stable IDs or published maps',t=>{
  const directory=mkdtempSync(path.join(os.tmpdir(),'sweet-npc-draft-'));
  t.after(()=>rmSync(directory,{recursive:true,force:true}));
  const open=()=>openWorldStore({directory,validateDocument:model.schema});
  const document=model.empty();
  document.residents.ko_phone={motion:{mode:'animated',facing:'nw',speed:1.4,gait:{nw:{scale:1.047,soleY:[488,487,486,487,488,487]}},schedule:{evening:'walk'}},waypoints:[[565,958]]};
  assert.equal(model.schema(document).length,0);
  const saved=world({store:open(),token:'test',playOrigin:'http://localhost'});
  assert.equal(saved.actions.save({document,expectedDraft:saved.session().draftRevision})[0],200);
  const restarted=world({store:open(),token:'test',playOrigin:'http://localhost'});
  assert.equal(restarted.session().draft.residents.ko_phone.motion.speed,1.4);
  const [status,data]=restarted.actions.preview({document:restarted.session().draft});
  assert.equal(status,200);
  const preview=restarted.version(data.url.split('/').at(-2));
  const road=scenes.createRoad(model.compile(preview.road));
  assert.equal(road.residents.length,18);
  const resident=road.residents.find(x=>x.npc.id==='ko_phone');
  assert.equal(resident.item.id,'npc-ko_phone');
  assert.equal(resident.npc.motion.facing,'nw');
  assert.equal(resident.npc.motion.gait.nw.soleY[2],486);
  assert(!resident.artItem.npcDynamic);
  assert.equal(restarted.published(),'approved');
});
