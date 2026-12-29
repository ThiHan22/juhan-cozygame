'use strict';

const WorldScenery = (() => {
  const hpaan='assets/environment/village/hpa-an.png';
  let approvedClearing;
  const resolveBackdrop=(id,saved)=>saved??((id==='area-bamboo-yard'||id==='area-home-grove')?(approvedClearing??=Object.freeze({...EnvironmentPreview.backgroundDefaults,image:'hpaan'})):
    id==='garden'?{...EnvironmentPreview.backgroundDefaults,blend:.38}:EnvironmentPreview.backgroundDefaults);
  const horizon='assets/environment/village/horizon.webp?v=world261';
  const legacy='assets/environment/village/road-panorama.webp?v=world262';
  // Art and terrain share world coordinates. The panorama size never depends on the viewport.
  const scenes={
    garden:{src:horizon,x:-370,y:-176,width:3160,sky:'#a9cad8',mist:'#a1b8a3',ground:'#98a363'},
    road:{src:horizon,x:-130,y:-410,width:3580,sky:'#b2cfe0',mist:'#a5b89e',ground:'#a1aa68'},
  };
  const paintings=new Map();
  const intersects=(a,b)=>a.x<=b.x+b.width&&a.x+a.width>=b.x&&a.y<=b.y+b.height&&a.y+a.height>=b.y;
  function placement(scene,imageWidth,imageHeight,options) {
    const width=scene.width*options.scale,height=width*imageHeight/imageWidth;
    return {x:scene.x+(scene.width-width)/2+options.x,
      y:scene.y+options.y+height*options.horizon,width,height};
  }
  function paint(zone,source) {
    if(paintings.get(zone)?.source!==source) {
      const image=new Image();
      image.decoding='async';
      image.src=source;
      paintings.set(zone,{source,image,canvas:null,key:''});
    }
    return paintings.get(zone);
  }
  function prepare(painting,options) {
    const {image}=painting;
    const key=[options.haze,options.brightness,options.saturation,options.blend].join('/');
    if(painting.canvas&&painting.key===key) return painting.canvas;
    const canvas=painting.canvas??document.createElement('canvas');
    const scale=Math.min(1,2304/image.naturalWidth,1200/image.naturalHeight);
    canvas.width=Math.max(1,Math.round(image.naturalWidth*scale));
    canvas.height=Math.max(1,Math.round(image.naturalHeight*scale));
    const ctx=canvas.getContext('2d');
    ctx.filter='brightness('+options.brightness+') saturate('+options.saturation+')';
    ctx.drawImage(image,0,0,canvas.width,canvas.height);
    ctx.filter='none';
    if(options.haze) {
      ctx.globalCompositeOperation='source-atop';
      const mist=ctx.createLinearGradient(0,0,0,canvas.height);
      mist.addColorStop(0,'#d7ded000');
      mist.addColorStop(.48,'#d7ded0');
      mist.addColorStop(1,'#d7ded000');
      ctx.fillStyle=mist;
      ctx.globalAlpha=options.haze*.58;
      ctx.fillRect(0,0,canvas.width,canvas.height);
      ctx.globalAlpha=1;
    }
    ctx.globalCompositeOperation='destination-in';
    const horizontal=ctx.createLinearGradient(0,0,canvas.width,0);
    for(const [at,color] of [[0,'#0000'],[.13,'#000'],[.87,'#000'],[1,'#0000']]) horizontal.addColorStop(at,color);
    ctx.fillStyle=horizontal;
    ctx.fillRect(0,0,canvas.width,canvas.height);
    const vertical=ctx.createLinearGradient(0,0,0,canvas.height);
    for(const [at,color] of [[0,'#0000'],[.12,'#000'],[1-options.blend*.76,'#000'],[1,'#0000']]) vertical.addColorStop(at,color);
    ctx.fillStyle=vertical;
    ctx.fillRect(0,0,canvas.width,canvas.height);
    painting.key=key;
    painting.canvas=canvas;
    return canvas;
  }
  // The submitted paintings share the same clearing composition. This trace
  // maps their inner treeline to the four projected edges, without touching
  // the terrain or using the painted grass as playable ground.
  const clearing=[
    [.5,.263],[.631,.268],[.766,.313],[.855,.398],[.902,.541],
    [.85,.657],[.765,.749],[.644,.838],[.5,.873],[.371,.846],
    [.229,.774],[.13,.678],[.087,.544],[.114,.427],[.199,.338],[.341,.277],
  ];
  const approved={misty:'assets/environment/village/surround-misty.webp',tropical:'assets/environment/village/surround-tropical.webp'};
  const surroundCache=new WeakMap();
  const rimCache=new WeakMap();

  function surroundKey(config,site) {
    if(!site) return null;
    if(Object.hasOwn(approved,config.image)) return config.image;
    return config.image==='default'?'misty':null;
  }
  function backgroundSource(zone,config,site) {
    if(config.image==='hpaan') return hpaan;
    const key=surroundKey(config,site);
    return key?approved[key]:config.image==='legacy'?legacy:
      config.image==='default'||config.image==='horizon'?horizon:config.image;
  }
  function ring(site,pad) {
    const [x,y,w,d]=site.land;
    return [[x-pad,y-pad],[x+w+pad,y-pad],[x+w+pad,y+d+pad],[x-pad,y+d+pad]].map(([x,y])=>{
      const at=site.project(x,y);
      return [at.x,at.y];
    });
  }
  const lerp=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
  function frameOf(points) {
    const xs=points.map(point=>point[0]),ys=points.map(point=>point[1]),x=Math.min(...xs),y=Math.min(...ys);
    return {x,y,width:Math.max(...xs)-x,height:Math.max(...ys)-y};
  }
  function mountainFrame(config,site,forestWidth) {
    const base=frameOf(ring(site,Math.min(9,forestWidth*.35)));
    const width=base.width*config.scale,height=base.height*config.scale;
    return {x:base.x+(base.width-width)/2+config.x,y:base.y+(base.height-height)/2+config.y+base.height*config.horizon,
      width,height,base};
  }
  const hillCrops=[
    [0,0,.42,.215],[.28,0,.41,.22],[.58,0,.42,.205],
    [.02,.014,.34,.18],[.35,.006,.37,.21],[.63,.011,.36,.225],
    [.002,.885,.255,.115],[.762,.895,.237,.105],
  ];
  function mountainGroups(config,site,forestWidth) {
    const frame=mountainFrame(config,site,forestWidth),density=config.density??.85;
    const edge=ring(site,forestWidth*.9+4.8);
    const order=[[0,3],[2,5],[6,4],[7,1]];
    return order.flatMap((tiles,side)=>{
      const start=edge[side],end=edge[(side+1)%4];
      return tiles.map((tile,index)=>{
        const [x,y]=lerp(start,end,index ? .68 : .29);
        const width=Math.abs(end[0]-start[0])*(index ? .90 : .81)*config.scale*(.82+.24*density);
        const height=width*(tile>=6 ? .40 : .51);
        const center=frame.x+(x-frame.base.x)*config.scale;
        const foot=frame.y+(y-frame.base.y)*config.scale;
        return {side,tile,x:center-width*.5,y:foot-height*(side>=1&&side<=2 ? .54 : .79),width,height};
      });
    });
  }
  function hillArt(painting,config) {
    const image=painting.image;
    const key=[config.brightness,config.saturation,config.haze,config.blend].join('/');
    if(painting.hillKey===key) return painting.hills;
    painting.hillKey=key;
    painting.hills=hillCrops.map(([x,y,w,h],index)=>{
      const stamp=document.createElement('canvas');
      stamp.width=Math.round(w*image.naturalWidth);stamp.height=Math.round(h*image.naturalHeight);
      const ctx=stamp.getContext('2d'),{width,height}=stamp;
      ctx.filter='brightness('+config.brightness+') saturate('+config.saturation+')';
      ctx.drawImage(image,x*image.naturalWidth,y*image.naturalHeight,width,height,0,0,width,height);
      ctx.filter='none';
      const feather=ctx.createRadialGradient(width*.5,height*.46,height*.26,width*.5,height*.46,width*.53);
      ctx.globalCompositeOperation='source-atop';
      feather.addColorStop(0,'#c8d8cb00');
      feather.addColorStop(1,'#c8d8cb');
      ctx.globalAlpha=config.haze*.5;
      ctx.fillStyle=feather;
      ctx.fillRect(0,0,width,height);
      ctx.globalAlpha=1;
      ctx.globalCompositeOperation='destination-in';
      const side=ctx.createLinearGradient(0,0,width,0),rise=ctx.createLinearGradient(0,0,0,height);
      for(const [at,color] of [[0,'#0000'],[.20,'#000'],[.80,'#000'],[1,'#0000']]) side.addColorStop(at,color);
      for(const [at,color] of [[0,'#0000'],[index>=6 ? .26 : .16,'#000'],[Math.max(.50,1-config.blend*.51),'#000'],[1,'#0000']]) rise.addColorStop(at,color);
      for(const gradient of [side,rise]) {ctx.fillStyle=gradient;ctx.fillRect(0,0,width,height);}
      return stamp;
    });
    return painting.hills;
  }
  function polygon(ctx,points) {
    ctx.moveTo(...points[0]);
    for(const at of points.slice(1)) ctx.lineTo(...at);
    ctx.closePath();
  }
  function surroundMasks(site) {
    let masks=surroundCache.get(site);
    if(!masks) {
      const approaches=site.portalApproaches.map(([a,b])=>{
        const dx=b[0]-a[0],dy=b[1]-a[1],length=Math.hypot(dx,dy),p=3.6;
        const x=length?dx/length:1,y=length?dy/length:0;
        return [[a[0]-x*p-y*p,a[1]-y*p+x*p],[b[0]+x*p-y*p,b[1]+y*p+x*p],
          [b[0]+x*p+y*p,b[1]+y*p-x*p],[a[0]-x*p+y*p,a[1]-y*p-x*p]].map(point=>{
          const at=site.project(...point);return [at.x,at.y];
        });
      });
      masks={exterior:[site.boundary,...site.waters,...site.outsideWater,...approaches].map(exteriorMask)};
      surroundCache.set(site,masks);
    }
    return masks;
  }
  function clipSurround(ctx,site) {
    for(const mask of surroundMasks(site).exterior) ctx.clip(mask,'evenodd');
  }
  function drawMountains(context,frame,zone,config,site,forestWidth) {
    const source=approved[surroundKey(config,site)],painting=paint('hills-'+zone,source);
    if(!painting.image.complete||!painting.image.naturalWidth) return;
    const hills=hillArt(painting,config);
    context.save();
    clipSurround(context,site);
    // Keep hill paintings behind the outer trees and fully off the playfield.
    const masks=surroundMasks(site);
    if(forestWidth!==masks.forestWidth) {
      masks.forestWidth=forestWidth;
      masks.hills=exteriorMask(ring(site,Math.max(3,forestWidth*.40)));
    }
    context.clip(masks.hills,'evenodd');
    context.globalAlpha=.40+(config.density??.85)*.55;
    for(const box of mountainGroups(config,site,forestWidth)) {
      if(intersects(frame,box)) context.drawImage(hills[box.tile],box.x,box.y,box.width,box.height);
    }
    context.restore();
  }

  function triangle(ctx,image,source,target) {
    const [[u,v],[p,q],[r,s]]=source,[[x,y],[a,b],[c,d]]=target;
    const det=(p-u)*(s-v)-(r-u)*(q-v);
    const xx=((a-x)*(s-v)-(c-x)*(q-v))/det,xy=((b-y)*(s-v)-(d-y)*(q-v))/det;
    const yx=((c-x)*(p-u)-(a-x)*(r-u))/det,yy=((d-y)*(p-u)-(b-y)*(r-u))/det;
    const center=[(x+a+c)/3,(y+b+d)/3];
    ctx.save();ctx.beginPath();
    polygon(ctx,target.map(([x,y])=>{
      const dx=x-center[0],dy=y-center[1],length=Math.hypot(dx,dy)||1;
      return [x+dx/length*.75,y+dy/length*.75];
    }));
    ctx.clip();ctx.transform(xx,xy,yx,yy,x-xx*u-yx*v,y-xy*u-yy*v);
    ctx.drawImage(image,0,0);
    ctx.restore();
  }
  function buildRim(site,forest,image) {
    const outer=ring(site,forest.width*.86),inner=site.boundary,box=frameOf(outer);
    const raster=document.createElement('canvas'),ratio=Math.min(.44,1440/Math.max(box.width,box.height));
    raster.width=Math.ceil(box.width*ratio);raster.height=Math.ceil(box.height*ratio);
    const ctx=raster.getContext('2d');
    const center=[.5,.543];
    const edgePoint=(points,index)=>lerp(points[Math.floor(index/4)],points[(Math.floor(index/4)+1)%4],(index%4)/4);
    const pixel=([x,y])=>[(x-box.x)*ratio,(y-box.y)*ratio];
    const imagePoint=([x,y])=>[x*image.naturalWidth,y*image.naturalHeight];
    const outerSource=clearing.map(([x,y])=>{
      const dx=x-center[0],dy=y-center[1];
      const limit=Math.min(dx>0?(1-center[0])/dx:dx<0?-center[0]/dx:Infinity,
        dy>0?(1-center[1])/dy:dy<0?-center[1]/dy:Infinity);
      return lerp([x,y],[center[0]+dx*limit,center[1]+dy*limit],.88);
    });
    for(const [i,at] of clearing.entries()) {
      const j=(i+1)%clearing.length;
      const a=imagePoint(at),b=imagePoint(clearing[j]),c=imagePoint(outerSource[j]),d=imagePoint(outerSource[i]);
      const u=pixel(edgePoint(inner,i)),v=pixel(edgePoint(inner,j)),w=pixel(edgePoint(outer,j)),z=pixel(edgePoint(outer,i));
      triangle(ctx,image,[a,b,c],[u,v,w]);
      triangle(ctx,image,[a,c,d],[u,w,z]);
    }
    const fade=document.createElement('canvas');fade.width=raster.width;fade.height=raster.height;
    const feather=fade.getContext('2d');
    feather.filter='blur('+Math.round(45*ratio)+'px)';
    feather.beginPath();polygon(feather,ring(site,forest.width*.79).map(pixel));feather.fill();
    ctx.globalCompositeOperation='destination-in';
    ctx.drawImage(fade,0,0);
    ctx.setTransform(ratio,0,0,ratio,-box.x*ratio,-box.y*ratio);
    ctx.globalCompositeOperation='destination-out';
    ctx.lineCap=ctx.lineJoin='round';
    for(const [from,to] of site.portalApproaches) {
      const a=site.project(...from),b=site.project(...to);
      ctx.lineWidth=220;
      ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.stroke();
      ctx.beginPath();ctx.arc(a.x,a.y,100,0,2*Math.PI);ctx.fill();
    }
    ctx.lineWidth=155;
    for(const [a,b] of site.tracks) {
      ctx.beginPath();ctx.moveTo(...a);ctx.lineTo(...b);ctx.stroke();
    }
    for(const [x,y] of forest.erased) {
      const at=site.project(x,y);
      ctx.beginPath();ctx.ellipse(at.x,at.y,104,58,0,0,2*Math.PI);ctx.fill();
    }
    return {raster,...box};
  }
  function drawApprovedRim(context,frame,zone,forest,site) {
    if(!forest.generate||forest.visible===false) return;
    // Both mountain choices keep the same approved forest art. Position and
    // visibility changes on the mountain layer leave this rim in place.
    const image=paint('rim-'+zone,approved.tropical).image;
    if(!image.complete||!image.naturalWidth) return;
    let cached=rimCache.get(site);
    if(cached?.widthSetting!==forest.width||cached?.erased!==forest.erased) {
      cached={...buildRim(site,forest,image),widthSetting:forest.width,erased:forest.erased};
      rimCache.set(site,cached);
    }
    if(!intersects(frame,cached)) return;
    context.save();
    clipSurround(context,site);
    context.globalAlpha=.28+forest.density*.52;
    context.drawImage(cached.raster,cached.x,cached.y,cached.width,cached.height);
    context.restore();
  }
  // Safe grass extents measured on the approved 1671 × 941 painting.
  // Only the scenery moves. The four world-space corners never move with it.
  function clearingFrame(config,site) {
    const bounds=frameOf(site.boundary);
    const unit=Math.max(bounds.width/1010,bounds.height/370)*Math.max(1,config.scale);
    const width=1671*unit,height=941*unit;
    const left=bounds.x+bounds.width/2-835*unit,top=bounds.y+bounds.height/2-590*unit;
    const clamp=(n,min,max)=>Math.max(min,Math.min(n,max));
    const x=clamp(left+config.x,bounds.x+bounds.width-1370*unit,bounds.x-305*unit);
    const y=clamp(top+config.y,bounds.y+bounds.height-791*unit,bounds.y-389*unit);
    return {x,y,width,height};
  }
  function artView(view,config,site) {
    if(!site||config?.image!=='hpaan'||!config.visible) return view;
    const box=clearingFrame(config,site);
    const overview={x:box.x+box.width/2,y:box.y+box.height/2,width:box.width*1.03,height:box.height*1.03};
    return {...view,overview,bounds:overview,groundBounds:undefined};
  }
  function backgroundFrame(zone,config,site,forestWidth=26) {
    if(site&&config.image==='hpaan') return clearingFrame(config,site);
    if(surroundKey(config,site)) return mountainFrame(config,site,forestWidth);
    const scene=scenes[zone];
    const source=backgroundSource(zone,config,site);
    const design=source===legacy&&zone==='road'?{...scene,x:-120,y:-330,width:3640}:scene;
    const painting=paint(zone,source),{naturalWidth:width,naturalHeight:height}=painting.image;
    return width&&height?{design,painting,...placement(design,width,height,config)}:null;
  }
  function adjustBackground(zone,config,{x,y,scale},site,forestWidth) {
    const frame=backgroundFrame(zone,{...config,x:0,y:0,scale},site,forestWidth);
    if(!frame) return config;
    const clamp=(key,value)=>Math.max(EnvironmentPreview.backgroundRanges[key][0],Math.min(EnvironmentPreview.backgroundRanges[key][1],value));
    return {...config,x:Math.round(clamp('x',x-frame.x)),y:Math.round(clamp('y',y-frame.y)),scale:clamp('scale',scale)};
  }
  function draw(context,frame,zone,options=null,groundLine,site,forest) {
    const defaults=EnvironmentPreview.backgroundDefaults;
    const config=options??(zone==='garden'?{...defaults,blend:.38}:defaults);
    if(site&&config.visible&&config.image==='hpaan') {
      context.fillStyle='#263e33';
      context.fillRect(frame.x-1,frame.y-1,frame.width+2,frame.height+2);
      const image=paint(zone,hpaan).image,box=clearingFrame(config,site);
      if(image.complete&&image.naturalWidth&&intersects(frame,box)) {
        context.drawImage(image,box.x,box.y,box.width,box.height);
      }
      // Loading and panning outside the PNG must never re-enable the procedural layers.
      return true;
    }
    const scene=scenes[zone];
    const grassStart=groundLine??(zone==='road'?515:460);
    const gradient=context.createLinearGradient(0,groundLine===undefined?scene.y+48:grassStart-520,0,
      groundLine===undefined?(zone==='road'?750:570):grassStart+110);
    gradient.addColorStop(0,scene.sky);
    gradient.addColorStop(.5,scene.mist);
    gradient.addColorStop(1,scene.ground);
    context.fillStyle=gradient;
    context.fillRect(frame.x-1,frame.y-1,frame.width+2,frame.height+2);
    if(typeof VillageTerrain!=='undefined') {
      if(zone==='garden') VillageTerrain.update('grass');
      VillageTerrain.drawGrassland(context,frame,grassStart);
    }
    if(!config.visible) return;
    if(site&&surroundKey(config,site)) return drawMountains(context,frame,zone,config,site,forest.width);
    const bounds=backgroundFrame(zone,config);
    if(bounds&&intersects(frame,bounds)) context.drawImage(prepare(bounds.painting,config),bounds.x,bounds.y,bounds.width,bounds.height);
  }
  // Every placement is visual-only. The shared collision maps never receive these entries.
  function forestScene(map,paths,waters,portals=[],land=[map.minX??0,map.minY??0,map.width,map.depth]) {
    const project=(x,y)=>map.project(x,y);
    const [left,top,w,d]=land,right=left+w,bottom=top+d;
    // Continue a river that reaches Riverside's northern, eastern and southern
    // edges. Follow the real shoreline at the entrances without extending
    // decorative water through dry edges if the playable frame is enlarged.
    const outsideWater=map.region==='area-riverside'?waters.flatMap(poly=>{
      const wet=(x,y)=>{const at=project(x,y);return VillageLayout.contains(poly,at.x,at.y);};
      const bank=y=>{
        if(!wet(right-.4,y)) return null;
        let low=left,high=right;
        for(let i=0;i<12;i++) {
          const middle=(low+high)/2;
          if(wet(middle,y)) high=middle;
          else low=middle;
        }
        return high;
      };
      const north=bank(top+.25),south=bank(bottom-.25);
      if(north===null||south===null||!wet(right-.4,(top+bottom)/2)) return [];
      const reach=Math.max(w,d)*.95;
      const shore=[[north,top],[north+.4,top-4],[north+.8,top-10],[north-1.4,top-20],[north-3,top-36],
        [north-2,top-reach],[right+reach,top-reach],[right+reach,bottom+reach],[south+1,bottom+reach],
        [south-3,bottom+33],[south-3.2,bottom+20],[south-1,bottom+10],[south+.2,bottom+4],[south,bottom],
        [right,bottom],[right,top]];
      return [shore.map(([x,y])=>{const at=project(x,y);return [at.x,at.y];})];
    }):[];
    const clip=(point,lo,hi)=>Math.max(lo,Math.min(point,hi));
    function distanceTo([x,y],[a,b],[u,v]) {
      const dx=u-a,dy=v-b,len=dx*dx+dy*dy;
      const t=len?clip(((x-a)*dx+(y-b)*dy)/len,0,1):0;
      return Math.hypot(a+t*dx-x,b+t*dy-y);
    }
    const portalsAndApproaches=portals.flatMap(portal=>portal.points??[[portal.x,portal.y]]).map(([x,y])=>{
      const exits=[[left-12,y],[right+12,y],[x,top-12],[x,bottom+12]];
      const closest=exits.sort(([a,b],[u,v])=>Math.hypot(a-x,b-y)-Math.hypot(u-x,v-y))[0];
      return [[x,y],Math.hypot(x-closest[0],y-closest[1])<24?closest:[x,y]];
    });
    const tracks=paths.flatMap(path=>{
      const line=path.points??path[0]??[];
      return line.slice(1).map((end,i)=>[line[i],end]);
    });
    const shore=[...waters,...outsideWater].map(poly=>{
      const xs=poly.map(point=>point[0]),ys=poly.map(point=>point[1]);
      return {poly,x:Math.min(...xs),y:Math.min(...ys),right:Math.max(...xs),bottom:Math.max(...ys)};
    });
    const isWet=({x,y})=>shore.some(({poly,x:left,y:top,right,bottom})=>
      x>=left&&x<=right&&y>=top&&y<=bottom&&VillageLayout.contains(poly,x,y));
    const distance=(x,y)=>Math.hypot(x-clip(x,left,right),y-clip(y,top,bottom));
    function allows(x,y,width,clearance=0) {
      const margin=distance(x,y);
      if(margin<.75||margin>width||portalsAndApproaches.some(([a,b])=>distanceTo([x,y],a,b)<4.7+clearance)) return false;
      const foot=project(x,y);
      if(isWet(foot)||map.region==='area-riverside'&&isWet(project(clip(x,left,right),clip(y,top,bottom)))) return false;
      if(clearance&&[[clearance,0],[-clearance,0],[0,clearance],[0,-clearance]].some(([u,v])=>isWet(project(x+u,y+v)))) return false;
      return !tracks.some(([a,b])=>distanceTo([foot.x,foot.y],a,b)<78+clearance*18);
    }
    const boundary=[[left,top],[right,top],[right,bottom],[left,bottom]].map(([x,y])=>{const p=project(x,y);return [p.x,p.y];});
    return {land,project,region:map.region,distance,allows,boundary,outsideWater,waters,portalApproaches:portalsAndApproaches,tracks};
  }
  const forestCache=new WeakMap();
  const forestArt=name=>'village-final/nature/'+name;
  const groundCover=/bush|fern|grass|rock|pebbles|boulder|hibiscus/;
  function forestItems(data,site) {
    if(!data) return [];
    const placed=[];
    const put=(x,y,asset,scale,grown)=>{
      const clearance=groundCover.test(asset)?0:grown?1.35:.6;
      if(!site.allows(x,y,data.width,clearance)||grown&&data.erased.some(([a,b])=>Math.hypot(a-x,b-y)<3.1)) return;
      const at=site.project(x,y);
      const width=(grown?.width??(groundCover.test(asset)?70:180))*scale;
      placed.push({...at,asset:forestArt(asset),width,flip:grown?.flip??false});
    };
    if(data.generate) {
      const [left,top,width,depth]=site.land,band=data.width;
      const canopy=EnvironmentPreview.forestPresets[data.preset],cover=EnvironmentPreview.forestUnderstory;
      function rand(x,y,salt) {
        const n=Math.sin(x*27.17+y*73.53+salt*19.13+(data.seed%7919)*.31)*43758.5453;
        return n-Math.floor(n);
      }
      function scatter(species,step,layer) {
        for(let row=Math.floor((top-band)/step);row<=(top+depth+band)/step;row++) {
          for(let col=Math.floor((left-band)/step);col<=(left+width+band)/step;col++) {
            const x=(col+.08+.84*rand(col,row,layer+1))*step,y=(row+.08+.84*rand(col,row,layer+2))*step;
            const distance=site.distance(x,y);
            const outer=band*(.88+.12*Math.sin(x*.083-y*.102)*Math.cos(y*.126));
            if(distance<.75||distance>Math.max(band*.65,outer)) continue;
            // Stagger the forest edge and let low plants fill the gaps below larger crowns.
            const edge=2.4+1.3*Math.sin(x*.23+y*.16)+.68*Math.sin(y*.87-x*.67);
            const high=layer===0;
            if(high&&distance<edge||!high&&distance>Math.max(3,band*.42)&&rand(col,row,layer+8)>.25) continue;
            const threshold=high ? .38+data.density*.59 : .46+data.density*.49;
            if(rand(col,row,layer+3)>threshold) continue;
            const asset=species[Math.floor(rand(col,row,layer+4)*species.length)];
            const middle=Math.min(1,distance/Math.max(5,band*.52));
            const size=high?(158+middle*100)*(asset==='banyan_large'?1.18:1):81;
            put(x,y,asset,data.scale*(.7+.66*rand(col,row,layer+5)),{
              width:size,flip:rand(col,row,layer+6)<.5,
            });
          }
        }
      }
      const gap=Math.max(2.75+(1-data.density)*4.8,(width+depth+band*4)/142);
      scatter(canopy,gap,0);
      scatter(cover,gap*.79,17);
    }
    data.placed.forEach(point=>put(...point));
    return placed.sort((a,b)=>a.y-b.y);
  }

  let forestShadow;
  function shadowStamp() {
    if(forestShadow) return forestShadow;
    forestShadow=document.createElement('canvas');
    forestShadow.width=64;forestShadow.height=64;
    const ctx=forestShadow.getContext('2d'),fade=ctx.createRadialGradient(30,30,2,32,32,31);
    fade.addColorStop(0,'#394d28a0');
    fade.addColorStop(.45,'#677d4894');
    fade.addColorStop(1,'#677d4800');
    ctx.fillStyle=fade;
    ctx.fillRect(0,0,64,64);
    return forestShadow;
  }
  function exteriorMask(poly) {
    const mask=new Path2D();
    mask.rect(-64000,-64000,128000,128000);
    mask.moveTo(...poly[0]);
    for(const point of poly.slice(1)) mask.lineTo(...point);
    mask.closePath();
    return mask;
  }
  function drawForest(context,frame,data,site) {
    if(!data||!site) return;
    let cache=forestCache.get(site);
    if(cache?.data!==data) {
      const items=forestItems(data,site).flatMap(item=>{
        const art=VisualPacks.get(item.asset);
        if(!art) return [];
        const [l,t,r,b]=art.bounds,[ax,ay]=art.anchor;
        const scale=item.width/(r-l);
        const box={x:item.x+(item.flip?ax-r:l-ax)*scale,y:item.y+(t-ay)*scale,width:item.width,height:(b-t)*scale};
        return [{...item,art,scale,box}];
      });
      const masks=[site.boundary,...site.waters,...site.outsideWater].map(exteriorMask);
      cache={data,items,masks};
      forestCache.set(site,cache);
    }
    const visible=cache.items.filter(item=>intersects(item.box,frame));
    context.save();
    for(const mask of cache.masks) context.clip(mask,'evenodd');
    for(const {x,y,width} of visible) {
      context.drawImage(shadowStamp(),x-width*.55,y-width*.16,width*1.18,width*.39);
    }
    context.restore();
    for(const item of visible) VisualPacks.draw(context,item.art,item.x,item.y,{scale:item.scale,flip:item.flip});
  }
  const memoryBytes=()=>[...paintings.values()].reduce((bytes,{canvas,hills=[]})=>bytes+
    [canvas,...hills].reduce((size,image)=>size+(image?image.width*image.height*4:0),0),0);
  return {draw,intersects,placement,resolveBackdrop,artView,clearingFrame,backgroundFrame,backgroundSource,adjustBackground,surroundKey,mountainGroups,drawApprovedRim,forestScene,forestItems,drawForest,memoryBytes};
})();
