'use strict';

const CarryItems = (() => {
  const actors=['juju','thithi'];
  const basketId='shared-harvest-basket';
  const held=(state,owner)=>state.entries.filter(item=>item.place==='hand'&&item.owner===owner);
  const at=(state,place)=>state.entries.filter(item=>item.place===place);
  const laundry=state=>state.entries.find(item=>item.kind==='laundry');
  const get=(state,id)=>state.entries.find(item=>item.id===id);
  const specimen=item=>Object.hasOwn(Fishing.fish,item?.species);
  const edible=item=>item?.kind==='harvest'||specimen(item);
  const basket=state=>({id:basketId,kind:'basket',...state.basketGround,owner:state.basketOwner??state.basketGround?.owner});
  const visibleBasket=(state,owner)=>state.basketOwner===owner&&!state.basketStowed;
  const find=(state,fishing,id)=>id===basketId?basket(state):get(state,id)??Fishing.find(fishing,id);
  const onFloor=(state,zone,fishing)=>[...at(state,'floor'),...(fishing?Fishing.at(fishing,'floor'):[]),
    ...(state.basketGround?[basket(state)]:[])].filter(item=>item.zone===zone);
  const label=item=>specimen(item)?item.name:item.kind==='harvest'?
    (Object.keys(item.crops).length===1?Farm.catalog[Object.keys(item.crops)[0]].name:'Mixed vegetables'):
    item.kind==='goods'?Kitchen.items[item.stockId].name:item.kind==='basket'?'Harvest basket':'Clean laundry';
  const units=item=>item.kind==='harvest'?Object.values(item.crops).reduce((total,count)=>total+count,0):item.count??1;

  function add(state,kind,position,details={}) {
    const item={id:`item-${++state.serial}`,kind,crops:{},...details,...position};
    state.entries.push(item);
    return item;
  }
  function remove(state,item) {
    state.entries=state.entries.filter(entry=>entry!==item);
  }
  function move(state,item,position) {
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
    if(held(state,owner).length) return null;
    return add(state,'harvest',{place:'hand',owner},{crops:{[crop]:quantity}});
  }
  const hasHarvest=(item,counts)=>item?.kind==='harvest'&&Object.keys(counts).length>0&&
    Object.entries(counts).every(([id,count])=>Number.isSafeInteger(count)&&count>0&&item.crops[id]>=count);
  function consumeHarvest(state,item,counts) {
    if(!state.entries.includes(item)||!hasHarvest(item,counts)) return false;
    for(const [id,count] of Object.entries(counts)) {
      item.crops[id]-=count;
      if(!item.crops[id]) delete item.crops[id];
    }
    if(!units(item)) remove(state,item);
    return true;
  }

  const bulky=(state,fishing,owner)=>Fishing.held(fishing,owner)??held(state,owner).find(item=>item.kind==='harvest');
  const inHands=(state,fishing,owner)=>[...held(state,owner),...Fishing.at(fishing,'hands').filter(item=>item.owner===owner)];
  const handle=item=>specimen(item)?'hands':'hand';
  const isHeld=(item,owner)=>item?.place===handle(item)&&item.owner===owner;
  const registered=(state,fishing,item)=>specimen(item)?Fishing.find(fishing,item.id)===item:state.entries.includes(item);

  function basketNearby(state,person,people) {
    const carrier=people.find(entry=>entry.id===state.basketOwner);
    const position=state.basketGround??carrier;
    return !position||position===person||position.zone===person.zone&&Math.hypot(position.x-person.x,position.y-person.y)<=2.3;
  }
  function equipBasket(state,owner) {
    if(!actors.includes(owner)||state.basketGround||state.basketOwner&&state.basketOwner!==owner) return false;
    state.basketOwner=owner;
    state.basketStowed=false;
    return true;
  }
  function stowBasket(state,owner) {
    if(state.basketOwner===owner) state.basketStowed=true;
  }
  function dropPoint(map,from,peer,existing,facing) {
    const angle={ne:-Math.PI/2,se:0,sw:Math.PI/2,nw:Math.PI}[facing]??0;
    for(const turn of [0,1,-1,2,-2,3,-3,4]) {
      const towards=angle+turn*Math.PI/4;
      const x=from.x+Math.cos(towards)*.71;
      const y=from.y+Math.sin(towards)*.71;
      if(map.clearSegment(from,{x,y},peer)&&!existing.some(entry=>Math.hypot(entry.x-x,entry.y-y)<.55)) return {x,y};
    }
    return null;
  }
  function drop(state,fishing,item,owner,zone,point) {
    if(!Object.hasOwn(WorldScenes.maps,zone)||!point||!WorldScenes.maps[zone].canStand(point.x,point.y)) return false;
    const position={place:'floor',zone,...point,owner};
    if(item.kind==='basket') {
      if(state.basketOwner!==owner||state.basketGround) return false;
      state.basketOwner=null;
      state.basketGround=position;
      state.basketStowed=true;
      return true;
    }
    if(!isHeld(item,owner)||!registered(state,fishing,item)) return false;
    if(specimen(item)) return Fishing.move(fishing,item.id,'hands','floor',owner,position);
    move(state,item,position);
    return true;
  }
  function takePhysical(state,fishing,item,owner,source) {
    if(!item||!actors.includes(owner)) return false;
    if(item.kind==='basket') {
      if(source!=='floor'||!state.basketGround||state.basketOwner) return false;
      state.basketGround=null;
      state.basketOwner=owner;
      state.basketStowed=true;
      return true;
    }
    if(item.place!==source||!registered(state,fishing,item)||inHands(state,fishing,owner).length) return false;
    if(specimen(item)) {
      if(!Fishing.move(fishing,item.id,source,'hands',owner)) return false;
    } else move(state,item,{place:'hand',owner});
    stowBasket(state,owner);
    return true;
  }
  function give(state,fishing,item,from,to) {
    if(from===to||!actors.includes(to)) return false;
    if(item.kind==='basket') {
      if(state.basketOwner!==from) return false;
      state.basketOwner=to;
      state.basketStowed=true;
      return true;
    }
    return isHeld(item,from)&&takePhysical(state,fishing,item,to,handle(item));
  }

  function harvest(state,farm,index,person,otherHandItems=false) {
    if(otherHandItems||held(state,person.id).length) return {error:true,text:'Free your hands before harvesting.'};
    const crop=Farm.plotAt(farm,index)?.crop;
    const result=Farm.apply(farm,index,'hands',crop,person.energy,person.id,person.farmingReduction);
    if(result.yield) addHarvest(state,person.id,crop,result.yield);
    return result;
  }

  function store(state,kitchen,context,owner,place,id=null) {
    const item=inHands(state,context.fishing,owner).find(entry=>!id||entry.id===id);
    if(!item||item.kind==='laundry') return false;
    if(specimen(item)) return Kitchen.moveFish(kitchen,context,item.id,'hands',place);
    const contents=item.kind==='harvest'?item.crops:{[item.stockId]:item.count};
    if(!Object.entries(contents).every(([id,count])=>Kitchen.canDeposit(kitchen,context,place,id,count))) return false;
    if(item.kind==='harvest'&&!Kitchen.produceRoom(kitchen,context,place,units(item))) return false;
    for(const [id,count] of Object.entries(contents)) Kitchen.deposit(kitchen,context,place,id,count);
    remove(state,item);
    return true;
  }

  function takeStock(state,kitchen,context,owner,place,id,count=1) {
    if(!actors.includes(owner)||inHands(state,context.fishing,owner).length) return false;
    const fish=Fishing.find(context.fishing,id);
    if(fish) return count===1&&takePhysical(state,context.fishing,fish,owner,place);
    if(!Kitchen.portable(id)||!Kitchen.withdraw(kitchen,context,place,id,count)) return false;
    const position={place:'hand',owner};
    if(Object.hasOwn(Farm.catalog,id)) addHarvest(state,owner,id,count);
    else add(state,'goods',position,{stockId:id,count});
    stowBasket(state,owner);
    return true;
  }

  function pack(state,kitchen,context,owner,id=null) {
    if(!inHands(state,context.fishing,owner).length) return {ok:false,message:'Your hands are free.'};
    if(!store(state,kitchen,context,owner,'basket',id))
      return {ok:false,message:'This item cannot fit in the basket. Try the Main storage chest.'};
    if(!state.basketOwner&&!state.basketGround) {
      state.basketOwner=owner;
      state.basketStowed=true;
    }
    return {ok:true,message:'Packed in the basket.'};
  }

  function spendGoods(state,item,count) {
    if(!state.entries.includes(item)||item.kind!=='goods'||!Number.isSafeInteger(count)||count<1||item.count<count) return false;
    item.count-=count;
    if(!item.count) remove(state,item);
    return true;
  }

  function reconcileLegacy(state,farm) {
    for(const item of state.entries) for(const [crop,count] of Object.entries(item.crops)) {
      farm.harvest[crop]=Math.max(0,farm.harvest[crop]-count);
    }
  }

  function description(item) {
    if(specimen(item)) return Fishing.describe(item);
    if(item.kind==='harvest') return Object.entries(item.crops).map(([id,count])=>`${Farm.catalog[id].name} ×${count}`).join(' · ');
    if(item.kind==='goods') return `${label(item)} ×${item.count}`;
    return label(item);
  }

  function floorPosition(item,legacyGarden,garden) {
    if(!Object.hasOwn(WorldScenes.maps,item?.zone)) return null;
    const point=WorldScenes.restorePoint(item.zone,item,legacyGarden,null,item.zone==='garden'?garden:undefined);
    return point?{place:'floor',zone:item.zone,x:point.x,y:point.y,owner:actors.includes(item.owner)?item.owner:null}:null;
  }

  function positionOf(item,legacyGarden,garden) {
    if(item.place==='hand'&&actors.includes(item.owner)) return {place:'hand',owner:item.owner};
    if(item.place==='chest'||item.place==='garden-cache'||(item.place==='tub'&&item.kind==='laundry')) return {place:item.place};
    if(item.place==='floor') return floorPosition(item,legacyGarden,garden)??{place:'chest'};
    return {place:'chest'};
  }

  function restore(stored,done,garden) {
    const state={entries:[],serial:0,basketOwner:null,basketGround:null,basketStowed:true};
    const raw=stored?.carriedItems;
    const washed=done.has('laundry')&&!done.has('fold');
    state.basketGround=floorPosition(raw?.basketGround,stored?.legacyGarden,garden);
    if(!state.basketGround&&actors.includes(raw?.basketOwner)) {
      state.basketOwner=raw.basketOwner;
      state.basketStowed=raw.basketStowed===true;
    }
    if(Array.isArray(raw?.entries)) {
      const ids=new Set();
      for(const item of raw.entries) {
        if(!['harvest','laundry','goods'].includes(item?.kind)) continue;
        if(item.kind==='laundry'&&(!washed||laundry(state))) continue;
        const serial=typeof item.id==='string'&&/^item-\d{1,14}$/.test(item.id)?Number(item.id.slice(5)):0;
        if(!serial||ids.has(item.id)) continue;
        const crops={};
        if(item.kind==='harvest') for(const id of Object.keys(Farm.catalog)) {
          const count=item.crops?.[id];
          if(Number.isSafeInteger(count)&&count>0) crops[id]=count;
        }
        if(item.kind==='harvest'&&!Object.keys(crops).length) continue;
        if(item.kind==='goods'&&(!Kitchen.portable(item.stockId)||!Number.isSafeInteger(item.count)||item.count<1)) continue;
        const details=item.kind==='goods'?{stockId:item.stockId,count:item.count}:{};
        const position=positionOf(item,stored?.legacyGarden,garden);
        ids.add(item.id);
        state.serial=Math.max(state.serial,serial);
        state.entries.push({id:item.id,kind:item.kind,crops,...details,...position});
      }
      if(Number.isSafeInteger(raw.serial)&&raw.serial<1e14) state.serial=Math.max(state.serial,raw.serial);
    } else if(washed&&actors.includes(stored?.laundry)) add(state,'laundry',{place:'hand',owner:stored.laundry});
    if(washed) putLaundryAtTub(state);
    return state;
  }

  return {restore,held,at,onFloor,laundry,get,label,description,move,remove,putLaundryAtTub,addHarvest,hasHarvest,consumeHarvest,bulky,
    basketNearby,harvest,pack,reconcileLegacy,basketId,basket,visibleBasket,equipBasket,stowBasket,dropPoint,drop,takePhysical,give,
    find,inHands,isHeld,units,store,takeStock,edible,specimen,spendGoods};
})();
