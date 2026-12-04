'use strict';

const BagInventory = (() => {
  const owners=['juju','thithi'];
  const storage='pantry';
  const places=[...owners,storage];
  const place=(value,owner)=>value==='fridge'?storage:value==='basket'?owner:value;
  const capacity=(place,upgrades)=>Upgrades.value(upgrades,place===storage?'storage':`${place}-bag`);
  const full='Your bag is full. Deposit some items or upgrade your bag.';
  const noRoom=place=>place===storage?'Main Storage is full.':full;
  const count=value=>Number.isSafeInteger(value)&&value>0?value:0;
  const bank=()=>({juju:{},thithi:{},pantry:{}});
  const add=(target,id,amount)=>{
    if(count(amount)) target[id]=(target[id]??0)+amount;
  };

  function migrate(kitchen,farm,fishing,outdoors,carried,active) {
    if(kitchen.bags) return false;
    const owner=owners.includes(carried.basketOwner)?carried.basketOwner:
      owners.includes(active)?active:'thithi';
    const banks=bank();
    for(const oldPlace of ['basket','pantry','fridge']) {
      const destination=banks[place(oldPlace,owner)];
      for(const [id,amount] of Object.entries(kitchen.stock[oldPlace]??{})) {
        // Legacy wood, stone and nails were tracked by the outdoor ledger.
        if(!['wood','stone','nails'].includes(id)) add(destination,id,amount);
      }
    }
    for(const [id,amount] of Object.entries(farm.seeds)) add(banks[owner],`seed-${id}`,amount);
    for(const [id,amount] of Object.entries(farm.harvest)) add(banks[owner],id,amount);
    for(const [id,total] of Object.entries(OutdoorProgress.materials(outdoors))) {
      const stored=Math.min(total,count(kitchen.stock.pantry[id]));
      add(banks.pantry,id,stored);
      add(banks[owner],id,total-stored);
    }
    for(const item of fishing.items) {
      if(['basket','fridge'].includes(item.place)) {
        item.place=place(item.place,owner);
        item.owner=null;
      } else if(item.place==='hands'&&owners.includes(item.owner)&&!Kitchen.reservedGift(kitchen,item.id)) {
        item.place=item.owner;
        item.owner=null;
      }
    }
    for(const item of [...carried.entries]) {
      if(item.kind==='laundry'||item.place==='floor'||Kitchen.reservedGift(kitchen,item.id)) continue;
      const destination=banks[item.place==='hand'&&owners.includes(item.owner)?item.owner:storage];
      if(item.kind==='goods') add(destination,item.stockId,item.count);
      else for(const [id,amount] of Object.entries(item.crops)) add(destination,id,amount);
      CarryItems.remove(carried,item);
    }
    for(const job of Kitchen.jobs(kitchen)) for(const entry of job.reserved) entry.place=place(entry.place,owner);
    carried.basketOwner=null;
    carried.basketGround=null;
    carried.basketStowed=true;
    for(const id of Object.keys(farm.seeds)) farm.seeds[id]=0;
    for(const id of Object.keys(farm.harvest)) farm.harvest[id]=0;
    kitchen.stock=banks;
    kitchen.bags=true;
    return true;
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
    if(id.startsWith('meal-')||id==='cooked-rice') return 'Cooked food';
    if(['Repair materials','Materials','Outdoor gear'].includes(item?.category)) return 'Materials';
    return 'Ingredients';
  }

  return {owners,storage,places,place,capacity,full,noRoom,count,bank,migrate,total,room,transferAll,category};
})();
