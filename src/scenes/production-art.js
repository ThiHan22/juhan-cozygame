'use strict';

const ProductionArt = (() => {
  const images=Object.fromEntries(['rice','poultry','oil','kitchen'].map(name=>{
    const image=new Image();
    image.src=`assets/production/${name}.png?v=production1`;
    return [name,image];
  }));
  const aliases={chicken:'whiteHen',common:'fish',large:'fish',golden:'fish'};
  const sprite=id=>ProductionSprites[aliases[id]??id.replace(/^meal-/,'')];
  const has=id=>!!sprite(id);

  function draw(ctx,id,x,y,width,height=width,flip=false) {
    const frame=sprite(id);
    if(!frame) return false;
    const [sheet,sx,sy,w,h]=frame;
    const image=images[sheet];
    if(!image.naturalWidth) return false;
    const scale=Math.min(width/w,height/h);
    const dw=w*scale,dh=h*scale;
    ctx.save();
    ctx.translate(x,y);
    if(flip) ctx.scale(-1,1);
    ctx.drawImage(image,sx,sy,w,h,-dw/2,-dh,dw,dh);
    ctx.restore();
    return true;
  }

  function picture(id,css='recipe-illustration') {
    const canvas=document.createElement('canvas');
    canvas.className=css;
    canvas.width=168;
    canvas.height=112;
    canvas.setAttribute('aria-hidden','true');
    const frame=sprite(id);
    if(!frame) {
      MerchantArt.product(canvas,id);
      return canvas;
    }
    const repaint=()=>draw(canvas.getContext('2d'),id,84,107,154,102);
    const image=images[frame[0]];
    if(image.naturalWidth) repaint();
    else image.addEventListener('load',repaint,{once:true});
    return canvas;
  }

  return {has,draw,picture};
})();
