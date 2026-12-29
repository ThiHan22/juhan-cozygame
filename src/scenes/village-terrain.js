'use strict';

const VillageTerrain = (() => {
  let view,water,terrain,dry,roadPaths,fields,earthPatches,areaMask;
  const path=(points,closed=true,target=new Path2D())=>{
    target.moveTo(...points[0]);
    for(const point of points.slice(1)) target.lineTo(...point);
    if(closed) target.closePath();
    return target;
  };
  function union(polygons) {
    const result=new Path2D();
    for(const polygon of polygons) {
      const area=polygon.reduce((sum,[x,y],i)=>sum+x*polygon[(i+1)%polygon.length][1]-y*polygon[(i+1)%polygon.length][0],0);
      path(area>0?polygon:[...polygon].reverse(),true,result);
    }
    return result;
  }
  function configure(layout) {
    ({view,fields,earthPatches}=layout);
    water=union(layout.waters);
    dry=layout.waters.map(polygon=>{
      const mask=new Path2D();
      mask.rect(-30000,-30000,60000,60000);
      return path(polygon,true,mask);
    });
    areaMask=null;
    if(layout.domain) {
      const view=layout.view;
      const project=([x,y])=>[view.x+(x-y)*House.view.tileX,view.y+(x+y)*House.view.tileY];
      areaMask=path(layout.domain.map(project));
      for(const hole of layout.holes) path(hole.map(project),true,areaMask);
    }
    terrain=layout.landAreas?.length?union([layout.land,...layout.landAreas]):path(layout.land);
    roadPaths=layout.paths.map(({points,size})=>{
      const x=points.map(point=>point[0]),y=points.map(point=>point[1]),pad=size/2+12;
      return {shape:path(points,false),size,left:Math.min(...x)-pad,right:Math.max(...x)+pad,
        top:Math.min(...y)-pad,bottom:Math.max(...y)+pad};
    });
    farWater=null;
  }
  const noise=n=>{const value=Math.sin(n*12.9898+78.233)*43758.5453;return value-Math.floor(value);};
  const materials=[
    ['grass','terrain-roads/grass',[132,80,99,83],.18],
    ['dirt','terrain-roads/straight_road',[218,155,93,45],.30],
    ['water','water-river/open_water',[180,119,133,109],.28],
    ['soil','terrain-roads/bare_soil',[133,91,82,52],.30],
    ['sand','water-river/sandy_riverbank',[306,305,54,25],.38],
  ];
  const textures=new Map();
  let farWater,farGrass;


  function update(only) {
    let changed=false;
    for(const [name,id,[x,y,w,h],alpha] of materials) {
      if(only&&name!==only||textures.has(name)) continue;
      const art=VisualPacks.get('village-final/'+id);
      const image=VisualPacks.bitmap(art);
      if(!image) continue;
      const tile=document.createElement('canvas');
      tile.width=w*2;
      tile.height=h*2;
      const ctx=tile.getContext('2d');
      // Mirror the sample at its edges so there is no hard seam between repeats.
      for(const sx of [1,-1]) for(const sy of [1,-1]) {
        ctx.setTransform(sx,0,0,sy,sx===1?0:w*2,sy===1?0:h*2);
        ctx.drawImage(image,x,y,w,h,0,0,w,h);
      }
      textures.set(name,{tile,alpha});
      VisualPacks.release(art);
      farWater=null;
      changed=true;
    }
    return changed;
  }

  // Both maps and cached tiles draw in projected world units. One source
  // pixel per screen pixel at 3x, with mirrored edges in both directions.
  const surfaces=new Map();
  let pendingGround;
  function preloadGround() {
    if(!pendingGround) pendingGround=Promise.all(['grass','dirt'].map(async name=>{
      const image=new Image();
      image.src='assets/environment/ground/'+name+'.png';
      await image.decode();
      const tile=document.createElement('canvas');
      const w=image.width,h=image.height;
      tile.width=w*2;tile.height=h*2;
      const brush=tile.getContext('2d');
      for(const sx of [1,-1]) for(const sy of [1,-1]) {
        brush.setTransform(sx,0,0,sy,sx<0?2*w:0,sy<0?2*h:0);
        brush.drawImage(image,0,0);
      }
      surfaces.set(name,tile);
    })).catch(error=>{
      pendingGround=null;
      console.warn('Using the original ground until the next entrance',error);
    });
    return pendingGround;
  }
  function surface(ctx,name) {
    const tile=surfaces.get(name);
    if(!tile) return null;
    const pattern=ctx.createPattern(tile,'repeat');
    pattern.setTransform(new DOMMatrix().scale(1/3));
    return pattern;
  }
  function grain(ctx,name,box,opacity) {
    const pattern=surface(ctx,name);
    if(!pattern) return;
    ctx.save();
    ctx.globalAlpha=opacity;
    ctx.fillStyle=pattern;
    ctx.fillRect(box.x,box.y,box.width,box.height);
    ctx.restore();
  }

  // Use the same texture through junctions and break up the outer verge.
  function lanes(ctx,roads) {
    const dirt=surface(ctx,'dirt');
    if(!dirt) return false;
    ctx.save();
    ctx.lineJoin=ctx.lineCap='round';
    ctx.strokeStyle=dirt;
    for(const [extra,alpha] of [[10,.16],[5,.28],[1,.48],[-4,.72],[-9,1]]) {
      ctx.globalAlpha=alpha;
      for(const {shape,size} of roads) {
        ctx.lineWidth=Math.max(1,size+extra);
        ctx.stroke(shape);
      }
    }
    ctx.strokeStyle=surface(ctx,'grass')??'#92a54a';
    ctx.globalAlpha=.58;
    ctx.setLineDash([1,4,2,6,1,2,1,9]);
    for(const {shape,size} of roads) {
      ctx.lineWidth=size+6;
      ctx.stroke(shape);
    }
    ctx.restore();
    return true;
  }

  function texture(ctx,name,box) {
    const sample=textures.get(name);
    if(!sample) return;
    ctx.save();
    ctx.globalAlpha=sample.alpha;
    ctx.fillStyle=ctx.createPattern(sample.tile,'repeat');
    ctx.fillRect(box.x,box.y,box.width,box.height);
    ctx.restore();
  }

  function drawGrassland(ctx,frame,start) {
    const sample=textures.get('grass')?.tile;
    if(!sample||frame.y+frame.height<=start) return;
    const fade=sample.height*2;
    if(!farGrass) {
      farGrass=document.createElement('canvas');
      farGrass.width=sample.width;
      farGrass.height=fade;
      const paint=farGrass.getContext('2d');
      paint.drawImage(sample,0,0);
      paint.drawImage(sample,0,sample.height);
      paint.globalCompositeOperation='destination-in';
      const mask=paint.createLinearGradient(0,0,0,fade);
      mask.addColorStop(0,'#0000');
      mask.addColorStop(1,'#000');
      paint.fillStyle=mask;
      paint.fillRect(0,0,farGrass.width,fade);
    }
    ctx.save();
    ctx.translate(0,start);
    ctx.globalAlpha*=.23;
    if(frame.y<start+fade) {
      ctx.fillStyle=ctx.createPattern(farGrass,'repeat-x');
      ctx.fillRect(frame.x,0,frame.width,fade);
    }
    const low=Math.max(fade,frame.y-start);
    const height=frame.y+frame.height-start-low;
    if(height>0) {
      ctx.fillStyle=ctx.createPattern(sample,'repeat');
      ctx.fillRect(frame.x,low,frame.width,height);
    }
    ctx.restore();
  }

  function speckles(ctx,box,step,paint) {
    for(let y=Math.floor(box.y/step)*step;y<box.y+box.height;y+=step) {
      for(let x=Math.floor(box.x/step)*step;x<box.x+box.width;x+=step) {
        const seed=x*31+y*17;
        paint(x+noise(seed)*step,y+noise(seed+1)*step,noise(seed+2));
      }
    }
  }

  function previewGrass(ctx,box) {
    ctx.fillStyle='#9ba975';
    ctx.fillRect(box.x,box.y,box.width,box.height);
    texture(ctx,'grass',box);
  }

  function ground(ctx,box,lod=1,painting=false) {
    if(!painting) {
      ctx.save();
      ctx.clip(terrain);
      const grass=ctx.createLinearGradient(0,420,0,1650);
      grass.addColorStop(0,'#879c5e18');
      grass.addColorStop(.57,'#b1ba7328');
      grass.addColorStop(1,'#78884732');
      ctx.fillStyle=grass;
      ctx.fillRect(box.x,box.y,box.width,box.height);
      texture(ctx,'grass',box);
      speckles(ctx,box,55,(x,y,seed)=>{
        const tint=ctx.createRadialGradient(x,y,0,x,y,43+seed*30);
        tint.addColorStop(0,seed<.52?'#65784632':'#d3c78138');
        tint.addColorStop(1,'#9ea26400');
        ctx.fillStyle=tint;
        ctx.fillRect(x-75,y-75,150,150);
      });
      if(lod<=2) speckles(ctx,box,13,(x,y,seed)=>{
        ctx.fillStyle=seed<.5?'#61783f5c':'#d8d08b70';
        ctx.beginPath();
        ctx.ellipse(x,y,1.2+seed*2.5,.42+seed*.64,-.31,0,Math.PI*2);
        ctx.fill();
        if(seed>.5) return;
        ctx.beginPath();
        ctx.moveTo(x,y+1);
        ctx.quadraticCurveTo(x-1,y-2,x-3-seed*7,y-3-seed*6);
        ctx.strokeStyle='#657c4654';
        ctx.lineWidth=1;
        ctx.stroke();
      });
      ctx.restore();
    }
    ctx.save();ctx.clip(terrain);
    grain(ctx,'grass',box,painting?.82:.92);
    for(const [x,y,w,h] of earthPatches) {
      if(x+w<box.x||x-w>box.x+box.width||y+h<box.y||y-h>box.y+box.height) continue;
      ctx.save();
      ctx.translate(x,y);
      ctx.scale(1,h/w);
      const tint=ctx.createRadialGradient(0,0,w*.22,0,0,w);
      tint.addColorStop(0,'#b69b68a1');
      tint.addColorStop(.55,'#b6a67365');
      tint.addColorStop(1,'#b6a67300');
      ctx.fillStyle=tint;
      ctx.fillRect(-w,-w,w*2,w*2);
      ctx.restore();
    }
    ctx.restore();
    ctx.save();
    ctx.lineCap='round';
    ctx.lineJoin='round';
    const visibleRoads=roadPaths.filter(road=>road.left<box.x+box.width&&road.right>box.x&&road.top<box.y+box.height&&road.bottom>box.y);
    if(!visibleRoads.length) {ctx.restore();return;}
    if(lanes(ctx,visibleRoads)) {ctx.restore();return;}
    const mask=document.createElement('canvas');
    mask.width=Math.ceil(box.width/lod);
    mask.height=Math.ceil(box.height/lod);
    const dirt=mask.getContext('2d');
    dirt.setTransform(1/lod,0,0,1/lod,-box.x/lod,-box.y/lod);
    dirt.lineCap='round';
    dirt.lineJoin='round';
    dirt.strokeStyle='#d5b885';
    for(const {shape,size} of visibleRoads) {
      dirt.lineWidth=Math.max(1,size-5);
      dirt.stroke(shape);
    }
    dirt.globalCompositeOperation='source-atop';
    // Offset tracks follow the painted centerline without defining navigation.
    for(const {shape,size} of visibleRoads) {
      if(size<23) continue;
      dirt.save();
      dirt.translate(0,-size*.16);
      dirt.lineWidth=2.2;
      dirt.strokeStyle='#876a4529';
      dirt.stroke(shape);
      dirt.translate(0,size*.31);
      dirt.strokeStyle='#fff0bd3b';
      dirt.stroke(shape);
      dirt.restore();
    }
    texture(dirt,'dirt',box);
    if(lod<=2) speckles(dirt,box,6,(x,y,seed)=>{
      dirt.fillStyle=seed<.55?'#906b404d':'#f4dfb783';
      dirt.fillRect(x,y,1+seed*2,.65+seed*.45);
    });
    ctx.drawImage(mask,box.x,box.y,mask.width*lod,mask.height*lod);
    ctx.restore();
  }

  function waterways(ctx,box,surface=water,detail=true) {
    ctx.save();
    ctx.lineJoin='round';
    // Draw the bank behind the joined water fill. Overlap hides submerged edges.
    for(const [line,color] of [[27,'#687a5740'],[20,'#a8a170'],[11,'#c2b58a'],[4,'#9fa987']]) {
      ctx.lineWidth=line;
      ctx.strokeStyle=color;
      ctx.stroke(surface);
    }
    const sand=textures.get('sand');
    if(sand) {
      ctx.save();
      ctx.globalAlpha=sand.alpha;
      ctx.lineWidth=14;
      ctx.strokeStyle=ctx.createPattern(sand.tile,'repeat');
      ctx.stroke(surface);
      ctx.restore();
    }
    ctx.clip(surface);
    const depth=ctx.createLinearGradient(0,550,0,view.height);
    depth.addColorStop(0,'#73a092');
    depth.addColorStop(.34,'#639d93');
    depth.addColorStop(.70,'#508b87');
    depth.addColorStop(1,'#437e87');
    ctx.fillStyle=depth;
    ctx.fillRect(box.x,box.y,box.width,box.height);
    texture(ctx,'water',box);
    if(detail) speckles(ctx,box,78,(x,y,seed)=>{
      const r=46+seed*40,tint=ctx.createRadialGradient(x,y,0,x,y,r);
      tint.addColorStop(0,seed<.50?'#274e6329':'#a6bc8e40');
      tint.addColorStop(1,'#578f8b00');
      ctx.fillStyle=tint;
      ctx.fillRect(x-r,y-r,r*2,r*2);
    });
    if(detail) speckles(ctx,box,19,(x,y,seed)=>{
      const w=5+seed*23;
      ctx.strokeStyle=seed<.64?'#d1dfbf49':'#376f7852';
      ctx.lineWidth=.75+seed*.35;
      ctx.beginPath();
      ctx.moveTo(x-w/2,y);
      ctx.quadraticCurveTo(x,y-2-seed,x+w/2,y+.5);
      ctx.stroke();
    });
    ctx.restore();
  }

  function crops(ctx,map,box,ready) {
    for(const {x,y,w,d,ripe,garden} of fields) {
      const center=map.project(x+w/2,y+d/2);
      if(center.x<box.x-210||center.y<box.y-110||center.x>box.x+box.width+210||center.y>box.y+box.height+110) continue;
      const corners=(margin)=>[[x-margin,y-margin],[x+w+margin,y-margin],[x+w+margin,y+d+margin],[x-margin,y+d+margin]]
        .map(([u,v])=>{const q=map.project(u,v);return [q.x,q.y];});
      ctx.fillStyle='#8c7850';
      ctx.fill(path(corners(.12)));
      ctx.fillStyle=garden?'#8b6a45':ripe?'#a29858':'#7d9154';
      const bed=path(corners(-.11));
      ctx.fill(bed);
      if(garden) {
        ctx.save();
        ctx.clip(bed);
        texture(ctx,'soil',box);
        ctx.restore();
      }
      for(let v=.3;v<d;v+=garden?.43:.63) {
        const a=map.project(x+.13,y+v),b=map.project(x+w-.13,y+v);
        ctx.strokeStyle='#5e6e4678';
        ctx.lineWidth=1.8;
        ctx.stroke(path([[a.x,a.y],[b.x,b.y]],false));
        if(!ready&&!garden) continue;
        for(let u=.38;u<w-.1;u+=garden?.36:.66) {
          const base=map.project(x+u+noise(u*v)*.17,y+v+.19);
          if(!garden) {
            VillageArt.paddy(ctx,base,ripe?'ripe':'young',19+noise(u+v)*8);
            continue;
          }
          for(const [offset,color] of [[-2,'#515e35'],[2,'#778d48'],[0,'#97a451']]) {
            ctx.beginPath();
            ctx.ellipse(base.x+offset,base.y-Math.abs(offset),2.9,1.6,offset*.29,0,Math.PI*2);
            ctx.fillStyle=color;
            ctx.fill();
          }
        }
      }
    }
  }

  function clipArea(ctx) {if(areaMask) ctx.clip(areaMask,'evenodd');}
  function draw(ctx,map,box,ready,lod=1,painting=false) {
    if(!view) configure(VillageLayout);
    ctx.save();clipArea(ctx);
    ground(ctx,{x:box.x-95,y:box.y-95,width:box.width+190,height:box.height+190},lod,painting);
    crops(ctx,map,box,ready);
    waterways(ctx,{x:box.x-35,y:box.y-35,width:box.width+70,height:box.height+70});
    ctx.restore();
  }

  const decorativeWater=new WeakMap();
  function drawBorderWater(ctx,frame,site) {
    if(!site.outsideWater.length) return;
    if(!decorativeWater.has(site)) {
      const outside=new Path2D();
      outside.rect(-62000,-62000,124000,124000);
      path(site.boundary,true,outside);
      decorativeWater.set(site,{outside,surface:union(site.outsideWater)});
    }
    const {outside,surface}=decorativeWater.get(site);
    ctx.save();
    ctx.clip(outside,'evenodd');
    waterways(ctx,frame,surface,false);
    ctx.restore();
  }
  function drawWaterMargins(ctx,frame) {
    if(!view) configure(VillageLayout);
    // At overview the camera includes a little more than the terrain tiles.
    // Extend the same river surface into that scenery margin in world space.
    const tiles=view.terrainBounds??{x:0,y:0,width:view.width,height:view.height};
    if(areaMask||frame.y+frame.height<1450||frame.x>=tiles.x&&frame.y>=tiles.y&&
      frame.x+frame.width<=tiles.x+tiles.width&&frame.y+frame.height<=tiles.y+tiles.height) return;
    const edge={x:-910,y:1410,width:5220,height:1390};
    if(!farWater) {
      const canvas=document.createElement('canvas');
      const scale=.4;
      canvas.width=edge.width*scale;
      canvas.height=edge.height*scale;
      const paint=canvas.getContext('2d');
      paint.setTransform(scale,0,0,scale,-edge.x*scale,-edge.y*scale);
      waterways(paint,edge);
      farWater=canvas;
    }
    ctx.save();
    ctx.beginPath();
    ctx.rect(edge.x,edge.y,edge.width,edge.height);
    // Underlap the last terrain pixels to avoid a subpixel gap while zooming.
    ctx.rect(tiles.x+2,tiles.y+2,tiles.width-4,tiles.height-4);
    ctx.clip('evenodd');
    ctx.drawImage(farWater,edge.x,edge.y,edge.width,edge.height);
    ctx.restore();
  }

  const marginBytes=()=>[farWater,farGrass].reduce((bytes,image)=>bytes+(image?image.width*image.height*4:0),0);

  return {draw,grain,surface,lanes,preloadGround,update,configure,drawBorderWater,drawWaterMargins,drawGrassland,previewGrass,marginBytes,clipArea,clipGround:ctx=>{clipArea(ctx);ctx.clip(terrain);for(const mask of dry) ctx.clip(mask,'evenodd');},clipWater:ctx=>{clipArea(ctx);ctx.clip(water);}};
})();
