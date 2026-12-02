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
      const event={target:this,detail:1,defaultPrevented:false,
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

function load(module,window) {
  const script=fs.readFileSync(path.join(__dirname,'..','src','ui',module.file),'utf8');
  return vm.runInNewContext(script+'\n'+module.name,{window,
    devicePixelRatio:1,ResizeObserver:class { observe(){} },
    performance:{now:()=>0},
  });
}

function camera(touch=false) {
  const window=target();
  const Viewport=load({file:'viewport.js',name:'GameViewport'},window);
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
  return {Viewport,stage,view,canvas,pointer,end,position};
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
  const {stage,pointer,end,position,view}=camera(true);
  const original=position();
  const touch=(type,options)=>pointer(type,{pointerType:'touch',...options});
  touch('pointerdown',{pointerId:1,clientX:390});
  touch('pointerdown',{pointerId:2,clientX:450});
  touch('pointermove',{pointerId:2,clientX:480});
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
  assert.notEqual(position().left,zoomed.left);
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

test('D-pad holds a direction, clears cancelled input and supports a quick tap',()=>{
  const controls=load({file:'touch-controls.js',name:'TouchControls'},target());
  const classes=new Set();
  const right=target({dataset:{move:'right'},classList:classes});
  right.classList.remove=token=>classes.delete(token);
  const label={textContent:'Interact'};
  const interact=target({querySelector:()=>label,classList:{toggle(){}}});
  const buttons={'#touch-interact':interact,'#zoom-in':target(),'#zoom-out':target(),'#zoom-reset':target()};
  const root={querySelectorAll:()=>[right],querySelector:selector=>buttons[selector]};
  const pad=controls.attach(root,{icon:()=>'',canMove:()=>true,onMove(){},onInteract(){},onZoom(){},onReset(){}});

  right.fire('pointerdown',{button:0,pointerId:1});
  assert(classes.has('is-held'));
  assert.equal(pad.takeDirection().join(), '1,-1');
  assert.equal(pad.takeDirection().join(), '1,-1');
  right.fire('pointercancel',{pointerId:1});
  assert.equal(pad.takeDirection(),undefined);
  assert(!classes.has('is-held'));

  right.fire('pointerdown',{button:0,pointerId:2});
  right.fire('pointerup',{pointerId:2});
  assert.equal(pad.takeDirection().join(), '1,-1');
  assert.equal(pad.takeDirection(),undefined);
});
