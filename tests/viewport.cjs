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

function load(module,window,frames) {
  const script=fs.readFileSync(path.join(__dirname,'..','src','ui',module.file),'utf8');
  return vm.runInNewContext(script+'\n'+module.name,{window,
    devicePixelRatio:1,ResizeObserver:class { observe(){} },
    performance:{now:()=>0},
    requestAnimationFrame:callback=>{frames.set(1,callback);return 1;},
    cancelAnimationFrame:id=>frames.delete(id),
  });
}

function camera(touch=false) {
  const window=target();
  const frames=new Map();
  const flush=()=>{const callback=frames.get(1);frames.clear();callback?.();};
  const Viewport=load({file:'viewport.js',name:'GameViewport'},window,frames);
  const canvas=target();
  const markers=target({contains:el=>el===markers});
  const stage=target({clientWidth:844,clientHeight:390,
    getBoundingClientRect:()=>({left:0,top:0}),
  });
  const view=Viewport.attach(stage,canvas,markers,{width:900,height:554},{matches:touch});
  const position=()=>({...markers.style});
  const pointer=(type,options={})=>stage.fire(type,{target:canvas,pointerId:1,
    pointerType:'mouse',button:0,buttons:1,clientX:410,clientY:190,...options});
  const end=(options={})=>window.fire('pointerup',{pointerId:1,clientX:410,clientY:190,...options});
  return {Viewport,stage,view,canvas,pointer,end,position,window,flush};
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
  assert.equal(position().left,zoomed.left);
  assert.equal(position().width,zoomed.width);
  assert(touch('click',{clientX:440}).stopped);
  view.reset();
  assert.deepEqual(position(),original);
  assert.equal(stage.dataset.panning,'false');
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

test('two-finger centroid panning locks scale through later finger drift and consumes the gesture click',()=>{
  const {pointer,end,position,flush}=camera(true);
  const original=position();
  const touch=(type,pointerId,clientX,clientY)=>pointer(type,{pointerType:'touch',pointerId,clientX,clientY});
  touch('pointerdown',1,365,160);
  touch('pointerdown',2,415,160);
  touch('pointermove',1,396,185);
  touch('pointermove',2,442,185);
  flush();
  assert.notEqual(position().left,original.left);
  assert.equal(position().width,original.width);
  touch('pointermove',2,492,185);
  flush();
  assert.equal(position().width,original.width);
  end({pointerId:1,clientX:396,clientY:185});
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
