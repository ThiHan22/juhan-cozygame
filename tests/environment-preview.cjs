'use strict';

const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const {model,scenes}=require('../dev/world-studio/validation.cjs');

const read=name=>fs.readFileSync(path.join(__dirname,'../src',name),'utf8');
const visible={x:1200,y:875,width:1100,height:660};
const daylight={sun:1,night:0,shadow:.15};
const sunset={sun:1,night:0,shadow:.66};
const night={sun:0,night:1,shadow:.13};

function renderer() {
  const draws=[];
  let masks=0;
  const color=()=>({addColorStop(){}});
  function context() {
    const states=[];
    return {globalAlpha:1,save(){states.push(this.globalAlpha);},restore(){this.globalAlpha=states.pop();},
      translate(x,y){this.at=[x,y];},rotate(angle){this.angle=angle;},beginPath(){},rect(){},clip(){},fillRect(){},
      createLinearGradient:color,createRadialGradient:color,
      drawImage(...args){draws.push({args,at:this.at,angle:this.angle,alpha:this.globalAlpha,context:this});}};
  }
  const scope=vm.createContext({
    document:{createElement(){masks++;return {width:0,height:0,getContext:context};}},
    WorldScenery:{intersects:(a,b)=>a.x<b.x+b.width&&a.x+a.width>b.x&&a.y<b.y+b.height&&a.y+a.height>b.y},
    WorldLighting:{within:(frame,x,y,w,h)=>x+w>=frame.x&&x-w<=frame.x+frame.width&&y+h>=frame.y&&y-h<=frame.y+frame.height},
    VillageTerrain:{clipGround(){}},
  });
  for(const file of ['systems/environment-preview.js','scenes/depth.js','scenes/environment-effects.js']) vm.runInContext(read(file),scope);
  return {...vm.runInContext('({EnvironmentEffects,EnvironmentPreview,IsometricDepth})',scope),context,draws,
    masks:()=>masks};
}

test('visual settings validate and survive a world document round trip while the preview requires a draft',()=>{
  const {EnvironmentPreview:p}=renderer();
  const old=JSON.parse(JSON.stringify(model.empty()));
  assert.equal(model.schema(old).length,0);
  assert.equal(model.compile(old).visuals,undefined);
  const visuals={...p.defaults,mode:'enhanced',contact:1.15,willow:undefined};
  assert.equal(p.valid(visuals),false);
  delete visuals.willow;
  visuals.previewMinute=1050;
  const doc=JSON.parse(JSON.stringify({...old,visuals}));
  assert.equal(model.schema(doc).length,0);
  assert.deepEqual(model.compile(doc).visuals,visuals);
  assert.equal(p.playable(false,visuals),null);
  assert.equal(p.playable(undefined,visuals),null);
  assert.equal(p.playable(true,visuals),visuals);
  for(const patch of [{contact:1.51},{direction:-1},{wind:'0.5'},{foreground:1},{previewMinute:1140}]) {
    assert.equal(p.valid({...visuals,...patch}),false);
    assert.match(model.schema({...doc,visuals:{...visuals,...patch}}).join(' '),/Invalid Visual Environment/);
  }
});

test('original mode and offscreen or non-village frames leave the existing renderer in control',()=>{
  const {EnvironmentPreview:p,EnvironmentEffects:fx}=renderer();
  const options={...p.defaults,mode:'enhanced'};
  assert.equal(fx.frame(p.defaults,'road',visible,daylight,1000),null);
  assert.equal(fx.frame(options,'garden',visible,daylight,1000),null);
  assert.equal(fx.frame(options,'road',{x:0,y:0,width:500,height:500},daylight,1000),null);
  assert.equal(fx.frame(options,'road',visible,daylight,1000).seconds,1);
  assert.equal(fx.frame({...options,movement:false},'road',visible,daylight,1000).seconds,0);
  assert.equal(fx.frame({...options,lightweight:true},'road',visible,daylight,1000).seconds,0);
  assert.equal(fx.memoryBytes(),0);
});

test('cached shadow footprints follow the painted anchor and uniform scale with longer sunset casts',()=>{
  const {EnvironmentPreview:p,EnvironmentEffects:fx,context,draws,masks}=renderer();
  const settings={...p.defaults,mode:'enhanced',direction:180};
  const project=()=>({x:0,y:0});
  const item={id:'house',type:'village-house',at:[1500,1100],size:140};
  const frame=light=>fx.frame(settings,'road',visible,light,1000);
  const draw=(light,item)=>{
    draws.length=0;
    fx.ground(context(),frame(light),project,[item,{...item,at:[200,100]}],[]);
    return [...draws];
  };
  const noon=draw(daylight,item),gold=draw(sunset,item),moon=draw(night,item);
  assert.equal(noon.length,4);
  assert.equal(noon[0].at[0],1500);
  assert.equal(noon.at(-1).angle,0);
  assert(gold.at(-1).at[0]>noon.at(-1).at[0]);
  assert(gold.at(-1).args.at(-2)>noon.at(-1).args.at(-2));
  assert(moon.at(-1).alpha<noon.at(-1).alpha);
  const resized=draw(daylight,{...item,size:item.size*2});
  assert.equal(resized[0].at[0],noon[0].at[0]);
  assert.equal(resized[0].args.at(-2),2*noon[0].args.at(-2));
  assert.equal(masks(),1);
});

test('vegetation moves only above the roots with independent phases and bounded masks',()=>{
  const {EnvironmentPreview:p,EnvironmentEffects:fx,context,draws,masks}=renderer();
  const options={...p.defaults,mode:'enhanced',wind:1};
  const project=()=>({x:0,y:0}),image={};
  const item={id:'bamboo-near',asset:'village-final/nature/bamboo_large',species:'bamboo',at:[1500,1100]};
  const frame=(time,settings=options)=>fx.frame(settings,'road',visible,daylight,time);
  function draw(item,time,settings) {
    draws.length=0;
    const main=context();
    assert.equal(fx.sprite(main,frame(time,settings),item,project,image,[0,0,200,400],1400,800,150,300),true);
    return draws.filter(draw=>draw.context===main&&draw.args[0]===image);
  }
  const earlier=draw(item,1000),later=draw(item,2000);
  assert.equal(earlier.length,7);
  assert.notEqual(earlier[0].args[5],later[0].args[5]);
  assert.notEqual(earlier[0].args[5],draw({...item,id:'bamboo-other'},1000)[0].args[5]);
  assert.deepEqual(earlier.at(-1).args,later.at(-1).args);
  assert.equal(draw(item,0).length,1);
  assert.equal(draw(item,1000,{...options,lightweight:true}).length,1);
  assert.equal(masks(),1);
  for(let i=0;i<40;i++) fx.sprite(context(),frame(1000),item,project,{},[0,0,200,400],1400,800,150,300);
  assert(fx.memoryBytes()<=28*96*96*4);
});

test('foreground transparency respects real depth order, active and focused identities, and restores opacity outside the overlap',()=>{
  const {EnvironmentPreview:p,EnvironmentEffects:fx,IsometricDepth:depth}=renderer();
  const map=scenes.maps.road,building=map.byId['village-house-a'];
  const options={...p.defaults,mode:'enhanced'};
  const frame=fx.frame(options,'road',visible,daylight,1000);
  const at=map.unproject(1398,1000);
  const actor={...at,id:'juju',draw(){}};
  const bounds={x:1327,y:885,width:246,height:203};
  const order=depth.prepare([building])([actor]);
  const index=order.indexOf(building);
  assert(index>order.indexOf(actor));
  const focus=fx.occluders(order,null,{id:'juju'});
  assert(fx.fade(frame,building,map.project,bounds,index,focus));
  assert.equal(fx.fade(frame,building,map.project,bounds,index,fx.occluders(order,{id:'thithi'},null)),false);
  assert.equal(fx.fade(frame,building,map.project,bounds,0,focus),false);
  assert.equal(fx.fade(fx.frame({...options,foreground:false},'road',visible,daylight,1000),building,map.project,bounds,index,focus),false);
  const outside={...actor,...map.unproject(1300,1100)};
  assert.equal(fx.fade(frame,building,map.project,bounds,1,fx.occluders([outside,building],outside,null)),false);
  const fence={type:'fence-panel',id:'fence',at:[1398,1000]};
  assert(fx.fade(frame,fence,map.project,{x:1386,y:967,width:24,height:32},1,focus));
});

test('decorative border keeps stable placements outside navigation, Riverside water and entrances',()=>{
  const scope=vm.createContext({VillageLayout:model.base});
  for(const file of ['systems/environment-preview.js','scenes/world-scenery.js']) vm.runInContext(read(file),scope);
  const {WorldScenery,EnvironmentPreview}=vm.runInContext('({WorldScenery,EnvironmentPreview})',scope);
  const id='area-riverside',forest={...EnvironmentPreview.forestDefaults,generate:true,preset:'shoreline',seed:57};
  const doc=model.independentDraft(id);
  const layout=model.compile({...doc,forest});
  const map=scenes.createRoad(layout,{defer:true}).road;
  const site=WorldScenery.forestScene(map,layout.paths,layout.waters,[{points:[[4,.3]]}]);
  assert(site.outsideWater.length>0);
  assert.equal(site.allows(4,-1,forest.width),false);
  const first=WorldScenery.forestItems(forest,site);
  assert(first.length>10);
  assert.deepEqual(first,WorldScenery.forestItems(forest,site));
  for(const item of first) {
    const {x,y}=map.unproject(item.x,item.y);
    assert.equal(map.inBounds(x,y),false);
    assert.equal(site.outsideWater.some(poly=>layout.contains(poly,item.x,item.y)),false);
  }
  assert.equal(layout.furniture.length,doc.added.length);
  const plain=model.compile(model.independentDraft('area-bamboo-yard')),dryMap=scenes.createRoad(plain,{defer:true}).road;
  const dry=WorldScenery.forestScene(dryMap,plain.paths,plain.waters,[{points:[[4,.3]]}]);
  const defaults=EnvironmentPreview.resolveForest(undefined,'area-bamboo-yard');
  const [x,y,w,d]=dry.land;
  const bands=new Set(),corners=new Set();
  const border=WorldScenery.forestItems(defaults,dry);
  for(const item of border) {
    const point=dryMap.unproject(item.x,item.y);
    const side=point.x<x?'west':point.x>x+w?'east':'';
    const end=point.y<y?'north':point.y>y+d?'south':'';
    if(side&&end) corners.add(side+end);
    else bands.add(side||end);
    assert(!dryMap.inBounds(point.x,point.y));
    assert(!(Math.abs(point.x-4)<4&&point.y<0&&point.y>-11));
  }
  assert.equal(bands.size,4);
  assert.equal(corners.size,4);
  assert(border.length>300);
  assert(border.some(item=>item.asset.endsWith('/wild_grass')));
  assert(border.some(item=>item.width>200));
  const sparse=WorldScenery.forestItems({...defaults,width:6,density:.2},dry);
  assert(sparse.length<border.length/2);
  const manual={...defaults,generate:false,placed:[[x-2,y+d/2,'green_bush',1]]};
  assert.equal(EnvironmentPreview.resolveForest(manual,'area-bamboo-yard'),manual);
  assert.equal(WorldScenery.forestItems(manual,dry).length,1);
  assert.equal(EnvironmentPreview.validForest({...forest,placed:[[1,2,'house_stilt',1]]}),false);
});

test('approved hills fit all four sides in world space and preserve separate map settings',()=>{
  const scope=vm.createContext({VillageLayout:model.base});
  for(const file of ['systems/environment-preview.js','scenes/world-scenery.js']) vm.runInContext(read(file),scope);
  const {WorldScenery,EnvironmentPreview}=vm.runInContext('({WorldScenery,EnvironmentPreview})',scope);
  const id='area-bamboo-yard',doc=model.independentDraft(id),layout=model.compile(doc);
  const map=scenes.createRoad(layout,{defer:true}).road;
  const site=WorldScenery.forestScene(map,layout.paths,layout.waters,[{points:[[4,.3],[6,.9]]}]);
  const normal=EnvironmentPreview.backgroundDefaults;
  assert.equal(WorldScenery.surroundKey(normal,site),'misty');
  assert.equal(WorldScenery.surroundKey({...normal,image:'tropical'},site),'tropical');
  assert.equal(WorldScenery.surroundKey({...normal,image:'horizon'},site),null);
  const groups=WorldScenery.mountainGroups(normal,site,26);
  assert.equal(new Set(groups.map(group=>group.side)).size,4);
  assert.equal(new Set(groups.map(group=>group.tile)).size,8);
  const moved={...normal,x:120,y:-52,density:.55,image:'tropical'};
  const fitted=WorldScenery.backgroundFrame('road',normal,site,26);
  const after=WorldScenery.backgroundFrame('road',moved,site,26);
  assert.equal(after.x-fitted.x,120);
  assert.equal(after.y-fitted.y,-52);
  assert.deepEqual({...WorldScenery.adjustBackground('road',normal,{x:after.x,y:after.y,scale:1},site,26)},
    {...normal,x:120,y:-52});
  const [x,y,w,d]=site.land;
  const resized=WorldScenery.forestScene(map,layout.paths,layout.waters,[],[x-4,y-2,w+19,d+9]);
  assert(WorldScenery.backgroundFrame('road',normal,resized,26).width>fitted.width);
  assert.equal(site.portalApproaches.length,2);
  const forest={...EnvironmentPreview.forestDefaults,visible:false};
  const saved=JSON.parse(JSON.stringify({...doc,forest,background:moved}));
  assert.equal(model.independentSchema(saved,id).length,0);
  assert.deepEqual(saved.region.bounds,[...doc.region.bounds]);
  assert.deepEqual(saved.added,[...doc.added]);
  assert.equal(model.independentSchema({...saved,background:{...moved,density:4}},id).length,1);
  assert.equal(model.independentSchema({...saved,forest:{...forest,visible:'false'}},id).length,1);
});

test('Hpa-An artwork fits the projected clearing at uniform scale without changing playable coordinates',()=>{
  const scope=vm.createContext({});
  for(const file of ['systems/environment-preview.js','scenes/world-scenery.js']) vm.runInContext(read(file),scope);
  const art=vm.runInContext('WorldScenery',scope);
  const id='area-bamboo-yard',config=art.resolveBackdrop(id);
  assert.equal(config.image,'hpaan');
  assert.equal(art.resolveBackdrop('area-riverside').image,'default');
  assert.equal(art.resolveBackdrop('area-home-grove').image,'hpaan');
  assert.equal(art.resolveBackdrop('area-home-grove',art.resolveBackdrop('area-riverside')).image,'default');
  for(const bounds of [[0,0,85,77],[-14,-5,102,40],[6,-10,32,105]]) {
    const doc=model.independentDraft(id);
    doc.region.bounds=bounds;
    const layout=model.compile(doc),map=scenes.createRoad(layout,{defer:true}).road;
    const site=art.forestScene(map,[],[]);
    for(const [x,y,scale] of [[0,0,1],[-20000,12000,1.3],[20000,-12000,.4]]) {
      const frame=art.clearingFrame({...config,x,y,scale},site);
      assert(Math.abs(frame.width/frame.height-1671/941)<1e-7);
      for(const [a,b] of site.boundary) {
        const u=(a-frame.x)*1671/frame.width,v=(b-frame.y)*941/frame.height;
        assert(u>=304.99&&u<=1370.01&&v>=388.99&&v<=791.01);
      }
    }
    assert.equal(map.canStand(bounds[0]-2,bounds[1]),false);
  }
});
