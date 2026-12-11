const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');

function source(...files) {
  const context=vm.createContext({Image:class {}});
  for(const file of files) vm.runInContext(fs.readFileSync(path.join(__dirname,'..',file),'utf8'),context);
  return expression=>vm.runInContext(expression,context);
}
const engine=source('src/systems/energy.js','src/systems/world.js','src/scenes/depth.js','src/scenes/world-scenery.js',
  'assets/environment/village/manifest.js','src/scenes/village-art.js');

test('132 × 30 navigation reconstructs and smooths a detour above index 32,767',()=>{
  const navigation=engine('makeNavigation')(132,30,[{id:'wall',x:113,y:25.5,w:.7,d:3}]);
  const from={x:111,y:27.8},to={x:116,y:27.8};
  assert(!navigation.clearSegment(from,to));
  const route=navigation.findPath(from,to);
  assert(route.length>1);
  assert.deepEqual(route.at(-1),to);
  const cols=Math.ceil(132/.32),rows=Math.ceil(30/.32);
  assert.equal(cols*rows,38822);
  let previous=from;
  for(const point of route) {
    assert(Math.floor(point.y/.32)*cols+Math.floor(point.x/.32)>32767);
    assert(navigation.clearSegment(previous,point));
    previous=point;
  }
});

test('collision queries retain rounded corners, live solid flags, ignored targets and moved geometry',()=>{
  let closed=true;
  const furniture={id:'gate',x:4,y:4,w:1,d:1,blocks:()=>closed};
  const nav=engine('makeNavigation')(30,12,[furniture]);
  const from={x:2,y:4.5},to={x:6,y:4.5};
  assert(!nav.canStand(3.8,4.5));
  assert(nav.canStand(3.8,3.8));
  assert(!nav.canStand(.26,4.5));
  assert(!nav.canStand(3,4.5,{x:3.5,y:4.5}));
  assert(!nav.clearSegment(from,to));
  assert(nav.canInteract({x:3.5,y:4.5},{target:'gate'}));
  closed=false;
  assert(nav.clearSegment(from,to));
  closed=true;
  furniture.x=12.2;
  nav.reindexCollision();
  assert(nav.clearSegment(from,to));
  assert(!nav.clearSegment({x:8,y:4.5},{x:16,y:4.5}));
});

test('256 incoming depth constraints survive without overflow',()=>{
  const {prepare}=engine('IsometricDepth');
  // A set of rendered sections shares a support ID. Its attached actor has
  // an intentionally shallow depth so an overflow would draw it first.
  const sections=Array.from({length:256},(_,index)=>({id:'support',index,x:index*.15,y:0,w:.14,d:1}));
  const attachment={id:'attachment',x:-4,y:-4,on:'support',draw(){}};
  const order=prepare(sections)([attachment]);
  assert.equal(order.length,257);
  assert.equal(order.at(-1),attachment);
  assert.equal(prepare([...sections,attachment])([]).at(-1),attachment);
});

test('depth keeps occlusion across viewport edges and respects an offscreen attachment chain',()=>{
  const {prepare}=engine('IsometricDepth');
  const {paintedBounds}=engine('VillageArt');
  const {intersects}=engine('WorldScenery');
  const project=(x,y)=>({x:27.2*(x-y),y:13.5*(x+y)});
  const house={id:'house',type:'village-house',art:'home1',x:5,y:5,w:5,d:4};
  const behind={id:'behind',x:4.8,y:4.8,draw(){}};
  const ahead={id:'ahead',x:10,y:10,draw(){}};
  const offscreen={id:'offscreen',x:30,y:30,on:'house',draw(){}};
  const attached={id:'attached',x:-10,y:0,on:'offscreen',draw(){}};
  const order=prepare([house])([behind,ahead,offscreen,attached]);
  const index=id=>order.findIndex(item=>item.id===id);
  assert(index('behind')<index('house'));
  assert(index('house')<index('ahead'));
  assert(index('house')<index('offscreen')&&index('offscreen')<index('attached'));
  const roofViewport={x:0,y:35,width:80,height:20};
  assert(!intersects(roofViewport,{...project(house.x,house.y),width:0,height:0}));
  assert(intersects(roofViewport,paintedBounds(project,house)));
  assert(!intersects({...roofViewport,x:500},paintedBounds(project,house)));
  assert.equal(paintedBounds(project,attached),null,'unknown art must remain drawable');
});

test('consecutive detours can reuse one navigation workspace without carrying over predecessors',()=>{
  const nav=engine('makeNavigation')(25,16,[{x:11,y:3,w:1,d:10}]);
  const a={x:8,y:6},b={x:15,y:9};
  const expected=nav.findPath(a,b);
  assert(expected.length>1);
  assert(nav.findPath(b,a).length>1);
  assert.equal(nav.findPath(a,{x:11.5,y:6}),null);
  assert.deepEqual(nav.findPath(a,b),expected);
});

test('canopy edges occlude a character behind the trunk and stay behind a character in front',()=>{
  const {prepare}=engine('IsometricDepth');
  const tree={id:'tree',x:10,y:10,w:.5,d:.5,canopyWidth:4};
  const behind={id:'behind',x:10,y:8.9,draw(){}};
  const ahead={id:'ahead',x:11.25,y:10,draw(){}};
  assert.deepEqual(Array.from(prepare([tree])([ahead,behind]),item=>item.id),['behind','tree','ahead']);
});

test('a stationary resident sorts between player feet in front and behind at the same screen column',()=>{
  const order=engine('IsometricDepth').prepare([{id:'resident',x:10-.13,y:10-.13,w:.26,d:.26}]);
  const before={id:'before',x:9.5,y:9.5,draw(){}};
  const after={id:'after',x:10.5,y:10.5,draw(){}};
  assert.deepEqual(Array.from(order([after,before]),item=>item.id),['before','resident','after']);
});
