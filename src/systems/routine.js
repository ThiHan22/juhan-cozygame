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
      breakfast:{prep:360,at:360,energy:20},
      lunch:{prep:660,at:720,energy:20},
      dinner:{prep:1020,at:1080,energy:20},
    },
  };
  const mealIds=['lunch','dinner'];
  const worldSchedule=[
    ['breakfast',360,'Optional breakfast'],['lunch',720,'Optional lunch'],
    ['dinner',1020,'Optional dinner'],['laundry',1020,'Laundry reminder'],
    ['dishes',1260,'Dishes reminder'],
  ];
  const statuses=['upcoming','available','queued','in progress','postponed','required','served','completed'];
  const mealEvents=['prepLunch','lunch','prepDinner','dinner'];
  const events=Object.fromEntries([...config.schedule,...worldSchedule].map(([id,,label])=>[id,label]));

  function initial(day,at=360,phase=null) {
    const world=!!GameTime.phaseOf(phase);
    const fired=(world?worldSchedule:config.schedule).filter(([,minute])=>minute<=at).map(([id])=>id);
    const meals=Object.fromEntries((world?['breakfast',...mealIds]:mealIds).map(id=>{
      const plan=config.meals[id];
      const status=at>=plan.at?'available':
        at>=plan.prep?'queued':'upcoming';
      return [id,{status,recipe:null,portions:0,attendance:[]}];
    }));
    return {day,world,fired,meals,dining:null,merchant:Economy.market(day,(day-1)*1440+at,phase)?.phase==='open',laundrySkips:0,dishSkips:0,postponed:[],notices:[]};
  }

  function restore(raw,time,legacyMarket=false,legacyMeals=false) {
    const day=time.lastOvernight;
    const at=Math.max(0,Math.min(1440,time.minutes-(day-1)*1440));
    const state=initial(day,at,time.phase);
    if(raw?.day!==day) return state;
    if(!state.world) state.fired=config.schedule.filter(([id,minute])=>{
      const rescheduled=legacyMarket&&Object.hasOwn(Economy.marketNotices,id)||legacyMeals&&mealEvents.includes(id);
      return rescheduled?minute<=at:raw.fired?.includes?.(id);
    }).map(([id])=>id);
    const validDining=Object.hasOwn(state.meals,raw.dining?.id)&&['served','gather','eat'].includes(raw.dining.phase);
    if(validDining) {
      const phase=state.world&&!raw.world?'served':raw.dining.phase;
      const actors=['juju','thithi'].filter(id=>raw.dining.actors?.includes?.(id));
      state.dining={id:raw.dining.id,phase,...(state.world?{actors:actors.length?actors:['juju','thithi']}:{}),
        remaining:Math.max(0,Math.min(4,Number(raw.dining.remaining)||0))};
    }
    state.merchant=Economy.market(day,time.minutes,time.phase)?.phase==='open';
    state.postponed=['laundry','dishes'].filter(id=>raw.postponed?.includes?.(id));
    const noticeIds=['laundry','dishes','prepLunch','prepDinner','lunch','dinner',
      ...(legacyMarket?[]:Object.keys(Economy.marketNotices))];
    state.notices=Array.isArray(raw.notices)?[...new Set(raw.notices.filter(id=>noticeIds.includes(id)))]:[];
    for(const [kind,limit] of [['laundrySkips',config.skipLaundry],['dishSkips',config.skipDishes]]) {
      state[kind]=Number.isInteger(raw[kind])?Math.max(0,Math.min(limit,raw[kind])):0;
    }
    for(const id of Object.keys(state.meals)) {
      const old=raw.meals?.[id];
      if(!statuses.includes(old?.status)) continue;
      let status=legacyMeals&&old.status!=='completed'?state.dining?.id===id?'served':state.meals[id].status:old.status;
      if(state.world&&!['completed','served','in progress'].includes(status)) status=state.meals[id].status;
      state.meals[id]={status,recipe:typeof old.recipe==='string'?old.recipe:null,
        portions:Number.isInteger(old.portions)?Math.max(0,Math.min(2,old.portions)):0,
        attendance:state.world&&!raw.world&&state.dining?.id===id?[]:['juju','thithi'].filter(who=>old.attendance?.includes?.(who)),
        completedAt:Number.isFinite(old.completedAt)?Math.min(time.elapsed??time.minutes,Math.max(0,old.completedAt)):null};
    }
    if(state.dining&&(state.meals[state.dining.id].portions<(state.world?1:2)||state.meals[state.dining.id].status==='completed')) state.dining=null;
    return state;
  }

  function mealFor(state,minutes,preferred=null) {
    const available=id=>state.meals[id]&&state.meals[id].status!=='completed'&&!state.meals[id].portions;
    const at=minutes-(state.day-1)*GameTime.config.minutesPerDay;
    if(at>=GameTime.config.minutesPerDay&&available('dinner')) return 'dinner';
    if(available(preferred)) return preferred;
    if(state.world) {
      const id=at>=1020?'dinner':at>=720?'lunch':'breakfast';
      if(available(id)) return id;
      return Object.keys(state.meals).find(available)??null;
    }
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

  function enterPhase(state,time) {
    const at=GameTime.phaseOf(time.phase).at;
    const wasOpen=state.merchant;
    state.merchant=Economy.market(state.day,time.minutes,time.phase)?.phase==='open';
    if(wasOpen!==state.merchant) state.notices.push(state.merchant?'merchantOpen':'merchantClose');
    for(const [id,minute] of worldSchedule) {
      if(minute>at||state.fired.includes(id)) continue;
      state.fired.push(id);
      const meal=state.meals[id];
      if(meal?.status==='upcoming') meal.status='available';
      if(id==='laundry'||id==='dishes') state.notices.push(id);
    }
  }

  function morning(state,unfinishedLaundry,unfinishedDishes) {
    const next=initial(state.day+1,360,state.world?'morning':null);
    next.laundrySkips=unfinishedLaundry?Math.min(config.skipLaundry,state.laundrySkips+1):0;
    next.dishSkips=unfinishedDishes?Math.min(config.skipDishes,state.dishSkips+1):0;
    for(const id of Object.keys(next.meals)) {
      const {recipe,portions,status}=state.meals[id];
      if(status!=='completed'&&portions>0&&(recipe==='market'||Object.hasOwn(Kitchen.recipes,recipe))) {
        Object.assign(next.meals[id],{recipe,portions});
      }
    }
    return next;
  }

  return {mealFor,config,mealIds,worldSchedule,events,initial,restore,cross,enterPhase,morning};
})();
