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

test('world-scale categories keep authored overrides, anchors, and actor identities',()=>{
  const doc=model.empty();
  doc.worldScale={homes:1.8,adults:.8,children:.65,animals:1.2,juju:.65};
  doc.objects['village-house-a']={scale:1.15};
  doc.residents.ko_phone={scale:1.05};
  const before=install(model.empty()),after=install(doc);
  const object=(result,id)=>result.road.byId[id];
  within(object(after,'village-house-a').w,object(before,'village-house-a').w*1.15);
  within(object(after,'village-house-b').w,object(before,'village-house-b').w*1.8);
  assert.deepEqual(object(after,'village-house-b').at,object(before,'village-house-b').at);
  const resident=(result,id)=>result.residents.find(entry=>entry.npc.id===id).artItem.size;
  within(resident(after,'ko_phone'),resident(before,'ko_phone')*1.05);
  within(resident(after,'la_pyae'),resident(before,'la_pyae')*.65);
  within(after.animals[0].artItem.size,before.animals[0].artItem.size*1.2);
  assert.equal(after.animals[0].id,before.animals[0].id);
  doc.worldScale.children=4;
  assert.match(model.schema(doc).join(),/Invalid world scale/);
});

test('additive expansion preserves the existing shoreline and supports a threefold area per axis',()=>{
  const doc=model.empty();
  doc.expandedGround=true;
  doc.edges={west:104,east:104,north:94,south:94};
  const {road,layout}=install(doc);
  assert.equal(road.width,312);
  assert.equal(road.depth,282);
  assert.strictEqual(layout.land,model.base.land);
  assert.strictEqual(layout.river,model.base.river);
  assert.deepEqual(road.project(0,0),scenes.maps.road.project(0,0));
  assert(road.inBounds(130,140));
  assert(layout.landAreas.length>0);
  assert(layout.view.terrainBounds.width>7000);
  doc.edges.east++;
  assert.match(model.schema(doc).join(),/three times/);
});

test('edited channels, straight roads and placed bridge decks keep their runtime geometry',()=>{
  const doc=model.empty();
  doc.waterBodies={'water-test-stream':{kind:'stream',nodes:[[888,901],[950,810],[987,800]],width:34,reverse:true}};
  doc.roads['road-75']={nodes:[[933,812],[974,798],[1000,765]],size:24,straight:true};
  const deck=model.base.bridges[0];
  doc.added.push({id:'studio-test-bridge',asset:deck.object.asset,patch:{at:[960,810]}});
  const {road,layout}=install(doc);
  const water=layout.waterFeatures.find(item=>item.id==='water-test-stream');
  assert(water.reverse);
  assert(water.upstream);
  assert.equal(water.axis,1);
  assert(layout.contains(water.polygon,950,810));
  const submerged=layout.point([929,832]);
  assert.equal(road.onRoamingLand(submerged),false);
  const path=layout.paths.find(item=>item.id==='road-75');
  assert.deepEqual(path.points,path.nodes);
  const placed=layout.bridges.find(item=>item.id==='studio-test-bridge');
  assert.equal(placed.object.id,'studio-test-bridge');
  assert.deepEqual([...placed.object.at],[960,810]);
  within(placed.near[0]-placed.object.at[0],deck.near[0]-deck.object.at[0]);
  doc.waterBodies['water-test-stream'].deleted=true;
  assert(!model.compile(doc).waterFeatures.some(item=>item.id==='water-test-stream'));
});

test('shrinking a previously expanded edge detects authored terrain and paths in the removed strip',()=>{
  const doc=model.empty();
  doc.expandedGround=true;
  doc.ground.push([-42,21,2,2]);
  doc.roads['road-79']={nodes:[model.project({x:-42,y:22}),model.project({x:-39,y:22})],size:20};
  const result=inspect(doc,{deep:false,previousEdges:{...doc.edges,west:12}});
  assert(result.errors.some(error=>error.includes('Terrain patch')));
  assert(result.errors.some(error=>error.includes('Road road-79')));
});

test('connected areas route via valid links and choose among multiple entrances',()=>{
  const cross={id:'cross',to:'garden',arrival:'west'},alternate={id:'alternate',to:'garden',arrival:'east'};
  const links={house:[cross,alternate],garden:[{to:'road',arrival:'farmGate'},{to:'house'}],road:[{to:'road'}]};
  assert.equal(scenes.routePortal(links,'house','road',portal=>portal===cross?Infinity:1),alternate);
  assert.equal(scenes.routePortal(links,'house','road'),cross);
  assert.equal(scenes.routePortal(links,'road','house'),null);
  assert.equal(scenes.nextPortal('house','road').id,'garden-door');
  assert.equal(scenes.nextPortal('road','house').id,model.base.homePortal.id);
  assert.equal(scenes.arrival('road','missing-link'),null);
});

test('connected areas partition new scenery without changing its projected position or the village foundation',()=>{
  const doc=model.empty();
  doc.connected=model.connected();
  doc.connected.areas['area-east']={name:'East garden',bounds:[69,36,20,20]};
  const at=model.project({x:78,y:44});
  doc.added.push({id:'studio-east-porch',asset:'village-final/buildings/house_teal_flowers',patch:{at,scale:1.3}});
  doc.connected.assignments['studio-east-porch']='area-east';
  const add={region:install(model.partition(doc,'area-east')),root:install(model.partition(doc,'road'))};
  const master=model.compile(doc,{master:true});
  assert.equal(add.root.road.width,104);
  assert.equal(add.root.road.byId['studio-east-porch'],undefined);
  assert.deepEqual([...add.region.road.byId['studio-east-porch'].at],[...at]);
  assert(master.furniture.some(item=>item.id==='studio-east-porch'));
  assert.equal(add.region.residents.length,0);
  assert(add.region.road.canStand(71,40));
  assert(!add.region.road.canStand(67,40));
  doc.connected.areas['area-east'].bounds[0]=68;
  assert.match(model.schema(doc).join(),/overlaps/);
});

test('paired portals preserve distinct returns and reject blocked arrivals',()=>{
  const doc=model.empty();
  doc.connected=model.connected();
  doc.connected.areas['area-west']={name:'West garden',bounds:[-55,22,20,20]};
  const start=scenes.arrival('road','farmGate'),other=scenes.arrival('garden','roadGate');
  const end=(area,at,label)=>({area,at,arrival:at,label,reach:1.2,facing:'se'});
  doc.connected.pairs.push({id:'west',a:end('road',[start.x,start.y],'West garden'),
    b:end('area-west',[-52,33],'Village gate')});
  doc.connected.pairs.push({id:'farm',a:end('garden',[other.x,other.y],'Garden gate'),
    b:end('area-west',[-40,37],'Home Farm')});
  const [west,garden]=model.links(doc.connected,'area-west');
  assert.equal(west.arrival,'connection-west-a');
  assert.equal(garden.arrival,'connection-farm-a');
  assert.equal(west.landing.x,start.x);
  assert.equal(garden.landing.x,other.x);
  assert(inspect(doc).ok);
  doc.connected.pairs[0].b.arrival=[-100,80];
  assert(inspect(doc).errors.some(message=>message.includes('unsafe or unreachable')));
});

test('outdoor assignment retains original actor IDs, exact anchors, and continuous roaming',()=>{
  const doc=model.empty();
  doc.connected=model.connected();
  doc.connected.areas['area-east']={name:'East grove',bounds:[69,36,20,20]};
  const residentAt=model.project({x:76,y:42}),animalAt=model.project({x:79,y:47});
  doc.residents.yadana={at:residentAt,home:residentAt,waypoints:[model.project({x:80,y:43})]};
  doc.animals['veranda-cat']={at:animalAt,roam:{continuous:true,speed:1.12,radius:3.7}};
  doc.connected.assignments.yadana='area-east';
  doc.connected.assignments['veranda-cat']='area-east';
  const root=install(model.partition(doc,'road')),district=install(model.partition(doc,'area-east'));
  assert(!root.residents.some(entry=>entry.npc.id==='yadana'));
  assert(!root.animals.some(site=>site.id==='veranda-cat'));
  assert.equal(district.residents.length,1);
  assert.equal(district.animals.length,1);
  assert.deepEqual(district.residents[0].npc.at,residentAt);
  assert.deepEqual(district.animals[0].at,animalAt);
  assert.equal(district.animals[0].roam.continuous,true);
  assert.equal(district.animals[0].pet.name,'Pearl');
  assert.equal(district.animals[0].target.pet,'veranda-cat');
});

test('concave districts use exact territory and reject crossing edges and overlap',()=>{
  const doc=model.empty();
  doc.connected=model.connected();
  const vertices=[[-60,20],[-39,20],[-39,30],[-50,30],[-50,42],[-60,42]];
  const area=(name,polygon,parent)=>({name,polygon,bounds:model.polygonBounds(polygon),...(parent&&{parent})});
  doc.connected.areas['area-grove']=area('Grove',vertices);
  assert.equal(model.schema(doc).length,0);
  const part=install(model.partition(doc,'area-grove'));
  assert(part.road.canStand(-55,36));
  assert(!part.road.canStand(-43,36));
  assert.equal(part.road.findPath({x:-55,y:36},{x:-43,y:36}),null);
  assert.equal(model.regionAt(doc,model.project({x:-43,y:36})),'road');
  assert.equal(model.regionAt(doc,model.project({x:-57,y:30})),'area-grove');
  assert(!model.validPolygon([[-60,20],[-39,42],[-60,42],[-39,20]]));
  doc.connected.areas['area-overlap']=area('Overlap',[[-57,24],[-45,24],[-45,34],[-57,34]]);
  assert(model.schema(doc).some(message=>message.includes('overlaps Grove')));
});

test('splitting territory masks both maps and preserves positioned objects and scenery sources',()=>{
  const doc=model.empty();
  doc.connected=model.connected();
  const polygon=[[22,1],[40,1],[43,3],[46,11],[44,19],[39,21],[34,19.5],[28,20],[27.5,15.5],[22,12],[21,6]];
  doc.connected.areas['area-monastery']={name:'Monastery',parent:'road',polygon,bounds:model.polygonBounds(polygon)};
  const at=model.project({x:32,y:17}),path=[model.project({x:47,y:15}),at,model.project({x:42,y:13})];
  doc.roads['road-77']={nodes:path,size:18,straight:true};
  doc.added.push({id:'studio-lantern',asset:'village-final/village-props/wooden_bench',patch:{at}});
  const root=install(model.partition(doc,'road')),district=install(model.partition(doc,'area-monastery'));
  assert(!root.road.byId['west-monastery']);
  assert(!root.road.byId['studio-lantern']);
  assert(district.road.byId['west-monastery']);
  assert.deepEqual([...district.road.byId['studio-lantern'].at],[...at]);
  assert(district.road.objects.some(site=>site.id==='visit-west-monastery'));
  assert(root.layout.paths.some(path=>path.id==='road-77')&&district.layout.paths.some(path=>path.id==='road-77'));
  assert(root.layout.waterFeatures.some(water=>water.id==='stream')&&district.layout.waterFeatures.some(water=>water.id==='stream'));
  assert(!root.road.canStand(33,17));
  assert(!district.road.canStand(24,17));
  assert(district.road.canStand(33,17));
  assert.equal(model.compile(doc,{master:true}).furniture.filter(item=>item.id==='west-monastery').length,1);
});

test('split boundaries may share outer and sibling edges but may not leave concave territory or overlap',()=>{
  const doc=model.empty();
  doc.connected=model.connected();
  const shape=(name,polygon,parent)=>({name,polygon,bounds:model.polygonBounds(polygon),...(parent&&{parent})});
  const parent=[[-60,20],[-36,20],[-36,40],[-44,40],[-44,29],[-52,29],[-52,40],[-60,40]];
  const left=[[-60,20],[-48,20],[-48,29],[-60,29]];
  const right=[[-36,29],[-48,29],[-48,20],[-36,20]];
  doc.connected.areas['area-source']=shape('Source',parent);
  doc.connected.areas['area-left']=shape('Left',left,'area-source');
  doc.connected.areas['area-right']=shape('Right',right,'area-source');
  assert.equal(model.schema(doc).length,0);
  const bridge=[[-58,22],[-38,22],[-38,37],[-58,37]];
  doc.connected.areas['area-right']=shape('Right',bridge,'area-source');
  assert.match(model.schema(doc).join(),/outside its source area/);
  const outside=model.boundaryIssues(doc,{id:'area-right',parent:'area-source',vertices:bridge});
  assert(outside.edges.includes(2));
  assert(!outside.vertices.length||outside.vertices.every(i=>i===0||i===3));

  doc.connected.areas['area-right']=shape('Right',left.slice().reverse(),'area-source');
  assert.match(model.schema(doc).join(),/overlaps Left/);
  assert(model.boundaryIssues(doc,{id:'area-right',parent:'area-source',vertices:left}).edges.length>0);
  delete doc.connected.areas['area-left'];
  doc.connected.areas['area-right']=shape('Right',parent,'area-source');
  assert.match(model.schema(doc).join(),/consume its entire source area/);
});

test('the eight-map world keeps independent land, disabled areas and actor identities',()=>{
  const {world}=require('../dev/world-studio/modules/world.cjs');
  const fallback={draft:null,current:'approved',versions:[{id:'approved',document:null}]};
  const fake=()=>{
    let state=fallback;
    return {read:()=>state,saveDraft:draft=>{state={...state,draft};return true;}};
  };
  const ids=Object.keys(model.independentMaps),grove=ids[0],riverside=ids.at(-1);
  assert.equal(ids.length,6);
  const instance=world({store:fake(),networkStore:fake(),
    independentStores:new Map(ids.map(id=>[id,fake()])),playOrigin:'http://local.test'});
  const [status,network]=instance.actions['map-network']();
  assert.equal(status,200);
  assert.equal(Object.keys(network.maps).length,8);
  assert.deepEqual(Object.keys(network.enabled).filter(id=>network.enabled[id]),['house','road']);
  assert.deepEqual(Object.values(network.maps[grove].size),[85,77]);
  for(const id of ids.slice(0,-1)) assert.equal(model.independentDraft(id).added.length,0);
  const scene=install(model.independentDraft(riverside));
  assert.equal(scene.road.furniture.length,2);
  let water=0;
  for(let x=0;x<scene.layout.width;x++) for(let y=0;y<scene.layout.depth;y++) {
    if(!scene.road.onRoamingLand({x:x+.5,y:y+.5})) water++;
  }
  assert(Math.abs(water/(scene.layout.width*scene.layout.depth)-1/3)<.025);
  assert.equal(instance.actions['preview-map-network']({start:grove})[0],422);
  network.enabled.house=false;
  network.start='road';
  const old=scenes.arrival('road','farmGate');
  network.spawn=[old.x,old.y];
  assert.equal(instance.actions['save-map-network'](network)[0],200);
  assert.equal(instance.actions['preview-map-network']({})[0],200);
  const oldOnly=[...instance.previews.values()].at(-1);
  assert.equal(Object.keys(oldOnly.maps).length,0);
  assert.equal(oldOnly.start,'road');
  assert(!oldOnly.network.enabled.house);
  network.enabled[grove]=true;
  network.transfers=[{id:'veranda-cat',from:'road',to:grove,at:[20,20]}];
  assert.equal(instance.actions['save-map-network'](network)[0],200);
  assert.equal(instance.actions['preview-map-network']({start:grove})[0],200);
  const draft=[...instance.previews.values()].at(-1);
  assert(!install(draft.road).animals.some(site=>site.id==='veranda-cat'));
  const pet=install(draft.maps[grove]).animals.find(site=>site.id==='veranda-cat');
  assert.equal(pet.pet.name,'Pearl');
  assert(pet.roam.continuous);
  assert.deepEqual([...pet.at],[...model.project({x:20,y:20})]);
});
