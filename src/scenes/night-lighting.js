'use strict';

const NightLighting = (() => {
  // Source PNG coordinates. The last point is the porch or deck landing, not the sprite anchor.
  const homes={
    house_teal_flowers:{windows:[[128,139,24,25,9],[324,169,24,19,-10]],door:[181,165,24,36,9],landing:[193,232]},
    house_teal_garden:{windows:[[324,169,26,22,-11],[235,182,20,21,8]],door:[183,171,24,34,9],landing:[191,238]},
    house_red_garden:{windows:[[58,152,20,22,8],[263,163,23,20,-10]],door:[106,169,20,33,8],landing:[114,231]},
    house_red_banana:{windows:[[59,155,21,21,9],[253,170,22,21,-10]],door:[103,171,21,35,8],landing:[108,234]},
    house_grey:{windows:[[278,171,22,22,-10],[167,194,15,15,7]],door:[117,181,23,31,8],landing:[124,238]},
    house_grey_lean_to:{windows:[[52,150,20,23,8],[155,192,18,16,7]],door:[94,174,22,31,8],landing:[102,231]},
    house_stilt:{windows:[[308,188,16,23,-7]],door:[172,173,23,37,9],landing:[181,248]},
    field_house:{windows:[[351,390,42,59,2]],landing:[361,573]},
  };
  // Explicit occupancy for the current layout, including the two field houses.
  const occupancy={
    'village-house-a':.93,'village-house-b':.75,'village-house-c':.82,'village-house-d':.69,
    'distant-homestead':.95,'orchard-homestead':.60,'village-house-e':0,'village-house-f':.99,
    'ben-house':.83,'village-house-h':1,'village-house-i':.72,'village-house-j':.68,
    'west-tamarind-home':.69,'west-courtyard-home':.84,'west-garden-home':1,'west-shade-home':0,
    'west-lane-home':.82,'west-lower-home':.70,'west-orchard-home':0,'east-lane-home':.84,
    'east-field-home':.72,'field-house-west':.67,'field-house-east':0,
  };
  const fixtures={
    lantern:{windows:[[207,182,25,29,-8]],landing:[220,411],intensity:.87},
    tea_shop:{windows:[[974,433,75,49,0]],landing:[1015,666],intensity:.61},
    mohinga_shop:{windows:[[1008,450,66,34,0]],landing:[1042,668],intensity:.60},
    vegetable_market:{windows:[[66,439,46,55,0]],landing:[104,673],intensity:.56},
    rice_restaurant:{windows:[[625,470,40,42,0],[1215,408,36,40,0]],intensity:.61},
    market_gate:{windows:[[355,486,28,44,0],[856,491,34,42,0]],intensity:.61},
    large_wooden_bridge:{windows:[[318,326,29,45,0],[1213,48,25,43,0]],intensity:.88},
  };
  const palettes={
    house:[['#ffbc71',0],['#ef9b504b',.42],['#e8873900',1]],
    lantern:[['#ffe0a3',0],['#ffba675c',.35],['#ffc16c00',1]],
    moon:[['#a5c6e886',0],['#a5c6e833',.43],['#a5c6e800',1]],
  };
  const stamps=new Map(),rimMasks=new Map();
  let layer,light,frame,look,regions=[],roadSources,cottage,scale,width,height;
  let stats={width:0,height:0,emitters:0};
  const key=item=>item.asset?.split('/').at(-1);
  function sources(item,art,fit,x,y) {
    const name=key(item),house=homes[name],original=house??fixtures[name];
    const spec=item.light?{windows:[],...original,...item.light}:original;
    if(!spec) return null;
    const [ax,ay]=item.anchor??art.anchor;
    const s=fit.scale;
    const project=([px,py])=>[x+(px-ax)*s*(item.flipX?-1:1),y+(py-ay)*s];
    const aperture=([px,py,w,h,tilt])=>item.flipX?
      [...project([px+w,py+tilt]),w*s,h*s,-tilt*s]:[...project([px,py]),w*s,h*s,tilt*s];
    const strength=spec.intensity??(house?occupancy[item.id]??(item.id.startsWith('studio-')?.78:0):.65);
    const windows=spec.windows.map(aperture);
    return {id:item.id,house:!!house,strength,windows,radius:spec.radius,color:spec.color,start:spec.start,end:spec.end,door:spec.door&&aperture(spec.door),
      landings:spec.landing?[project(spec.landing)]:windows.map(([x,y,w,h])=>[x+w*.5,y+h*1.8])};
  }

  function stamp(kind) {
    if(!stamps.has(kind)) {
      const canvas=document.createElement('canvas');
      canvas.width=canvas.height=64;
      const ctx=canvas.getContext('2d');
      const gradient=ctx.createRadialGradient(32,32,0,32,32,32);
      const colors=palettes[kind]??[[kind,0],[kind+'58',.38],[kind+'00',1]];
      for(const [color,stop] of colors) gradient.addColorStop(stop,color);
      ctx.fillStyle=gradient;
      ctx.fillRect(0,0,64,64);
      if(stamps.size>=35) stamps.delete(stamps.keys().next().value);
      stamps.set(kind,canvas);
    }
    return stamps.get(kind);
  }
  function pool(ctx,kind,x,y,rx,ry,alpha) {
    if(alpha<=.004) return;
    ctx.save();
    ctx.globalAlpha*=Math.min(1,alpha);
    ctx.drawImage(stamp(kind),x-rx,y-ry,rx*2,ry*2);
    ctx.restore();
  }

  function visible(x,y,rx,ry=rx) {
    return x+rx>=frame.x&&y+ry>=frame.y&&x-rx<=frame.x+frame.width&&y-ry<=frame.y+frame.height;
  }
  function spill(x,y,rx,ry,strength,kind) {
    if(!visible(x,y,rx,ry)) return;
    pool(light,kind,x,y,rx,ry,strength);
    regions.push([x-rx,y-ry,x+rx,y+ry]);
  }

  function roadLights() {
    if(!roadSources) {
      const descriptors=WorldScenes.maps.road.furniture.map(item=>{
        if(!item.asset||!item.light&&!homes[key(item)]&&!fixtures[key(item)]) return null;
        const art=VisualPacks.get(item.asset);
        const width=art.bounds[2]-art.bounds[0];
        return sources(item,art,{scale:item.size/width},...item.at);
      });
      for(const {object} of VillageLayout.bridges) {
        if(!fixtures[key(object)]) continue;
        const art=VisualPacks.get(object.asset);
        descriptors.push(sources(object,art,{scale:object.size/(art.bounds[2]-art.bounds[0])},...object.at));
      }
      roadSources=new Map(descriptors.filter(source=>source?.strength).map(source=>[source.id,source]));
    }
    return roadSources;
  }

  function active(source) {
    const start=source.start??992,end=source.end??425,minute=look.minute;
    return start>end?minute>=start||minute<end:minute>=start&&minute<end;
  }

  function begin(zone,worldFrame,preset) {
    look=preset;
    light=null;
    if(zone==='house'||!worldFrame||!look?.night) {
      stats={width:0,height:0,emitters:0};
      return;
    }
    frame=worldFrame;
    regions=[];
    if(!layer) {
      layer=document.createElement('canvas');
      layer.width=720;
      layer.height=450;
    }
    scale=Math.min(1,layer.width/frame.width,layer.height/frame.height);
    width=Math.ceil(frame.width*scale);
    height=Math.ceil(frame.height*scale);
    light=layer.getContext('2d');
    light.resetTransform();
    light.clearRect(0,0,width,height);
    light.setTransform(scale,0,0,scale,-frame.x*scale,-frame.y*scale);
    const strength=look.night*look.lamps*(look.mode==='cinematic'?1:.84);
    if(zone==='road') {
      for(const source of roadLights().values()) {
        if(!active(source)) continue;
        for(const [x,y] of source.landings) {
          if(source.house) {
            spill(x,y,source.radius??39,(source.radius??39)*.44,source.strength*strength*.77,source.color??'house');
            spill(x-7,y+18,(source.radius??39)*1.48,(source.radius??39)*.62,source.strength*strength*.70,source.color??'house');
          } else spill(x,y+7,source.radius??57,(source.radius??57)*.47,source.strength*strength*.86,source.color??'lantern');
        }
      }
    } else {
      const home=WorldScenes.cottage,project=WorldScenes.maps.garden.project;
      if(!cottage) {
        const at=project(home.doorX??home.x+home.w*.5,home.y+home.d);
        cottage=[at.x,at.y];
      }
      spill(cottage[0]+7,cottage[1]+16,84,29,strength*.93,'house');
    }
    stats={width,height,emitters:regions.length};
  }

  function erase(image,x,y,w,h,opacity=1,mirrorAt) {
    const left=mirrorAt===undefined?x:2*mirrorAt-x-w;
    if(!light||!regions.some(([l,t,r,b])=>left+w>l&&y+h>t&&left<r&&y<b)) return;
    light.save();
    if(mirrorAt!==undefined) {light.translate(2*mirrorAt,0);light.scale(-1,1);}
    light.globalCompositeOperation='destination-out';
    light.globalAlpha=opacity;
    light.drawImage(image,x,y,w,h);
    light.restore();
  }
  function aperture(shape,door,color,alpha,lattice=false) {
    const [x,y,w,h,d]=shape;
    if(!visible(x+w*.5,y+h*.5+d*.5,w+8,h+8)) return;
    regions.push([x-3,y+Math.min(0,d)-3,x+w+3,y+h+Math.max(0,d)+3]);
    light.save();
    light.transform(1,d/w,0,1,x,y);
    light.globalAlpha=alpha;
    light.fillStyle=color;
    if(door) {
      const gradient=light.createLinearGradient(0,0,0,h);
      gradient.addColorStop(0,'#cd72245c');
      gradient.addColorStop(1,color);
      light.fillStyle=gradient;
    }
    light.fillRect(0,0,w,h);
    if(lattice&&w>=6) {
      light.globalCompositeOperation='destination-out';
      light.globalAlpha*=.65;
      light.fillRect(w*.46,0,Math.max(.8,w*.12),h);
      light.fillRect(0,h*.48,w,Math.max(.8,h*.11));
    }
    light.restore();
  }

  function emitSprite(source) {
    if(!source||!active(source)) return;
    const {windows,door,strength,house}=source;
    const energy=look.night*look.lamps*strength*(look.mode==='cinematic'?1:.88);
    for(const pane of windows) aperture(pane,false,source.color??(house?'#ffc581':'#ffe2a0'),energy*(house?.78:.87),house);
    if(door) aperture(door,true,source.color??'#ffbd6e',energy*.46);
  }

  function moonRim(ctx,art,image,x,y,w,h) {
    if(!rimMasks.has(art)) {
      if(rimMasks.size>=40) rimMasks.delete(rimMasks.keys().next().value);
      const mask=document.createElement('canvas');
      const ratio=Math.min(96/image.width,96/image.height);
      mask.width=Math.max(1,Math.round(image.width*ratio));
      mask.height=Math.max(1,Math.round(image.height*ratio));
      const target=mask.getContext('2d');
      target.drawImage(image,0,0,mask.width,mask.height);
      target.globalCompositeOperation='source-in';
      const gradient=target.createLinearGradient(mask.width*.82,0,mask.width*.15,mask.height*.76);
      gradient.addColorStop(0,'#b7d3eeaa');
      gradient.addColorStop(.45,'#a5c6e862');
      gradient.addColorStop(1,'#a5c6e800');
      target.fillStyle=gradient;
      target.fillRect(0,0,mask.width,mask.height);
      rimMasks.set(art,mask);
    }
    ctx.save();
    ctx.globalCompositeOperation='screen';
    ctx.globalAlpha*=look.night*(look.mode==='cinematic'?.41:.29);
    ctx.drawImage(rimMasks.get(art),x,y,w,h);
    ctx.restore();
  }

  function sprite(ctx,item,art,image,x,y,w,h,anchorX) {
    if(!light) return;
    const category=item.asset.split('/').at(-2);
    if(['buildings','nature','bridges-docks'].includes(category)&&w>=64) moonRim(ctx,art,image,x,y,w,h);
    if(!item.underwater) erase(image,x,y,w,h,ctx.globalAlpha,item.flipX?anchorX:undefined);
    const source=roadLights().get(item.id);
    emitSprite(source);
    if(item.id==='lower-bridge'&&source&&active(source)) {
      for(const [x,y] of source.landings) {
        spill(x,y+8,22,14,look.night*look.lamps*.40,'lantern');
      }
    }
  }

  function home(ctx,art,x,y,w,h,windows) {
    if(!light) return;
    moonRim(ctx,art,art.canvas,x,y,w,h);
    erase(art.canvas,x,y,w,h,ctx.globalAlpha);
    if(!art.lighting||!windows) return;
    const {canvas,x:px,y:py}=art.lighting;
    const sx=w/art.pixelWidth,sy=h/art.pixelHeight;
    const lx=x+px*sx,ly=y+py*sy;
    light.globalAlpha=look.night*(look.mode==='cinematic'?1:.86);
    light.drawImage(canvas,lx,ly,canvas.width*sx,canvas.height*sy);
    light.globalAlpha=1;
    regions.push([lx,ly,lx+canvas.width*sx,ly+canvas.height*sy]);
  }

  function actor(point) {
    if(!light) return;
    const {x,y}=point;
    if(!regions.some(([l,t,r,b])=>x+11>l&&y>t&&x-11<r&&y-48<b)) return;
    light.globalCompositeOperation='destination-out';
    light.fillStyle='#000';
    light.beginPath();
    light.ellipse(x,y-24,10,24,0,0,Math.PI*2);
    light.fill();
    light.globalCompositeOperation='source-over';
  }

  function finish(ctx) {
    if(!light) return;
    ctx.save();
    ctx.globalCompositeOperation='screen';
    ctx.drawImage(layer,0,0,width,height,frame.x,frame.y,width/scale,height/scale);
    ctx.restore();
    light=null;
  }

  function moon(ctx,zone,frame,look) {
    const [x,y,rx,ry]=zone==='road'?[2180,615,1550,800]:[1230,435,1000,610];
    const strength=look.night*(look.mode==='cinematic'?.80:.65);
    ctx.save();
    ctx.globalCompositeOperation='screen';
    pool(ctx,'moon',x,y,rx,ry,strength);
    pool(ctx,'moon',x-295,y+220,rx*.62,ry*.48,strength*.29);
    ctx.restore();
  }

  function reflections(ctx,zone,frame,look,seconds,sites,register=()=>{}) {
    const strength=look.night*(look.mode==='cinematic'?1:.85);
    if(!strength) return;
    const visibleSites=sites.filter(([x,y,rx,ry])=>WorldLighting.within(frame,x,y,rx+30,ry+8));
    const reflections=zone==='road'?[[1859,1630],...(roadLights().get('lower-bridge')?.landings??[])]:[];
    const warm=reflections.filter(([x,y])=>WorldLighting.within(frame,x,y+36,49,52));
    if(!visibleSites.length&&!warm.length) return;
    ctx.save();
    WorldLighting.waterClip(ctx,zone);
    for(const [x,y,rx,ry] of visibleSites) {
      const rule=look.livingWater?WorldLighting.waterResponse(look,zone,x,y):{reflection:1,animation:true};
      if(!rule.reflection) continue;
      const seed=x*.31+y*.17;
      for(let i=0;i<7;i++) {
        const wave=seed+i*2.23,beat=wave+(rule.animation?seconds:0)*.75;
        const cx=x+Math.sin(wave)*rx*.58+Math.sin(beat)*3;
        const cy=y+Math.cos(wave*.74)*ry*.77;
        const length=6+(Math.sin(wave*2)+1)*8;
        streak(ctx,cx,cy,length,rule.reflection*strength*(.095+.13*(.5+.5*Math.sin(beat))),'#a5c6e8',1.2);
      }
      register(x-rx-20,y-ry-5,x+rx+20,y+ry+5);
    }
    for(const [x,y] of warm) {
      const rule=look.livingWater?WorldLighting.waterResponse(look,zone,x,y):{reflection:1,animation:true};
      if(!rule.reflection) continue;
      for(let i=0;i<14;i++) {
        const beat=i*1.93+(rule.animation?seconds:0)*.88;
        streak(ctx,x+Math.sin(beat)*(4+i*.54),y+i*5.6,3+i*.77+Math.cos(beat)*2.5,
          rule.reflection*strength*(.44-i*.019)*(.76+.24*Math.sin(beat)),'#ffc67c',1.6+i*.034);
      }
      register(x-35,y,x+35,y+80);
    }
    ctx.restore();
  }

  function reflect(zone,frame,look,seconds,sites) {
    if(light) reflections(light,zone,frame,look,seconds,sites,(...region)=>regions.push(region));
  }

  function streak(ctx,x,y,half,alpha,color,width) {
    ctx.strokeStyle=color;
    ctx.lineWidth=width;
    ctx.globalAlpha=alpha;
    ctx.beginPath();
    ctx.moveTo(x-half,y);
    ctx.quadraticCurveTo(x,y-1.6,x+half,y+.5);
    ctx.stroke();
  }

  return {invalidate:()=>{roadSources=null;},begin,sprite,home,actor,finish,moon,reflect,reflections,sources,templates:{...homes,...fixtures},occupancy,stats:()=>stats,
    memoryBytes:()=>((layer?.width??0)*(layer?.height??0)+[...rimMasks.values()].reduce((total,mask)=>total+mask.width*mask.height,0)+stamps.size*4096)*4};
})();
