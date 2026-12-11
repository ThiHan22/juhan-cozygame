'use strict';

const Fishing = (() => {
  const species={
    tilapia:{name:'Tilapia',myanmar:'တီလားပီးယား',min:20,max:80,medium:40,large:65,price:45,color:'#93ae9e'},
    catfish:{name:'Catfish',myanmar:'ငါးခူ',min:30,max:150,medium:60,large:110,price:55,color:'#889cb0'},
    snakehead:{name:'Snakehead',myanmar:'ငါးရံ့',min:50,max:250,medium:105,large:185,price:65,color:'#a5a878'},
    rohu:{name:'Rohu',myanmar:'ငါးမြစ်ချင်း',min:80,max:300,medium:150,large:235,price:75,color:'#b4a393'},
  };
  // Earlier saves stored counts. Assign those fish a fixed weight and keep their original value.
  const legacy={
    common:{name:'Common fish',min:50,max:50,price:40,color:'#9ab0a1'},
    large:{name:'Large fish',min:100,max:100,price:35,color:'#729597'},
    golden:{name:'Golden fish',min:100,max:100,price:60,color:'#e8ad55'},
  };
  const fish={...species,...legacy};
  const sizeClicks={Small:3,Medium:5,Large:7};
  const duration={min:2,max:5};
  const legacyBiteChance=[.40,.70,1];
  const places=['hands','pantry','floor','cooking','sold','consumed','juju','thithi','pending'];
  const initial=()=>({rod:false,items:[],serial:0,totalCaught:0,xp:0,misses:0,attempt:null});
  const total=state=>state.totalCaught;
  const find=(state,id)=>state.items.find(item=>item.id===id);
  const at=(state,place)=>state.items.filter(item=>item.place===place);
  const held=(state,owner)=>at(state,'hands').find(item=>item.owner===owner);
  const pending=(state,owner)=>at(state,'pending').find(item=>item.owner===owner);
  const describe=item=>`${item.name} · ${(item.weight/100).toFixed(2)} kg`;
  const color=item=>fish[item.species].color;

  function details(id,weight) {
    const entry=fish[id];
    const size=weight>=entry.large||id==='large'?'Large':weight>=entry.medium?'Medium':'Small';
    return {species:id,name:entry.name,weight,size,value:Math.max(1,Math.round(weight*entry.price/100))};
  }

  function add(state,specimen,place,owner=null,day=null,minutes=null) {
    const item={id:`fish-${++state.serial}`,...specimen,place,owner,day,minutes};
    state.items.push(item);
    return item;
  }

  function move(state,id,from,to,owner=null,point=null) {
    const item=find(state,id);
    if(!item||item.place!==from||!places.includes(to)||from===to&&!(to==='hands'&&item.owner!==owner)) return false;
    if(to==='hands'&&(!['juju','thithi'].includes(owner)||held(state,owner))) return false;
    if(to==='floor'&&(!Object.hasOwn(WorldScenes.maps,point?.zone)||!WorldScenes.maps[point.zone].canStand(point.x,point.y))) return false;
    delete item.zone;
    delete item.x;
    delete item.y;
    item.place=to;
    item.owner=owner;
    if(to==='floor') Object.assign(item,{zone:point.zone,x:point.x,y:point.y});
    return true;
  }

  function start(state,owner,random=Math.random,chance=.60,zone='garden') {
    if(!ContextActions.allowed(owner,'fish')||!state.rod||state.attempt||held(state,owner)||pending(state,owner)) return false;
    const wait=duration.min+random()*(duration.max-duration.min);
    state.attempt={owner,phase:'waiting',wait,remaining:wait,progress:0,chance};
    if(zone==='road') state.attempt.zone=zone;
    return true;
  }

  function tick(state,seconds,random=Math.random) {
    const cast=state.attempt;
    if(!cast||cast.suspended||cast.phase!=='waiting') return null;
    cast.remaining=Math.max(0,cast.remaining-seconds);
    if(cast.remaining>0) return null;
    const chance=cast.chance??legacyBiteChance[Math.min(state.misses,legacyBiteChance.length-1)];
    if(!cast.hooked&&chance<1&&random()>=chance) {
      state.misses=Math.min(legacyBiteChance.length-1,state.misses+1);
      state.attempt=null;
      return 'empty';
    }
    if(!cast.hooked) {
      const entries=Object.keys(species);
      const id=entries[Math.min(entries.length-1,Math.floor(random()*entries.length))];
      const {min,max}=species[id];
      cast.hooked=details(id,Math.min(max,min+Math.floor(random()*(max-min+1))));
    }
    if(cast.chance===undefined) state.misses=legacyBiteChance.length-1;
    cast.phase='bite';
    return 'bite';
  }

  function suspend(state) {
    if(state.attempt) state.attempt.suspended=true;
  }

  const effort=cast=>sizeClicks[cast.hooked.size];
  function reel(state,owner,day,minutes,destination='hands') {
    const cast=state.attempt;
    if(!['hands','pending',owner].includes(destination)||!ContextActions.allowed(owner,'fish')||cast?.owner!==owner||cast.suspended||cast.phase!=='bite'||held(state,owner)) return null;
    cast.progress++;
    if(cast.progress<effort(cast)) return {progress:cast.progress};
    const item=add(state,cast.hooked,destination,['hands','pending'].includes(destination)?owner:null,day,minutes);
    state.attempt=null;
    state.totalCaught++;
    state.xp+=effort(cast);
    state.misses=0;
    return {item};
  }

  function addLegacy(state,id,place,count) {
    if(!Object.hasOwn(legacy,id)) return false;
    for(let i=0;i<count;i++) add(state,details(id,legacy[id].min),place);
    return true;
  }

  function validateSpecimen(raw) {
    const entry=fish[raw?.species];
    if(!entry||!Number.isSafeInteger(raw.weight)||raw.weight<entry.min||raw.weight>entry.max) return null;
    return details(raw.species,raw.weight);
  }

  function restore(raw,garden,legacyOwner='juju') {
    const state=initial();
    state.rod=raw?.rod===true;
    const integer=value=>Number.isSafeInteger(value)&&value>=0?value:0;
    if(Array.isArray(raw?.items)) {
      const ids=new Set();
      for(const item of raw.items) {
        const specimen=validateSpecimen(item);
        if(!specimen||!/^fish-[1-9]\d{0,13}$/.test(item.id)||ids.has(item.id)||!places.includes(item.place)&&!['basket','fridge'].includes(item.place)) continue;
        const validHand=['juju','thithi'].includes(item.owner)&&!held(state,item.owner);
        const point=item.place==='floor'&&Object.hasOwn(WorldScenes.maps,item.zone)?WorldScenes.restorePoint(item.zone,item,false,null,item.zone==='garden'?garden:undefined):null;
        let place=item.place;
        if(place==='basket') place=legacyOwner;
        else if(place==='fridge'||place==='floor'&&!point) place='pantry';
        else if(place==='hands'&&!validHand) place=['juju','thithi'].includes(item.owner)?item.owner:legacyOwner;
        else if(place==='pending'&&(!['juju','thithi'].includes(item.owner)||pending(state,item.owner))) place='pantry';
        ids.add(item.id);
        state.serial=Math.max(state.serial,Number(item.id.slice(5)));
        state.items.push({id:item.id,...specimen,place,owner:['hands','floor','pending'].includes(place)?item.owner:null,
          ...(point?{zone:item.zone,x:point.x,y:point.y}:{}),
          day:integer(item.day)||null,minutes:Number.isFinite(item.minutes)?Math.max(0,item.minutes):null});
      }
      state.serial=Math.max(state.serial,Math.min(1e14-1,integer(raw.serial)));
    } else for(const id of Object.keys(legacy)) addLegacy(state,id,legacyOwner,Math.min(9999,integer(raw?.inventory?.[id])));
    state.totalCaught=Math.max(integer(raw?.totalCaught),state.items.filter(item=>item.day!==null).length,Array.isArray(raw?.items)?0:state.items.length);
    state.xp=integer(raw?.xp);
    state.misses=Math.min(legacyBiteChance.length-1,integer(raw?.misses));
    const cast=raw?.attempt;
    if(!state.rod||cast?.owner!=='thithi'||!['waiting','bite'].includes(cast.phase)) return state;
    const hooked=validateSpecimen(cast.hooked)??(Object.hasOwn(legacy,cast.result)?details(cast.result,legacy[cast.result].min):null);
    const wait=Number.isFinite(cast.wait)?Math.min(duration.max,Math.max(duration.min,cast.wait)):duration.max;
    const bite=cast.phase==='bite'&&!!hooked;
    state.attempt={owner:cast.owner,phase:bite?'bite':'waiting',wait,
      remaining:bite?0:Math.min(Number.isFinite(cast.remaining)?Math.max(0,cast.remaining):wait,wait),
      progress:0,suspended:cast.suspended===true};
    if(cast.zone==='road') state.attempt.zone=cast.zone;
    if(Number.isFinite(cast.chance)&&cast.chance>=0&&cast.chance<1) state.attempt.chance=cast.chance;
    if(hooked) state.attempt.hooked=hooked;
    if(bite) {
      state.misses=legacyBiteChance.length-1;
      state.attempt.progress=Math.min(effort(state.attempt)-1,integer(cast.progress));
    }
    return state;
  }

  return {fish,species,legacy,duration,initial,start,tick,reel,suspend,restore,total,addLegacy,at,held,pending,find,move,describe,color,effort};
})();
