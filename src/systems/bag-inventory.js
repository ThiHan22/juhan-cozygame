'use strict';

const BagInventory = (() => {
  const owners=['juju','thithi'];
  const storage='pantry';
  const places=[...owners,storage];
  const formerPlace=(value,owner)=>value==='fridge'?storage:value==='basket'?owner:value;
  const capacity=(place,upgrades)=>Upgrades.value(upgrades,place===storage?'storage':`${place}-bag`);
  const full='Your bag is full. Deposit some items or upgrade your bag.';
  const noRoom=place=>place===storage?'Main Storage is full.':full;
  const count=value=>Number.isSafeInteger(value)&&value>0?value:0;
  const bank=()=>({juju:{},thithi:{},pantry:{}});
  const add=(target,id,amount)=>{
    if(count(amount)) target[id]=(target[id]??0)+amount;
  };

  function legacyOwner(raw,active) {
    return !raw?.basketGround&&owners.includes(raw?.basketOwner)?raw.basketOwner:
      owners.includes(active)?active:'juju';
  }

  // Only the save reader accepts old portable and storage layouts.
  function migrate(raw,{farm,fishing,outdoors,carried,owner}) {
    const stock=bank();
    const old=raw?.stock??Kitchen.initial().stock;
    const separateMaterials=raw?.bags!==true;
    for(const [source,items] of Object.entries(old)) {
      const destination=formerPlace(source,owner);
      if(!places.includes(destination)||!items||typeof items!=='object') continue;
      const target=stock[destination];
      for(const [id,quantity] of Object.entries(items)) {
        if(Object.hasOwn(Fishing.legacy,id)) {
          const units=count(quantity);
          if(units) Fishing.addLegacy(fishing,id,formerPlace(source,owner),Math.min(9999,units));
        } else if(!separateMaterials||!['wood','stone','nails'].includes(id)) add(target,id,quantity);
      }
    }
    for(const [id,amount] of Object.entries(farm.seeds)) add(stock[owner],`seed-${id}`,amount);
    for(const [id,amount] of Object.entries(farm.harvest)) add(stock[owner],id,amount);
    if(separateMaterials) {
      for(const [id,total] of Object.entries(OutdoorProgress.materials(outdoors))) {
        const stored=count(old.pantry?.[id])+count(old.fridge?.[id]);
        const carried=count(old.basket?.[id]);
        add(stock.pantry,id,stored);
        add(stock[owner],id,Math.max(carried,total-stored));
        for(const who of owners) add(stock[who],id,old[who]?.[id]);
      }
      const reserved=new Set([raw?.gift,raw?.job?.giftId,...(Array.isArray(raw?.extraJobs)?raw.extraJobs.map(job=>job?.giftId):[])]);
      for(const item of fishing.items) {
        if(item.place==='hands'&&owners.includes(item.owner)&&!reserved.has(item.id)) {
          Fishing.move(fishing,item.id,'hands',item.owner);
        }
      }
      for(const item of [...carried.entries]) {
        if(item.kind==='laundry'||item.place==='floor'||reserved.has(item.id)) continue;
        const destination=stock[item.place==='hand'&&owners.includes(item.owner)?item.owner:storage];
        if(item.kind==='goods') add(destination,item.stockId,item.count);
        else for(const [id,amount] of Object.entries(item.crops)) add(destination,id,amount);
        CarryItems.remove(carried,item);
      }
    }
    for(const id of Object.keys(farm.seeds)) farm.seeds[id]=0;
    for(const id of Object.keys(farm.harvest)) farm.harvest[id]=0;
    const migrateJob=job=>job&&({...job,reserved:Array.isArray(job.reserved)?
      job.reserved.map(entry=>entry&&({...entry,place:formerPlace(entry.place,owner)})):[]});
    return {...raw,stock,bags:true,job:migrateJob(raw?.job),
      extraJobs:Array.isArray(raw?.extraJobs)?raw.extraJobs.map(migrateJob):[]};
  }

  function total(kitchen,context,place) {
    const stock=Object.values(kitchen.stock[place]??{}).reduce((sum,amount)=>sum+count(amount),0);
    const escrow=Kitchen.jobs(kitchen).flatMap(job=>job.reserved.filter(entry=>
      entry.place===place&&(entry.id==='fish'||job.escrow))).reduce((sum,entry)=>sum+entry.count,0);
    return stock+Fishing.at(context.fishing,place).length+escrow;
  }

  function room(kitchen,context,place) {
    return Math.max(0,capacity(place,context.upgrades)-total(kitchen,context,place));
  }

  function transferAll(kitchen,context,owner,filter=()=>true) {
    let moved=0;
    for(const id of Object.keys(kitchen.stock[owner])) {
      if(!filter(id)) continue;
      const fit=Math.min(Kitchen.amount(kitchen,context,owner,id),room(kitchen,context,storage));
      if(fit&&Kitchen.transfer(kitchen,context,owner,storage,id,fit)) moved+=fit;
    }
    for(const item of Fishing.at(context.fishing,owner)) {
      if(filter(item.species)&&Kitchen.moveFish(kitchen,context,item.id,owner,storage)) moved++;
    }
    return moved;
  }

  function category(id,item=Kitchen.items[id]) {
    if(id.startsWith('seed-')) return 'Seeds';
    if(Object.hasOwn(Farm.catalog,id)||item?.category==='Fruit'||item?.category==='Vegetables'||item?.category==='Flowers') return 'Crops';
    if(Object.hasOwn(Fishing.fish,id)) return 'Fish';
    if(id==='egg') return 'Animal products';
    if(item?.category==='Prepared meals'||id.startsWith('meal-')||id==='cooked-rice') return 'Cooked food';
    if(['Repair materials','Materials','Outdoor gear'].includes(item?.category)) return 'Materials';
    return 'Ingredients';
  }

  return {owners,storage,places,legacyOwner,capacity,full,noRoom,count,bank,migrate,total,room,transferAll,category};
})();
