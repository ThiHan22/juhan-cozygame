'use strict';

const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const os=require('node:os');
const path=require('node:path');
const vm=require('node:vm');
const {areas,house,scenes,inspectArea,model}=require('../dev/world-studio/validation.cjs');
const {openWorldStore}=require('../dev/world-studio/world-store.cjs');
const {world}=require('../dev/world-studio/modules/world.cjs');
const read=name=>fs.readFileSync(path.join(__dirname,'../',name),'utf8');
function evaluate(files,result) {
  return vm.runInNewContext(files.map(read).join('\n')+'\n'+result);
}
const settings=()=>evaluate(['src/systems/environment-preview.js'],'EnvironmentPreview');
const plain=v=>JSON.parse(JSON.stringify(v));

test('all area selectors resolve to existing scenes and the bathroom remains part of the house',()=>{
  assert.deepEqual(plain(Object.keys(areas.names).map(id=>areas.zone(id))),
    ['road','garden','house','house','house','house','house','house']);
  for(const room of house.rooms) {
    assert.deepEqual(plain(areas.bounds(room.id)),[room.x,room.y,room.w,room.d]);
  }
  assert.equal(areas.areaOf(14,12),'bathroom');
  assert.equal(areas.areaOf(10,9),'laundry');
  for(const id of Object.keys(areas.names).filter(areas.office)) assert(inspectArea(areas.empty(id)).ok,id);
});

test('farm tree scale, shed placement, path and portal preserve gameplay identities and farm lattice',()=>{
  const doc=areas.empty('garden');
  const tree=scenes.maps.garden.byId['shady-tree'];
  const shed=scenes.maps.garden.byId['tool-rack'];
  const plotIds=scenes.maps.garden.objects.filter(item=>item.kind==='plot').map(item=>item.id);
  const [nodes,width]=scenes.layout.garden.paths[0];
  doc.objects[tree.id]={at:[11.66,19.25],scale:1.25};
  doc.objects[shed.id]={at:[23.49,16.33]};
  doc.paths[0]={nodes,width:width+2};
  doc.portals['house-door']=[7.45,14.72];
  assert(inspectArea(doc).ok,inspectArea(doc).errors.join('\n'));
  const changed=new Map(areas.compile('garden',{garden:doc}).map(item=>[item.id,item]));
  assert.equal(changed.get(tree.id).species,'padauk');
  assert.equal(changed.get(tree.id).w,tree.w*1.25);
  assert.equal(changed.get(tree.id).x+changed.get(tree.id).w/2,11.66);
  assert.equal(scenes.resourceSites.garden[tree.id].contents['padauk-flower'],3);
  assert.equal(changed.get(shed.id).id,shed.id);
  assert.deepEqual(scenes.maps.garden.objects.filter(item=>item.kind==='plot').map(item=>item.id),plotIds);
  doc.portals['house-door']=[1,1];
  assert(!inspectArea(doc).ok);
});

test('bedroom and living records compose on one navigation map and protected fixtures reject edits',()=>{
  const bedroom=areas.empty('bedroom'),living=areas.empty('living');
  bedroom.objects.bed={at:[2.65,2.11]};
  living.objects['tea-table']={at:[3.35,9.48]};
  const altered=areas.compile('house',{bedroom,living});
  assert.notEqual(altered.find(item=>item.id==='bed').x,house.byId.bed.x);
  assert.notEqual(altered.find(item=>item.id==='tea-table').y,house.byId['tea-table'].y);
  assert.equal(inspectArea(bedroom,{living}).ok,true);
  bedroom.objects.sink={at:[10,1]};
  assert.match(areas.schema(bedroom).join(' '),/protected object: sink/);
  const bathroom=areas.empty('bathroom');
  bathroom.objects['bathroom-toilet']={at:[14,13]};
  assert(areas.schema(bathroom).length);
});

test('relocating a chicken coop retains its equipment key while crop tiles, household doors and rooms stay protected',()=>{
  const garden=areas.empty('garden');
  garden.objects['chicken-coop']={at:[40.63,24.1]};
  const coop=areas.compile('garden',{garden}).find(item=>item.id==='chicken-coop');
  assert.equal(coop.equipment,'chickenCoop');
  assert.equal(typeof coop.blocks,'function');
  assert(inspectArea(garden).ok);
  garden.objects['chicken-coop']={deleted:true};
  garden.objects.cottage={at:[1,1]};
  assert.equal(areas.schema(garden).length,2);
});

test('local area drafts, publication, restoration and play bundles remain isolated from Village Road and adjacent rooms',()=>{
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'sweet-areas-'));
  try {
    const make=(id,validate)=>openWorldStore({directory:path.join(dir,id),validateDocument:validate});
    const road=make('road',model.schema),living=make('living',areas.schema),bedroom=make('bedroom',areas.schema);
    const server=world({store:road,areaStores:new Map([['living',living],['bedroom',bedroom]]),
      token:'local',playOrigin:'http://127.0.0.1:4492'});
    const doc=areas.empty('living');doc.objects['tea-table']={at:[3.35,9.48]};
    assert.equal(server.actions.save({area:'living',document:doc,expectedDraft:null})[0],200);
    const reopened=make('living',areas.schema);
    assert.equal(reopened.read().draft.objects['tea-table'].at[1],9.48);
    assert.equal(road.read().draft,null);
    assert.equal(bedroom.read().draft,null);
    assert.equal(server.actions.save({area:'bedroom',document:doc,expectedDraft:null})[0],422);
    const [status,{url}]=server.actions.preview({area:'living',document:doc});
    assert.equal(status,200);
    const bundle=server.version(url.split('/').at(-2));
    assert.equal(bundle.start,'living');
    assert.equal(bundle.areas.living,doc);
    assert.equal(bundle.road,null);
    assert.equal(server.actions.publish({area:'living',document:doc,expectedDraft:living.read().draftRevision,expected:'approved',confirm:'PUBLISH'})[0],200);
    const revision=living.read().current;
    assert.notEqual(revision,'approved');
    assert.equal(server.version('approved').areas.living,doc);
    assert.equal(bedroom.read().current,'approved');
    assert.equal(server.actions.restore({area:'living',expected:revision,version:'approved',confirm:'RESTORE'})[0],200);
    assert.equal(living.read().versions.at(-1).document,null);
    assert.deepEqual(plain(living.read().draft),plain(doc));
    assert.equal(fs.readdirSync(path.join(dir,'living','backups')).length,2);
  } finally {fs.rmSync(dir,{recursive:true,force:true});}
});

test('normal compatible scene settings default to Enhanced with Original and Lightweight alternatives',()=>{
  const render=settings();
  assert.equal(render.resolve('garden',false,null).mode,'enhanced');
  assert.equal(render.resolve('road',false,null,'original').mode,'original');
  assert.equal(render.resolve('road',false,null,'lightweight').lightweight,true);
  assert.equal(render.resolve('house',false,null),null);
  const saved={...render.defaults,wind:.81,previewMinute:1050};
  assert.equal(render.resolve('road',true,saved,'lightweight'),saved);
  assert.equal(render.resolve('road',false,saved),saved);
});

test('background settings retain natural proportions and validate stable road and farm documents',()=>{
  const render=settings();
  const {placement}=evaluate(['src/scenes/world-scenery.js'],'WorldScenery');
  const config={...render.backgroundDefaults,scale:2,x:34,y:25,horizon:-.2,haze:.4};
  const scene={x:70,y:-150,width:1000};
  const actual=placement(scene,1600,900,config);
  assert.equal(actual.width/actual.height,1600/900);
  assert.equal(actual.x,70-500+34);
  assert.equal(actual.y,-150+25-.2*1125);
  assert(render.validBackground(config));
  assert(!render.validBackground({...config,image:'https://example.com/remote.png'}));
  assert(!render.validBackground({...config,image:'data:image/svg+xml;base64,AAAA'}));
  assert.equal(model.schema({...model.empty(),background:config}).length,0);
  assert.equal(areas.schema({...areas.empty('garden'),background:config}).length,0);
  assert(areas.schema({...areas.empty('kitchen'),background:config}).length);
});

test('movement presets validate in village and room documents and compile into the village runtime',()=>{
  const road={...model.empty(),movement:{shared:{outdoorRun:3.4},thithi:{runFPS:12}}};
  const kitchen={...areas.empty('kitchen'),movement:{juju:{indoorWalk:1.8}}};
  assert.deepEqual(plain(model.schema(road)),[]);
  assert.deepEqual(plain(areas.schema(kitchen)),[]);
  assert.deepEqual(plain(model.compile(road).movement),road.movement);
  assert(model.schema({...road,movement:{juju:{acceleration:0}}}).some(message=>message.includes('movement')));
  assert(areas.schema({...kitchen,movement:{thithi:{runFPS:NaN}}}).some(message=>message.includes('movement')));
});
