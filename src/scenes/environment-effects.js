'use strict';

const EnvironmentEffects = (() => {
  const stamps=new Map(),canopies=new Map();
  const phaseById=new Map();
  const cap=28;
  function stamp(softness) {
    const key=Math.round(softness*5);
    if(!stamps.has(key)) {
      const canvas=document.createElement('canvas');
      canvas.width=canvas.height=64;
      const ctx=canvas.getContext('2d');
      const gradient=ctx.createRadialGradient(32,32,0,32,32,32);
      gradient.addColorStop(0,'#252b25');
      gradient.addColorStop(.64-key*.092,'#30392dbb');
      gradient.addColorStop(1,'#30392d00');
      ctx.fillStyle=gradient;
      ctx.fillRect(0,0,64,64);
      stamps.set(key,canvas);
    }
    return stamps.get(key);
  }
  function pool(ctx,image,x,y,rx,ry,opacity,angle=0) {
    if(opacity<.008) return;
    ctx.save();
    ctx.globalAlpha*=opacity;
    ctx.translate(x,y);
    ctx.rotate(angle);
    ctx.drawImage(image,-rx,-ry,2*rx,2*ry);
    ctx.restore();
  }
  function foot(item,project) {
    if(item.visualAt) return {x:item.visualAt[0],y:item.visualAt[1]};
    if(item.at) return {x:item.at[0],y:item.at[1]};
    return item.draw?project(item.x,item.y):project(item.x+item.w/2,item.y+item.d/2);
  }
  const plant=item=>['tropical','landscape-plant'].includes(item.type)||item.asset?.startsWith('village-final/nature/')&&
    !/(?:pebbles|rock|log|boulder|lotus|water_lily)$/.test(item.asset);
  const structure=item=>['village-house','village-building'].includes(item.type)||item.type==='studio-sprite'&&item.asset?.includes('/buildings/');
  function inside(item,project,environment) {
    if(environment?.global) return true;
    const {x,y}=foot(item,project);
    return EnvironmentPreview.within(x,y);
  }

  function frame(settings,zone,visible,light,ambientTime,global=false) {
    if(zone==='house'||!global&&zone!=='road'||settings?.mode!=='enhanced'||!visible||
      !global&&!WorldScenery.intersects(visible,EnvironmentPreview.area)) return null;
    const seconds=settings.movement&&!settings.lightweight?ambientTime/1000:0;
    const night=light?.night??0,sun=light?.sun??.75;
    // The dial points toward the light source. Cast shadows extend away from it.
    const angle=(settings.direction+180)%360*Math.PI/180;
    return {settings,zone,global,visible,seconds,night,sun,angle,lowSun:light?.shadow??.2};
  }
  function ground(ctx,fx,project,items,actors,hidden) {
    const {settings,visible,angle,night,sun,lowSun}=fx;
    const image=stamp(settings.softness),dx=Math.cos(angle),dy=Math.sin(angle);
    for(const item of items) {
      const building=structure(item),green=plant(item);
      if((!building&&!green)||hidden?.(item)) continue;
      const {x,y}=foot(item,project);
      const span=item.size??(96*(item.scale??1));
      if(!inside(item,project,fx)||!WorldLighting.within(visible,x,y,span,span*.85)) continue;
      const contacts=building?span*.37:span*.23,baseY=y-(building?span*.062:span*.009);
      pool(ctx,image,x,baseY,contacts,contacts*.31,settings.contact*(.26-night*.032));
      if(building&&span>=120&&!settings.lightweight) {
        pool(ctx,image,x-contacts*.58,baseY+contacts*.06,contacts*.39,contacts*.135,settings.contact*.10);
        pool(ctx,image,x+contacts*.56,baseY-contacts*.13,contacts*.35,contacts*.13,settings.contact*.11);
      }
      const length=span*(.26+.53*lowSun)*(1-night*.38);
      pool(ctx,image,x+dx*length*.62,baseY+dy*length*.44,length,contacts*.40,
        settings.directional*(.23*sun+.054*night),angle);
    }
    for(const actor of actors) {
      if(!actor.draw||!['juju','thithi'].includes(actor.id)) continue;
      const {x,y}=foot(actor,project);
      if(inside(actor,project,fx)) {
        pool(ctx,image,x+dx*7,y+dy*3,14,3,settings.directional*(.16*sun+.038*night),angle);
      }
    }
  }

  function terrain(ctx,fx) {
    if(!fx.settings.terrain||fx.zone!=='road') return;
    const a=EnvironmentPreview.area;
    ctx.save();
    ctx.beginPath();
    ctx.rect(a.x,a.y,a.width,a.height);
    ctx.clip();
    VillageTerrain.clipGround(ctx);
    const image=stamp(.8);
    for(const [x,y,rx,ry] of [[1450,1040,136,45],[1735,1010,149,63],[1960,1210,169,60],[1580,1366,154,51]]) {
      if(WorldLighting.within(fx.visible,x,y,rx,ry)) pool(ctx,image,x,y,rx,ry,fx.settings.terrain*.12);
    }
    ctx.restore();
  }

  function wind(item,fx,height) {
    const kind=item.species??item.asset??item.art??'';
    const response=kind.includes('bamboo')?1:kind.includes('banana')?.91:
      /palm|coconut/.test(kind)?.83:/flower|hibiscus/.test(kind)?.35:.44;
    if(!phaseById.has(item.id)) {
      if(phaseById.size>=512) phaseById.delete(phaseById.keys().next().value);
      let seed=0;
      for(const char of String(item.id??kind)) seed=(Math.imul(31,seed)+char.charCodeAt(0))|0;
      phaseById.set(item.id,Math.abs(seed%330)/31);
    }
    const phase=phaseById.get(item.id);
    return fx.seconds?(Math.sin(fx.seconds*(.85+response*.38)+phase)+.26*Math.sin(fx.seconds*2.2+phase*3))*
      Math.min(height*.024,4.6)*response*fx.settings.wind:0;
  }

  function canopyTint(image,crop,angle) {
    const west=Math.cos(angle)<0;
    const key=[...crop,west].join(',');
    const group=canopies.get(image);
    if(group?.key===key) return group.canvas;
    const canvas=document.createElement('canvas');
    const [, ,w,h]=crop;
    canvas.width=Math.max(1,Math.round(96*w/Math.max(w,h)));
    canvas.height=Math.max(1,Math.round(96*h/Math.max(w,h)));
    const ctx=canvas.getContext('2d');
    ctx.drawImage(image,...crop,0,0,canvas.width,canvas.height);
    ctx.globalCompositeOperation='source-in';
    const gradient=ctx.createLinearGradient(west?0:canvas.width,0,west?canvas.width:0,canvas.height*.66);
    gradient.addColorStop(0,'#3b4f428e');
    gradient.addColorStop(.6,'#3b4f4235');
    gradient.addColorStop(1,'#3b4f4200');
    ctx.fillStyle=gradient;
    ctx.fillRect(0,0,canvas.width,canvas.height);
    if(!group&&canopies.size>=cap) canopies.delete(canopies.keys().next().value);
    canopies.set(image,{key,canvas});
    return canvas;
  }

  function bands(ctx,image,crop,x,y,w,h,amount) {
    const [sx,sy,sw,sh]=crop;
    if(Math.abs(amount)<.08) {
      ctx.drawImage(image,sx,sy,sw,sh,x,y,w,h);
      return;
    }
    // The lower 52% is drawn once at the exact original foot position.
    const split=.48;
    for(let i=0;i<6;i++) {
      const start=i*split/6,part=split/6;
      ctx.drawImage(image,sx,sy+sh*start,sw,sh*part,x+amount*(1-(i+.5)/6)**2,y+h*start,w,h*part);
    }
    ctx.drawImage(image,sx,sy+sh*split,sw,sh*(1-split),x,y+h*split,w,h*(1-split));
  }

  function sprite(ctx,fx,item,project,image,crop,x,y,w,h) {
    if(!fx||!plant(item)||!inside(item,project,fx)) return false;
    const amount=wind(item,fx,h);
    bands(ctx,image,crop,x,y,w,h,amount);
    if(!fx.windOnly&&!fx.settings.lightweight) {
      const tint=canopyTint(image,crop,fx.angle);
      ctx.save();
      ctx.globalAlpha*=.24*fx.sun+.08*fx.night;
      bands(ctx,tint,[0,0,tint.width,tint.height],x,y,w,h,amount);
      ctx.restore();
    }
    return true;
  }

  function occluders(drawables,active,focus) {
    const indices=new Map();
    for(const person of [active,focus]) {
      if(!person) continue;
      const index=drawables.findIndex(item=>item===person||item.id===person.id);
      if(index>=0) indices.set(drawables[index],index);
    }
    return indices;
  }
  function fade(fx,item,project,bounds,index,characters) {
    if(!fx?.settings.foreground||!bounds||!inside(item,project,fx)||(!structure(item)&&!plant(item)&&
      !/fence/.test(item.asset??item.type))) return false;
    // Remove culling padding before testing a character's screen-space body.
    const padding=item.type==='fence-panel'?6:item.asset||item.type==='tropical'?44:36;
    const insetX=Math.min(padding+5,bounds.width*.43),insetY=Math.min(padding+4,bounds.height*.43);
    const left=bounds.x+insetX,right=bounds.x+bounds.width-insetX;
    const top=bounds.y+insetY,bottom=bounds.y+bounds.height-Math.max(0,insetY-8);
    for(const [person,order] of characters) {
      if(order>=index) continue;
      const {x,y}=foot(person,project);
      if(x+6>=left&&x-6<=right&&y-11>=top&&y-38<=bottom) return true;
    }
    return false;
  }
  const memoryBytes=()=>[...stamps.values(),...[...canopies.values()].map(({canvas})=>canvas)]
    .reduce((bytes,canvas)=>bytes+canvas.width*canvas.height*4,0);
  return {wind,frame,ground,terrain,sprite,occluders,fade,inside,plant,structure,memoryBytes};
})();
