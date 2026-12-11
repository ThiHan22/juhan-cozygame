'use strict';

const VillageArt = (() => {
  const sheets=Object.fromEntries(['environment','life'].map(name=>{
    const image=new Image();
    image.src=`assets/environment/village/${name}.webp?v=village25`;
    return [name,image];
  }));

  const buildings={
    monastery:'monastery',school:'school',mohinga:'mohinga_shop',restaurant:'rice_restaurant',
    grocery:'grocery',snacks:'tea_stall',stilt:'house_stilt',
  };
  const buildingArt=frame=>buildings[frame]?VisualPacks.get(`environment/village/${buildings[frame]}.png`):null;
  const rice=Object.fromEntries(['young','ripe'].map(stage=>[stage,()=>VisualPacks.get(`farming/crops/paddy_${stage}.png`)]));
  const riceReady=()=>Object.values(rice).map(art=>VisualPacks.ready(art())).every(Boolean);
  function paddy(ctx,point,stage,size) {
    const art=rice[stage]();
    return VisualPacks.draw(ctx,art,point.x,point.y,{scale:size/(art.bounds[3]-art.bounds[1])});
  }

  function spriteFit(art,size) {
    const [left,top,right,bottom]=art.bounds;
    const scale=size/(right-left);
    return {scale,w:size,h:(bottom-top)*scale,anchor:[(left+right)/2,bottom]};
  }

  function dimensions(sheet,frame,size,width,heightScale) {
    const source=VillageAtlas[sheet][frame];
    if(!source) return null;
    const [, ,w,h]=source;
    return {w:width?size:size*w/h,h:(width?size*h/w:size)*heightScale};
  }

  function draw(ctx,sheet,frame,x,y,size,{width=false,face=1,heightScale=1}={}) {
    const image=sheets[sheet];
    if(!image.complete||!image.naturalWidth) return null;
    const bounds=dimensions(sheet,frame,size,width,heightScale);
    if(!bounds) return null;
    const [left,top,w,h]=VillageAtlas[sheet][frame];
    const {w:dw,h:dh}=bounds;
    ctx.save();
    ctx.translate(x,y);
    ctx.scale(face,1);
    ctx.drawImage(image,left,top,w,h,-dw/2,-dh,dw,dh);
    ctx.restore();
    return bounds;
  }

  function glow(ctx,x,y,size,strength,color='255,204,125') {
    const light=ctx.createRadialGradient(x,y,0,x,y,size);
    light.addColorStop(0,`rgba(${color},${strength})`);
    light.addColorStop(1,`rgba(${color},0)`);
    ctx.fillStyle=light;
    ctx.fillRect(x-size,y-size,size*2,size*2);
  }

  function placement(project,item) {
    const building=item.type!=='village-decor';
    return {...project(item.x+item.w*(building?.59:.50),item.y+item.d*(building?.86:.50)),
      size:building?(item.w+item.d)*26.4:item.size,building};
  }

  function paintedBounds(project,item) {
    if(item.draw&&!item.villageActor) return null;
    if(!item.draw&&['fence-panel','town-panel'].includes(item.type)) {
      const upper=project(item.x,item.y,32),bottom=project(item.x+item.w,item.y+item.d,0);
      return {x:upper.x-item.d*House.view.tileX-6,y:upper.y-5,
        width:(item.w+item.d)*House.view.tileX+12,height:bottom.y-upper.y+10};
    }
    if(!item.draw&&!['village-house','village-building','village-decor'].includes(item.type)) return null;
    const {x,y,size,building}=item.draw?{...project(item.x,item.y),size:item.size}:placement(project,item);
    const art=building?buildingArt(item.art):null;
    const bounds=art?spriteFit(art,size):dimensions(item.draw?'life':'environment',item.frame??item.art,size,building,item.squat??1);
    if(!bounds) return null;
    // Include projected props, foliage sway, shadows, steam and pool lighting.
    const pad=36,lift=item.draw?Math.max(0,item.z??0):0;
    const halfWidth=bounds.w/2+pad+bounds.h*.012;
    return {x:x-halfWidth,y:y-bounds.h-pad-lift,width:2*halfWidth,height:bounds.h+2*pad+lift};
  }

  function place(ctx,project,item,time,light) {
    const {x,y,size,building}=placement(project,item);
    const foliage=['mango','palm','banana','bamboo','hibiscus','jasmine'].includes(item.art);
    const lit=light?.phase==='night'||light?.phase==='evening';
    ctx.save();
    if(foliage&&time) {
      ctx.translate(x,y);
      ctx.transform(1,0,Math.sin(time*.00082+x*.1)*.012,1,0,0);
      ctx.translate(-x,-y);
    }
    const art=building?buildingArt(item.art):null;
    const fit=art?spriteFit(art,size):null;
    const bounds=fit?(VisualPacks.draw(ctx,art,x,y,fit)?fit:null):draw(ctx,'environment',item.art,x,y,size,{width:building});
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
    const art=buildingArt(frame);
    if(art) {
      const preview=document.createElement('img');
      preview.src=art.path;
      preview.alt='';
      preview.className='village-place-art';
      return preview;
    }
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

  return {place,renderActor,picture,ground,paintedBounds,riceReady,paddy};
})();
