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
  const backgroundImages={default:'Default scenery',hpaan:'Hpa-An · original painting',misty:'Misty mountain surround',tropical:'Tropical mountain surround',legacy:'Original Village Road panorama',horizon:'Distant mountains'};
  const backgroundRanges={scale:[.25,12],x:[-20000,20000],y:[-12000,12000],horizon:[-.5,.5],
    haze:[0,1],brightness:[.5,1.5],saturation:[0,1.5],blend:[.15,.95],density:[.2,1]};
  const isImage=value=>typeof value==='string'&&value.length<=580000&&
    /^data:image\/(?:webp|jpeg|png);base64,[A-Za-z0-9+/]+={0,2}$/.test(value);
  function validBackground(value) {
    return !!value&&typeof value==='object'&&Object.keys(value).every(key=>Object.hasOwn(backgroundDefaults,key)||key==='density')&&
      (value.image!=='hpaan'||value.scale>=1)&&(Object.hasOwn(backgroundImages,value.image)||isImage(value.image))&&typeof value.visible==='boolean'&&
      Object.entries(backgroundRanges).every(([key,[min,max]])=>key==='density'&&value[key]===undefined||
        Number.isFinite(value[key])&&value[key]>=min&&value[key]<=max);
  }
  const forestPresets={
    tropical:['rain_tree','banyan','banyan_large','mango','rain_tree','tamarind','banana_cluster','coconut','bamboo_large'],
    bamboo:['bamboo_large','bamboo','bamboo_large','rain_tree','banana_cluster','banyan','bamboo'],
    shoreline:['rain_tree','banyan','tamarind','coconut','toddy_palm','bamboo_large','banana_cluster'],
  };
  const forestUnderstory=['green_bush','green_bush','fern','wild_grass','tall_grass','mossy_rock','pebbles','boulder'];
  const forestAssets=[...new Set(Object.values(forestPresets).flat().concat(forestUnderstory,['padauk_bloom','hibiscus_bloom']))];
  const forestDefaults=Object.freeze({generate:true,seed:1,preset:'tropical',density:.9,width:26,scale:1,placed:[],erased:[]});
  const shorelineForest=Object.freeze({...forestDefaults,preset:'shoreline',seed:27});
  const gardenForest=Object.freeze({...forestDefaults,width:20,seed:13});
  const resolveForest=(settings,map)=>settings??(map==='area-riverside'?shorelineForest:map==='garden'?gardenForest:forestDefaults);
  const forestRanges={density:[.1,1],width:[3,36],scale:[.4,2.5]};
  const coordinate=n=>Number.isFinite(n)&&Math.abs(n)<=800;
  function validForest(value) {
    return !!value&&Object.keys(value).every(key=>Object.hasOwn(forestDefaults,key)||key==='visible')&&
      (value.visible===undefined||typeof value.visible==='boolean')&&typeof value.generate==='boolean'&&Number.isInteger(value.seed)&&value.seed>=0&&value.seed<=0xffffffff&&
      Object.hasOwn(forestPresets,value.preset)&&Object.entries(forestRanges).every(([key,[lo,hi]])=>
        Number.isFinite(value[key])&&value[key]>=lo&&value[key]<=hi)&&
      Array.isArray(value.placed)&&value.placed.length<=300&&value.placed.every(point=>
        Array.isArray(point)&&point.length===4&&coordinate(point[0])&&coordinate(point[1])&&
        forestAssets.includes(point[2])&&Number.isFinite(point[3])&&point[3]>=.4&&point[3]<=2.5)&&
      Array.isArray(value.erased)&&value.erased.length<=300&&value.erased.every(point=>
        Array.isArray(point)&&point.length===2&&point.every(coordinate));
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
  return {area,defaults,approved,ranges,times,valid,within,playable,resolve,backgroundDefaults,backgroundImages,backgroundRanges,validBackground,isImage,forestDefaults,resolveForest,forestAssets,forestPresets,forestUnderstory,forestRanges,validForest};
})();
