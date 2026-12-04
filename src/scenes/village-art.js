'use strict';

const VillageArt = (() => {
  const sheets=Object.fromEntries(['environment','life'].map(name=>{
    const image=new Image();
    image.src=`assets/environment/village/${name}.webp?v=village25`;
    return [name,image];
  }));

  function draw(ctx,sheet,frame,x,y,size,{width=false,face=1,heightScale=1}={}) {
    const image=sheets[sheet];
    if(!image.complete||!image.naturalWidth||!Object.hasOwn(VillageAtlas[sheet],frame)) return null;
    const [left,top,w,h]=VillageAtlas[sheet][frame];
    const dw=width?size:size*w/h,dh=(width?size*h/w:size)*heightScale;
    ctx.save();
    ctx.translate(x,y);
    ctx.scale(face,1);
    ctx.drawImage(image,left,top,w,h,-dw/2,-dh,dw,dh);
    ctx.restore();
    return {w:dw,h:dh};
  }

  function glow(ctx,x,y,size,strength,color='255,204,125') {
    const light=ctx.createRadialGradient(x,y,0,x,y,size);
    light.addColorStop(0,`rgba(${color},${strength})`);
    light.addColorStop(1,`rgba(${color},0)`);
    ctx.fillStyle=light;
    ctx.fillRect(x-size,y-size,size*2,size*2);
  }

  function place(ctx,project,item,time,light) {
    const building=item.type!=='village-decor';
    const {x,y}=project(item.x+item.w*(building?.59:.50),item.y+item.d*(building?.86:.50));
    const foliage=['mango','palm','banana','bamboo','hibiscus','jasmine'].includes(item.art);
    const lit=light?.phase==='night'||light?.phase==='evening';
    const size=building?(item.w+item.d)*26.4:item.size;
    ctx.save();
    if(foliage&&time) {
      ctx.translate(x,y);
      ctx.transform(1,0,Math.sin(time*.00082+x*.1)*.012,1,0,0);
      ctx.translate(-x,-y);
    }
    const bounds=draw(ctx,'environment',item.art,x,y,size,{width:building});
    if(bounds&&lit&&item.art==='lantern') {
      glow(ctx,x+8,y-bounds.h*.51,25,.62);
      glow(ctx,x+11,y-2,32,.19);
    }
    if(bounds&&lit&&item.type==='village-house') {
      // Place window light on the two wall faces under the eaves.
      glow(ctx,x-bounds.w*.19,y-bounds.h*.275,12,.43);
      glow(ctx,x+bounds.w*.19,y-bounds.h*.235,10,.39);
    }
    if(bounds&&item.art==='tea') {
      ctx.strokeStyle='#eee6cb';
      ctx.lineWidth=1.55;
      for(let i=0;i<2;i++) {
        const phase=(time*.00065+i*.5)%1;
        const steamY=y-bounds.h*.35-phase*19;
        ctx.save();
        ctx.globalAlpha*=.39*(1-phase);
        ctx.beginPath();
        ctx.moveTo(x-bounds.w*.10+i*7,steamY);
        ctx.quadraticCurveTo(x-bounds.w*.068+i*7,steamY-7,x-bounds.w*.094+i*7,steamY-12);
        ctx.stroke();
        ctx.restore();
      }
    }
    ctx.restore();
  }

  function renderActor(ctx,point,actor) {
    ctx.save();
    ctx.globalAlpha*=actor.alpha??1;
    if(actor.kind==='firefly') glow(ctx,point.x,point.y-actor.z-3,12,.46,'247,234,122');
    else if(actor.kind!=='butterfly') {
      ctx.fillStyle='#3a4c2c3c';
      ctx.beginPath();
      ctx.ellipse(point.x,point.y-1,actor.size*.22,actor.size*.065,0,0,Math.PI*2);
      ctx.fill();
    }
    draw(ctx,'life',actor.frame,point.x,point.y-actor.z,actor.size,{face:actor.face,heightScale:actor.squat});
    ctx.restore();
  }

  function picture(frame) {
    const canvas=document.createElement('canvas');
    canvas.width=232;
    canvas.height=166;
    canvas.setAttribute('aria-hidden','true');
    const paint=()=>draw(canvas.getContext('2d'),'environment',frame,116,161,220,{width:true});
    if(sheets.environment.complete) paint();
    else sheets.environment.addEventListener('load',paint,{once:true});
    return canvas;
  }

  function ground(ctx,project) {
    for(const [x,y,width] of [[10.56,16.42,66],[19.96,22.58,58],[29.24,22.58,60],[35.18,20.48,64],[38.42,15.71,58]]) {
      const point=project(x,y);
      ctx.save();
      ctx.globalAlpha=.61;
      draw(ctx,'environment','path',point.x,point.y+10,width,{width:true});
      ctx.restore();
    }
  }

  return {place,renderActor,picture,ground};
})();
