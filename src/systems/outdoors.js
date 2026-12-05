'use strict';

const OutdoorProgress = (() => {
  const supplyIds=['wood','stone','nails'];
  const emptyStock=()=>Object.fromEntries(supplyIds.map(id=>[id,0]));
  const initial=()=>({
    cleared:[],repaired:{fence:false,shed:false,doghouse:false},repairs:{},hammer:false,
    shed:{restocked:false,starterKit:false},supplies:emptyStock(),spent:emptyStock(),visited:[],
  });
  const visits=['refill','supplies','farm-storage','repair-doghouse','farm-market','town-entrance'];
  const count=value=>Number.isSafeInteger(value)?Math.min(9999,Math.max(0,value)):0;

  function restore(raw) {
    const state=initial();
    const cleared=Array.isArray(raw?.cleared)?raw.cleared:[];
    state.cleared=WorldScenes.debris.map(item=>item.id).filter(id=>cleared.includes(id));
    for(const id of Object.keys(state.repaired)) state.repaired[id]=raw?.repaired?.[id]===true;
    state.hammer=raw?.hammer===true;
    state.shed.restocked=raw?.shed?.restocked===true;
    state.shed.starterKit=raw?.shed?.starterKit===true;
    for(const id of supplyIds) {
      state.supplies[id]=count(raw?.supplies?.[id]);
      state.spent[id]=count(raw?.spent?.[id]);
    }
    if(!raw?.spent) {
      // Earlier versions inferred material use from the two completed repair flags.
      state.spent.wood=2*Number(state.repaired.fence)+2*Number(state.repaired.doghouse);
      state.spent.stone=Number(state.repaired.fence)+2*Number(state.repaired.doghouse);
    }
    state.repairs=Repair.restoreJobs(raw?.repairs,state);
    if(Array.isArray(raw?.visited)) state.visited=visits.filter(id=>raw.visited.includes(id)||id==='farm-storage'&&raw.visited.includes('basket-storage')||id==='farm-market'&&raw.visited.includes('merchant-bay'));
    return state;
  }

  function materials(state) {
    const stock={...state.supplies};
    for(const item of WorldScenes.debris) {
      if(item.material&&state.cleared.includes(item.id)) stock[item.material]+=item.count;
    }
    for(const id of supplyIds) stock[id]-=state.spent[id];
    for(const job of Object.values(state.repairs)) {
      for(const [id,quantity] of Object.entries(job.reserved)) stock[id]-=quantity;
    }
    for(const id of supplyIds) stock[id]=Math.max(0,stock[id]);
    return stock;
  }

  function addMaterial(state,id,quantity) {
    if(!Object.hasOwn(state.supplies,id)||!Number.isSafeInteger(quantity)||quantity<1||
      state.supplies[id]+quantity>9999) return false;
    state.supplies[id]+=quantity;
    return true;
  }

  function addHammer(state,quantity) {
    if(state.hammer||quantity!==1) return false;
    state.hammer=true;
    return true;
  }

  function takeStarterKit(state) {
    if(state.shed.starterKit) return false;
    if(!addMaterial(state,'nails',Repair.starterNails)) return false;
    state.shed.starterKit=true;
    state.hammer=true;
    return true;
  }

  function reserveMaterials(state,pantry,required) {
    const stock=materials(state);
    for(const [id,quantity] of Object.entries(required)) {
      pantry[id]=Math.min(pantry[id]??0,stock[id]-quantity);
    }
  }

  function finishMaterials(state,reserved) {
    for(const [id,quantity] of Object.entries(reserved)) state.spent[id]+=quantity;
  }

  function visit(state,id) {
    if(visits.includes(id)&&!state.visited.includes(id)) state.visited.push(id);
  }

  return {initial,restore,materials,addMaterial,addHammer,takeStarterKit,reserveMaterials,finishMaterials,visit};
})();
