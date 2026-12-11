'use strict';

const VillageArt = (() => {
  const sheets=new Map();
  function sheetImage(name) {
    if(sheets.has(name)) return sheets.get(name);
    const image=new Image();
    image.src=`assets/environment/village/${name}.webp?v=village25`;
    sheets.set(name,image);
    return image;
  }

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
    const image=sheetImage(sheet);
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

  const retained=new Map();
  const retentionBudget=33*1024*1024;
  let widths;
  let memory=0,frame=0;
  function beginFrame() { frame++; }

  function finalImage(id,art) {
    const slot=retained.get(art)??{bytes:0,canvas:null};
    retained.delete(art);
    slot.used=frame;
    retained.set(art,slot);
    if(slot.canvas) return slot.canvas;
    const source=VisualPacks.bitmap(art);
    if(!source) return null;

    if(!widths) {
      widths=new Map();
      for(const item of WorldScenes.maps.road.furniture) {
        if(item.asset) widths.set(item.asset,Math.max(item.size,widths.get(item.asset)??0));
      }
      for(const site of WorldScenes.animals) for(const {frames} of Object.values(site.poses)) {
        for(const asset of frames) widths.set(asset,Math.max(site.artItem.size,widths.get(asset)??0));
      }
    }
    const [left,top,right,bottom]=art.bounds;
    const w=right-left,h=bottom-top;
    // Keep roughly three raster pixels per world unit for close-up zoom.
    const scale=Math.min(1,(widths.get(id)*3)/w);
    const canvas=document.createElement('canvas');
    canvas.width=Math.ceil(w*scale);
    canvas.height=Math.ceil(h*scale);
    canvas.getContext('2d').drawImage(source,left,top,w,h,0,0,canvas.width,canvas.height);
    slot.canvas=canvas;
    slot.bytes=canvas.width*canvas.height*4;
    memory+=slot.bytes;
    VisualPacks.release(art);
    return canvas;
  }

  function endFrame() {
    for(const [art,slot] of retained) {
      if(slot.used===frame||memory<=retentionBudget&&frame-slot.used<=120) break;
      memory-=slot.bytes;
      retained.delete(art);
      if(!slot.canvas) VisualPacks.release(art);
    }
  }

  function placement(project,item) {
    const building=item.type!=='village-decor';
    if(item.asset) return {x:item.at[0],y:item.at[1],size:item.size,building};
    return {...project(item.x+item.w*(building?.59:.50),item.y+item.d*(building?.86:.50)),
      size:building?(item.w+item.d)*26.4:item.size,building};
  }

  function finalFit(art,width,anchor=art.anchor) {
    const [l,t,r,b]=art.bounds,[ax,ay]=anchor;
    const scale=width/(r-l);
    return {scale,w:width,h:(b-t)*scale,left:(l-ax)*scale,top:(t-ay)*scale};
  }

  function paintedBounds(project,item) {
    if(item.draw&&!item.villageActor) return null;
    if(!item.draw&&['fence-panel','town-panel'].includes(item.type)) {
      const upper=project(item.x,item.y,32),bottom=project(item.x+item.w,item.y+item.d,0);
      return {x:upper.x-item.d*House.view.tileX-6,y:upper.y-5,
        width:(item.w+item.d)*House.view.tileX+12,height:bottom.y-upper.y+10};
    }
    if(!item.draw&&item.asset) {
      const {x,y,size}=placement(project,item);
      const {w,h,left,top}=finalFit(VisualPacks.get(item.asset),size,item.anchor),pad=44;
      return {x:x+left-pad,y:y+top-pad,width:w+2*pad,height:h+2*pad};
    }
    if(!item.draw&&item.type==='tropical') {
      const base=project(item.x+item.w/2,item.y+item.d/2);
      return {x:base.x-133,y:base.y-230,width:266,height:277};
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
    const foliage=['mango','palm','banana','bamboo','hibiscus','jasmine','coconut','rain_tree'].includes(item.art);
    const lit=light?.phase==='night'||light?.phase==='evening';
    ctx.save();
    ctx.globalAlpha*=item.opacity??1;
    if(foliage&&time) {
      ctx.translate(x,y);
      ctx.transform(1,0,Math.sin(time*.00082+x*.1)*.012,1,0,0);
      ctx.translate(-x,-y);
    }
    const final=item.asset&&VisualPacks.get(item.asset);
    const art=final||(building?buildingArt(item.art):null);
    let bounds;
    if(final) {
      const image=finalImage(item.asset,final);
      if(image) {
        bounds=finalFit(final,size,item.anchor);
        ctx.drawImage(image,x+bounds.left,y+bounds.top,bounds.w,bounds.h);
      }
    } else if(art) {
      const fit=spriteFit(art,size);
      if(VisualPacks.draw(ctx,art,x,y,fit)) bounds=fit;
    } else bounds=draw(ctx,'environment',item.art,x,y,size,{width:building});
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

  function foregroundRail(ctx,item) {
    const art=VisualPacks.get(item.asset);
    const image=finalImage(item.asset,art);
    if(!image) return;
    const {w,h,left,top}=finalFit(art,item.size);
    const x=item.at[0]+left,y=item.at[1]+top;
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(x+w*item.rail[0][0],y+h*item.rail[0][1]);
    for(const [u,v] of item.rail.slice(1)) ctx.lineTo(x+w*u,y+h*v);
    ctx.lineTo(x+w,y+h);
    ctx.lineTo(x+w*item.rail[0][0],y+h);
    ctx.closePath();
    ctx.clip();
    ctx.drawImage(image,x,y,w,h);
    ctx.restore();
  }

  function picture(frame,asset) {
    const canvas=document.createElement('canvas');
    canvas.width=232;
    canvas.height=166;
    canvas.setAttribute('aria-hidden','true');
    const art=(asset&&VisualPacks.get(asset))||buildingArt(frame);
    if(art) {
      const preview=document.createElement('img');
      preview.src=art.path;
      preview.alt='';
      preview.className='village-place-art';
      return preview;
    }
    const paint=()=>draw(canvas.getContext('2d'),'environment',frame,116,161,220,{width:true});
    const image=sheetImage('environment');
    if(image.complete) paint();
    else image.addEventListener('load',paint,{once:true});
    return canvas;
  }

  function textureStats() {
    let residentBytes=0,residentTextures=0,animalBytes=0,animalTextures=0;
    for(const [art,slot] of retained) {
      if(!slot.canvas) continue;
      if(art.category==='NPCs') {residentBytes+=slot.bytes;residentTextures++;}
      if(art.category==='Animals') {animalBytes+=slot.bytes;animalTextures++;}
    }
    return {textures:retained.size,estimatedBytes:memory,budgetBytes:retentionBudget,residentTextures,residentBytes,animalTextures,animalBytes};
  }
  const hasTexture=art=>!!retained.get(art)?.canvas;

  return {place,foregroundRail,picture,paintedBounds,riceReady,paddy,beginFrame,endFrame,textureStats,hasTexture};
})();
