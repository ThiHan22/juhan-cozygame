'use strict';

const InventoryArt = (() => {
  const frames=new Map();
  const url=(kind,level)=>`assets/inventory/${kind}-level-${level}.png`;
  function picture(kind,level,alt='') {
    const img=document.createElement('img');
    img.src=url(kind,level);
    img.alt=alt;
    return img;
  }
  function draw(ctx,kind,level,x,y,width) {
    const key=url(kind,level);
    if(!frames.has(key)) frames.set(key,picture(kind,level));
    const frame=frames.get(key);
    if(!frame.naturalWidth) return false;
    const height=width*frame.naturalHeight/frame.naturalWidth;
    ctx.drawImage(frame,x-width/2,y-height,width,height);
    return true;
  }
  return {picture,draw};
})();
