const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');

function target(properties={}) {
  const listeners=new Map();
  let capture;
  return {
    style:{},dataset:{},
    addEventListener(type,handler) {
      const handlers=listeners.get(type)??[];
      handlers.push(handler);
      listeners.set(type,handlers);
    },
    fire(type,fields={}) {
      const event={type,target:this,detail:1,defaultPrevented:false,
        preventDefault(){this.defaultPrevented=true;},
        stopPropagation(){this.stopped=true;},...fields};
      for(const handler of listeners.get(type)??[]) handler(event);
      return event;
    },
    setPointerCapture(id){capture=id;},
    hasPointerCapture(id){return capture===id;},
    releasePointerCapture(){capture=undefined;},
    ...properties,
  };
}

function load(module,window,frames,now) {
  const script=fs.readFileSync(path.join(__dirname,'..','src','ui',module.file),'utf8');
  return vm.runInNewContext(script+'\n'+module.name,{window,
    devicePixelRatio:1,ResizeObserver:class { observe(){} },
    performance:{now},
    requestAnimationFrame:callback=>{frames.set(1,callback);return 1;},
    cancelAnimationFrame:id=>frames.delete(id),
  });
}

function camera(touch=false,options={}) {
  const window=target();
  const frames=new Map();
  let now=0;
  const advance=ms=>{now+=ms;};
  const flush=()=>{const callback=frames.get(1);frames.clear();callback?.();};
  const Viewport=load({file:'viewport.js',name:'GameViewport'},window,frames,()=>now);
  const canvas=target();
  const markers=target({contains:el=>el===markers});
  const stage=target({clientWidth:844,clientHeight:390,
    getBoundingClientRect:()=>({left:0,top:0}),
  });
  const view=Viewport.attach(stage,canvas,markers,{width:900,height:554},{matches:touch},options);
  const position=()=>({...markers.style});
  const pointer=(type,options={})=>stage.fire(type,{target:canvas,pointerId:1,
    pointerType:'mouse',button:0,buttons:1,clientX:410,clientY:190,...options});
  const end=(options={})=>window.fire('pointerup',{pointerId:1,clientX:410,clientY:190,...options});
  return {Viewport,stage,view,canvas,pointer,end,position,window,flush,advance};
}

test('wheel and mouse drag pan without changing zoom or dispatching a walk',()=>{
  const {stage,canvas,pointer,end,position,view}=camera();
  const original=position();
  const wheel=stage.fire('wheel',{target:canvas,deltaX:24,deltaY:15,deltaMode:0});
  assert(wheel.defaultPrevented);
  assert.equal(position().width,original.width);
  assert.notEqual(position().top,original.top);
  assert.notEqual(position().left,original.left);

  pointer('pointerdown');
  pointer('pointermove',{clientX:492});
  assert.equal(stage.dataset.panning,'true');
  assert.equal(position().width,original.width);
  end({clientX:492});
  assert.equal(stage.dataset.panning,'false');
  assert(pointer('click',{clientX:492}).stopped);
  pointer('pointerdown',{clientX:492});
  end({clientX:492});
  assert.equal(pointer('click',{clientX:492}).stopped,undefined);
  view.reset();
  assert.deepEqual(position(),original);
});

test('touch pinch changes scale, and a new tap still works after panning',()=>{
  const {stage,pointer,end,position,view,flush}=camera(true);
  const original=position();
  const touch=(type,options)=>pointer(type,{pointerType:'touch',...options});
  touch('pointerdown',{pointerId:1,clientX:390});
  touch('pointerdown',{pointerId:2,clientX:450});
  touch('pointermove',{pointerId:2,clientX:480});
  flush();
  assert(parseFloat(position().width)>parseFloat(original.width));
  end({pointerId:2,clientX:480});
  end({pointerId:1,clientX:390});
  assert(touch('click',{clientX:390}).stopped);
  touch('pointerdown',{clientX:390});
  end({clientX:390});
  assert.equal(touch('click',{clientX:390}).stopped,undefined);
  const zoomed=position();
  touch('pointerdown',{clientX:400});
  touch('pointermove',{clientX:440});
  end({clientX:440});
  assert.equal(parseFloat(position().left),parseFloat(zoomed.left)+40);
  assert.equal(position().width,zoomed.width);
  assert(touch('click',{clientX:440}).stopped);
  view.reset();
  assert.deepEqual(position(),original);
  assert.equal(stage.dataset.panning,'false');
});

test('ten CSS pixels separate a tap from diagonal one-finger panning',()=>{
  const {pointer,position,end}=camera(true);
  const touch=(type,fields={})=>pointer(type,{...fields,pointerType:'touch'});
  const before=position();
  touch('pointerdown');
  touch('pointermove',{clientX:417,clientY:196});
  assert.deepEqual(position(),before);
  end({clientX:417,clientY:196});
  assert(!touch('click',{clientX:417,clientY:196}).stopped);
  touch('pointerdown');
  touch('pointermove',{clientX:422,clientY:200});
  assert(Math.abs(parseFloat(position().left)-parseFloat(before.left)-12)<.001);
  assert(Math.abs(parseFloat(position().top)-parseFloat(before.top)-10)<.001);
  end({clientX:422,clientY:200});
  assert(touch('click',{clientX:422,clientY:200}).stopped);
});

test('implicit capture transfer from canvas does not end a one-finger drag',()=>{
  const {stage,canvas,pointer,end,position,window}=camera(true);
  const touch=(type,clientX)=>pointer(type,{pointerType:'touch',clientX});
  touch('pointerdown',410);
  touch('pointermove',430);
  const crossedThreshold=position();
  assert(stage.hasPointerCapture(1));
  window.fire('lostpointercapture',{target:canvas,pointerId:1});
  touch('pointermove',451);
  assert(Math.abs(parseFloat(position().left)-parseFloat(crossedThreshold.left)-21)<.001);
  end({clientX:451});
  assert(touch('click',451).stopped);
});

test('pinch cancels an object preview and hands off smoothly to the remaining finger',()=>{
  const moves=[];
  const {pointer,position,end,flush,view}=camera(true,{
    objectDrag:()=>({move:()=>moves.push('move'),finish:cancelled=>moves.push(cancelled?'cancel':'finish')}),
  });
  const touch=(type,pointerId,clientX)=>pointer(type,{pointerId,clientX,pointerType:'touch'});
  const before=position();
  touch('pointerdown',1,370);
  touch('pointermove',1,390);
  assert.deepEqual(position(),before);
  touch('pointerdown',2,460);
  assert.deepEqual(moves,['move','cancel']);
  const anchor=view.toArt(425,190);
  touch('pointermove',1,375);
  touch('pointermove',2,475);
  flush();
  assert(Math.abs(view.toArt(425,190).x-anchor.x)<.001);
  const pinched=position();
  end({pointerId:2,clientX:475});
  assert.deepEqual(position(),pinched);
  touch('pointermove',1,389);
  assert.equal(parseFloat(position().left)-parseFloat(pinched.left),14);
  assert.equal(position().width,pinched.width);
  end({clientX:389});
  assert(touch('click',1,389).stopped);
  assert.deepEqual(moves,['move','cancel']);
});

test('zoom clamps to 0.75 and 3 times the reset scale',()=>{
  const {view}=camera(true);
  const base=view.scale();
  view.zoomBy(10);
  assert.equal(view.scale(),base*3);
  view.zoomBy(.01);
  assert.equal(view.scale(),base*.75);
  view.reset(view.toArt(420,195));
  assert.equal(view.scale(),base);
});

test('zoom preserves the art coordinate under the cursor while within pan limits',()=>{
  const {stage,canvas,view,position}=camera();
  const old=position();
  const anchor=view.toArt(420,195);
  stage.fire('wheel',{target:canvas,deltaX:0,deltaY:-20,deltaMode:0,
    ctrlKey:true,clientX:420,clientY:195});
  assert(parseFloat(position().width)>parseFloat(old.width));
  const actual=view.toArt(420,195);
  assert(Math.abs(actual.x-anchor.x)<.01);
  assert(Math.abs(actual.y-anchor.y)<.01);
});

test('HUD interactions do not pan or consume the next ground tap',()=>{
  const {stage,pointer,end,position}=camera(true);
  const original=position();
  const button=target();
  pointer('pointerdown',{target:button,pointerType:'touch'});
  pointer('pointermove',{target:button,pointerType:'touch',clientX:500});
  end({target:button,clientX:500});
  const wheel=stage.fire('wheel',{target:button,deltaX:40,deltaY:120,deltaMode:0});
  assert.equal(wheel.defaultPrevented,false);
  assert.deepEqual(position(),original);
  assert.equal(pointer('click',{target:button,pointerType:'touch'}).stopped,undefined);
  pointer('pointerdown',{pointerType:'touch'});
  end();
  assert.equal(pointer('click',{pointerType:'touch'}).stopped,undefined);
});

test('compact scene fit uses the landscape width without a movement control gutter',()=>{
  const {Viewport}=camera(true);
  const frame={x:459,y:268,width:745,height:490};
  assert(Viewport.fit(568,320,frame,true).scale>.45);
  assert(Viewport.fit(390,844,frame,true).scale>.47);
});

test('room framing survives resize without following a character and resets to overview',()=>{
  const {stage,view,position,window}=camera(true);
  const overview=position();
  const room={x:559,y:294,width:423,height:270};
  view.frameRoom(room);
  const framed=position();
  assert(parseFloat(framed.width)>parseFloat(overview.width));
  view.follow({x:100,y:100});
  assert.deepEqual(position(),framed);

  stage.clientWidth=568;
  stage.clientHeight=320;
  window.fire('resize');
  const resizedRoom=position();
  assert.notDeepEqual(resizedRoom,framed);
  view.reset();
  assert(parseFloat(position().width)<parseFloat(resizedRoom.width));
});

test('two-finger centroid panning tolerates finger drift and still allows a later pinch',()=>{
  const {pointer,end,position,flush,view}=camera(true);
  const original=position();
  const touch=(type,pointerId,clientX,clientY)=>pointer(type,{pointerType:'touch',pointerId,clientX,clientY});
  touch('pointerdown',1,365,160);
  touch('pointerdown',2,415,160);
  touch('pointermove',1,396,185);
  touch('pointermove',2,442,185);
  flush();
  assert.notEqual(position().left,original.left);
  assert.equal(position().width,original.width);
  touch('pointermove',2,446,185);
  flush();
  assert.equal(position().width,original.width);
  const mid=421;
  const anchor=view.toArt(mid,185);
  touch('pointermove',1,350,185);
  touch('pointermove',2,492,185);
  flush();
  assert(parseFloat(position().width)>parseFloat(original.width));
  assert(Math.abs(view.toArt(mid,185).x-anchor.x)<.01);
  end({pointerId:1,clientX:350,clientY:185});
  end({pointerId:2,clientX:492,clientY:185});
  assert(touch('click',1,396,185).stopped);
});

test('world frame follows the same translation and zoom as ground and markers',()=>{
  const {stage,canvas,view,position}=camera();
  const get=()=>view.worldFrame();
  const before=get();
  stage.fire('wheel',{target:canvas,deltaX:20,deltaY:12,deltaMode:0});
  const panned=get();
  assert.notEqual(panned.x,before.x);
  assert.notEqual(panned.y,before.y);
  assert.equal(panned.width,before.width);
  view.zoomBy(1.2);
  const zoomed=get();
  assert(zoomed.width<panned.width);
  assert(zoomed.height<panned.height);
  const scale=parseFloat(position().width)/900;
  assert(Math.abs(zoomed.x*scale+parseFloat(position().left))<.01);
  assert(Math.abs(zoomed.y*scale+parseFloat(position().top))<.01);
});

test('plain wheel events pan on both axes in the Village and normalize lines and pages',()=>{
  const {stage,canvas,position,view}=camera();
  view.setView({width:2160,height:1220,bounds:{x:459,y:268,width:4500,height:4100}});
  const wheel=(deltaX,deltaY,deltaMode)=>stage.fire('wheel',{target:canvas,deltaX,deltaY,deltaMode});
  const start=position();
  const vertical=wheel(0,12,0);
  assert(vertical.defaultPrevented);
  assert.equal(parseFloat(position().top),parseFloat(start.top)-12);
  assert.equal(position().left,start.left);
  assert.equal(position().width,start.width);
  assert(wheel(0,-12,0).defaultPrevented);
  assert.equal(position().top,start.top);
  wheel(1,2,1);
  assert.equal(parseFloat(position().left),parseFloat(start.left)-16);
  assert.equal(parseFloat(position().top),parseFloat(start.top)-32);
  wheel(0,1,2);
  assert.equal(parseFloat(position().top),parseFloat(start.top)-32-stage.clientHeight);
  assert.equal(position().width,start.width);
});

test('native trackpad pinch does not apply duplicate Ctrl-wheel zoom',()=>{
  const {stage,canvas,position,advance}=camera();
  const emit=(type,fields={})=>stage.fire(type,{target:canvas,clientX:422,clientY:195,...fields});
  const wheel=()=>emit('wheel',{deltaX:0,deltaY:-60,deltaMode:0,ctrlKey:true});
  const start=position();
  assert(emit('gesturestart').defaultPrevented);
  wheel();
  assert.deepEqual(position(),start);
  emit('gesturechange',{scale:1.4});
  const zoomed=position();
  assert(Math.abs(parseFloat(zoomed.width)/parseFloat(start.width)-1.4)<.001);
  wheel();
  emit('gestureend');
  wheel();
  assert.deepEqual(position(),zoomed);
  emit('wheel',{deltaX:10,deltaY:0,deltaMode:0});
  assert.notEqual(position().left,zoomed.left);
  advance(120);
  wheel();
  assert(parseFloat(position().width)>parseFloat(zoomed.width));
});

test('Ctrl-wheel stays in control when it starts before a matching native pinch',()=>{
  const {stage,canvas,position}=camera();
  const emit=(type,fields={})=>stage.fire(type,{target:canvas,clientX:422,clientY:195,...fields});
  const wheel=()=>emit('wheel',{deltaX:0,deltaY:-22,deltaMode:0,ctrlKey:true});
  wheel();
  const zoomed=position();
  emit('gesturestart');
  emit('gesturechange',{scale:1.5});
  assert.deepEqual(position(),zoomed);
  wheel();
  assert(parseFloat(position().width)>parseFloat(zoomed.width));
  emit('gestureend');
});

test('scrollable UI and unrelated modifiers leave browser zoom and scrolling available',()=>{
  const {stage,canvas,position}=camera();
  const original=position();
  const panel=target();
  for(const fields of [
    {target:panel}, {target:panel,ctrlKey:true}, {target:canvas,altKey:true}, {target:canvas,metaKey:true},
  ]) {
    const result=stage.fire('wheel',{deltaX:0,deltaY:-30,deltaMode:0,...fields});
    assert(!result.defaultPrevented);
  }
  for(const type of ['gesturestart','gesturechange','gestureend']) {
    assert(!stage.fire(type,{target:panel,scale:1.6}).defaultPrevented);
  }
  assert.deepEqual(position(),original);
});

test('a cancelled touch gesture discards pending changes and allows a fresh single tap',()=>{
  const {stage,pointer,end,position,window,flush}=camera(true);
  const touch=(type,options)=>pointer(type,{pointerType:'touch',...options});
  const original=position();
  touch('pointerdown',{pointerId:1,clientX:390});
  touch('pointerdown',{pointerId:2,clientX:450});
  touch('pointermove',{pointerId:2,clientX:490});
  window.fire('pointercancel',{pointerId:2});
  window.fire('pointercancel',{pointerId:1});
  flush();
  assert.deepEqual(position(),original);
  assert.equal(stage.dataset.panning,'false');
  assert(touch('click',{clientX:390}).stopped);
  touch('pointerdown',{clientX:390});
  end({clientX:390});
  assert(!touch('click',{clientX:390}).stopped);
});

test('camera gestures invalidate a ground double-tap candidate while ordinary taps leave it valid',()=>{
  const {view,pointer,end}=camera(true);
  const touch=(type,fields={})=>pointer(type,{pointerType:'touch',...fields});
  const initial=view.gestureRevision();
  touch('pointerdown');
  end();
  assert.equal(view.gestureRevision(),initial);
  touch('pointerdown');
  touch('pointermove',{clientX:421});
  end({clientX:421});
  assert(view.gestureRevision()>initial);
  const afterDrag=view.gestureRevision();
  touch('pointerdown');
  touch('pointerdown',{pointerId:2,clientX:448});
  assert(view.gestureRevision()>afterDrag);
});

test('a wide travel boundary preserves local fit scale and keeps the far district reachable',()=>{
  const {view,Viewport}=camera(true);
  const frame={x:450,y:275,width:850,height:500};
  view.setView({width:900,height:550,frame,bounds:{x:450,y:275,width:900,height:550}});
  const scale=view.scale();
  view.setView({width:3600,height:1700,frame,bounds:{x:1800,y:850,width:3600,height:1700}});
  assert.equal(view.scale(),scale);
  const far={x:3200,y:1250};
  view.focus(far);
  assert(view.visible(far));
  view.zoomBy(40,far);
  assert(Math.abs(view.scale()-scale*Viewport.config.maxZoom)<1e-8);
  assert(view.visible(far));
  view.zoomBy(.001,far);
  assert(Math.abs(view.scale()-scale*Viewport.config.minZoom)<1e-8);
});

test('expanded village camera follows the ground strip and retains the central fit and zoom range',()=>{
  const {view,Viewport,stage}=camera(true);
  const frame={x:2219.8,y:1169,width:1710,height:984};
  const art={x:2061.8,y:754,width:4554,height:2408,frame,
    bounds:{x:2261.8,y:1234,width:4494,height:2308},
    groundBounds:{minX:-50,maxX:94,minY:-9,maxY:39,tileX:27.2,tileY:13.5}};
  view.setView(art);
  const base=view.scale();
  const old=Viewport.fit(stage.clientWidth,stage.clientHeight,{...frame,x:1023,y:575},true);
  assert.equal(base,old.scale);
  for(const x of [-43,86]) {
    const y=14;
    const focus={x:art.x+(x-y)*27.2,y:art.y+(x+y)*13.5};
    view.reset(focus);
    assert(view.visible(focus));
    view.zoomBy(10,focus);
    assert.equal(view.scale(),base*3);
    assert(view.visible(focus));
    view.zoomBy(.01,focus);
    assert.equal(view.scale(),base*.75);
    assert(view.visible(focus));
  }
  view.focus({x:-5000,y:8500});
  const viewFrame=view.worldFrame();
  const u=(viewFrame.x+viewFrame.width/2-art.x)/27.2;
  const v=(viewFrame.y+viewFrame.height/2-art.y)/13.5;
  assert((v-u)/2<=39+1e-8);
});

function villageView() {
  const context=vm.createContext({House:{view:{tileX:27.2,tileY:13.5}}});
  for(const file of ['assets/packs/catalog.js','assets/packs/village-final/catalog.js','src/systems/village-layout.js']) {
    vm.runInContext(fs.readFileSync(path.join(__dirname,'..',file),'utf8'),context);
  }
  return vm.runInContext('VillageLayout.view',context);
}

test('the village camera fits the entire scene for overview and can center each edge at 3×',()=>{
  const art=villageView();
  const {view,Viewport,stage}=camera(true);
  view.setView(art);
  const base=view.scale();
  for(const point of [{x:430,y:1050},{x:3050,y:1120},{x:2070,y:1610}]) {
    view.reset(point);
    assert(view.visible(point));
    view.zoomBy(12,point);
    view.focus(point);
    assert.equal(view.scale(),base*Viewport.config.maxZoom);
    assert(view.visible(point));
    view.zoomBy(.01,point);
    assert.equal(view.scale(),Viewport.fit(stage.clientWidth,stage.clientHeight,art.overview,true).scale);
    assert(view.visible(point));
  }
});


test('the village overview and camera scouting stay detached until an explicit movement command',()=>{
  const {view,stage,canvas,pointer,end}=camera(true);
  const art=villageView(),player={x:490,y:1060};
  view.setView(art,player);
  const point={x:487,y:1063};
  const initial=view.toScreen(point);
  const world=view.toArt(initial.x,initial.y);
  assert(Math.hypot(world.x-point.x,world.y-point.y)<1e-8);
  pointer('pointerdown',{pointerType:'touch'});
  pointer('pointermove',{pointerType:'touch',clientX:210,clientY:280});
  end({pointerType:'touch',clientX:210,clientY:280});
  const pan=view.worldFrame();
  view.follow({x:3000,y:1300});
  assert.deepEqual(view.worldFrame(),pan);
  view.resumeFollow();
  view.follow({x:3000,y:1300});
  assert.notDeepEqual(view.worldFrame(),pan);

  view.overview();
  const overview=view.worldFrame();
  assert(overview.x<=art.overview.x-art.overview.width/2);
  assert(overview.x+overview.width>=art.overview.x+art.overview.width/2);
  view.resumeFollow();
  view.follow(player);
  assert.deepEqual(view.worldFrame(),overview);
  stage.fire('wheel',{target:canvas,ctrlKey:true,deltaY:-80,clientX:440,clientY:180});
  assert(view.worldFrame().width<overview.width);
});

test('a mouse release beyond the drag threshold suppresses the world click even without a move event',()=>{
  const {stage,canvas,pointer,end}=camera();
  pointer('pointerdown',{clientX:420});
  end({clientX:460});
  const synthetic=stage.fire('click',{target:canvas,clientX:460,clientY:190});
  assert(synthetic.stopped);
  pointer('pointerdown',{clientX:460});
  end({clientX:460});
  assert(!stage.fire('click',{target:canvas,clientX:460,clientY:190}).stopped);
});

test('Studio overview fits a large authored map without lowering the gameplay zoom floor',()=>{
  const map={width:3200,height:2000,frame:{x:1700,y:1000,width:1710,height:984},
    bounds:{x:1700,y:1000,width:16000,height:8500},overview:{x:1700,y:1000,width:16000,height:8500}};
  const {view:studio,stage,window}=camera(false,{overviewMinScale:.01});
  const game=camera().view;
  for(const view of [studio,game]) { view.setView(map);view.overview(); }
  assert(studio.worldFrame().width>map.overview.width);
  assert(studio.worldFrame().height>map.overview.height);
  stage.clientWidth=560;
  stage.clientHeight=690;
  window.fire('resize');
  assert(studio.worldFrame().width>map.overview.width);
  assert(studio.worldFrame().height>map.overview.height);
  assert.equal(game.scale(),.12);
});
