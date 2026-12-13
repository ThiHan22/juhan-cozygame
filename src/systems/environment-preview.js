'use strict';

const EnvironmentPreview = (() => {
  const area=Object.freeze({x:1270,y:895,width:950,height:609});
  const defaults=Object.freeze({mode:'original',contact:.85,directional:.85,softness:.62,direction:322,
    wind:.55,movement:true,foreground:true,terrain:.55,lightweight:false});
  const times=Object.freeze([660,1050,1260]);
  const ranges=Object.freeze({contact:[0,1.5],directional:[0,1.5],softness:[0,1],
    direction:[0,360],wind:[0,1],terrain:[0,1]});
  function valid(value) {
    return !!value&&typeof value==='object'&&!Array.isArray(value)&&
      Object.keys(value).every(key=>Object.hasOwn(defaults,key)||key==='previewMinute')&&
      (value.previewMinute===undefined||times.includes(value.previewMinute))&&['original','enhanced'].includes(value.mode)&&
      Object.entries(ranges).every(([key,[min,max]])=>Number.isFinite(value[key])&&value[key]>=min&&value[key]<=max)&&
      ['movement','foreground','lightweight'].every(key=>typeof value[key]==='boolean');
  }
  const backgroundDefaults=Object.freeze({image:'default',scale:1,x:0,y:0,horizon:0,haze:0,brightness:1,saturation:1,blend:.52,visible:true});
  const backgroundImages={default:'Default scenery',legacy:'Original Village Road panorama',horizon:'Distant mountains'};
  const backgroundRanges={scale:[.5,3],x:[-3500,3500],y:[-1600,1600],horizon:[-.5,.5],
    haze:[0,1],brightness:[.5,1.5],saturation:[0,1.5],blend:[.15,.95]};
  const isImage=value=>typeof value==='string'&&value.length<=580000&&
    /^data:image\/(?:webp|jpeg|png);base64,[A-Za-z0-9+/]+={0,2}$/.test(value);
  function validBackground(value) {
    return !!value&&typeof value==='object'&&Object.keys(value).every(key=>Object.hasOwn(backgroundDefaults,key))&&
      (Object.hasOwn(backgroundImages,value.image)||isImage(value.image))&&typeof value.visible==='boolean'&&
      Object.entries(backgroundRanges).every(([key,[min,max]])=>Number.isFinite(value[key])&&value[key]>=min&&value[key]<=max);
  }
  const approved=Object.freeze({...defaults,mode:'enhanced'});
  function resolve(zone,draft,visuals,preference='enhanced') {
    if(zone==='house') return null;
    const style=valid(visuals)?visuals:approved;
    if(draft||preference==='enhanced') return style;
    if(preference==='original') return defaults;
    return {...style,mode:'enhanced',lightweight:true};
  }
  const within=(x,y)=>x>=area.x&&x<=area.x+area.width&&y>=area.y&&y<=area.y+area.height;
  const playable=(draft,visuals)=>draft===true&&valid(visuals)?visuals:null;
  return {area,defaults,approved,ranges,times,valid,within,playable,resolve,backgroundDefaults,backgroundImages,backgroundRanges,validBackground,isImage};
})();
