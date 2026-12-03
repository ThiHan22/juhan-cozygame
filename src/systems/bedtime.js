'use strict';

const Bedtime = (() => {
  const actors=['juju','thithi'];
  const config={opens:1320,settleSeconds:1.25};
  const initial=()=>({day:null,occupants:[],remaining:config.settleSeconds});

  function status(routine,bathroom,people,minutes) {
    const steps=[];
    const start=(routine.day-1)*GameTime.config.minutesPerDay;
    if(minutes<start+config.opens) steps.push({id:'time',label:'Sleeping together is available from 10:00 PM.'});
    const dinner=routine.meals.dinner;
    for(const {id,name} of people) {
      if(dinner.status!=='completed'||!dinner.attendance.includes(id)) {
        steps.push({id:'dinner',owner:id,label:`${name} needs to eat dinner.`});
      } else if(!brushed(routine,bathroom,id,minutes)) {
        steps.push({id:'brush',owner:id,label:`${name} needs to brush their teeth after dinner.`});
      }
    }
    return {steps,ready:steps.length===0};
  }

  function brushed(routine,bathroom,owner,minutes) {
    const dinner=routine.meals.dinner;
    const care=bathroom.care[owner];
    return dinner.status==='completed'&&dinner.attendance.includes(owner)&&care.brushDay===routine.day&&
      care.brush!==null&&care.brush>(dinner.completedAt??0)&&care.brush<=minutes;
  }

  function restore(raw,day) {
    if(raw?.day!==day) return initial();
    const occupants=actors.filter(id=>raw.occupants?.includes?.(id));
    const remaining=Number.isFinite(raw.remaining)?Math.max(0,Math.min(config.settleSeconds,raw.remaining)):config.settleSeconds;
    return {day,occupants,remaining:occupants.length===2?remaining:config.settleSeconds};
  }
  function begin(state,day,ready) {
    if(state.day!==null||!ready) return false;
    Object.assign(state,initial(),{day});
    return true;
  }
  function occupy(state,id,atBed) {
    if(state.day===null||!atBed||!actors.includes(id)||state.occupants.includes(id)) return false;
    state.occupants.push(id);
    return true;
  }
  function settle(state,day,seconds) {
    if(state.day!==day||!actors.every(id=>state.occupants.includes(id))) return false;
    state.remaining=Math.max(0,state.remaining-seconds);
    return state.remaining===0;
  }
  return {actors,config,initial,restore,status,brushed,begin,occupy,settle};
})();
