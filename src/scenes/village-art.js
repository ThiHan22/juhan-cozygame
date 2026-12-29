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
    const scale=Math.min(1,((widths.get(id)??w)*3)/w);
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
    if(item.draw) return null;
    if(['fence-panel','town-panel'].includes(item.type)) {
      const upper=project(item.x,item.y,32),bottom=project(item.x+item.w,item.y+item.d,0);
      return {x:upper.x-item.d*House.view.tileX-6,y:upper.y-5,
        width:(item.w+item.d)*House.view.tileX+12,height:bottom.y-upper.y+10};
    }
    if(item.asset) {
      const visual=item.at?item:{...item,at:Object.values(project(item.x+item.w/2,item.y+item.d/2))};
      const {x,y,size}=placement(project,visual);
      const {w,h,left,top}=finalFit(VisualPacks.get(item.asset),size,item.anchor),pad=44;
      return {x:x+(item.flipX?-left-w:left)-pad,y:y+top-pad,width:w+2*pad,height:h+2*pad};
    }
    if(item.type==='tropical'||item.type==='landscape-plant') {
      const base=item.visualAt?{x:item.visualAt[0],y:item.visualAt[1]}:project(item.x+item.w/2,item.y+item.d/2);
      const height=({banana:121,palm:173,mango:146,bamboo:129,padauk:140,hibiscus:68}[item.species]??140)*(item.scale??1);
      const width=height*(item.species==='padauk'||item.species==='hibiscus'?1.18:.83);
      return {x:base.x-width/2-44,y:base.y-height-44,width:width+88,height:height+92};
    }
    if(!['village-house','village-building','village-decor'].includes(item.type)) return null;
    const {x,y,size,building}=placement(project,item);
    const art=building?buildingArt(item.art):null;
    const bounds=art?spriteFit(art,size):dimensions('environment',item.art,size,building,1);
    if(!bounds) return null;
    // Include the complete sprite and localized accents or steam.
    const pad=36;
    const halfWidth=bounds.w/2+pad+bounds.h*.012;
    return {x:x-halfWidth,y:y-bounds.h-pad,width:2*halfWidth,height:bounds.h+2*pad};
  }

  function place(ctx,project,item,time,light,environment) {
    const {x,y,size,building}=placement(project,item);
    ctx.save();
    ctx.globalAlpha*=item.opacity??1;
    if(item.flipX) {ctx.translate(2*x,0);ctx.scale(-1,1);}
    const animalFrame=item.animalFrame;
    if(animalFrame) {
      VisualPacks.draw(ctx,animalFrame,x,y,{scale:animalFrame.scale});
      ctx.restore();
      return;
    }
    const final=item.asset&&VisualPacks.get(item.asset);
    const art=final||(building?buildingArt(item.art):null);
    let bounds;
    // While frames decode, keep the matching standing sprite as the fallback.
    const idle=item.residentIdle;
    const walk=item.residentFrame&&VisualPacks.ready(item.residentFrame)?item.residentFrame:idle;
    if(walk&&!VisualPacks.ready(walk)) return;
    const opacity=ctx.globalAlpha,blend=walk?.blend??0;
    if(final&&blend<1) {
      ctx.globalAlpha=opacity*(1-blend);
      const image=finalImage(item.asset,final);
      if(image) {
        bounds=finalFit(final,size,item.anchor);
        const left=x+bounds.left,top=y+bounds.top;
        if(final.staticIdle&&time) {
          // Keep the lower legs fixed while the upper body leans gently.
          const split=Math.floor(image.height*.72),hip=top+bounds.h*split/image.height;
          const phase=x*.017+y*.031;
          const lean=.009*Math.sin(time*.00156+phase)+.003*Math.sin(time*.0027+phase);
          ctx.drawImage(image,0,split,image.width,image.height-split,left,hip,bounds.w,top+bounds.h-hip);
          ctx.save();
          ctx.transform(1,0,lean,1,-hip*lean,0);
          ctx.drawImage(image,0,0,image.width,split,left,top,bounds.w,hip-top);
          ctx.restore();
        } else if(!environment||!EnvironmentEffects.sprite(ctx,environment,item,project,image,
          [0,0,image.width,image.height],left,top,bounds.w,bounds.h)) {
          ctx.drawImage(image,left,top,bounds.w,bounds.h);
        }
        NightLighting.sprite(ctx,item,final,image,left,top,bounds.w,bounds.h,x);
      }
    } else if(!final&&art) {
      const fit=spriteFit(art,size);
      if(VisualPacks.draw(ctx,art,x,y,fit)) bounds=fit;
    } else if(!final) bounds=draw(ctx,'environment',item.art,x,y,size,{width:building});
    if(bounds&&final) WorldLighting.facade(ctx,item,final,x,y,bounds,light);
    if(walk) {
      ctx.globalAlpha=opacity*blend;
      const scale=size/(final.bounds[2]-final.bounds[0])*walk.scale;
      VisualPacks.draw(ctx,walk,x,y,{scale});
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

  const masks=new WeakMap();
  function bridgeBand(item,w,h,left,top) {
    if(masks.has(item)) return masks.get(item);
    const x=item.at[0]+left,y=item.at[1]+top;
    const points=item.rail.map(([u,v])=>[x+w*u,y+h*v]);
    const mask=new Path2D();
    mask.moveTo(...points[0]);
    for(const point of points.slice(1)) mask.lineTo(...point);
    // Follow the authored rail silhouette. The bounded band leaves the lower
    // supports and deck base behind characters rather than repainting the hull.
    for(const [u,v] of [...points].reverse()) mask.lineTo(u,v+h*.145);
    mask.closePath();
    masks.set(item,mask);
    return mask;
  }
  function bridgeBack(ctx,project,item,look) {
    const art=VisualPacks.get(item.asset);
    const {w,h,left,top}=finalFit(art,item.size,item.anchor);
    const under=new Path2D();
    under.rect(item.at[0]+left-1,item.at[1]+top-1,w+2,h+2);
    under.addPath(bridgeBand(item,w,h,left,top));
    ctx.save();
    ctx.clip(under,'evenodd');
    place(ctx,project,item,0,look);
    ctx.restore();
  }
  function foregroundRail(ctx,item) {
    const art=VisualPacks.get(item.asset);
    const image=finalImage(item.asset,art);
    if(!image) return;
    const {w,h,left,top}=finalFit(art,item.size,item.anchor);
    const x=item.at[0]+left,y=item.at[1]+top;
    ctx.save();
    ctx.clip(bridgeBand(item,w,h,left,top));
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
      const npc=asset?.startsWith('village-final/npc/')&&asset.split('/').pop();
      preview.src=(npc&&VillageNPCs.visitorPose(npc)?.path)||art.path;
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
  function releaseArea(keep) {
    for(const [art,slot] of retained) {
      if(keep.has(art)) continue;
      retained.delete(art);
      memory-=slot.bytes;
      VisualPacks.release(art);
    }
    widths=null;
  }
  const hasTexture=art=>!!retained.get(art)?.canvas;

  return {place,bridgeBack,foregroundRail,picture,paintedBounds,riceReady,paddy,beginFrame,endFrame,textureStats,releaseArea,hasTexture};
})();
