'use strict';

const Bathroom = (() => {
  const actors=['juju','thithi'];
  const plans={
    toilet:[
      {id:'private',label:'Taking a moment in private',seconds:2.0,next:'flush'},
      {id:'flush',label:'Flush the toilet',next:'hands',sound:'flush'},
      {id:'hands',label:'Wash hands with soap',next:'washing',sound:'water'},
      {id:'washing',label:'Washing hands',seconds:1.25,next:'exit'},
      {id:'exit',label:'Exit bathroom'},
    ],
    bath:[
      {id:'soap',label:'Use soap',next:'water',sound:'soap'},
      {id:'water',label:'Pour water with the scoop',next:'bathing',sound:'water'},
      {id:'bathing',label:'Rinsing in private',seconds:3.3,next:'towel'},
      {id:'towel',label:'Dry with the towel',next:'exit'},
      {id:'exit',label:'Exit bathroom'},
    ],
  };
  const config={eveningAt:1080,soakSeconds:12};
  const bathingSpot={id:'bath-at-basin',label:'Bathe at the basin',kind:'bathroom',visit:'soak',x:14.06,y:12.61,reach:.24};
  const entry={x:13.91,y:10.78,reach:.29};
  const targets={
    toilet:{...entry,id:'use-toilet',label:'Use the toilet',kind:'bathroom',visit:'toilet',symbol:'toilet',bubble:45,prop:'bathroom-toilet'},
    bath:{...entry,id:'take-bath',label:'Take a bath',kind:'bathroom',visit:'bath',symbol:'bath',bubble:46,prop:'bath-bucket'},
    brush:{id:'brush-together',label:'Brush teeth together',kind:'brushing',target:'washstand',symbol:'brush',bubble:80},
    drink:{id:'drink-water',label:'Drink water',kind:'drink',target:'pantry',symbol:'water',bubble:61},
  };
  const brushes=['holder','picked','paste','rinse','return'];
  const stands={
    juju:{id:'brush-place-juju',x:10.81,y:11.68,reach:.29},
    thithi:{id:'brush-place-thithi',x:11.77,y:11.68,reach:.29},
  };
  const current=session=>plans[session.kind].find(stage=>stage.id===session.stage);
  function validTime(value) { return Number.isFinite(value)&&value>=0?value:null; }
  function restore(raw) {
    const state={
      visits:{}, care:{}, brushes:{}, fixtures:{flushes:0,soapUses:0,toothpasteUses:0,bathDraws:0},
      privacy:null,soak:null,
    };
    for(const id of actors) {
      state.visits[id]={};
      const saved=raw?.brushes?.[id];
      const phase=brushes.includes(saved?.phase)?saved.phase:'holder';
      state.brushes[id]={id:`${id}-toothbrush`,phase,
        progress:phase==='rinse'||phase==='return'?1:phase==='paste'?Math.max(0,Math.min(.999,Number(saved.progress)||0)):0};
      state.care[id]={bath:validTime(raw?.care?.[id]?.bath),brush:validTime(raw?.care?.[id]?.brush),
        brushDay:Number.isInteger(raw?.care?.[id]?.brushDay)?raw.care[id].brushDay:null,
        toilet:validTime(raw?.care?.[id]?.toilet),towel:validTime(raw?.care?.[id]?.towel)};
      for(const [kind,plan] of Object.entries(plans)) {
        const saved=raw?.visits?.[id]?.[kind];
        const stage=plan.find(step=>step.id===saved?.stage);
        if(stage) state.visits[id][kind]={kind,stage:stage.id,elapsed:Math.max(0,Math.min(stage.seconds??0,Number(saved?.elapsed)||0))};
      }
    }
    for(const key of Object.keys(state.fixtures)) {
      if(Number.isSafeInteger(raw?.fixtures?.[key])) state.fixtures[key]=Math.max(0,raw.fixtures[key]);
    }
    const soak=raw?.soak;
    if(actors.includes(soak?.owner)&&Number.isFinite(soak.remaining)&&soak.remaining>0) {
      state.soak={owner:soak.owner,remaining:Math.min(config.soakSeconds,soak.remaining)};
    }
    return state;
  }
  function begin(state,owner,kind) {
    if(state.privacy||state.soak||!actors.includes(owner)||!Object.hasOwn(plans,kind)) return false;
    state.visits[owner][kind]??={kind,stage:plans[kind][0].id,elapsed:0};
    state.privacy={owner,kind};
    return true;
  }
  function startSoak(state,owner) {
    if(state.privacy||state.soak||!actors.includes(owner)) return false;
    state.soak={owner,remaining:config.soakSeconds};
    state.fixtures.bathDraws++;
    return true;
  }

  function tickSoak(state,seconds,needs,minutes) {
    const soak=state.soak;
    if(!soak||!Number.isFinite(seconds)||seconds<=0) return false;
    soak.remaining=Math.max(0,soak.remaining-seconds);
    if(soak.remaining>0) return false;
    PersonalNeeds.freshen(needs,'bath');
    state.care[soak.owner].bath=minutes;
    state.care[soak.owner].towel=minutes;
    state.soak=null;
    return true;
  }

  const session=state=>state.privacy&&state.visits[state.privacy.owner][state.privacy.kind];
  function leave(state) { state.privacy=null; }
  function step(state,owner,expected,needs,minutes) {
    if(state.privacy?.owner!==owner) return false;
    const active=session(state);
    const stage=current(active);
    if(stage.id!==expected||stage.seconds) return false;
    if(stage.id==='flush') state.fixtures.flushes++;
    if(['soap','hands'].includes(stage.id)) state.fixtures.soapUses++;
    if(stage.id==='towel') state.care[owner].towel=minutes;
    if(stage.next) {
      active.stage=stage.next;
      active.elapsed=0;
      return true;
    }
    PersonalNeeds.freshen(needs,active.kind);
    state.care[owner][active.kind]=minutes;
    delete state.visits[owner][active.kind];
    leave(state);
    return true;
  }
  function advance(state,seconds) {
    const active=session(state);
    if(!active) return false;
    const stage=current(active);
    if(!stage.seconds) return false;
    active.elapsed=Math.min(stage.seconds,active.elapsed+Math.max(0,seconds));
    if(active.elapsed<stage.seconds) return false;
    active.stage=stage.next;
    active.elapsed=0;
    return true;
  }
  function brush(state,owner,action,needs,minutes,amount=0,day=null) {
    const item=state.brushes[owner];
    if(!item) return false;
    if(action==='pick'&&item.phase==='holder') item.phase='picked';
    else if(action==='paste'&&item.phase==='picked') {
      item.phase='paste';
      state.fixtures.toothpasteUses++;
    } else if(action==='stroke'&&item.phase==='paste'&&Number.isFinite(amount)&&amount>0) {
      item.progress=Math.min(1,item.progress+Math.min(.18,amount));
      if(item.progress>=1) item.phase='rinse';
    } else if(action==='rinse'&&item.phase==='rinse') item.phase='return';
    else if(action==='return'&&item.phase==='return') {
      item.phase='holder';
      item.progress=0;
      state.care[owner].brush=minutes;
      state.care[owner].brushDay=day;
      PersonalNeeds.freshen(needs,'brush');
    } else return false;
    return true;
  }

  function caredThisEvening(state,owner,kind,day,minutes) {
    const start=(day-1)*GameTime.config.minutesPerDay+config.eveningAt;
    const completed=state.care[owner][kind];
    return completed!==null&&completed>=start&&completed<=minutes;
  }

  return {actors,config,targets,entry,stands,bathingSpot,restore,begin,startSoak,tickSoak,session,current,leave,step,advance,brush,caredThisEvening};
})();
