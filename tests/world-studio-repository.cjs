'use strict';

const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const os=require('node:os');
const {createHash}=require('node:crypto');
const vm=require('node:vm');
const {repository,mapFile,frameDir,encode,decode}=require('../dev/world-studio/modules/repository.cjs');
const {model,areas}=require('../dev/world-studio/validation.cjs');
const {world}=require('../dev/world-studio/modules/world.cjs');
const {openWorldStore}=require('../dev/world-studio/world-store.cjs');

function fixture(t) {
  const root=fs.mkdtempSync(path.join(os.tmpdir(),'sweet-git-map-'));
  t.after(()=>fs.rmSync(root,{recursive:true,force:true}));
  const directory=path.join(root,'.world-studio'),sourceFrames=path.join(directory,'npc-frames'),target=path.join(root,mapFile);
  fs.mkdirSync(path.dirname(target),{recursive:true});
  fs.writeFileSync(target,encode({road:null,areas:{}}));
  const repo=repository({root,directory,sourceFrames});
  const store=openWorldStore({directory,validateDocument:model.schema});
  const api=world({store,playOrigin:'http://localhost',token:'test',repository:repo});
  const publish=(area,document,options={})=>repo.publish({
    area,document,expected:repo.read().revision,confirm:'WRITE MAP',...options,
  });
  return {root,directory,sourceFrames,target,repo,publish,api,store};
}
const file=(name)=>fs.readFileSync(path.join(__dirname,'..',name),'utf8');

test('repository publishing writes only the selected area and backs up the exact prior bundle',t=>{
  const {repo,publish,target}=fixture(t);
  const garden=areas.empty('garden');
  garden.movement={shared:{outdoorRun:3.75}};
  assert.equal(publish('garden',garden)[0],200);
  const before=fs.readFileSync(target);
  const road=model.empty();
  road.edges.west=1;
  const [status,result]=publish('road',road);
  assert.equal(status,200);
  assert.deepEqual([...result.files],[mapFile]);
  assert.deepEqual(fs.readFileSync(result.backup),before);
  assert.equal(repo.read().bundle.areas.garden.movement.shared.outdoorRun,3.75);
  assert.equal(repo.read().bundle.road.edges.west,1);
  assert.deepEqual(publish('road',road)[1].files,[]);
});

test('save, Play Draft and the existing local publish leave Git files unchanged',t=>{
  const {api,store,target}=fixture(t);
  const before=fs.readFileSync(target);
  const document=model.empty();
  assert.equal(api.actions.save({document,expectedDraft:null})[0],200);
  assert.equal(api.actions.preview({document})[0],200);
  const expectedDraft=store.read().draftRevision;
  assert.equal(api.actions.publish({document,expectedDraft,expected:'approved',confirm:'PUBLISH'})[0],200);
  assert.deepEqual(fs.readFileSync(target),before);
  assert.notEqual(store.read().current,'approved');
});

test('the repository API requires the saved snapshot alongside the WRITE MAP confirmation',t=>{
  const {api,repo,store,target}=fixture(t);
  const document=model.empty(),before=fs.readFileSync(target),expected=repo.read().revision;
  const request={document,expected,confirm:'WRITE MAP'};
  assert.equal(api.actions['publish-repository'](request)[0],409);
  assert.equal(api.actions.save({document,expectedDraft:null})[0],200);
  const expectedDraft=store.read().draftRevision;
  const unsaved={...document,edges:{...document.edges,west:1}};
  assert.equal(api.actions['publish-repository']({...request,document:unsaved,expectedDraft})[0],409);
  assert.equal(api.actions['publish-repository']({...request,expectedDraft,confirm:''})[0],403);
  assert.deepEqual(fs.readFileSync(target),before);
  assert.equal(api.actions['publish-repository']({...request,expectedDraft})[0],200);
  assert.deepEqual(repo.read().bundle.road,JSON.parse(JSON.stringify(document)));
});

test('the Git write requires confirmation, rejects stale files and protects map shrink',t=>{
  const {publish,repo,target}=fixture(t);
  const road=model.empty(),before=fs.readFileSync(target);
  assert.equal(publish('road',road,{confirm:'PUBLISH'})[0],403);
  assert.equal(publish('road',road,{expected:'older revision'})[0],409);
  road.edges.west=-1;
  assert.equal(publish('road',road)[0],403);
  assert.deepEqual(fs.readFileSync(target),before);
  fs.writeFileSync(target,'not a map');
  assert.throws(()=>repo.read(),/invalid format/);
  assert.equal(fs.readFileSync(target,'utf8'),'not a map');
});

test('repository publish refuses missing NPC frames and promotes exact originals for static hosting',t=>{
  const {publish,repo,sourceFrames,root}=fixture(t);
  const road=model.empty();
  // Static source PNGs verify the asset copy contract without enabling animation.
  const bytes=['ko_phone','ma_myat','ko_ye','la_pyae','yadana','ma_nwe'].map(id=>
    fs.readFileSync(path.join(__dirname,'../assets/packs/village-final/npc',id+'.png')));
  const ids=bytes.map(bytes=>createHash('sha256').update(bytes).digest('hex'));
  road.residents.ko_phone={motion:{mode:'static',anchor:[192,496],walk:{se:ids}}};
  assert.equal(publish('road',road)[0],422);
  assert.equal(repo.read().bundle.road,null);
  fs.mkdirSync(sourceFrames,{recursive:true});
  ids.forEach((id,i)=>fs.writeFileSync(path.join(sourceFrames,id+'.png'),bytes[i]));
  const [status,result]=publish('road',road);
  assert.equal(status,200);
  assert.equal(result.files.length,7);
  ids.forEach((id,i)=>assert.deepEqual(fs.readFileSync(path.join(root,frameDir,id+'.png')),bytes[i]));
});

test('static game reads the repository map and Developer Studio stays outside the Vercel entry',()=>{
  const road=model.empty();
  road.edges.west=1;
  const house=areas.empty('house');
  const world=encode({road,areas:{house}});
  assert.equal(decode(world).road.edges.west,1);
  assert.throws(()=>decode(world+'alert(1)'));
  const html=file('index.html');
  const cutoff=html.indexOf('src/systems/scenes.js');
  const sources=[...html.slice(0,cutoff).matchAll(/<script defer src="([^"?]+)/g)].map(match=>match[1]);
  const engine=sources.map(name=>name===mapFile?world:file(name)).join('\n');
  const testLoad=extra=>vm.runInNewContext(extra+'\n'+engine+'\n;({west:VillageLayout.minX,house:AreaLayout.initial().house?.area})');
  const live=testLoad('');
  assert.equal(live.west,model.compile(road).minX);
  assert.equal(live.house,'house');
  const isolated=testLoad('globalThis.SweetHomeVillageData=null; globalThis.SweetHomeAreaData={};');
  assert.equal(isolated.west,model.base.minX);
  assert.equal(isolated.house,undefined);
  assert(!/studio\.js|world-studio|preview-slot/.test(html));
  for(const entry of ['dev/','.world-studio/']) assert(file('.vercelignore').split(/\r?\n/).includes(entry));
});

test('connected publication packages one payload per district and reconstructs the editor source',t=>{
  const {publish,target,root,repo}=fixture(t);
  const road=model.empty(),site=model.base.arrivals.farmGate.points[0];
  road.connected={areas:{'area-west':{name:'West garden',bounds:[-55,22,20,20]}},pairs:[],assignments:{}};
  road.connected.pairs.push({id:'west',a:{area:'road',at:site,arrival:site,label:'Garden',reach:1.3,facing:'se'},
    b:{area:'area-west',at:[-52,33],arrival:[-52,33],label:'Village',reach:1.3,facing:'sw'}});
  road.added.push({id:'studio-west-home',asset:'village-final/buildings/house_teal_flowers',
    patch:{at:model.project({x:-48,y:36})}});
  const [status,result]=publish('road',road);
  assert.equal(status,200,JSON.stringify(result.errors));
  const packaged=decode(fs.readFileSync(target));
  assert.match(packaged.districtRevision,/^[a-f0-9]{64}$/);
  assert.equal(packaged.road.added.length,0);
  assert.equal(packaged.road.connected.pairs[0].id,'west');
  const district=JSON.parse(fs.readFileSync(path.join(root,'assets/world/areas',packaged.districtRevision,'area-west.json')));
  assert.equal(district.added[0].id,'studio-west-home');
  assert.equal(repo.read().bundle.road.added[0].id,'studio-west-home');
  assert.equal(publish('road',road)[1].files.length,0);
});
