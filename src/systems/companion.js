'use strict';

const Companion = (() => {
  const config={dishSeconds:{dirty:.7,soaped:2.1,scrubbed:.9,rinsed:.65},
    relaxSeconds:24,relaxEnergy:.48,relaxHappiness:.7};
  const chores=()=>Housekeeping.work.filter(item=>item.category);
  const initial=()=>({mode:null,queue:[],recipe:null,partial:{},dish:null,reminderDay:0});
  function restore(raw) {
    const state=initial();
    if(!raw) return state;
    if(['clean','dishes','cook'].includes(raw.mode)) state.mode=raw.mode;
    const tasks=Object.fromEntries(chores().map(item=>[item.id,item]));
    if(Array.isArray(raw.queue)) state.queue=[...new Set(raw.queue.filter(id=>Object.hasOwn(tasks,id)))];
    if(Object.hasOwn(Kitchen.recipes,raw.recipe)) state.recipe=raw.recipe;
    for(const [id,remaining] of Object.entries(raw.partial??{})) {
      if(tasks[id]&&Number.isFinite(remaining)&&remaining>0) state.partial[id]=Math.min(tasks[id].ms,remaining);
    }
    if(Number.isInteger(raw.reminderDay)) state.reminderDay=Math.max(0,raw.reminderDay);
    if(/^plate-0[1-4]$/.test(raw.dish?.id)&&Object.hasOwn(config.dishSeconds,raw.dish.stage)&&Number.isFinite(raw.dish.elapsed)) {
      state.dish={id:raw.dish.id,stage:raw.dish.stage,elapsed:Math.max(0,Math.min(config.dishSeconds[raw.dish.stage],raw.dish.elapsed))};
    }
    if(state.mode==='cook'&&!state.recipe) state.mode=null;
    return state;
  }

  function waiting(done,housekeeping) {
    return chores().filter(item=>!Housekeeping.cleaned(item,done,housekeeping)&&
      (item.category!=='trash'||!housekeeping.trash[item.id]));
  }
  function assign(state,mode,done,housekeeping,recipe=null) {
    state.mode=mode;
    state.recipe=recipe;
    state.queue=mode==='clean'?waiting(done,housekeeping).map(item=>item.id):[];
  }
  function stop(state) {
    state.mode=null;
    state.queue=[];
    state.recipe=null;
  }
  function suspend(state,action,now,kitchen) {
    if(!state.mode) return false;
    if(action?.companion&&action.item) state.partial[action.item.id]=Math.max(1,action.end-now);
    if(kitchen.job?.autonomous) kitchen.job.paused=true;
    stop(state);
    return true;
  }
  function remind(state,day) {
    if(state.mode||state.reminderDay>=day) return false;
    state.reminderDay=day;
    return true;
  }

  function wash(state,plates,plate,owner,seconds) {
    if(!Plates.canHandle(owner)||!Plates.at(plates,'sink').includes(plate)||!Object.hasOwn(config.dishSeconds,plate.stage)) return null;
    if(state.dish?.id!==plate.id||state.dish.stage!==plate.stage) state.dish={id:plate.id,stage:plate.stage,elapsed:0};
    const duration=config.dishSeconds[plate.stage];
    state.dish.elapsed=Math.min(duration,state.dish.elapsed+Math.max(0,seconds));
    if(plate.stage==='soaped') {
      const fraction=Math.max(0,seconds)/duration;
      plate.marks=plate.marks.map(mark=>Math.min(1,mark+fraction));
      if(state.dish.elapsed>=duration-1e-8) plate.marks=[1,1,1,1];
    }
    if(state.dish.elapsed<duration-1e-8) return null;
    const next=Plates.stages[Plates.stages.indexOf(plate.stage)+1];
    if(!Plates.wash(plates,plate,next,owner)) return null;
    state.dish=null;
    return next;
  }

  function relax(person,seconds) {
    person.energy=CharacterEnergy.clampFor(person,person.energy+seconds*config.relaxEnergy);
    person.needs.happiness=Math.min(100,person.needs.happiness+seconds*config.relaxHappiness);
  }

  return {config,initial,restore,waiting,assign,stop,suspend,remind,wash,relax};
})();
