'use strict';

const OutdoorProgress = (() => {
  const initial=()=>({cleared:[],repaired:{fence:false,doghouse:false},shed:{restocked:false},visited:[]});
  const weedIds=WorldScenes.debris.filter(item=>item.type==='weeds').map(item=>item.id);
  const visits=['refill','supplies','basket-storage','repair-doghouse','merchant-bay','town-entrance'];
  function restore(raw) {
    const state=initial();
    const cleared=Array.isArray(raw?.cleared)?raw.cleared:[];
    state.cleared=WorldScenes.debris.map(item=>item.id).filter(id=>cleared.includes(id));
    state.repaired.fence=raw?.repaired?.fence===true;
    state.repaired.doghouse=raw?.repaired?.doghouse===true&&unlocked(state,'doghouse');
    state.shed.restocked=raw?.shed?.restocked===true;
    if(Array.isArray(raw?.visited)) state.visited=visits.filter(id=>raw.visited.includes(id));
    return state;
  }
  function materials(state) {
    const stock={wood:0,stone:0};
    for(const item of WorldScenes.debris) {
      if(item.material&&state.cleared.includes(item.id)) stock[item.material]+=item.count;
    }
    for(const [id,cost] of Object.entries(WorldScenes.repairs)) {
      if(state.repaired[id]) {
        stock.wood=Math.max(0,stock.wood-cost.wood);
        stock.stone=Math.max(0,stock.stone-cost.stone);
      }
    }
    return stock;
  }
  function visit(state,id) {
    if(visits.includes(id)&&!state.visited.includes(id)) state.visited.push(id);
  }
  const unlocked=(state,id)=>id!=='doghouse'||(state.repaired.fence&&weedIds.every(weed=>state.cleared.includes(weed)));
  function repair(state,id,energy=CharacterEnergy.maximum) {
    if(state.repaired[id]) return {text:id==='doghouse'?'The doghouse is ready for a little visitor.':'The fence is sturdy again.'};
    if(!unlocked(state,id)) return {text:'Let’s pull both patches of weeds and mend the fence first.',locked:true};
    const stock=materials(state);
    const cost=WorldScenes.repairs[id];
    if(stock.wood<cost.wood||stock.stone<cost.stone) {
      return {text:`I need ${cost.wood} wood and ${cost.stone} stone. We have ${stock.wood} wood and ${stock.stone} stone.`,locked:true};
    }
    if(energy<CharacterEnergy.costs.repair) return {needsEnergy:true};
    state.repaired[id]=true;
    return {text:id==='doghouse'?'The little doghouse is ready.':'The fence is sturdy again.',complete:true};
  }

  return {initial,restore,materials,visit,unlocked,repair};
})();
