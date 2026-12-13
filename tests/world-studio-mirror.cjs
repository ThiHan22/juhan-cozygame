'use strict';

const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const {model,areas,scenes,house}=require('../dev/world-studio/validation.cjs');

const near=(actual,expected)=>assert(Math.abs(actual-expected)<1e-7,`${actual} != ${expected}`);
const base=id=>model.base.furniture.find(item=>item.id===id);
const lookup=(layout,id)=>layout.furniture.find(item=>item.id===id);
const center=areas.center;

test('horizontal reflection preserves the anchor and scale and mirrors local collision, entrance and standing points',()=>{
  const doc=model.empty();
  const id='village-house-a';
  const {at}=base(id);
  doc.objects[id]={at:[at[0]+18,at[1]+7],scale:1.25,footprint:[-1.1,-2.4,2.2,1.4],
    entrance:[.4,1.2],interaction:[.6,1.5],standing:[-.7,.9]};
  const before=lookup(model.compile(doc),id);
  doc.objects[id].flipX=true;
  const after=lookup(model.compile(JSON.parse(JSON.stringify(doc))),id);
  const origin=model.base.point(after.at);
  assert.deepEqual([...after.at],[...before.at]);
  assert.equal(after.size,before.size);
  near(after.x,origin.x+before.y-origin.y);
  near(after.y,origin.y+before.x-origin.x);
  near(after.w,before.d);
  near(after.d,before.w);
  for(const key of ['entrance','interaction','standing']) {
    near(after[key].x,origin.x+before[key].y-origin.y);
    near(after[key].y,origin.y+before[key].x-origin.x);
  }
});

test('approved sprites preserve authored signage and directional portal locks even through JSON import',()=>{
  const doc=model.empty();
  doc.objects['village-fence']={flipX:true};
  doc.objects['roadside-tree']={flipX:true};
  assert.equal(model.schema(doc).length,0);
  doc.objects['road-gate']={flipX:true};
  doc.added.push({id:'studio-sign',asset:'village-final/buildings/tea_shop',patch:{at:[900,940],flipX:true}});
  assert.equal(model.schema(doc).length,2);
  delete doc.objects['road-gate'];
  doc.added[0].asset='village-final/village-props/wooden_gate';
  assert.equal(model.schema(doc).length,0);
});

test('an attached resident service point reflects with its house and can reset to the authored placement',()=>{
  const doc=model.empty(),id='village-house-a',resident='ko_ye';
  const [x,y]=base(id).at;
  doc.residents[resident]={building:id,at:[x+27,y+28],interaction:[x+34,y+29]};
  doc.objects[id]={flipX:true};
  const after=model.compile(doc).residents[resident];
  assert.deepEqual([...after.at],[x-27,y+28]);
  assert.deepEqual([...after.interaction],[x-34,y+29]);
  delete doc.objects[id].flipX;
  assert.deepEqual([...model.compile(doc).residents[resident].interaction],[x+34,y+29]);
});

test('farmyard and interior mirroring swaps the collision axes without changing the center or stable ID',()=>{
  const garden=areas.empty('garden'),living=areas.empty('living');
  garden.objects['shady-tree']={flipX:true};
  garden.objects['left-rail']={flipX:true};
  garden.objects['rice-grinder']={flipX:true};
  living.objects['tea-table']={flipX:true};
  assert.equal(areas.schema(garden).length,0);
  assert.equal(areas.schema(living).length,0);
  for(const [zone,original,docs] of [['garden',scenes.maps.garden.byId['shady-tree'],{garden}],['house',house.byId['tea-table'],{living}]]) {
    const mirrored=areas.compile(zone,docs).find(item=>item.id===original.id);
    near(center(original).x,center(mirrored).x);
    near(center(original).y,center(mirrored).y);
    near(mirrored.w,original.d);
    near(mirrored.d,original.w);
    assert(mirrored.flipX);
  }
  garden.objects['chicken-coop']={flipX:true};
  assert.equal(areas.schema(garden).length,1);
  living.objects.sofa={flipX:true};
  assert.equal(areas.schema(living).length,1);
});

test('nighttime apertures and light landings reflect in world space around the sprite anchor',()=>{
  const sourceFile=path.join(__dirname,'../src/scenes/night-lighting.js');
  const light=vm.runInNewContext(fs.readFileSync(sourceFile,'utf8')+'\nNightLighting');
  const item={...base('village-house-a'),light:{windows:[[300,110,30,20,8]],landing:[200,240]}};
  const art={anchor:[200,250]};
  const before=light.sources(item,art,{scale:.6},1000,910);
  const after=light.sources({...item,flipX:true},art,{scale:.6},1000,910);
  near(after.windows[0][0],2000-before.windows[0][0]-before.windows[0][2]);
  near(after.windows[0][1],before.windows[0][1]+before.windows[0][4]);
  near(after.windows[0][4],-before.windows[0][4]);
  near(after.landings[0][0],2000-before.landings[0][0]);
  near(after.landings[0][1],before.landings[0][1]);
});
