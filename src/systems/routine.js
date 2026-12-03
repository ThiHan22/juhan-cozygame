'use strict';

const DailyRoutine = (() => {
  const config={
    skipLaundry:2,skipDishes:2,
    schedule:[
      ['wake',360,'Wake and change clothes'],['morning',480,'Free activities'],
      ['prepLunch',660,'Prepare lunch'],['lunch',720,'Lunch together'],['afternoon',780,'Free afternoon'],
      ['prepDinner',1020,'Prepare dinner'],['dinner',1080,'Dinner together'],['laundry',1140,'Laundry reminder'],['dishes',1320,'Dishes and personal time'],
      ['midnight',1440,'After midnight'],
      ...Economy.marketEvents.map(([id,minute,label])=>[id,minute,label]),
    ].sort((a,b)=>a[1]-b[1]),
    meals:{
      lunch:{prep:660,at:720,energy:20},
      dinner:{prep:1020,at:1080,energy:20},
    },
  };
  const mealIds=Object.keys(config.meals);
  const statuses=['upcoming','available','queued','in progress','postponed','required','served','completed'];
  const mealEvents=['prepLunch','lunch','prepDinner','dinner'];
  const events=Object.fromEntries(config.schedule.map(([id,,label])=>[id,label]));

  function initial(day,at=360) {
    const fired=config.schedule.filter(([,minute])=>minute<=at).map(([id])=>id);
    const meals=Object.fromEntries(mealIds.map(id=>{
      const plan=config.meals[id];
      const status=at>=plan.at?'available':
        at>=plan.prep?'queued':'upcoming';
      return [id,{status,recipe:null,portions:0,attendance:[]}];
    }));
    return {day,fired,meals,dining:null,merchant:Economy.market(day,(day-1)*1440+at)?.phase==='open',laundrySkips:0,dishSkips:0,postponed:[],notices:[]};
  }

  function restore(raw,time,legacyMarket=false,legacyMeals=false) {
    const day=time.lastOvernight;
    const at=Math.max(0,Math.min(1440,time.minutes-(day-1)*1440));
    const state=initial(day,at);
    if(raw?.day!==day) return state;
    state.fired=config.schedule.filter(([id,minute])=>{
      const rescheduled=legacyMarket&&Object.hasOwn(Economy.marketNotices,id)||legacyMeals&&mealEvents.includes(id);
      return rescheduled?minute<=at:raw.fired?.includes?.(id);
    }).map(([id])=>id);
    if(mealIds.includes(raw.dining?.id)&&['gather','eat'].includes(raw.dining.phase)) {
      state.dining={id:raw.dining.id,phase:raw.dining.phase,
        remaining:Math.max(0,Math.min(4,Number(raw.dining.remaining)||0))};
    }
    state.merchant=Economy.market(day,time.minutes)?.phase==='open';
    state.postponed=['laundry','dishes'].filter(id=>raw.postponed?.includes?.(id));
    const noticeIds=['laundry','dishes','prepLunch','prepDinner','lunch','dinner',
      ...(legacyMarket?[]:Object.keys(Economy.marketNotices))];
    state.notices=Array.isArray(raw.notices)?[...new Set(raw.notices.filter(id=>noticeIds.includes(id)))]:[];
    for(const [kind,limit] of [['laundrySkips',config.skipLaundry],['dishSkips',config.skipDishes]]) {
      state[kind]=Number.isInteger(raw[kind])?Math.max(0,Math.min(limit,raw[kind])):0;
    }
    for(const id of mealIds) {
      const old=raw.meals?.[id];
      if(!statuses.includes(old?.status)) continue;
      const status=legacyMeals&&old.status!=='completed'?state.dining?.id===id?'served':state.meals[id].status:old.status;
      state.meals[id]={status,recipe:typeof old.recipe==='string'?old.recipe:null,
        portions:Number.isInteger(old.portions)?Math.max(0,Math.min(2,old.portions)):0,
        attendance:['juju','thithi'].filter(who=>old.attendance?.includes?.(who)),
        completedAt:Number.isFinite(old.completedAt)?Math.min(time.minutes,Math.max(0,old.completedAt)):null};
    }
    if(state.dining&&(state.meals[state.dining.id].portions<2||state.meals[state.dining.id].status==='completed')) state.dining=null;
    return state;
  }

  function mealFor(state,minutes,preferred=null) {
    const available=id=>state.meals[id]&&state.meals[id].status!=='completed'&&!state.meals[id].portions;
    const at=minutes-(state.day-1)*GameTime.config.minutesPerDay;
    if(at>=GameTime.config.minutesPerDay&&available('dinner')) return 'dinner';
    if(available(preferred)) return preferred;
    if(at>=config.meals.dinner.prep&&available('dinner')) return 'dinner';
    return mealIds.find(available)??null;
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
        if(!['completed','served','in progress'].includes(meal.status)) meal.status='available';
      }
    }
    state.merchant=Economy.market(state.day,minutes)?.phase==='open';
    return fired;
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

  return {mealFor,config,mealIds,events,initial,restore,cross,morning};
})();
