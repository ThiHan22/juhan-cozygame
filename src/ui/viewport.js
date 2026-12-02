'use strict';

const GameViewport = (() => {
  const houseFrame={x:459,y:268,width:745,height:490};
  const clamp=(value,min,max)=>Math.min(max,Math.max(min,value));

  function fit(width,height,frame=houseFrame) {
    const compact=width<780;
    const short=height<500;
    const side=compact?16:Math.min(104,width*.074);
    const top=short?56:72;
    const bottom=compact?(short?105:153):(short?72:89);
    // Frame the floor, far walls and porch. The surrounding field can bleed.
    const scale=Math.max(.12,Math.min((width-side*2)/frame.width,(height-top-bottom)/frame.height));
    return {
      scale,
      x:width/2-frame.x*scale,
      y:(height+top-bottom)/2-frame.y*scale,
    };
  }

  function attach(stage,canvas,markers,art) {
    let frame=art.frame??houseFrame;
    let camera;
    let pixelRatio;
    let zoom=1;
    let gestureZoom;
    let cursor;

    function positionMarkers() {
      markers.style.left=`${camera.x}px`;
      markers.style.top=`${camera.y}px`;
      markers.style.width=`${art.width*camera.scale}px`;
      markers.style.height=`${art.height*camera.scale}px`;
    }

    function placeCamera(scale,x,y) {
      const {width,height}=camera;
      // Keep the center of the view over the scene after zooming around its edges.
      const bound=(offset,size,center,extent)=>clamp(offset,
        size/2-(center+extent/2)*scale,size/2-(center-extent/2)*scale);
      camera.scale=scale;
      camera.x=bound(x,width,frame.x,frame.width);
      camera.y=bound(y,height,frame.y,frame.height);
      positionMarkers();
    }

    function resize() {
      const width=stage.clientWidth;
      const height=stage.clientHeight;
      if(!width||!height) return;
      const ratio=Math.min(2,Math.max(1,devicePixelRatio||1));
      if(camera?.width===width&&camera.height===height&&pixelRatio===ratio) return;
      const oldCenter=camera&&{
        x:(camera.width/2-camera.x)/camera.scale,
        y:(camera.height/2-camera.y)/camera.scale,
      };
      pixelRatio=ratio;
      const overview=fit(width,height,frame);
      camera={...overview,width,height,baseScale:overview.scale};
      canvas.width=Math.round(width*pixelRatio);
      canvas.height=Math.round(height*pixelRatio);
      if(oldCenter&&zoom!==1) {
        const scale=zoom*overview.scale;
        placeCamera(scale,width/2-oldCenter.x*scale,height/2-oldCenter.y*scale);
      } else positionMarkers();
    }
    resize();
    const observer=new ResizeObserver(resize);
    observer.observe(stage);
    window.addEventListener('resize',resize);

    function reset() {
      zoom=1;
      gestureZoom=undefined;
      Object.assign(camera,fit(camera.width,camera.height,frame));
      positionMarkers();
    }

    function setView(view) {
      art=view;
      frame=view.frame??houseFrame;
      reset();
    }

    function zoomAt(next,event) {
      const level=clamp(next,.8,2.3);
      if(level===zoom) return;
      const rect=stage.getBoundingClientRect();
      const pointer=Number.isFinite(event.clientX)&&Number.isFinite(event.clientY)?event:cursor;
      const x=pointer?clamp(pointer.clientX-rect.left,0,camera.width):camera.width/2;
      const y=pointer?clamp(pointer.clientY-rect.top,0,camera.height):camera.height/2;
      const factor=(camera.baseScale*level)/camera.scale;
      zoom=level;
      placeCamera(camera.baseScale*level,x-(x-camera.x)*factor,y-(y-camera.y)*factor);
    }

    const overWorld=event=>event.target===canvas||markers.contains(event.target);
    stage.addEventListener('pointermove',event=>{
      if(overWorld(event)) cursor={clientX:event.clientX,clientY:event.clientY};
    });
    stage.addEventListener('wheel',event=>{
      if(!overWorld(event)||!event.deltaY) return;
      event.preventDefault();
      if(gestureZoom!==undefined) return;
      const unit=event.deltaMode===1?16:event.deltaMode===2?camera.height:1;
      const delta=clamp(event.deltaY*unit,-160,160);
      const sensitivity=event.ctrlKey ? .008 : .0027;
      zoomAt(zoom*Math.exp(-delta*sensitivity),event);
    },{passive:false});

    // Safari can report a trackpad pinch as a GestureEvent rather than a wheel event.
    stage.addEventListener('gesturestart',event=>{
      if(!overWorld(event)) return;
      event.preventDefault();
      gestureZoom=zoom;
    },{passive:false});
    stage.addEventListener('gesturechange',event=>{
      if(gestureZoom===undefined) return;
      event.preventDefault();
      if(Number.isFinite(event.scale)&&event.scale>0) zoomAt(gestureZoom*event.scale,event);
    },{passive:false});
    stage.addEventListener('gestureend',event=>{
      if(gestureZoom===undefined) return;
      event.preventDefault();
      gestureZoom=undefined;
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
    return {startFrame,toArt,reset,setView};
  }

  return {fit,attach};
})();
