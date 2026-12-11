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
      x:-120,y:-330,width:3640,height:1820,
      sky:'#b2cfe0',mist:'#a5b89e',foregroundFade:.35,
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

  function drawRoad(context,frame,scene,painting) {
    const gradient=context.createLinearGradient(0,80,0,720);
    gradient.addColorStop(0,scene.sky);
    gradient.addColorStop(.56,scene.mist);
    gradient.addColorStop(1,'#a1aa68');
    context.fillStyle=gradient;
    context.fillRect(frame.x-1,frame.y-1,frame.width+2,frame.height+2);
    if(!intersects(frame,scene)) return;
    if(!painting.canvas&&painting.image.complete&&painting.image.naturalWidth) {
      painting.canvas=prepare(painting.image,scene.foregroundFade);
    }
    if(painting.canvas) context.drawImage(painting.canvas,scene.x,scene.y,scene.width,scene.height);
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
