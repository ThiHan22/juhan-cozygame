'use strict';

const WorldScenery = (() => {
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
  function draw(context,frame,zone,options=null) {
    const defaults=EnvironmentPreview.backgroundDefaults;
    const config=options??(zone==='garden'?{...defaults,blend:.38}:defaults);
    const scene=scenes[zone];
    const gradient=context.createLinearGradient(0,scene.y+48,0,zone==='road'?750:570);
    gradient.addColorStop(0,scene.sky);
    gradient.addColorStop(.5,scene.mist);
    gradient.addColorStop(1,scene.ground);
    context.fillStyle=gradient;
    context.fillRect(frame.x-1,frame.y-1,frame.width+2,frame.height+2);
    if(typeof VillageTerrain!=='undefined') {
      if(zone==='garden') VillageTerrain.update('grass');
      VillageTerrain.drawGrassland(context,frame,zone==='road'?515:460);
    }
    if(!config.visible) return;
    const source=config.image==='legacy'?legacy:config.image==='default'||config.image==='horizon'?horizon:config.image;
    const design=source===legacy&&zone==='road'?{...scene,x:-120,y:-330,width:3640}:scene;
    const cached=paint(zone,source);
    if(!cached.image.complete||!cached.image.naturalWidth) return;
    const bounds=placement(design,cached.image.naturalWidth,cached.image.naturalHeight,config);
    if(intersects(frame,bounds)) context.drawImage(prepare(cached,config),bounds.x,bounds.y,bounds.width,bounds.height);
  }
  const memoryBytes=()=>[...paintings.values()].reduce((bytes,{canvas})=>bytes+(canvas?canvas.width*canvas.height*4:0),0);
  return {draw,intersects,placement,memoryBytes};
})();
