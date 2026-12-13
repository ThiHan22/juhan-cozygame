'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const {model,scenes,areas}=require('../dev/world-studio/validation.cjs');
function load(names,result,scope={}) {
  return vm.runInNewContext(names.map(name=>fs.readFileSync(path.join(__dirname,'..',name),'utf8')).join('\n')+'\n'+result,scope);
}
const options=load(['src/systems/water-settings.js'],'WaterSettings');
test('water defaults are backward compatible and approved per-body settings round trip independently',()=>{
  const road=model.empty(),garden=areas.empty('garden');
  assert.equal(model.schema(road).length,0);
  road.water={animation:false,riverSpeed:1.24,overrides:{stream:{animation:true,streamSpeed:1.81}}};
  garden.water={pondRipple:.36,overrides:{pond:{reflection:.12}}};
  assert.equal(model.schema(road).length,0);
  assert.equal(areas.schema(garden).length,0);
  const settings=model.compile(JSON.parse(JSON.stringify(road))).waterSettings;
  assert.equal(options.resolve(settings,'road','river').animation,false);
  assert.equal(options.resolve(settings,'road','stream').animation,true);
  assert.equal(options.resolve(settings,'road','river').riverSpeed,1.24);
  assert.equal(options.resolve(garden.water,'garden','pond').reflection,.12);
  assert.equal(areas.schema({...garden,water:{overrides:{river:{detail:1}}}}).length,1);
  assert.equal(model.schema({...road,water:{reflection:2}}).length,1);
});

test('current cross-sections follow a curved channel and pond foliage respects disabled and lightweight settings',()=>{
  const water=load(['src/scenes/living-water.js'],'LivingWater');
  const polygon=[[0,0],[30,0],[35,30],[110,100],[90,115],[12,40]];
  const lanes=water.channel(polygon,1);
  assert(lanes.length>5);
  const start=water.sample(lanes,0,.5,1,false),end=water.sample(lanes,lanes.length-2,.5,1,false);
  assert(end[0]>start[0]+45);
  const lily={asset:'village-final/nature/lotus',at:[100,240]};
  assert.notDeepEqual([...water.foliage(lily,options.defaults,1200,false).at],lily.at);
  assert.equal(water.foliage(lily,{animation:false,lotus:1},1200,false),lily);
  assert.equal(water.foliage(lily,options.defaults,0,false),lily);
  assert.equal(water.foliage(lily,options.defaults,1200,true),lily);
});

test('deck taps use the real corridor and both bridge paths still cross continuously in both directions',()=>{
  const layout=model.compile(model.empty()),map=scenes.createRoad(layout).road;
  for(const deck of layout.bridges) {
    const a=layout.point(deck.near),b=layout.point(deck.far);
    const center={x:(deck.near[0]+deck.far[0])/2,y:(deck.near[1]+deck.far[1])/2};
    assert.equal(layout.blocksGroundTap(center),false);
    assert(map.clearSegment(a,b)&&map.clearSegment(b,a));
    assert(map.findPath(a,b)&&map.findPath(b,a));
  }
  assert(layout.blocksGroundTap({x:2580,y:1310}));
  assert(layout.blocksGroundTap({x:1030,y:1020}));
});

test('moving river details are clipped per body and reduced motion stays stable',()=>{
  const mock={Path2D:class {moveTo(){} lineTo(){} closePath(){}},
    WorldScenery:{intersects:()=>true},WorldLighting:{within:()=>true}};
  const water=load(['src/scenes/living-water.js'],'LivingWater',mock);
  const polygon=[[0,0],[440,0],[440,80],[0,80]];
  function sample(time,settings) {
    const output=[];
    const ctx={save(){},restore(){},clip(){output.push('clip');},beginPath(){},stroke(){},moveTo(...p){output.push(p);},
      quadraticCurveTo(){},ellipse(){}};
    water.draw(ctx,polygon,'river',settings,null,{sun:1},time,false);
    return output;
  }
  const before=sample(1000,options.defaults),after=sample(2100,options.defaults);
  assert.equal(before[0],'clip');
  assert(before.length>10);
  assert.notDeepEqual(before,after);
  const still={...options.defaults,animation:false};
  assert.deepEqual(sample(1000,still),sample(2100,still));
});

test('both bridge decks lift visual feet over the span and meet unchanged walkable landings',()=>{
  const base=model.compile(model.empty());
  const middle=({near,far})=>({x:(near[0]+far[0])/2,y:(near[1]+far[1])/2});
  for(const [index,deck] of base.bridges.entries()) {
    const original=middle(deck),foot=base.bridgeFoot(deck,original);
    assert.equal(foot.x,original.x);
    const tapped=base.bridgeGround(foot);
    assert(Math.hypot(tapped.x-original.x,tapped.y-original.y)<1e-8,deck.id);
    assert(!base.blocksGroundTap(tapped));
    const lift=original.y-foot.y;
    assert(lift>=(index?35:18)&&lift<=(index?65:35),deck.id+' lift '+lift);
    for(const contact of [deck.near,deck.far]) {
      const point={x:contact[0],y:contact[1]};
      assert.deepEqual(base.bridgeFoot(deck,point),point);
    }
    const dx=deck.far[0]-deck.near[0],dy=deck.far[1]-deck.near[1],length=Math.hypot(dx,dy);
    const offset={x:original.x,y:original.y+10};
    const offsetFoot=base.bridgeFoot(deck,offset);
    assert(Math.abs(offsetFoot.y-foot.y-4.5)<1e-8,deck.id);
    assert(Math.abs(base.bridgeGround(offsetFoot).y-offset.y)<1e-8,deck.id);
    const side={x:original.x+dy/length*(deck.halfWidth+1),y:original.y-dx/length*(deck.halfWidth+1)};
    assert.deepEqual({...base.bridgeFoot(deck,side)},side);
    const sized={...deck,halfWidth:deck.halfWidth*1.5,object:{...deck.object,size:deck.object.size*1.5}};
    assert(Math.abs(original.y-base.bridgeFoot(sized,original).y-lift*1.5)<1e-8);
    const map=scenes.createRoad(base).road;
    assert(map.clearSegment(base.point(deck.near),base.point(deck.far)));
  }
});
