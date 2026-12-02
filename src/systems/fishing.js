'use strict';

const Fishing = (() => {
  const fish={
    common:{name:'Common fish',price:20,weight:55,color:'#9ab0a1'},
    large:{name:'Large fish',price:35,weight:15,color:'#729597'},
    golden:{name:'Golden fish',price:60,weight:5,color:'#e8ad55'},
  };
  const weights=[...Object.entries(fish).map(([id,item])=>[id,item.weight]),['none',25]];
  const duration={min:5,max:10,bite:4.5};
  const initial=()=>({rod:false,inventory:{common:0,large:0,golden:0},totalCaught:0,attempt:null});

  function outcome(random) {
    let roll=random()*weights.reduce((sum,[,weight])=>sum+weight,0);
    for(const [id,weight] of weights) {
      if(roll<weight) return id;
      roll-=weight;
    }
    return 'none';
  }
  function start(state,owner,random=Math.random) {
    if(!state.rod||state.attempt) return false;
    const wait=duration.min+random()*(duration.max-duration.min);
    state.attempt={owner,phase:'waiting',wait,remaining:wait,result:outcome(random)};
    return true;
  }
  function tick(state,seconds,manualReady) {
    const cast=state.attempt;
    if(!cast||cast.suspended||(cast.phase==='bite'&&!manualReady)) return null;
    cast.remaining=Math.max(0,cast.remaining-seconds);
    if(cast.remaining>0) return null;
    if(cast.phase==='waiting') {
      cast.phase='bite';
      cast.remaining=duration.bite;
      return 'bite';
    }
    state.attempt=null;
    return 'escaped';
  }
  function reel(state,owner) {
    const cast=state.attempt;
    if(cast?.owner!==owner||cast.suspended||cast.phase!=='bite') return null;
    state.attempt=null;
    if(Object.hasOwn(fish,cast.result)) {
      state.inventory[cast.result]++;
      state.totalCaught++;
    }
    return cast.result;
  }
  function restore(raw) {
    const state=initial();
    state.rod=raw?.rod===true;
    for(const id of Object.keys(fish)) {
      const count=raw?.inventory?.[id];
      if(Number.isSafeInteger(count)&&count>=0) state.inventory[id]=count;
    }
    const inBasket=Object.values(state.inventory).reduce((sum,count)=>sum+count,0);
    state.totalCaught=Number.isSafeInteger(raw?.totalCaught)?Math.max(inBasket,raw.totalCaught):inBasket;
    const cast=raw?.attempt;
    if(state.rod&&['juju','thithi'].includes(cast?.owner)&&weights.some(([id])=>id===cast.result)&&
      ['waiting','bite'].includes(cast.phase)&&Number.isFinite(cast.remaining)&&cast.remaining>0) {
      const wait=Number.isFinite(cast.wait)?Math.min(duration.max,Math.max(duration.min,cast.wait)):duration.max;
      state.attempt={owner:cast.owner,phase:cast.phase,result:cast.result,wait,
        remaining:Math.min(cast.remaining,cast.phase==='bite'?duration.bite:wait),suspended:cast.suspended===true};
    }
    return state;
  }
  const total=state=>state.totalCaught;
  return {fish,weights,duration,initial,outcome,start,tick,reel,restore,total};
})();
