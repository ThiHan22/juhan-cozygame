'use strict';

const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {model,scenes,inspect,makeNavigation}=require('../dev/world-studio/validation.cjs');

const within=(actual,expected)=>assert(Math.abs(actual-expected)<1e-7,`${actual} differs from ${expected}`);
const art=id=>model.base.furniture.find(item=>item.id===id);
const install=doc=>{
  const layout=model.compile(doc);
  return {layout,...scenes.createRoad(layout)};
};

test('an empty world document reconstructs the published village and the normal entry excludes editor code',()=>{
  const result=install(model.empty());
  assert.deepEqual([...result.road.furniture.map(item=>item.id)],[...scenes.maps.road.furniture.map(item=>item.id)]);
  assert.equal(result.road.width,104);
  assert.equal(result.road.depth,94);
  assert.equal(result.residents.length,18);
  assert.equal(result.animals.length,27);
  const html=fs.readFileSync(path.join(__dirname,'../index.html'),'utf8');
  assert(!/studio\.js|world-studio|preview-slot|\/studio\//.test(html));
  assert(html.indexOf('assets/world/published-map.js')<html.indexOf('src/systems/village-document.js'));
  assert.match(fs.readFileSync(path.join(__dirname,'../.vercelignore'),'utf8'),/^dev\/$/m);
});

test('building translation and uniform scaling preserve relative collision, entrance and standing points',()=>{
  const doc=model.empty(),before=art('village-house-a'),from=model.base.point(before.at);
  const move=[before.at[0]+37,before.at[1]+21],scale=1.17;
  doc.objects[before.id]={at:move,scale,standing:[0,1.7],light:{intensity:.9,landing:[186,237]}};
  const {layout,road}=install(doc),after=road.byId[before.id],to=layout.point(move);
  const originalDoor=model.base.door(before);
  within(after.x-to.x,(before.x-from.x)*scale);
  within(after.y-to.y,(before.y-from.y)*scale);
  within(after.w,before.w*scale);
  within(after.d,before.d*scale);
  within(after.size,before.size*scale);
  within(after.entrance.x-to.x,(originalDoor.x-from.x)*scale);
  within(after.entrance.y-to.y,(originalDoor.y-from.y)*scale);
  within(after.standing.y-to.y,1.7*scale);
  assert.equal(after.light.intensity,.9);
  assert(!road.canStand(after.x+after.w/2,after.y+after.d/2));
  assert.deepEqual([...art(before.id).at],[...before.at]);
});

test('moving a service moves its interaction target and attached resident while explicit placement retains identity',()=>{
  const doc=model.empty(),before=art('tea-shop');
  doc.objects[before.id]={at:[before.at[0]+15,before.at[1]+8]};
  const start=install(model.empty()),next=install(doc);
  const resident=result=>result.residents.find(entry=>entry.npc.id==='ko_ye');
  const service=result=>result.road.objects.find(item=>item.id==='visit-tea-shop');
  const expected=next.layout.point([15+next.layout.view.x,8+next.layout.view.y]);
  within(service(next).x-service(start).x,expected.x);
  within(service(next).y-service(start).y,expected.y);
  within(resident(next).item.x-resident(start).item.x,expected.x);
  assert.equal(resident(next).npc.service,resident(start).npc.service);
  assert.equal(resident(next).npc.lines,resident(start).npc.lines);
  doc.residents.ko_ye={at:[597,1114],interaction:[590,1117],home:[508,920],waypoints:[[580,1100],[610,1112]],building:'tea-shop'};
  const moved=resident(install(doc));
  within(moved.item.x,next.layout.point([590,1117]).x);
  assert.deepEqual([...moved.artItem.at],[597,1114]);
  assert.deepEqual([...moved.npc.home],[508,920]);
});

test('all four independent directions expand navigation in place without shifting projected locations',()=>{
  const first=install(model.empty());
  for(const [edge,minX,minY,width,depth] of [
    ['west',-41,0,110,94],['north',-35,-6,104,100],['east',-35,0,110,94],['south',-35,0,104,100],
  ]) {
    const doc=model.empty();
    doc.edges[edge]=6;
    const {layout,road}=install(doc);
    assert.deepEqual([road.minX,road.minY,road.width,road.depth],[minX,minY,width,depth]);
    assert.deepEqual(road.project(23,31),first.road.project(23,31));
    assert.deepEqual(layout.homePortal,first.layout.homePortal);
    assert(layout.view.terrainBounds);
    assert.equal(road.inBounds(minX+.1,minY+.1),true);
  }
});

test('northward routes can cross negative navigation rows and still route around obstacles',()=>{
  const map=makeNavigation(18,25,[{id:'wall',x:2,y:-3,w:3,d:3}],-5,-10);
  const from={x:3.4,y:-5},target={x:3.4,y:3};
  assert(!map.clearSegment(from,target));
  const route=map.findPath(from,target);
  assert(route.length>=2);
  assert(route.some(point=>point.y<0));
  assert.equal(route.at(-1),target);
});

test('roads, tree placement, water controls, area collision and safe old-position relocation share the real road map',()=>{
  const doc=model.empty(),id='studio-test-tree';
  const at=[1601,1097],point=model.base.point(at);
  doc.added.push({id,asset:'village-final/nature/mango',patch:{at,solid:true}});
  doc.roads['road-0']={size:61,nodes:model.base.paths[0].nodes.map(([x,y],i)=>[x,y+(i===1?12:0)])};
  doc.banks.pond=model.base.controls.pond.map(([x,y],i)=>[x+(i===2?10:0),y]);
  const world=install(doc);
  assert.equal(world.layout.paths[0].size,61);
  assert.notEqual(world.layout.pond,model.base.pond);
  assert(world.road.byId[id]);
  assert.deepEqual([...world.road.byId[id].at],at);
  doc.added[0].patch.deleted=true;
  doc.blocked.push([point.x-.4,point.y-.4,.8,.8]);
  const changed=install(doc);
  assert(!changed.road.byId[id]);
  assert(!changed.road.canStand(point.x,point.y));
  const restored=scenes.restorePoint('road',point,false,null,changed.road);
  assert(restored&&changed.road.canStand(restored.x,restored.y));
});

test('map import rejects invalid versions, held assets, game IDs, anchors, destructive gate changes and invalid terrain',()=>{
  const doc=model.empty();
  doc.version=2;
  assert(model.schema(doc).length);
  doc.version=1;
  doc.added.push({id:'studio-light',asset:'village-final/lighting/warm_window',patch:{at:[20,40]}});
  assert(model.schema(doc).length);
  doc.added.length=0;
  const gate=model.base.homeGate.id;
  doc.objects[gate]={at:[120,560]};
  assert(model.schema(doc).length);
  delete doc.objects[gate];
  doc.objects['village-house-a']={light:{windows:[[10,10,0,24,0]]}};
  assert(model.schema(doc).length);
  doc.objects['village-house-a']={anchor:[9000,10]};
  assert(model.schema(doc).length);
  doc.objects['village-house-a']={};
  doc.banks.pond=[[2,3],[3,4]];
  assert(model.schema(doc).length);
});

test('publish validation checks both directions on both bridges and blocks disconnected service routes',()=>{
  const base=inspect(model.empty());
  assert(base.ok);
  assert(base.checks.includes('upper-bridge in both directions'));
  assert(base.checks.includes('lower-bridge in both directions'));
  assert(base.checks.includes('visit-village-market'));
  const doc=model.empty();
  doc.objects['upper-bridge']={deck:{near:[2120,800],far:[2150,700],halfWidth:15}};
  const edited=inspect(doc,{deep:false});
  assert(!edited.ok);
  assert(edited.errors.some(message=>message.includes('upper-bridge')));
  assert(edited.issues.some(issue=>issue.location==='upper-bridge'&&issue.severity==='error'&&issue.suggestion));
});

test('moved village buildings recover automatic approaches on reachable ground without changing the authored map',()=>{
  const doc=model.empty();
  doc.objects['west-school']={at:[187.35,844.65],scale:2};
  doc.objects['east-mohinga']={at:[158.37,1018.89]};
  doc.objects['east-restaurant']={at:[304.05,960.69]};
  doc.objects['carpenter-workshop']={at:[522.11,923.94]};
  const before=JSON.stringify(doc);
  const layout=model.compile(doc);
  const {road}=scenes.createRoad(layout);
  const [x,y]=road.arrivals.farmGate.points[0];
  const entry={x,y};
  for(const [id,patch] of Object.entries(doc.objects)) {
    const building=layout.furniture.find(item=>item.id===id);
    const visit=road.objects.find(item=>item.id==='visit-'+id);
    assert.equal(JSON.stringify(building.at),JSON.stringify(patch.at));
    assert(!road.canStand(layout.door(building).x,layout.door(building).y));
    assert(road.canStand(visit.x,visit.y),id);
    assert(road.findPath(entry,visit,null,visit),id);
  }
  const portal=road.objects.find(item=>item.id==='village-portal-school');
  assert(road.findPath(entry,portal,null,portal));
  const landing=scenes.arrival('road','school',null,road);
  assert(landing&&road.clearSegment(portal,landing));
  assert.equal(JSON.stringify(doc),before);
  doc.objects['east-mohinga'].interaction=[-10,0];
  const explicit=model.compile(doc);
  const target=scenes.createRoad(explicit).road.objects.find(item=>item.id==='visit-east-mohinga');
  const door=explicit.door(explicit.furniture.find(item=>item.id==='east-mohinga'));
  assert.equal(target.x,door.x);
  assert.equal(target.y,door.y);
});

test('the draft playtest save repository writes a separate slot key and never migrates the player legacy key',()=>{
  const vm=require('node:vm');
  const source=fs.readFileSync(path.join(__dirname,'../src/systems/save.js'),'utf8');
  const initial={version:1,farm:{money:720},people:{juju:{},thithi:{}},done:[]};
  const legacy=JSON.stringify(initial),storage=new Map([['juju-thithi-home-garden-v1',legacy]]);
  const localStorage={getItem:key=>storage.get(key)??null,setItem:(key,value)=>storage.set(key,value)};
  const sandbox=vm.runInNewContext(source+'\nLocalGame',{SweetHomeDraftPlaytest:true,localStorage});
  assert(sandbox.importSlot(0,{...initial,farm:{money:880}}));
  assert.equal(storage.get('juju-thithi-home-garden-v1'),legacy);
  assert(!storage.has('sweet-home-save-slots-v1'));
  const draft=storage.get('sweet-home-draft-playtest-slots-v1');
  assert.equal(JSON.parse(draft).slots[0].data.farm.money,880);
  const player=vm.runInNewContext(source+'\nLocalGame',{localStorage});
  assert(player.importSlot(0,initial));
  assert.equal(JSON.parse(storage.get('sweet-home-save-slots-v1')).slots[0].data.farm.money,720);
  assert.equal(storage.get('sweet-home-draft-playtest-slots-v1'),draft);
});

test('species-safe bulk replacement preserves resource IDs, size, footprints and restorable drafts',()=>{
  const draft=model.empty();
  const targets=model.base.furniture.filter(item=>item.type==='tropical'&&item.species==='bamboo');
  assert(targets.length);
  const replacement='village-final/nature/bamboo_large';
  const next=model.replace(draft,targets,replacement);
  assert.equal(Object.keys(draft.objects).length,0);
  const {road}=install(next);
  for(const original of targets) {
    const updated=road.byId[original.id];
    assert.equal(updated.replacement,replacement);
    for(const key of ['id','x','y','w','d','scale','species']) assert.equal(updated[key],original[key]);
  }
  assert.equal(install(JSON.parse(JSON.stringify(next))).road.byId[targets[0].id].replacement,replacement);
  assert.equal(install(draft).road.byId[targets[0].id].replacement,undefined);
  assert.throws(()=>model.replace(draft,targets,'village-final/nature/mango'));
  const padauk=model.base.furniture.find(item=>item.species==='padauk');
  assert(!model.compatible(padauk,'village-final/nature/mango'));
  const house=art('village-house-a');
  const other=model.replace(draft,[house],'village-final/buildings/house_red_garden');
  assert.equal(install(other).road.byId[house.id].size,house.size);
  assert.deepEqual(install(other).road.byId[house.id].at,house.at);
});

test('nature scale operations preserve ground position, resize collision and reject incompatible sizes',()=>{
  const draft=model.empty(),tree=model.base.furniture.find(item=>item.species==='mango');
  for(const scale of [.25,.5,1,1.5,2,3]) {
    const next=model.setScales(draft,[[tree,scale]]);
    const {road}=install(next),item=road.byId[tree.id];
    assert.equal(item.id,tree.id);
    assert.equal(item.species,tree.species);
    assert.equal(item.scale,scale);
    within(item.w,tree.w*scale);
    within(item.x+item.w/2,tree.x+tree.w/2);
    within(item.y+item.d/2,tree.y+tree.d/2);
  }
  assert.throws(()=>model.setScales(draft,[[tree,4]]));
  assert.throws(()=>model.setScales(draft,[[model.base.homeGate,.5]]));
  for(const [species,art] of [['mango','mango_depleted_candidate'],['banana','banana_depleted_candidate'],
    ['palm','coconut_depleted_candidate'],['padauk','padauk_bloom'],['hibiscus','hibiscus_bloom']]) {
    assert(model.compatible(model.base.furniture.find(item=>item.species===species),'village-final/nature/'+art));
  }
});
