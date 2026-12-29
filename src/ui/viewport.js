'use strict';

const GameViewport = (() => {
  const houseFrame={x:459,y:268,width:745,height:490};
  const pinchOverlapMs=100;
  const config=Object.freeze({touchDragThreshold:10,minZoom:.75,maxZoom:3});
  const clamp=(value,min,max)=>Math.min(max,Math.max(min,value));

  function fit(width,height,frame=houseFrame,touch=false,minScale=.12) {
    const compact=width<780;
    const short=height<500;
    const landscape=touch&&width>height;
    const side=touch?(landscape?Math.min(38,width*.048):14):compact?16:Math.min(104,width*.074);
    const top=landscape?43:short?56:72;
    const bottom=touch?(landscape?52:68):compact?(short?105:153):(short?72:89);
    // Frame the floor, far walls and porch. The surrounding field can bleed.
    const scale=Math.max(minScale,Math.min((width-side*2)/frame.width,(height-top-bottom)/frame.height));
    return {
      scale,
      x:width/2-frame.x*scale,
      y:(height+top-bottom)/2-frame.y*scale,
    };
  }

  function attach(stage,canvas,markers,art,touchLayout,{objectDrag,overviewMinScale=.12}={}) {
    let frame=art.frame??houseFrame;
    let camera;
    let selectedFrame;
    let pixelRatio;
    let zoom=1;
    let detached=false,overviewActive=false;
    let trackpadPinch=null;
    let lastWheelZoom=-Infinity;
    let lastNativePinchEnd=-Infinity;
    let cursor;
    let touch;
    const contacts=new Map();
    let gesture=null;
    let touchFrame=null;
    let touchDrag=null;
    let blockTouchClick=false;
    let mouseDrag;
    let suppressClick;
    let gestureRevision=0;
    function local(pointer) {
      const rect=stage.getBoundingClientRect();
      return {x:pointer.clientX-rect.left,y:pointer.clientY-rect.top};
    }

    function positionMarkers() {
      markers.style.left=`${camera.x}px`;
      markers.style.top=`${camera.y}px`;
      markers.style.width=`${art.width*camera.scale}px`;
      markers.style.height=`${art.height*camera.scale}px`;
    }

    function minZoom() {
      if(art.outdoor) return Math.max(camera.width/art.bounds.width,camera.height/art.bounds.height)/camera.baseScale;
      if(!art.overview) return config.minZoom;
      return Math.min(config.minZoom,fit(camera.width,camera.height,art.overview,touch,overviewMinScale).scale/camera.baseScale);
    }

    function maxZoom() {
      return art.outdoor?Math.max(3,3/camera.baseScale,minZoom()*3):config.maxZoom;
    }

    let zoomFrame=0,goal;
    function stopZoom() {
      cancelAnimationFrame(zoomFrame);
      zoomFrame=0;
    }
    function scout() {
      stopZoom();
      overviewActive=false;
      if(art.overview) detached=true;
    }

    function placeCamera(scale,x,y) {
      const {width,height}=camera;
      // Allow some framing room at overview and keep the edges reachable when zoomed.
      function bound(offset,size,center,extent) {
        const middle=size/2-center*scale;
        if(art.outdoor) {
          const limit=Math.max(0,(extent*scale-size)/2);
          return clamp(offset,middle-limit,middle+limit);
        }
        if(art.overview&&extent*scale<=size) return middle;
        const travel=Math.max(size*.09,(extent*scale-size*.62)/2);
        return clamp(offset,middle-travel,middle+travel);
      }
      camera.scale=scale;
      const limits=art.bounds??frame;
      camera.x=bound(x,width,limits.x,limits.width);
      camera.y=bound(y,height,limits.y,limits.height);
      if(art.groundBounds) {
        // Bound the camera along the isometric land strip, including a scenery margin.
        const {tileX,tileY,minX,maxX,minY,maxY}=art.groundBounds;
        const u=((width/2-camera.x)/scale-art.x)/tileX;
        const v=((height/2-camera.y)/scale-art.y)/tileY;
        const x=clamp((v+u)/2,minX,maxX);
        const y=clamp((v-u)/2,minY,maxY);
        camera.x=width/2-(art.x+(x-y)*tileX)*scale;
        camera.y=height/2-(art.y+(x+y)*tileY)*scale;
      }
      positionMarkers();
    }

    function setPanning(value) {
      stage.dataset.panning=String(value);
    }

    function clearPointers() {
      stopZoom();
      gestureRevision++;
      const blocked=contacts.size>0;
      touchDrag?.object?.finish(true);
      mouseDrag?.object?.finish(true);
      contacts.clear();
      trackpadPinch=null;
      lastWheelZoom=-Infinity;
      lastNativePinchEnd=-Infinity;
      if(touchFrame!==null) cancelAnimationFrame(touchFrame);
      touchFrame=null;
      gesture=null;
      touchDrag=null;
      blockTouchClick=false;
      mouseDrag=null;
      suppressClick=blocked?{touch:true,until:performance.now()+500}:null;
      setPanning(false);
    }

    function resize() {
      stopZoom();
      const width=stage.clientWidth;
      const height=stage.clientHeight;
      if(!width||!height) return;
      const ratio=Math.min(2,Math.max(1,devicePixelRatio||1));
      const nextTouch=touchLayout?.matches??false;
      if(camera?.width===width&&camera.height===height&&pixelRatio===ratio&&touch===nextTouch) return;
      touch=nextTouch;
      clearPointers();
      const oldCenter=camera&&{
        x:(camera.width/2-camera.x)/camera.scale,
        y:(camera.height/2-camera.y)/camera.scale,
      };
      pixelRatio=ratio;
      const framing=fit(width,height,frame,touch);
      camera={...framing,width,height,baseScale:framing.scale};
      canvas.width=Math.round(width*pixelRatio);
      canvas.height=Math.round(height*pixelRatio);
      if(selectedFrame) frameRoom(selectedFrame);
      else if(overviewActive&&art.overview) overview();
      else if(oldCenter) {
        zoom=clamp(zoom,minZoom(),maxZoom());
        const scale=zoom*framing.scale;
        placeCamera(scale,width/2-oldCenter.x*scale,height/2-oldCenter.y*scale);
      } else positionMarkers();
    }
    resize();
    const observer=new ResizeObserver(resize);
    observer.observe(stage);
    window.addEventListener('resize',resize);
    window.addEventListener('blur',clearPointers);
    touchLayout?.addEventListener?.('change',resize);

    function reset(point) {
      overviewActive=false;
      selectedFrame=null;
      detached=false;
      zoom=1;
      clearPointers();
      const overview=fit(camera.width,camera.height,frame,touch);
      Object.assign(camera,overview,{baseScale:overview.scale});
      if(art.outdoor) {
        zoom=Math.max(1,minZoom());
        const scale=zoom*camera.baseScale;
        const center=point??art.bounds;
        placeCamera(scale,camera.width/2-center.x*scale,camera.height/2-center.y*scale);
        return;
      }
      if(point) placeCamera(overview.scale,camera.width/2-point.x*overview.scale,camera.height/2-point.y*overview.scale);
      else positionMarkers();
    }

    function setView(view,point) {
      art=view;
      frame=view.frame??houseFrame;
      resize();
      if(camera) reset(point);
    }

    function transform(next,from,to=from) {
      scout();
      const level=clamp(next,minZoom(),maxZoom());
      const scale=camera.baseScale*level;
      const factor=scale/camera.scale;
      zoom=level;
      placeCamera(scale,to.x-(from.x-camera.x)*factor,to.y-(from.y-camera.y)*factor);
    }

    function easeZoom(factor,anchor) {
      if(!art.outdoor) return transform(zoom*factor,anchor);
      goal=clamp((zoomFrame?goal:zoom)*factor,minZoom(),maxZoom());
      stopZoom();
      function step() {
        zoomFrame=0;
        const remaining=goal-zoom;
        const done=Math.abs(remaining)<.002;
        transform(done?goal:zoom+remaining*.38,anchor);
        if(!done) zoomFrame=requestAnimationFrame(step);
      }
      zoomFrame=requestAnimationFrame(step);
    }

    function zoomAt(next,event) {
      const pointer=Number.isFinite(event.clientX)&&Number.isFinite(event.clientY)?event:cursor;
      const {x,y}=pointer?local(pointer):{x:camera.width/2,y:camera.height/2};
      transform(next,{x:clamp(x,0,camera.width),y:clamp(y,0,camera.height)});
    }

    function zoomBy(factor,focus) {
      const {width,height,scale,x,y}=camera;
      const anchor=focus?{x:clamp(focus.x*scale+x,width*.28,width*.72),
        y:clamp(focus.y*scale+y,height*.25,height*.75)}:{x:width/2,y:height/2};
      easeZoom(factor,anchor);
    }

    function overview() {
      if(!art.overview) return;
      clearPointers();
      scout();
      overviewActive=true;
      selectedFrame=null;
      const {width,height,baseScale}=camera;
      zoom=minZoom();
      const scale=zoom*baseScale;
      placeCamera(scale,width/2-art.overview.x*scale,height/2-art.overview.y*scale);
    }

    function frameRoom(room) {
      overviewActive=false;
      selectedFrame=room;
      const {width,height,baseScale}=camera;
      const framing=fit(width,height,room,touch);
      zoom=clamp(framing.scale/baseScale,1,config.maxZoom);
      const scale=zoom*baseScale;
      const centerY=framing.y+room.y*framing.scale;
      placeCamera(scale,width/2-room.x*scale,centerY-room.y*scale);
    }

    function follow(point,easing=1) {
      if(selectedFrame||detached||art.overview&&zoom<=minZoom()+1e-6||(!art.bounds&&(!touch||zoom<=1))||contacts.size||mouseDrag?.dragging||trackpadPinch) return;
      const {width,height,scale,x,y}=camera;
      const sx=x+point.x*scale, sy=y+point.y*scale;
      const dx=clamp(sx,width*.24,width*.76)-sx;
      const dy=clamp(sy,height*.22,height*.73)-sy;
      if(dx||dy) placeCamera(scale,x+dx*easing,y+dy*easing);
    }

    const overWorld=event=>event.target===canvas||markers.contains(event.target);
    const measure=([a,b])=>({x:(a.x+b.x)/2,y:(a.y+b.y)/2,distance:Math.hypot(a.x-b.x,a.y-b.y)});
    function moveDrag(drag,point,threshold,event) {
      if(!drag.dragging) {
        if(Math.hypot(point.x-drag.start.x,point.y-drag.start.y)<threshold) return;
        drag.dragging=true;
        gestureRevision++;
        setPanning(!drag.object);
        // Keeping the original target for taps lets button clicks remain native.
        if(event.type==='pointermove') stage.setPointerCapture(event.pointerId);
      }
      if(drag.object) drag.object.move(event);
      else {
        scout();
        placeCamera(camera.scale,camera.x+point.x-drag.last.x,camera.y+point.y-drag.last.y);
      }
      drag.last=point;
    }
    function beginPinch() {
      const position=measure([...contacts.values()]);
      return {mode:null,position,startDistance:position.distance};
    }
    function updateTouchGesture() {
      touchFrame=null;
      if(!gesture||contacts.size!==2) return;
      const next=measure([...contacts.values()]);
      const prior=gesture.position;
      const dx=next.x-prior.x,dy=next.y-prior.y;
      if(!gesture.mode) {
        const drift=Math.hypot(dx,dy);
        const stretch=Math.abs(next.distance-prior.distance);
        if(stretch>=Math.max(9,prior.distance*.065)&&stretch>drift*1.35) gesture.mode='zoom';
        else if(drift>=8&&drift>stretch*.75) gesture.mode='pan';
        else return;
        setPanning(true);
      }
      if(gesture.mode==='pan') {
        // A pinch can begin after the fingers first move together. Ignore small spacing drift.
        const baseline=gesture.startDistance;
        if(baseline>10&&Math.abs(next.distance-baseline)>=Math.max(9,baseline*.065)) {
          gesture.mode='zoom';
          transform(zoom*next.distance/baseline,prior,next);
        } else {
          scout();
          placeCamera(camera.scale,camera.x+dx,camera.y+dy);
        }
      } else if(prior.distance>10) transform(zoom*next.distance/prior.distance,prior,next);
      gesture.position=next;
    }

    stage.addEventListener('pointerdown',event=>{
      if(!overWorld(event)||event.button!==0) return;
      const point=local(event);
      suppressClick=null;
      if(event.pointerType==='touch') {
        trackpadPinch=null;
        contacts.set(event.pointerId,point);
        if(contacts.size===1) {
          blockTouchClick=false;
          touchDrag={id:event.pointerId,start:point,last:point,object:objectDrag?.(event)};
        }
        if(contacts.size===2) {
          gestureRevision++;
          touchDrag?.object?.finish(true);
          touchDrag=null;
          gesture=beginPinch();
          blockTouchClick=true;
        }
        if(contacts.size>2) gesture=null;
      } else {
        mouseDrag={id:event.pointerId,start:point,last:point,object:objectDrag?.(event)};
      }
    });
    stage.addEventListener('pointermove',event=>{
      if(event.pointerType!=='touch') {
        if(overWorld(event)) cursor={clientX:event.clientX,clientY:event.clientY};
        if(mouseDrag?.id!==event.pointerId||!(event.buttons&1)) return;
        moveDrag(mouseDrag,local(event),7,event);
        return;
      }
      if(!contacts.has(event.pointerId)) return;
      const point=local(event);
      contacts.set(event.pointerId,point);
      if(touchDrag?.id===event.pointerId) {
        moveDrag(touchDrag,point,config.touchDragThreshold,event);
        if(touchDrag.dragging) blockTouchClick=true;
      }
      if(gesture&&contacts.size===2&&touchFrame===null) touchFrame=requestAnimationFrame(updateTouchGesture);
    });
    function endPointer(event) {
      // Touch starts with implicit capture on the canvas or marker. Its capture
      // loss during transfer to the stage does not end the active drag.
      if(event.type==='lostpointercapture'&&event.target!==stage&&stage.hasPointerCapture(event.pointerId)) return;
      const released=event.type==='pointerup';
      if(mouseDrag?.id===event.pointerId) {
        if(released) moveDrag(mouseDrag,local(event),7,event);
        mouseDrag.object?.finish(!released);
        if(mouseDrag.dragging) {
          suppressClick={x:event.clientX,y:event.clientY,until:performance.now()+500};
          setPanning(false);
        }
        mouseDrag=null;
      }
      if(contacts.has(event.pointerId)) {
        if(released) contacts.set(event.pointerId,local(event));
        if(touchFrame!==null) {
          cancelAnimationFrame(touchFrame);
          if(released) updateTouchGesture();
          else touchFrame=null;
        }
        if(touchDrag?.id===event.pointerId) {
          if(released) {
            const point=contacts.get(event.pointerId);
            // Use pointer-up displacement too when the browser coalesces the final move.
            moveDrag(touchDrag,point,config.touchDragThreshold,event);
          }
          touchDrag.object?.finish(!released);
          blockTouchClick ||= !!touchDrag.dragging;
          touchDrag=null;
        }
        if(!released) blockTouchClick=true;
        contacts.delete(event.pointerId);
        gesture=null;
        if(contacts.size===1) {
          const [[id,point]]=contacts;
          touchDrag={id,start:point,last:point,dragging:true};
        } else if(contacts.size===2) {
          gesture=beginPinch();
        } else setPanning(false);
        if(blockTouchClick) suppressClick={touch:true,until:performance.now()+500};
      }
    }
    for(const type of ['pointerup','pointercancel','lostpointercapture']) window.addEventListener(type,endPointer);
    stage.addEventListener('click',event=>{
      if(!suppressClick||!event.detail||!overWorld(event)) return;
      const {x,y,until,touch}=suppressClick;
      if(performance.now()>until||!touch&&Math.hypot(event.clientX-x,event.clientY-y)>30) return;
      event.preventDefault();
      event.stopPropagation();
    },true);
    stage.addEventListener('wheel',event=>{
      if(!overWorld(event)||event.altKey||event.metaKey) return;
      const mode=event.deltaMode;
      const dx=event.deltaX*(mode===1?16:mode===2?camera.width:1);
      const dy=event.deltaY*(mode===1?16:mode===2?camera.height:1);
      if(!dx&&!dy) return;
      gestureRevision++;
      event.preventDefault();
      if(contacts.size||trackpadPinch?.source==='native') return;
      if(event.ctrlKey) {
        const now=performance.now();
        if(!dy||now-lastNativePinchEnd<pinchOverlapMs) return;
        lastWheelZoom=now;
        zoomAt(zoom*Math.exp(-clamp(dy,-160,160)*.008),event);
        return;
      }
      if(art.outdoor&&!event.shiftKey&&Math.abs(dy)>Math.abs(dx)) {
        easeZoom(Math.exp(-clamp(dy,-160,160)*.002),local(event));
        return;
      }
      scout();
      const horizontal=event.shiftKey&&!dx;
      placeCamera(camera.scale,camera.x-(horizontal?dy:dx),camera.y-(horizontal?0:dy));
    },{passive:false});

    // WebKit's GestureEvent and Ctrl+wheel can describe the same trackpad pinch.
    // Keep the stream that began it so the second stream cannot change the zoom twice.
    stage.addEventListener('gesturestart',event=>{
      if(!overWorld(event)) return;
      event.preventDefault();
      if(contacts.size) return;
      const source=performance.now()-lastWheelZoom<pinchOverlapMs?'wheel':'native';
      trackpadPinch={zoom,source};
    },{passive:false});
    stage.addEventListener('gesturechange',event=>{
      if(!overWorld(event)||!trackpadPinch&&!contacts.size) return;
      event.preventDefault();
      if(contacts.size||trackpadPinch?.source!=='native') return;
      if(Number.isFinite(event.scale)&&event.scale>0) zoomAt(trackpadPinch.zoom*event.scale,event);
    },{passive:false});
    stage.addEventListener('gestureend',event=>{
      if(!trackpadPinch&&!contacts.size) return;
      if(overWorld(event)) event.preventDefault();
      if(trackpadPinch?.source==='native') lastNativePinchEnd=performance.now();
      trackpadPinch=null;
    },{passive:false});

    function startFrame(context) {
      context.setTransform(1,0,0,1,0,0);
      context.clearRect(0,0,canvas.width,canvas.height);
      const scale=camera.scale*pixelRatio;
      context.setTransform(scale,0,0,scale,camera.x*pixelRatio,camera.y*pixelRatio);
    }

    function toArt(clientX,clientY) {
      const rect=stage.getBoundingClientRect();
      return {x:(clientX-rect.left-camera.x)/camera.scale,y:(clientY-rect.top-camera.y)/camera.scale};
    }
    const toScreen=point=>({x:camera.x+point.x*camera.scale,y:camera.y+point.y*camera.scale});
    function focus(point) {
      selectedFrame=null;
      detached=false;
      clearPointers();
      placeCamera(camera.scale,camera.width/2-point.x*camera.scale,camera.height/2-point.y*camera.scale);
    }
    function visible(point,margin=0) {
      const {x,y}=toScreen(point);
      const padding=margin*camera.scale;
      return x>=-padding&&y>=-padding&&x<=camera.width+padding&&y<=camera.height+padding;
    }
    function worldFrame() {
      const {x,y,width,height,scale}=camera;
      return {x:-x/scale,y:-y/scale,width:width/scale,height:height/scale};
    }
    return {gestureRevision:()=>gestureRevision,worldFrame,startFrame,toArt,toScreen,reset,setView,zoomBy,overview,follow,resumeFollow:()=>{detached=false;},focus,visible,frameRoom,scale:()=>camera?.scale??1};
  }

  return {fit,attach,config};
})();
