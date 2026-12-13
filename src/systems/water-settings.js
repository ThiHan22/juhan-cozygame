'use strict';

const WaterSettings=(()=>{
  const defaults=Object.freeze({animation:true,riverSpeed:1,streamSpeed:1,pondRipple:.65,
    detail:.75,reflection:.72,lotus:.65,shoreline:.65});
  const ranges=Object.freeze({riverSpeed:[0,2],streamSpeed:[0,2],pondRipple:[0,1],
    detail:[0,1],reflection:[0,1],lotus:[0,1],shoreline:[0,1]});
  const bodies=Object.freeze({road:['river','stream','pond'],garden:['pond']});
  const record=value=>!!value&&typeof value==='object'&&!Array.isArray(value);
  function fields(value) {
    return record(value)&&Object.entries(value).every(([key,n])=>key==='animation'?typeof n==='boolean':
      Object.hasOwn(ranges,key)&&Number.isFinite(n)&&n>=ranges[key][0]&&n<=ranges[key][1]);
  }
  function valid(value,zone) {
    if(!bodies[zone]||!record(value)) return false;
    const {overrides,...area}=value;
    return fields(area)&&(overrides===undefined||record(overrides)&&Object.entries(overrides)
      .every(([key,settings])=>bodies[zone].includes(key)&&fields(settings)));
  }
  function resolve(value,zone,body) {
    const {overrides,...area}=value??{};
    return {...defaults,...area,...overrides?.[body]};
  }
  return {defaults,ranges,bodies,valid,resolve};
})();
