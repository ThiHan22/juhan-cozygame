'use strict';

const DailyRoutine = (() => {
  const config={
    skipLaundry:2,skipDishes:2,
    schedule:[
      ['wake',360,'Wake and change clothes'],['breakfast',420,'Optional breakfast'],['morning',480,'Free activities'],
      ['prepLunch',540,'Start preparing lunch'],['lunch',660,'Lunch together'],['afternoon',720,'Free afternoon'],
      ['laundry',1080,'Laundry reminder'],['prepDinner',1140,'Start preparing dinner'],
      ['dinner',1260,'Dinner together'],['dishes',1320,'Dishes and personal time'],
      ['midnight',1440,'End of day'],
      ...Economy.marketEvents.map(([id,minute,label])=>[id,minute,label]),
    ].sort((a,b)=>a[1]-b[1]),
    meals:{
      breakfast:{prep:420,at:420,energy:10,required:false},lunch:{prep:540,at:660,energy:20,required:true},
      dinner:{prep:1140,at:1260,energy:20,required:true},
    },
  };
  const mealIds=Object.keys(config.meals);
  const statuses=['upcoming','available','queued','in progress','postponed','required','completed'];
  const events=Object.fromEntries(config.schedule.map(([id,,label])=>[id,label]));

  function initial(day,at=360) {
    const fired=config.schedule.filter(([,minute])=>minute<=at).map(([id])=>id);
    const meals=Object.fromEntries(mealIds.map(id=>{
      const plan=config.meals[id];
      const status=id==='breakfast'&&at>plan.at?'completed':at>=plan.at?(plan.required?'required':'available'):
        at>=plan.prep?'queued':'upcoming';
      return [id,{status,recipe:null,portions:0,attendance:[]}];
    }));
    return {day,fired,meals,dining:null,requestedMeal:null,manualGather:false,merchant:Economy.market(day,(day-1)*1440+at)?.phase==='open',laundrySkips:0,dishSkips:0,postponed:[],notices:[]};
  }

  function restore(raw,time,legacyMarket=false) {
    const day=time.lastOvernight;
    const at=Math.max(0,Math.min(1440,time.minutes-(day-1)*1440));
    const state=initial(day,at);
    if(raw?.day!==day) return state;
    state.fired=config.schedule.filter(([id,minute])=>legacyMarket&&Object.hasOwn(Economy.marketNotices,id)?
      minute<=at:raw.fired?.includes?.(id)).map(([id])=>id);
    if(mealIds.includes(raw.dining?.id)&&['gather','eat'].includes(raw.dining.phase)) {
      state.dining={id:raw.dining.id,phase:raw.dining.phase,
        remaining:Math.max(0,Math.min(4,Number(raw.dining.remaining)||0))};
    }
    state.merchant=Economy.market(day,time.minutes)?.phase==='open';
    state.postponed=['laundry','dishes'].filter(id=>raw.postponed?.includes?.(id));
    state.manualGather=raw.manualGather===true;
    const noticeIds=['laundry','dishes','prepLunch','prepDinner','lunch','dinner','breakfast',
      ...(legacyMarket?[]:Object.keys(Economy.marketNotices))];
    state.notices=Array.isArray(raw.notices)?[...new Set(raw.notices.filter(id=>noticeIds.includes(id)))]:[];
    for(const [kind,limit] of [['laundrySkips',config.skipLaundry],['dishSkips',config.skipDishes]]) {
      state[kind]=Number.isInteger(raw[kind])?Math.max(0,Math.min(limit,raw[kind])):0;
    }
    for(const id of mealIds) {
      const old=raw.meals?.[id];
      if(!statuses.includes(old?.status)) continue;
      state.meals[id]={status:old.status,recipe:typeof old.recipe==='string'?old.recipe:null,
        portions:Number.isInteger(old.portions)?Math.max(0,Math.min(2,old.portions)):0,
        attendance:['juju','thithi'].filter(who=>old.attendance?.includes?.(who))};
    }
    if(state.dining&&(state.meals[state.dining.id].portions<2||state.meals[state.dining.id].status==='completed')) state.dining=null;
    if(mealIds.includes(raw.requestedMeal)&&state.meals[raw.requestedMeal].status!=='completed') state.requestedMeal=raw.requestedMeal;
    return state;
  }

  function readyMeal(state,minutes=Infinity) {
    return mealIds.find(id=>{
      const meal=state.meals[id];
      return meal.portions===2&&meal.status!=='completed'&&
        minutes>=(state.day-1)*GameTime.config.minutesPerDay+config.meals[id].at;
    });
  }

  function requestMeal(state) {
    const id=readyMeal(state)??state.requestedMeal??mealIds.find(key=>state.meals[key].status!=='completed');
    if(!id) return null;
    state.requestedMeal=id;
    const meal=state.meals[id];
    if(!meal.portions&&['upcoming','available','postponed'].includes(meal.status)) meal.status='queued';
    return id;
  }

  function cross(state,minutes) {
    const at=minutes-(state.day-1)*1440;
    const fired=[];
    for(const [id,minute] of config.schedule) {
      if(state.day<Economy.config.firstMarketDay&&Object.hasOwn(Economy.marketNotices,id)) continue;
      if(minute>at||state.fired.includes(id)) continue;
      state.fired.push(id);
      fired.push(id);
      if(id==='merchantOpen') state.merchant=state.day>=Economy.config.firstMarketDay;
      if(id==='merchantClose'||id==='midnight') state.merchant=false;
      if(Object.hasOwn(Economy.marketNotices,id)) state.notices.push(id);
      if(id==='prepLunch'||id==='prepDinner') {
        const meal=state.meals[id==='prepLunch'?'lunch':'dinner'];
        if(meal.status==='upcoming') meal.status='queued';
      } else if(Object.hasOwn(config.meals,id)) {
        const meal=state.meals[id];
        if(meal.status!=='completed') meal.status=config.meals[id].required?'required':'available';
      }
    }
    return fired;
  }

  function bedtime(state,clothes,dishes,minutes) {
    const outfits=Laundry.dirty(clothes);
    const needsLaundry=outfits.length>0&&state.laundrySkips>=config.skipLaundry;
    const needsDishes=dishes.total>0&&state.dishSkips>=config.skipDishes;
    const requirements=mealIds.filter(id=>config.meals[id].required&&state.meals[id].status!=='completed').map(id=>{
      const at=config.meals[id].at;
      const time=minutes-(state.day-1)*GameTime.config.minutesPerDay;
      return `Share ${id}${time<at?` at ${GameTime.format(at)}`:''}.`;
    });
    if(needsLaundry) {
      const hanging=outfits.filter(item=>item.phase==='squeezed').length;
      const washing=outfits.length-hanging;
      if(washing) requirements.push(`Wash and hang ${washing} ${washing===1?'outfit':'outfits'}.`);
      if(hanging) requirements.push(`Hang ${hanging} damp ${hanging===1?'outfit':'outfits'}.`);
    }
    if(needsDishes&&dishes.dirty) requirements.push(`Wash ${Plates.label(dishes.dirty)} (${Plates.describe(dishes)}).`);
    if(needsDishes&&dishes.unstored) requirements.push(`Put away ${Plates.label(dishes.unstored)} (${Plates.describeUnstored(dishes)}).`);
    return {laundry:outfits.length,needsLaundry,needsDishes,requirements};
  }

  function morning(state,unfinishedLaundry,unfinishedDishes) {
    const next=initial(state.day+1);
    next.laundrySkips=unfinishedLaundry?Math.min(config.skipLaundry,state.laundrySkips+1):0;
    next.dishSkips=unfinishedDishes?Math.min(config.skipDishes,state.dishSkips+1):0;
    for(const id of mealIds) {
      const {recipe,portions,status}=state.meals[id];
      if(status!=='completed'&&portions>0&&(recipe==='market'||Object.hasOwn(Kitchen.recipes,recipe))) {
        Object.assign(next.meals[id],{recipe,portions});
      }
    }
    return next;
  }

  return {readyMeal,requestMeal,config,mealIds,events,initial,restore,cross,bedtime,morning};
})();
