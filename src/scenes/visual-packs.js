'use strict';

const VisualPacks = (() => {
  const {assets,clips}=SweetHomePackData;
  const images=new Map();
  const warmed=new WeakSet();
  const readyClips=new WeakSet();
  const tinted=new Map();
  const maskAtlas={path:'assets/characters/wardrobe-masks.png?v=gentle-run2'};
  const smileAtlas={path:'assets/characters/gentle-mouths.png?v=gentle-run2'};
  const imagePath=art=>art.groundTreatment?.path??art.path;
  // The cover paints a sample yard. Use its atlas fallback until the
  // player is actually outdoors. Studio has no gameplay phase restriction.
  let sceneryActive=true;
  const setSceneryActive=value=>{sceneryActive=value;};
  function load(art,required=false) {
    const path=imagePath(art);
    if(!images.has(path)) {
      const scenery=path.includes('/village-final/');
      if(scenery&&!required&&!sceneryActive) return null;
      const image=new Image();
      if(scenery&&!required) image.fetchPriority='low';
      image.decoding='async';
      image.src=path;
      images.set(path,image);
    }
    return images.get(path);
  }
  function get(id) {
    const art=assets[id];
    return art?.kind==='sprite'?art:null;
  }
  function bitmap(art) {
    const image=art&&load(art);
    return image?.complete&&image.naturalWidth?image:null;
  }
  const ready=art=>!!bitmap(art);
  const release=art=>images.delete(imagePath(art));
  function warmWardrobe() {
    load(maskAtlas);
    load(smileAtlas);
  }
  function wardrobeImage(art,image,fabric) {
    const index=WardrobeMasks.paths[art.path];
    if(index==null||!ready(maskAtlas)) return image;
    const key=`${art.path}|${fabric.shirt}|${fabric.skirt}`;
    const previous=tinted.get(key);
    if(previous) return previous;

    const output=document.createElement('canvas');
    const layer=document.createElement('canvas');
    const width=output.width=layer.width=image.naturalWidth;
    const height=output.height=layer.height=image.naturalHeight;
    const ctx=output.getContext('2d');
    const tint=layer.getContext('2d');
    const {cell,columns}=WardrobeMasks;
    ctx.drawImage(image,0,0);
    for(const [offset,color] of [fabric.shirt,fabric.skirt].entries()) {
      const tile=index+offset;
      tint.globalCompositeOperation='source-over';
      tint.clearRect(0,0,width,height);
      tint.drawImage(load(maskAtlas),tile%columns*cell+1,Math.floor(tile/columns)*cell+1,
        cell-2,cell-2,0,0,width,height);
      tint.globalCompositeOperation='source-in';
      tint.fillStyle=color;
      tint.fillRect(0,0,width,height);
      tint.globalCompositeOperation='destination-in';
      tint.drawImage(image,0,0);
      ctx.globalCompositeOperation='color';
      ctx.drawImage(layer,0,0);
      ctx.globalCompositeOperation='source-atop';
      ctx.globalAlpha=.28;
      ctx.drawImage(layer,0,0);
      ctx.globalAlpha=1;
    }
    if(tinted.size>=96) tinted.delete(tinted.keys().next().value);
    tinted.set(key,output);
    return output;
  }
  function draw(ctx,art,x,y,{scale,anchor=art.anchor,flip=false,mask,fabric,gentleSmile=false}={}) {
    const image=load(art);
    if(!image?.complete||!image.naturalWidth) return false;
    ctx.save();
    ctx.translate(x,y);
    ctx.scale(flip?-scale:scale,scale);
    ctx.translate(-anchor[0],-anchor[1]);
    if(mask) ctx.clip(mask);
    ctx.drawImage(fabric?wardrobeImage(art,image,fabric):image,0,0);
    const smile=gentleSmile&&GentleMouths[art.path];
    if(smile&&ready(smileAtlas)) {
      const [sx,sy,w,h,x,y]=smile;
      ctx.drawImage(load(smileAtlas),sx,sy,w,h,x,y,w,h);
    }
    ctx.restore();
    return true;
  }
  function clip(actor,name) {
    return clips[actor]?.[name]??null;
  }
  function warm(frames) {
    if(warmed.has(frames)) return;
    warmed.add(frames);
    for(const frame of frames) {
      const art=get(frame.id);
      if(art) load(art);
    }
  }
  function clipReady(frames) {
    if(readyClips.has(frames)) return true;
    warm(frames);
    if(!frames.every(frame=>ready(get(frame.id)))) return false;
    readyClips.add(frames);
    return true;
  }
  async function preload(artwork) {
    // Drawing can continue with the existing fallbacks while slow sprites load.
    let timer;
    const pending=artwork.map(async art=>{
      const image=load(art,true);
      if(!image.complete&&image.decode) await image.decode();
    });
    try {
      await Promise.race([Promise.allSettled(pending),new Promise(resolve=>{
        timer=setTimeout(resolve,1800);
      })]);
    } finally {clearTimeout(timer);}
  }
  return {setSceneryActive,get,clip,draw,preload,ready,bitmap,release,warm,clipReady,warmWardrobe};
})();
