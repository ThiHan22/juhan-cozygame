'use strict';

const WorldScenery = (() => {
  // These coordinates use the same projection as each outdoor terrain canvas.
  const scenes={
    garden:{
      src:'assets/environment/village/horizon.webp?v=world261',
      x:-370,y:-176,width:3160,height:718,
      sky:'#a9cad8',mist:'#a1b8a3',ground:'#98a363',foregroundFade:.71,
    },
    road:{
      src:'assets/environment/village/road-panorama.webp?v=world262',
      x:786.8,y:474,width:2980,height:900,
      sky:'#b2cfe0',mist:'#a5b89e',foregroundFade:.68,
    },
  };
  const paintings=new Map();

  function load(zone,scene) {
    const image=new Image();
    image.decoding='async';
    image.src=scene.src;
    const painting={image,canvas:null};
    paintings.set(zone,painting);
    return painting;
  }

  function prepare(image,foregroundFade) {
    const canvas=document.createElement('canvas');
    canvas.width=image.naturalWidth;
    canvas.height=image.naturalHeight;
    const context=canvas.getContext('2d');
    context.drawImage(image,0,0);
    context.globalCompositeOperation='destination-in';

    // Fade the painting into the field and sky, including beyond the map edges.
    const horizontal=context.createLinearGradient(0,0,canvas.width,0);
    horizontal.addColorStop(0,'#0000');
    horizontal.addColorStop(.13,'#000');
    horizontal.addColorStop(.87,'#000');
    horizontal.addColorStop(1,'#0000');
    context.fillStyle=horizontal;
    context.fillRect(0,0,canvas.width,canvas.height);

    const vertical=context.createLinearGradient(0,0,0,canvas.height);
    vertical.addColorStop(0,'#0000');
    vertical.addColorStop(.13,'#000');
    vertical.addColorStop(foregroundFade,'#000');
    vertical.addColorStop(1,'#0000');
    context.fillStyle=vertical;
    context.fillRect(0,0,canvas.width,canvas.height);
    return canvas;
  }

  function intersects(a,b) {
    return a.x<=b.x+b.width&&a.x+a.width>=b.x&&a.y<=b.y+b.height&&a.y+a.height>=b.y;
  }

  function horizonGradient(context,x,y,above,below) {
    const slope=House.view.tileY/House.view.tileX;
    return context.createLinearGradient(x+slope*above,y-above,x-slope*below,y+below);
  }

  function drawRoad(context,frame,scene,painting) {
    const {view}=WorldScenes.maps.road;
    const field=[frame.x-1,frame.y-1,frame.width+2,frame.height+2];
    context.fillStyle=MyanmarMaterials.pattern(context,'grass');
    context.fillRect(...field);
    const sky=horizonGradient(context,view.x,view.y,245,48);
    sky.addColorStop(0,scene.sky);
    sky.addColorStop(.56,scene.mist);
    sky.addColorStop(1,'#a5b89e00');
    context.fillStyle=sky;
    context.fillRect(...field);

    if(!painting.canvas&&painting.image.complete&&painting.image.naturalWidth) {
      const canvas=prepare(painting.image,scene.foregroundFade);
      const mask=canvas.getContext('2d');
      mask.setTransform(canvas.width/scene.width,0,0,canvas.height/scene.height,0,0);
      const edge=horizonGradient(mask,view.x-scene.x,view.y-scene.y,60,126);
      edge.addColorStop(0,'#000');
      edge.addColorStop(1,'#0000');
      mask.fillStyle=edge;
      mask.fillRect(0,0,scene.width,scene.height);
      painting.canvas=canvas;
    }
    if(!painting.canvas) return;
    const distance=53;
    for(const index of [-1,1,0]) {
      const panel={x:scene.x+index*distance*House.view.tileX,y:scene.y+index*distance*House.view.tileY,
        width:scene.width,height:scene.height};
      if(intersects(frame,panel)) context.drawImage(painting.canvas,panel.x,panel.y,panel.width,panel.height);
    }
  }

  function draw(context,frame,zone) {
    const scene=scenes[zone];
    const painting=paintings.get(zone)??load(zone,scene);
    if(zone==='road') {
      drawRoad(context,frame,scene,painting);
      return;
    }
    const {x,y,width,height}=scene;
    const gradient=context.createLinearGradient(0,y+40,0,y+height);
    gradient.addColorStop(0,scene.sky);
    gradient.addColorStop(.44,scene.mist);
    gradient.addColorStop(1,scene.ground);
    context.fillStyle=gradient;
    context.fillRect(frame.x-1,frame.y-1,frame.width+2,frame.height+2);
    if(intersects(frame,scene)&&!painting.canvas&&painting.image.complete&&painting.image.naturalWidth) {
      painting.canvas=prepare(painting.image,scene.foregroundFade);
    }
    if(painting.canvas&&intersects(frame,scene)) context.drawImage(painting.canvas,x,y,width,height);
  }

  return {draw,intersects};
})();
