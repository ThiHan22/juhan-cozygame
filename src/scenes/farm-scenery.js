'use strict';

const FarmScenery = (() => {
  // Projected world coordinates match the farm floor and its buildings.
  const placement={x:-370,y:-176,width:3160,height:718};
  const ground='#98a363';
  const sky='#a9cad8';
  const image=new Image();
  image.decoding='async';
  image.src='assets/environment/village/horizon.webp?v=world261';
  let artwork=null;

  function prepare() {
    const canvas=document.createElement('canvas');
    canvas.width=image.naturalWidth;
    canvas.height=image.naturalHeight;
    const context=canvas.getContext('2d');
    context.drawImage(image,0,0);
    context.globalCompositeOperation='destination-in';

    // Soft edges reveal the continuous field and sky beneath the painting.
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
    vertical.addColorStop(.71,'#000');
    vertical.addColorStop(1,'#0000');
    context.fillStyle=vertical;
    context.fillRect(0,0,canvas.width,canvas.height);
    return canvas;
  }

  function draw(context,frame) {
    const {x,y,width,height}=placement;
    const gradient=context.createLinearGradient(0,y+40,0,y+height);
    gradient.addColorStop(0,sky);
    gradient.addColorStop(.44,'#a1b8a3');
    gradient.addColorStop(1,ground);
    context.fillStyle=gradient;
    // Cover the visible world even when the camera reaches the map edges.
    context.fillRect(frame.x-1,frame.y-1,frame.width+2,frame.height+2);
    if(!artwork&&image.complete&&image.naturalWidth) artwork=prepare();
    if(artwork) context.drawImage(artwork,x,y,width,height);
  }

  return {draw};
})();
