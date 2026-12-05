'use strict';

const VisualPacks = (() => {
  const {assets,clips}=SweetHomePackData;
  const images=new Map();
  const warmed=new WeakSet();
  const readyClips=new WeakSet();
  function load({path}) {
    if(!images.has(path)) {
      const image=new Image();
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
  function ready(art) {
    const image=art&&load(art);
    return !!(image?.complete&&image.naturalWidth);
  }
  function draw(ctx,art,x,y,{scale,anchor=art.anchor,flip=false,mask}={}) {
    const image=load(art);
    if(!image.complete||!image.naturalWidth) return false;
    ctx.save();
    ctx.translate(x,y);
    ctx.scale(flip?-scale:scale,scale);
    ctx.translate(-anchor[0],-anchor[1]);
    if(mask) ctx.clip(mask);
    ctx.drawImage(image,0,0);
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
  return {get,clip,draw,ready,warm,clipReady};
})();
