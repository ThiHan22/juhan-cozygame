'use strict';

const WorldLighting = (() => {
  const preset=(minute,id,outside,inside,sun,mist,lamps,water,shadow,night=0)=>({
    minute,id,outside,inside,sun,mist,lamps,water,shadow,night,
  });
  const presets=[
    preset(0,'night',[101,140,202,.55],[170,125,105,.43],0,0,1,.39,.13,1),
    preset(300,'dawn',[208,169,139,.135],[244,198,139,.105],.54,.73,.30,.58,.51,.16),
    preset(420,'morning',[255,223,177,.041],[255,230,179,.048],.73,.24,0,.85,.44),
    preset(600,'day',[255,246,207,.02],[255,240,192,.025],.89,0,0,1,.14),
    preset(960,'late-afternoon',[255,231,178,.055],[255,223,169,.047],.84,0,0,.88,.34),
    preset(1050,'golden-hour',[236,176,114,.17],[246,193,124,.13],1,0,.20,.96,.66),
    preset(1125,'evening',[113,91,118,.21],[133,77,79,.20],.23,0,.77,.61,.34,.66),
    preset(1200,'night',[101,140,202,.55],[170,125,105,.43],0,0,1,.39,.13,1),
    preset(1440,'night',[101,140,202,.55],[170,125,105,.43],0,0,1,.39,.13,1),
  ];
  const transitionMilliseconds=1450;
  const disabled=preset(0,'disabled',[0,0,0,0],[0,0,0,0],0,0,0,0,0);
  const mix=(start,end,t)=>start+(end-start)*t;
  const ease=t=>t*t*(3-2*t);
  const mixColor=(a,b,t)=>a.map((component,index)=>mix(component,b[index],t));
  const color=([r,g,b,a])=>`rgba(${Math.round(r)},${Math.round(g)},${Math.round(b)},${a.toFixed(3)})`;
  function between(a,b,t,id=b.id) {
    return {id,minute:b.minute,outside:mixColor(a.outside,b.outside,t),inside:mixColor(a.inside,b.inside,t),
      sun:mix(a.sun,b.sun,t),mist:mix(a.mist,b.mist,t),lamps:mix(a.lamps,b.lamps,t),water:mix(a.water,b.water,t),
      shadow:mix(a.shadow,b.shadow,t),night:mix(a.night,b.night,t),mode:b.mode};
  }
  function sample(minutes,mode='soft') {
    const day=GameTime.config.minutesPerDay;
    const minute=Number.isFinite(minutes)?((minutes%day)+day)%day:360;
    const next=presets.findIndex(entry=>entry.minute>minute);
    const a=presets[next-1],b=presets[next];
    const look=between(a,b,ease((minute-a.minute)/(b.minute-a.minute)),a.id);
    return {...look,minute,mode,night:mode==='previous'?0:look.night};
  }
  function controller(mode='soft') {
    let minute,current,target,from,started;
    function update(minutes,now,motion=true) {
      if(minutes!==minute) {
        minute=minutes;
        target=sample(minutes,mode);
        from=current??target;
        started=now;
      }
      const t=motion?Math.max(0,Math.min(1,(now-started)/transitionMilliseconds)):1;
      if(t===1) current=target;
      else {
        const blend=ease(t),day=GameTime.config.minutesPerDay;
        const distance=((target.minute-from.minute+day*1.5)%day)-day*.5;
        current={...between(from,target,blend),minute:(from.minute+distance*blend+day)%day};
      }
      return current;
    }
    function reset() { minute=undefined;current=null; }
    return {update,reset};
  }

  const palettes={
    amber:['#ffdea1','#ffce7d79','#ffca7500'],
    sun:['#ffe8b9','#ffdb9f45','#ffe0a200'],
    mist:['#e3e9cb','#d4dec25a','#d4dec200'],
    moon:['#bed5ed','#aac5e434','#aac5e400'],
  };
  const stamps=new Map();
  function stamp(kind) {
    if(stamps.has(kind)) return stamps.get(kind);
    const sprite=document.createElement('canvas');
    const size=sprite.width=sprite.height=64;
    const ctx=sprite.getContext('2d');
    const gradient=ctx.createRadialGradient(size/2,size/2,0,size/2,size/2,size/2);
    for(const [index,stop] of palettes[kind].entries()) gradient.addColorStop([0,.44,1][index],stop);
    ctx.fillStyle=gradient;
    ctx.fillRect(0,0,size,size);
    stamps.set(kind,sprite);
    return sprite;
  }
  function pool(ctx,kind,x,y,rx,ry,alpha) {
    if(alpha<=.005) return;
    ctx.save();
    ctx.globalAlpha*=alpha;
    ctx.drawImage(stamp(kind),x-rx,y-ry,rx*2,ry*2);
    ctx.restore();
  }
  const within=(frame,x,y,rx,ry=rx)=>!frame||x+rx>=frame.x&&y+ry>=frame.y&&
    x-rx<=frame.x+frame.width&&y-ry<=frame.y+frame.height;
  const active=(minute,start,end)=>minute>=start||minute<end;
  const lit=(look,start=992,end=425)=>look.lamps>.005&&active(look.minute,start,end);

  function emitter(scene,id,x,y,radius,depth,intensity,start=992,end=425) {
    return {scene,id,x,y,radius,depth,color:'amber',intensity,start,end};
  }
  let roadEmitters,roomEmitters,roomMats,groundObjects,gardenWater,gardenRipples;
  const ownLantern=(item)=>emitter('road',item.id,item.at[0]+(item.flipX?-8:8),item.at[1]+4,64,24,.77);
  function localSources(zone) {
    if(zone==='road') {
      if(!roadEmitters) {
        const map=WorldScenes.maps.road;
        roadEmitters=map.furniture.filter(item=>item.art==='lantern').map(ownLantern);
        for(const [id,x,y,radius,intensity] of [
          ['east-mohinga',686,837,65,.66],['tea-shop',632,1073,65,.70],['village-market',407,1006,64,.61],
          ['east-restaurant',435,829,57,.61],['market-gate-west',478,1134,59,.61],['market-gate-east',544,1134,58,.61],
        ]) roadEmitters.push(emitter(zone,id,x,y,radius,radius*.39,intensity));
      }
      return roadEmitters;
    }
    if(zone==='house') {
      if(!roomEmitters) {
        roomEmitters=[
          ['bedside','bedroom',5.25,1.62,184,109,.51],
          ['living-lamp','living',1.32,11.24,209,130,.56],
          ['kitchen-lamp','kitchen',14.45,1.31,204,125,.54],
          ['laundry-lamp','laundry',9.88,8.44,110,67,.38],
          ['bathroom-lamp','bathroom',14.66,12.14,82,45,.36],
        ].map(([id,room,x,y,radius,depth,intensity])=>{
          const original=id==='bedside'?House.byId?.bedside:null;
          const at=House.project(original?original.x+.35:x,original?original.y+1.04:y);
          return {...emitter(zone,id,at.x,at.y-13,radius,depth,intensity),room};
        });
      }
      return roomEmitters;
    }
    return [];
  }

  function visibleSources(zone,frame,look) {
    return localSources(zone).filter(source=>((!['laundry','bathroom'].includes(source.room))||look.roomLamps?.[source.room]>0)&&
      lit(look,source.start,source.end)&&
      within(frame,source.x,source.y,source.radius,source.depth));
  }

  function polygon(points) {
    const path=new Path2D();
    path.moveTo(points[0].x,points[0].y);
    for(let i=1;i<points.length;i++) path.lineTo(points[i].x,points[i].y);
    path.closePath();
    return path;
  }

  function interior(ctx,frame,look,strength=1) {
    if(!roomMats) roomMats=new Map(House.rooms.map(({id,x,y,w,d})=>[
      id,polygon([House.project(x,y),House.project(x+w,y),House.project(x+w,y+d),House.project(x,y+d)]),
    ]));
    if(!roomMats.has('bathroom')&&typeof AreaLayout!=='undefined'&&AreaLayout.bounds('bathroom')) {
      const [x,y,w,d]=AreaLayout.bounds('bathroom');
      roomMats.set('bathroom',polygon([House.project(x,y),House.project(x+w,y),House.project(x+w,y+d),House.project(x,y+d)]));
    }
    for(const source of visibleSources('house',frame,look)) {
      if(!roomMats.has(source.room)) continue;
      ctx.save();
      ctx.clip(roomMats.get(source.room));
      pool(ctx,source.color,source.x,source.y,source.radius,source.depth,source.intensity*look.lamps*strength*(look.roomLamps?.[source.room]??1));
      ctx.restore();
    }
  }

  const mistSites={
    road:[[971,974,221,43],[2316,909,171,47],[1550,551,458,52],[2360,1636,252,31]],
    garden:[[605,484,222,46],[1073,463,401,52],[1606,546,231,36]],
  };
  const rippleSites={
    road:[[870,958,87,48],[1018,1009,108,55],[1121,1053,94,32],[2141,675,38,87],[2371,911,32,86],
      [2508,1169,36,85],[2586,1478,39,84],[964,1680,235,63],[1788,1649,123,43],
      [2072,1709,165,53],[2706,1719,208,63]],
  };
  function waterClip(ctx,zone) {
    if(zone==='road') { VillageTerrain.clipWater(ctx);return; }
    if(!gardenWater) {
      const pond=WorldScenes.pond;
      const q=WorldScenes.maps.garden.project(pond.x+pond.w*.5,pond.y+pond.d*.5);
      gardenWater=polygon(pond.outline.map(([x,y])=>({x:q.x+x*.87,y:q.y+y*.87})));
    }
    ctx.clip(gardenWater);
  }

  function waterResponse(look,zone,x,y) {
    if(!look.livingWater) return {reflection:1,animation:true};
    const name=zone==='garden'?'pond':
      (VillageLayout.waterFeatures?.find(body=>VillageLayout.contains(body.polygon,x,y))?.kind??
        ['pond','stream','river'].find(id=>VillageLayout.contains(VillageLayout[id],x,y))??'river');
    return WaterSettings.resolve(look.livingWater.config,zone,name);
  }

  function water(ctx,zone,frame,look,seconds) {
    if(!look||look.water<=0) return;
    if(zone==='garden'&&!gardenRipples) {
      const pond=WorldScenes.pond;
      const q=WorldScenes.maps.garden.project(pond.x+pond.w*.5,pond.y+pond.d*.5);
      gardenRipples=[[q.x-20,q.y-5,68,26],[q.x+41,q.y+8,29,19]];
    }
    const sites=zone==='road'?rippleSites.road:gardenRipples;
    let hasWater=false;
    for(const [x,y,rx,ry] of sites) {
      if(within(frame,x,y,rx+20,ry+18)) {hasWater=true;break;}
    }
    if(!hasWater) return;
    ctx.save();
    waterClip(ctx,zone);
    ctx.strokeStyle=look.lamps>.6?'#bddce6':'#fff1c8';
    ctx.lineWidth=1.05;
    for(const [index,[x,y,rx,ry]] of sites.entries()) {
      if(!within(frame,x,y,rx+20,ry+18)) continue;
      const effect=waterResponse(look,zone,x,y);
      if(!effect.reflection) continue;
      for(let j=0;j<5;j++) {
        const seed=index*2.73+j*2.11;
        const beat=(effect.animation?seconds:0)*.674+seed;
        const cx=x+Math.sin(seed*1.55)*rx*.80+Math.sin(beat)*5;
        const cy=y+Math.cos(seed*.96)*ry*.87+Math.cos(beat*.81)*2.7;
        const length=5+(Math.sin(seed)+1)*7.5;
        ctx.globalAlpha=effect.reflection*look.water*(.06+.14*(1+Math.sin(beat))*.5);
        ctx.beginPath();
        ctx.moveTo(cx-length,cy);
        ctx.quadraticCurveTo(cx,cy-2.2,cx+length,cy);
        ctx.stroke();
      }
    }
    if(zone==='road'&&lit(look)&&within(frame,1865,1635,82,52)) {
      ctx.strokeStyle='#ffe2a2';
      const effect=waterResponse(look,zone,1865,1635);
      for(let i=0;i<8;i++) {
        const beat=i*1.84+(effect.animation?seconds:0)*.76;
        const x=1861+Math.sin(beat)*12,y=1622+i*5.1,length=10+i*1.3+Math.sin(beat)*4;
        ctx.globalAlpha=effect.reflection*(1-look.night)*look.lamps*(.16+.10*Math.cos(beat));
        ctx.beginPath();
        ctx.moveTo(x-length,y);
        ctx.lineTo(x+length,y+.7);
        ctx.stroke();
      }
    }
    ctx.restore();
    if(look.night) NightLighting.reflect(zone,frame,look,seconds,sites);
  }

  function shadows(zone) {
    groundObjects??=Object.fromEntries(['road','garden'].map(scene=>[scene,WorldScenes.maps[scene].furniture.filter(item=>
      ['cottage','village-building','village-house','tropical','landscape-plant'].includes(item.type)&&
      (item.type!=='village-building'||item.size<305))]));
    return groundObjects[zone];
  }

  function shade(ctx,x,y,rx,ry,alpha,rotation=0) {
    ctx.save();
    ctx.globalAlpha*=alpha;
    ctx.fillStyle='#354637';
    ctx.beginPath();
    ctx.ellipse(x,y,rx,ry,rotation,0,Math.PI*2);
    ctx.fill();
    ctx.restore();
  }

  function cast(ctx,zone,frame,look,replaced) {
    if(look.shadow<.26&&!look.night) return;
    const project=WorldScenes.maps[zone].project;
    const direction=mix(Math.max(-1,Math.min(1,(720-look.minute)/305)),-1,look.night);
    const strength=Math.max(look.shadow>=.26?look.shadow:0,look.night*.47);
    for(const item of shadows(zone)) {
      if(replaced?.(item)) continue;
      const plant=item.type==='tropical'||item.type==='landscape-plant';
      const foot=item.at?{x:item.at[0],y:item.at[1]}:project(item.x+item.w*.60,item.y+item.d*.77);
      const span=plant?Math.min(52,(item.size??100)*.27):Math.min(112,(item.size??187)*.43);
      if(!within(frame,foot.x,foot.y,span*1.7,span)) continue;
      shade(ctx,foot.x+direction*span*strength,foot.y+span*.12,span,span*(plant?.21:.24),
        strength*(plant?.105:.13),direction*.16);
    }
  }

  function buildingContacts(ctx,frame,look,hidden) {
    for(const item of WorldScenes.maps.road.furniture) {
      if(!item.at||hidden?.(item)) continue;
      const art=SweetHomePackData.assets[item.asset];
      if(!art?.groundTreatment) continue;
      const [left,top,right,bottom]=art.bounds;
      const [anchorX,anchorY]=item.anchor??art.anchor;
      const scale=item.size/(right-left);
      const x=item.at[0]+((left+right)/2-anchorX)*scale;
      const y=item.at[1]+(top+(bottom-top)*.86-anchorY)*scale;
      const width=item.size*.47,height=item.size*.125;
      if(!within(frame,x,y,width,height)) continue;
      ctx.save();
      ctx.translate(x,y);
      ctx.scale(width,height);
      const fade=ctx.createRadialGradient(0,0,0,0,0,1);
      fade.addColorStop(0,'#2e3420');
      fade.addColorStop(.45,'#2e342099');
      fade.addColorStop(1,'#2e342000');
      ctx.fillStyle=fade;
      ctx.globalAlpha*=.23+(look?.night??0)*.08;
      ctx.fillRect(-1,-1,2,2);
      ctx.restore();
    }
  }

  function ground(ctx,zone,frame,look,ambientTime,hidden,replaced) {
    if(zone==='road') buildingContacts(ctx,frame,look,replaced?item=>hidden?.(item)||replaced(item):hidden);
    if(!look||look.id==='disabled') return;
    if(zone==='house') {interior(ctx,frame,look);return;}
    const seconds=ambientTime/1000;
    for(const [x,y,rx,ry] of mistSites[zone]) if(within(frame,x,y,rx,ry)) {
      pool(ctx,'mist',x,y,rx,ry,look.mist*.27);
    }
    cast(ctx,zone,frame,look,replaced);
    if(look.night) NightLighting.moon(ctx,zone,frame,look);
    if(zone==='road'||look.night) water(ctx,zone,frame,look,seconds);
    for(const source of visibleSources(zone,frame,look)) {
      pool(ctx,source.color,source.x,source.y,source.radius,source.depth,source.intensity*look.lamps*(1-look.night));
    }
  }

  function contact(ctx,look,zone,point,radius,alreadyGrounded=false) {
    if(!look||look.id==='disabled') return;
    const {x,y}=point;
    if(zone!=='house'&&look.shadow>.27) {
      shade(ctx,x+Math.max(-1,Math.min(1,(720-look.minute)/305))*radius*look.shadow,y+radius*.18,radius*1.4,radius*.34,look.shadow*.17,.11);
    }
    if(zone!=='house'&&look.night) shade(ctx,x-radius*.60,y+radius*.12,radius*1.42,radius*.29,look.night*.12,.10);
    if(!alreadyGrounded) shade(ctx,x,y+1,radius,radius*.32,zone==='house'?.16:.23);
  }

  // Coordinates are the visible openings in the approved source PNGs.
  const panes={
    house_teal_flowers:[[128,139,24,27,10],[324,169,25,20,-10]],
    house_teal_garden:[[324,169,27,24,-12],[234,181,22,23,8]],
    house_red_garden:[[58,152,21,23,8],[263,163,24,22,-10]],
    house_red_banana:[[58,154,22,23,10],[253,170,24,23,-10]],
    house_grey:[[277,170,24,24,-10],[166,193,16,17,7]],
    house_grey_lean_to:[[51,149,22,25,9],[154,191,19,18,7]],
    house_stilt:[[307,187,17,25,-7]],
  };
  const luminaries={
    lantern:[[203,174,37,48,-13]],
    tea_shop:[[974,433,79,53,0]],
    mohinga_shop:[[1006,448,75,41,0]],
    vegetable_market:[[62,435,57,66,0]],
    rice_restaurant:[[625,470,40,42,0],[1215,408,36,40,0]],
    market_gate:[[354,480,32,57,0],[854,483,40,57,0]],
  };
  const faceMasks=new WeakMap();
  function facade(ctx,item,art,x,y,fit,look) {
    if(!look||!lit(look)) return;
    if(!faceMasks.has(art)) {
      const key=item.asset.split('/').at(-1);
      const shapes=panes[key]??luminaries[key];
      faceMasks.set(art,shapes?{shapes,window:!!panes[key]}:null);
    }
    const mask=faceMasks.get(art);
    if(!mask) return;
    const [ax,ay]=item.anchor??art.anchor;
    const s=fit.scale;
    ctx.save();
    ctx.globalCompositeOperation='screen';
    ctx.globalAlpha*=(1-look.night)*look.lamps*(mask.window?.54:.76);
    ctx.fillStyle=mask.window?'#e9b961':'#ffe4a4';
    for(const [px,py,w,h,tilt] of mask.shapes) {
      const lx=x+(px-ax)*s,ly=y+(py-ay)*s;
      ctx.beginPath();
      ctx.moveTo(lx,ly);
      ctx.lineTo(lx+w*s,ly+tilt*s);
      ctx.lineTo(lx+w*s,ly+(tilt+h)*s);
      ctx.lineTo(lx,ly+h*s);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  function atmosphere(ctx,zone,frame,look) {
    if(!frame||!look||look.id==='disabled') return;
    const inside=zone==='house';
    ctx.save();
    if(look.sun>.05&&!inside) {
      const [x,y,r]=zone==='road'?[1080,731,995]:[640,818,825];
      if(within(frame,x,y,r,r*.60)) pool(ctx,'sun',x,y,r,r*.60,look.sun*.14);
    }
    ctx.globalCompositeOperation='multiply';
    const cinematic=look.mode==='cinematic';
    const ambient=inside?look.inside:look.outside;
    const nightColor=inside?[107,119,156,.55]:cinematic?[42,66,106,.81]:[52,80,126,.74];
    ctx.fillStyle=color(look.night?mixColor(ambient,nightColor,look.night):ambient);
    ctx.fillRect(frame.x,frame.y,frame.width,frame.height);
    const highlight=Math.max(0,(look.lamps-.20)/.80);
    if(highlight>0) {
      ctx.globalCompositeOperation='screen';
      if(inside) {
        interior(ctx,frame,look,mix(.37,.76,look.night)*highlight);
        const table=House.byId?.bedside;
        if(table) {
          const lamps=[[table.x+.57,table.y+.56,45,9],[.16,11.65,86,7],[15.45,.22,94,7]];
          for(const [x,y,z,radius] of lamps) {
            const at=House.project(x,y,z);
            if(within(frame,at.x,at.y,radius)) pool(ctx,'amber',at.x,at.y,radius,radius*.63,highlight*.81);
          }
        }
      } else {
        const [x,y,rx,ry]=zone==='road'?[2090,650,1070,510]:[667,579,660,390];
        if(within(frame,x,y,rx,ry)) pool(ctx,'moon',x,y,rx,ry,highlight*.14*(1-look.night));
      }
    }
    ctx.restore();
  }

  function invalidate() { roadEmitters=null;roomEmitters=null;groundObjects=null; }

  return {waterResponse,invalidate,presets,disabled,sample,controller,ground,water,waterClip,contact,facade,atmosphere,visibleSources,within,
    memoryBytes:()=>stamps.size*64*64*4};
})();
