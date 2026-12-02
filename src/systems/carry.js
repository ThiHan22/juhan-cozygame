'use strict';

const CarryItems = (() => {
  const names={laundry:'Clean laundry',harvest:'Harvest basket'};
  const actors=['juju','thithi'];
  const held=(state,owner)=>state.entries.filter(item=>item.place==='hand'&&item.owner===owner);
  const at=(state,place)=>state.entries.filter(item=>item.place===place);
  const onFloor=(state,zone)=>at(state,'floor').filter(item=>item.zone===zone);
  const laundry=state=>state.entries.find(item=>item.kind==='laundry');
  const get=(state,id)=>state.entries.find(item=>item.id===id);
  const label=item=>names[item.kind];

  function add(state,kind,position,crops={}) {
    const item={id:`item-${++state.serial}`,kind,crops,...position};
    state.entries.push(item);
    return item;
  }
  function remove(state,item) {
    state.entries=state.entries.filter(entry=>entry!==item);
  }
  function move(state,item,position) {
    const match=item.kind==='harvest'&&position.place!=='floor'&&state.entries.find(entry=>
      entry!==item&&entry.kind==='harvest'&&entry.place===position.place&&entry.owner===position.owner);
    if(match) {
      for(const [crop,count] of Object.entries(item.crops)) match.crops[crop]=(match.crops[crop]??0)+count;
      remove(state,item);
      return;
    }
    delete item.owner;
    delete item.zone;
    delete item.x;
    delete item.y;
    Object.assign(item,position);
  }
  function putLaundryAtTub(state) {
    if(!laundry(state)) add(state,'laundry',{place:'tub'});
  }
  function addHarvest(state,owner,crop,quantity) {
    const basket=held(state,owner).find(item=>item.kind==='harvest')??add(state,'harvest',{place:'hand',owner});
    basket.crops[crop]=(basket.crops[crop]??0)+quantity;
  }
  function takeCrop(state,id,count,owner) {
    const entries=state.entries.filter(item=>item.kind==='harvest'&&item.crops[id])
      .sort((a,b)=>Number(b.owner===owner)-Number(a.owner===owner));
    for(const item of entries) {
      const taken=Math.min(count,item.crops[id]);
      count-=taken;
      item.crops[id]-=taken;
      if(!item.crops[id]) delete item.crops[id];
      if(!Object.keys(item.crops).length) remove(state,item);
      if(!count) return;
    }
  }
  function description(item) {
    return item.kind==='harvest'
      ? Object.entries(item.crops).map(([id,count])=>`${Farm.catalog[id].name} ×${count}`).join(' · ')
      : 'Ready to fold';
  }

  function positionOf(item,legacyGarden) {
    if(item.place==='hand'&&actors.includes(item.owner)) return {place:'hand',owner:item.owner};
    if(item.place==='chest'||item.place==='garden-cache'||(item.place==='tub'&&item.kind==='laundry')) return {place:item.place};
    if(item.place==='floor'&&Object.hasOwn(WorldScenes.maps,item.zone)) {
      const point=WorldScenes.restorePoint(item.zone,item,legacyGarden);
      if(point) return {place:'floor',zone:item.zone,x:point.x,y:point.y};
    }
    return {place:'chest'};
  }

  function restore(stored,done) {
    const state={entries:[],serial:0};
    const raw=stored?.carriedItems;
    const washed=done.has('laundry')&&!done.has('fold');
    if(Array.isArray(raw?.entries)) {
      const ids=new Set();
      for(const item of raw.entries) {
        if(!item||!Object.hasOwn(names,item.kind)) continue;
        if(item.kind==='laundry'&&(!washed||laundry(state))) continue;
        const serial=typeof item.id==='string'&&/^item-\d{1,14}$/.test(item.id)?Number(item.id.slice(5)):0;
        if(!serial||ids.has(item.id)) continue;
        ids.add(item.id);
        state.serial=Math.max(state.serial,serial);
        const crops={};
        if(item.kind==='harvest') for(const id of Object.keys(Farm.catalog)) {
          const count=item.crops?.[id];
          if(Number.isSafeInteger(count)&&count>0) crops[id]=count;
        }
        state.entries.push({id:item.id,kind:item.kind,crops,...positionOf(item,stored?.legacyGarden)});
      }
      if(Number.isSafeInteger(raw.serial)&&raw.serial<1e14) state.serial=Math.max(state.serial,raw.serial);
    } else {
      for(const owner of actors) {
        if(stored?.people?.[owner]?.harvestCarry) add(state,'harvest',{place:'hand',owner});
      }
      if(washed&&actors.includes(stored?.laundry)) add(state,'laundry',{place:'hand',owner:stored.laundry});
    }
    if(washed) putLaundryAtTub(state);
    return state;
  }

  return {restore,held,at,onFloor,laundry,get,label,description,move,remove,putLaundryAtTub,addHarvest,takeCrop};
})();
