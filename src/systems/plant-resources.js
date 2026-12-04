'use strict';

const PlantResources = (() => {
  const item=(id,name,plural,category,stackLimit,sellPrice,futureUse,fridge=false)=>
    Object.freeze({id,name,plural,category,stackLimit,sellPrice,futureUse,fridge});
  const items=Object.freeze(Object.fromEntries([
    item('mango','Mango','Mangoes','Fruit',20,8,'Fruit salad and preserves',true),
    item('banana','Banana','Bananas','Fruit',20,6,'Snacks and desserts',true),
    item('coconut','Coconut','Coconuts','Fruit',10,10,'Coconut milk and curries',true),
    item('padauk-flower','Padauk flower','Padauk flowers','Flowers',20,4,'Garlands and decorations'),
    item('bamboo-shoot','Bamboo shoot','Bamboo shoots','Vegetables',20,7,'Stir-fries and pickles',true),
    item('bamboo-material','Bamboo piece','Bamboo pieces','Materials',10,9,'Basket weaving and craft projects'),
    item('hibiscus-flower','Hibiscus flower','Hibiscus flowers','Flowers',20,5,'Tea and natural dyes'),
  ].map(resource=>[resource.id,resource])));

  const plant=(name,contents)=>Object.freeze({name,contents:Object.freeze(contents)});
  const species=Object.freeze({
    mango:plant('Mango tree',{mango:3}),
    banana:plant('Banana plant',{banana:3}),
    palm:plant('Coconut palm',{coconut:2}),
    padauk:plant('Padauk tree',{'padauk-flower':3}),
    bamboo:plant('Bamboo',{'bamboo-shoot':2,'bamboo-material':1}),
    hibiscus:plant('Hibiscus bush',{'hibiscus-flower':2}),
  });

  const offsets=[[.76,.76],[1.04,.18],[.18,1.04],[-.78,.65],[.65,-.78],[-1.04,.18],[.18,-1.04],[-.76,-.76]];
  function fallenSpot(map,target) {
    const {x,y}=map.center(target);
    return offsets.map(([dx,dy])=>({x:x+dx,y:y+dy})).find(point=>map.canStand(point.x,point.y));
  }
  function moveFallen(site,map) {
    if(!site.fallen) return;
    const spot=fallenSpot(map,site.ready);
    if(spot) Object.assign(site.fallen,spot,{touch:[{x:spot.x-.35,y:spot.y-.35,w:.70,d:.70,z:11}]});
  }
  function sitesFor(map) {
    return Object.fromEntries(map.furniture.filter(prop=>prop.type==='tropical'&&Object.hasOwn(species,prop.species)).map(prop=>{
      const base={kind:'plant-resource',plant:prop.id,symbol:'basket',pose:'pick',ms:760};
      const {contents}=species[prop.species];
      const names=Object.entries(contents).map(([id,count])=>items[id][count===1?'name':'plural'].toLowerCase()).join(' and ');
      const ready={...base,id:`gather-${prop.id}`,mode:'ready',target:prop.id,bubble:45,label:`Collect ${names}`};
      const spot=fallenSpot(map,ready);
      const fallen={...base,...spot,id:`fallen-${prop.id}`,mode:'fallen',bubble:34,label:`Pick up fallen ${names}`};
      if(spot) fallen.touch=[{x:spot.x-.35,y:spot.y-.35,w:.70,d:.70,z:11}];
      return [prop.id,{id:prop.id,species:prop.species,contents,ready,fallen:spot?fallen:null}];
    }));
  }

  const cycle=['ready','fallen','expired'];
  function morning(state,day) {
    const days=day-state.day;
    if(days<=0) return;
    for(const record of Object.values(state.entries)) {
      const phase=cycle.indexOf(record.phase); // Harvested restarts the cycle on the next morning.
      const nextExpiry=phase===2?3:2-phase;
      if(days>=nextExpiry) record.expiredDay=day-(days-nextExpiry)%cycle.length;
      record.phase=cycle[(phase+days)%cycle.length];
    }
    state.day=day;
  }

  function restore(raw,sites,day) {
    const savedDay=Number.isSafeInteger(raw?.day)&&raw.day>0&&raw.day<=day?raw.day:day;
    const date=value=>Number.isSafeInteger(value)&&value>0&&value<=savedDay?value:null;
    const entries=Object.fromEntries(Object.keys(sites).map(id=>{
      const entry=raw?.entries?.[id];
      const lastHarvestDay=date(entry?.lastHarvestDay);
      const phase=lastHarvestDay===savedDay?'harvested':cycle.includes(entry?.phase)?entry.phase:'ready';
      return [id,{phase,lastHarvestDay,expiredDay:date(entry?.expiredDay)}];
    }));
    const state={day:savedDay,entries};
    morning(state,day);
    return state;
  }

  function collect(state,site,mode,day,kitchen,context) {
    const record=state.entries[site.id];
    if(state.day!==day||record?.phase!==mode||!['ready','fallen'].includes(mode)||record.lastHarvestDay===day)
      return {ok:false,message:'The resources are no longer here.'};
    const contents=Object.entries(site.contents);
    const count=contents.reduce((sum,[,quantity])=>sum+quantity,0);
    if(!Kitchen.produceRoom(kitchen,context,'basket',count)||
      !contents.every(([id,quantity])=>Kitchen.canDeposit(kitchen,context,'basket',id,quantity))) {
      return {ok:false,message:`The basket needs room for ${count} items. Make some space and try again.`};
    }
    // All entries are regular basket stock and shared capacity has been checked for the whole yield.
    for(const [id,quantity] of contents) Kitchen.deposit(kitchen,context,'basket',id,quantity);
    Object.assign(record,{phase:'harvested',lastHarvestDay:day});
    return {ok:true,contents};
  }

  return {items,species,sitesFor,fallenSpot,moveFallen,restore,morning,collect};
})();
