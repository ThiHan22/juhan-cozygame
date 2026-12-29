'use strict';

const LivingWater=(()=>{
  const lerp=(a,b,t)=>a+(b-a)*t;
  const hash=n=>{const t=Math.sin(n*78.233+2.17)*43758.5453;return t-Math.floor(t);};
  const phase=(n,length)=>((n%length)+length)%length;
  const cache=new WeakMap();
  let farmPond;
  function farmPolygon() {
    if(!farmPond) {
      const pond=WorldScenes.pond;
      const q=WorldScenes.maps.garden.project(pond.x+pond.w/2,pond.y+pond.d/2);
      farmPond=pond.outline.map(([x,y])=>[q.x+.87*x,q.y+.87*y]);
    }
    return farmPond;
  }
  const shoreSites=new WeakMap();
  function roadSites(name,polygon,actors) {
    if(!shoreSites.has(VillageLayout)) {
      const props=VillageLayout.furniture.filter(item=>item.at&&(item.id==='river-boat'||
        /(?:reeds|rock|lotus|water_lily)$/.test(item.asset??'')));
      const supports=VillageLayout.bridges.flatMap(deck=>[.34,.67].map(t=>
        deck.near.map((v,i)=>lerp(v,deck.far[i],t))));
      const points=[...props.map(item=>item.at),...supports,VillageLayout.dock.far];
      const features=VillageLayout.waterFeatures??WaterSettings.bodies.road.map(id=>({id,polygon:VillageLayout[id]}));
      shoreSites.set(VillageLayout,Object.fromEntries(features.map(({id,polygon})=>
        [id,points.filter(([x,y])=>VillageLayout.contains(polygon,x,y))])));
    }
    return [...(shoreSites.get(VillageLayout)[name]??[]),...actors.filter(actor=>actor.underwater&&
      VillageLayout.contains(polygon,...actor.at)).map(actor=>actor.at)];
  }
  function scene(ctx,zone,config,frame,look,time,lightweight,actors=[]) {
    const features=zone==='road'&&VillageLayout.waterFeatures|| (WaterSettings.bodies[zone]??[]).map(id=>
      ({id,kind:id,polygon:zone==='garden'?farmPolygon():VillageLayout[id]}));
    ctx.save();
    if(zone==='road') VillageTerrain.clipArea(ctx);
    for(const {id,kind,polygon,reverse,axis,upstream} of features) {
      const sites=zone==='road'?roadSites(id,polygon,actors):[polygon[1],polygon[6],polygon[8]];
      draw(ctx,polygon,kind,WaterSettings.resolve(config,zone,kind),frame,look,time,lightweight,sites,Boolean(reverse)!==Boolean(upstream),axis);
    }
    ctx.restore();
  }
  function channel(polygon,axis) {
    const across=1-axis;
    const low=Math.min(...polygon.map(point=>point[axis]));
    const high=Math.max(...polygon.map(point=>point[axis]));
    const lanes=[];
    for(let along=low+8;along<high;along+=16) {
      const cuts=[];
      for(let i=0,j=polygon.length-1;i<polygon.length;j=i++) {
        const a=polygon[j],b=polygon[i];
        if((a[axis]>along)!==(b[axis]>along)) cuts.push(lerp(a[across],b[across],(along-a[axis])/(b[axis]-a[axis])));
      }
      cuts.sort((a,b)=>a-b);
      let widest=null;
      for(let i=1;i<cuts.length;i+=2) if(!widest||cuts[i]-cuts[i-1]>widest[1]-widest[0]) widest=[cuts[i-1],cuts[i]];
      if(widest) lanes.push([along,...widest]);
    }
    return lanes;
  }
  function sample(lanes,t,u,axis,river) {
    const first=Math.floor(t),a=lanes[first],b=lanes[first+1];
    if(!a||!b) return null;
    const weight=t-first,v=lerp(a[0],b[0],weight);
    const lo=lerp(a[1],b[1],weight),hi=lerp(a[2],b[2],weight);
    // The river polygon includes the distant lower margin. Keep the near current
    // close to the authored bank instead of treating the margin as a second bank.
    const other=lerp(lo,river?Math.min(hi,lo+510):hi,u);
    return axis===0?[v,other]:[other,v];
  }
  function body(polygon,name,axis=name==='stream'?1:0) {
    let result=cache.get(polygon);
    if(result) return result;
    const path=new Path2D(),xs=polygon.map(([x])=>x),ys=polygon.map(([,y])=>y);
    path.moveTo(...polygon[0]);
    for(const point of polygon.slice(1)) path.lineTo(...point);
    path.closePath();
    result={path,axis,lanes:name==='pond'?null:channel(polygon,axis),x:Math.min(...xs),y:Math.min(...ys),
      width:Math.max(...xs)-Math.min(...xs),height:Math.max(...ys)-Math.min(...ys)};
    cache.set(polygon,result);
    return result;
  }
  function ring(ctx,x,y,r,flat) {
    ctx.moveTo(x+r,y);
    ctx.ellipse(x,y,r,r*flat,0,0,Math.PI*2);
  }
  function draw(ctx,polygon,name,settings,frame,look,time,lightweight,sites=[],reverse=false,axis) {
    const mesh=body(polygon,name,axis);
    if(frame&&!WorldScenery.intersects(frame,mesh)) return;
    const seconds=settings.animation?time/1000:0;
    const night=look?.night??0,warm=(look?.shadow??0)>.55&&night<.35;
    const color=night>.54?'#a6c9df':warm?'#ead0a0':'#d3eadf';
    ctx.save();
    ctx.clip(mesh.path);
    ctx.lineCap='round';
    ctx.strokeStyle=color;
    const detail=settings.detail;
    if(mesh.lanes?.length>2&&detail>0) {
      const lanes=mesh.lanes,limit=Math.max(1,lanes.length-2);
      const speed=(name==='stream'?settings.streamSpeed:settings.riverSpeed)*(name==='stream'?1.84:1.13);
      const count=Math.ceil((name==='stream'?94:140)*detail*(lightweight?.34:1));
      for(let band=0;band<2;band++) {
        ctx.beginPath();
        ctx.lineWidth=band===0?1.5:2.5;
        ctx.globalAlpha=(band===0?.26:.14)*(1-night*.35)*(.45+.55*settings.reflection);
        for(let i=band;i<count;i+=2) {
          const t=phase(hash(i+3)*limit+seconds*speed*(reverse?-1:1)*(.7+hash(i+48)*.65),limit);
          const u=.06+.9*hash(i+71),a=sample(lanes,t,u,mesh.axis,name==='river');
          if(!a||!WorldLighting.within(frame,a[0],a[1],45,35)) continue;
          const b=sample(lanes,t+.47,u,mesh.axis,name==='river');
          const c=sample(lanes,t+.77+hash(i+24)*.69,u,mesh.axis,name==='river');
          if(!b||!c) continue;
          ctx.moveTo(...a);ctx.quadraticCurveTo(b[0],b[1]-1.8,...c);
        }
        ctx.stroke();
      }
    } else if(name==='pond'&&settings.pondRipple>0&&detail>0) {
      for(let layer=0;layer<2;layer++) {
        ctx.beginPath();
        ctx.lineWidth=layer===0?1.2:2;
        ctx.globalAlpha=(layer===0?.21:.1)*settings.pondRipple*detail*settings.reflection;
        const count=lightweight?9:24;
        for(let i=layer;i<count;i+=2) {
          const x=mesh.x+mesh.width*hash(i+31)+Math.sin(seconds*.46+i)*3;
          const y=mesh.y+mesh.height*hash(i+60);
          if(WorldLighting.within(frame,x,y,34,13)) ring(ctx,x,y,6+hash(i+47)*17+Math.sin(seconds*.68+i)*4,.25);
        }
        ctx.stroke();
      }
    }
    if(settings.shoreline>0) {
      for(let band=0;band<3;band++) {
        ctx.beginPath();
        ctx.lineWidth=1.25;
        ctx.globalAlpha=(.19-band*.04)*settings.shoreline*settings.reflection;
        for(let i=0;i<sites.length;i++) {
          const [x,y]=sites[i];
          if(!WorldLighting.within(frame,x,y,32,12)) continue;
          const r=5+band*5+phase(seconds*4+i*.9,5);
          ring(ctx,x,y,r,.24);
        }
        ctx.stroke();
      }
    }
    ctx.restore();
  }
  function foliage(item,config,time,lightweight) {
    if(!config.animation||!config.lotus||!time||lightweight||!/(?:lotus|water_lily)$/.test(item.asset??'')) return item;
    const [x,y]=item.at;
    const drift=Math.sin(time*.0012+x*.107),rise=Math.cos(time*.00157+y*.053);
    return {...item,at:[x+drift*config.lotus*2.5,y+rise*config.lotus*1.8]};
  }
  function fishing(ctx,zone,look,x,y,time) {
    if(!look?.livingWater) return;
    const config=WorldLighting.waterResponse(look,zone,x,y);
    if(!config.shoreline) return;
    const step=config.animation?time*.012:0;
    ctx.save();
    WorldLighting.waterClip(ctx,zone);
    ctx.strokeStyle='#d8e9d7';
    ctx.lineWidth=1;
    for(let i=0;i<2;i++) {
      const radius=phase(step+i*11,22);
      ctx.beginPath();
      ctx.globalAlpha=config.shoreline*(1-radius/22)*.45;
      ring(ctx,x,y,3+radius,.28);
      ctx.stroke();
    }
    ctx.restore();
  }
  return {draw,scene,channel,sample,foliage,fishing};
})();
