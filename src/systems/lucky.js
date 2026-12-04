'use strict';

const Lucky = (() => {
  const config={
    rescueDay:4,rescueMinute:900,reminderMinute:480,night:1140,morning:360,
    hungerDrain:.043,happinessDrain:.008,feedGain:48,petGain:14,playGain:18,needsFood:65,
    followDistance:1.48,walkSpeed:2.2,runSpeed:3.6,watchRadius:10,watchCooldown:40,exerciseFatigue:.045,playFatigue:.36,napRecovery:.48,
  };
  const spots={
    gate:{x:12.7,y:20.24},porch:{x:8.92,y:15.42},doghouse:{x:10.61,y:16.92},
  };
  const wander=[{x:12.25,y:17.51},{x:8.84,y:17.12},{x:14.07,y:18.6},{x:10.84,y:19.01}];
  const stages=['waiting','queued','rescue','care','leading','welcome','adopted'];
  const activities={
    idle:'Idle',walk:'Walking',run:'Running',follow:'Following',sit:'Sitting',eat:'Eating',
    drink:'Drinking',play:'Playing',sleep:'Sleeping',greet:'Greeting',petted:'Being petted',bark:'Barking',watch:'Watching the bobber',
  };
  const rescue=[
    ['Lucky','Bark! Bark!','A little white terrier runs toward the farm gate. A larger stray is close behind.'],
    ['Juju','Look at him. He’s so little and scared.','They hear the barking from the cottage.'],
    ['Thihan','Don’t worry. You’re safe here.','Thihan steps between the two dogs. The stray backs away and trots down the road.'],
    ['Juju','Come here, little one.','Juju kneels by the gate and waits for the little dog to come closer.'],
    ['Thihan','Maybe we should give him some food and water.','They set out a small rescue portion and a clean bowl of water.'],
  ];
  const welcome=[
    ['Juju','Maybe he was looking for a home, just like us.'],
    ['Thihan','Then let’s give him one. You’re a lucky little guy.'],
    ['Juju','Lucky! That’s perfect. Let’s call him Lucky.'],
    ['Thihan','Welcome to our little family, Lucky.'],
  ];

  const bound=value=>Math.max(0,Math.min(100,value));
  const owner=id=>id==='juju'||id==='thithi';
  const initial=()=>({
    stage:'waiting',rescueMorning:null,line:0,...spots.gate,facing:'left',activity:'sit',hunger:42,happiness:30,
    care:{food:false,water:false,pet:false},bowls:{food:false,water:false},action:null,follow:null,
    homeOrder:false,stay:false,restLoad:0,reminderDay:0,reminderPending:false,watchCooldown:0,
    feedHistory:{servings:0,last:null},
  });
  const visible=state=>['rescue','care','leading','welcome','adopted'].includes(state.stage);
  const home=ready=>ready?spots.doghouse:spots.porch;
  const range=p=>Number.isFinite(p.x)&&Number.isFinite(p.y)&&p.x>=.65&&p.x<=24.55&&p.y>=.75&&p.y<=21.23;
  const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
  const map=()=>WorldScenes.maps.garden;
  const navigable=p=>range(p)&&map().canStand(p.x,p.y);

  function restore(raw,legacyAdopted=false) {
    const state=initial();
    if(!raw) {
      if(legacyAdopted) Object.assign(state,spots.porch,{stage:'adopted',hunger:75,happiness:75});
      return state;
    }
    if(stages.includes(raw.stage)) state.stage=raw.stage;
    if(Number.isSafeInteger(raw.rescueMorning)&&raw.rescueMorning>0) state.rescueMorning=raw.rescueMorning;
    if(legacyAdopted&&state.stage!=='adopted') state.stage='adopted';
    const fallback=['leading','welcome','adopted'].includes(state.stage)?spots.porch:spots.gate;
    Object.assign(state,navigable(raw)?{x:raw.x,y:raw.y}:fallback);
    if(['left','right','front','back'].includes(raw.facing)) state.facing=raw.facing;
    if(Object.hasOwn(activities,raw.activity)) state.activity=raw.activity;
    for(const id of ['hunger','happiness']) if(Number.isFinite(raw[id])) state[id]=bound(raw[id]);
    for(const id of Object.keys(state.care)) state.care[id]=raw.care?.[id]===true;
    for(const id of Object.keys(state.bowls)) state.bowls[id]=raw.bowls?.[id]===true;
    const lines=state.stage==='rescue'?rescue:state.stage==='welcome'?welcome:null;
    if(lines&&Number.isSafeInteger(raw.line)) state.line=Math.max(0,Math.min(lines.length-1,raw.line));
    if(owner(raw.follow)&&state.stage==='adopted') state.follow=raw.follow;
    state.homeOrder=raw.homeOrder===true;
    state.stay=raw.stay===true&&!state.follow&&!state.homeOrder;
    state.watchCooldown=Number.isFinite(raw.watchCooldown)?Math.max(0,Math.min(config.watchCooldown,raw.watchCooldown)):0;
    if(Number.isSafeInteger(raw.feedHistory?.servings)) state.feedHistory.servings=Math.max(0,raw.feedHistory.servings);
    if(typeof raw.feedHistory?.last==='string') state.feedHistory.last=raw.feedHistory.last.slice(0,64);
    if(Number.isFinite(raw.restLoad)) state.restLoad=Math.max(0,Math.min(1,raw.restLoad));
    if(Number.isSafeInteger(raw.reminderDay)) state.reminderDay=Math.max(0,raw.reminderDay);
    state.reminderPending=state.stage==='adopted'&&raw.reminderPending===true;
    const {kind,remaining}=raw.action??{};
    if(['eat','drink','play','petted','greet'].includes(kind)&&Number.isFinite(remaining)&&remaining>0) {
      state.action={kind,remaining:Math.min(5,remaining)};
    }
    return state;
  }

  function scheduleRescue(state,day,balance) {
    if(state.stage!=='waiting'||state.rescueMorning!==null||balance<Economy.config.luckyBalance) return false;
    state.rescueMorning=day+1;
    return true;
  }

  function worldMorning(state,day) {
    if(state.stage==='waiting'&&state.rescueMorning!==null&&state.rescueMorning<=day) {
      state.stage='queued';
      return true;
    }
    if(state.stage!=='adopted'||state.reminderDay===day) return false;
    state.reminderDay=day;
    state.homeOrder=false;
    state.reminderPending=state.hunger<config.needsFood;
    return true;
  }

  function advanceNeeds(state,minutes) {
    if(state.stage!=='adopted') return;
    state.hunger=bound(state.hunger-minutes*config.hungerDrain);
    if(state.hunger<40) state.happiness=bound(state.happiness-minutes*config.happinessDrain);
  }

  function clock(state,day,prior,minutes) {
    const threshold=(config.rescueDay-1)*1440+config.rescueMinute;
    if(state.stage==='waiting'&&minutes>=threshold) {
      state.stage='queued';
      return true;
    }
    if(state.stage!=='adopted') return false;
    const passed=Math.max(0,minutes-prior);
    state.hunger=bound(state.hunger-passed*config.hungerDrain);
    if(state.hunger<40) state.happiness=bound(state.happiness-passed*config.happinessDrain);
    const dawn=(day-1)*1440+config.morning;
    if(prior<dawn&&minutes>=dawn) {
      state.homeOrder=false;
      state.reminderPending=false;
    }
    const reminder=(day-1)*1440+config.reminderMinute;
    if(day<=state.reminderDay||prior>=reminder||minutes<reminder) return false;
    state.reminderDay=day;
    if(state.hunger<config.needsFood) state.reminderPending=true;
    return true;
  }

  function startRescue(state) {
    if(state.stage!=='queued') return false;
    state.stage='rescue';
    state.line=0;
    return true;
  }

  function nextLine(state) {
    if(state.stage==='rescue') {
      if(++state.line===rescue.length) {
        Object.assign(state,spots.gate,{stage:'care',line:0,activity:'sit'});
      }
      return true;
    }
    if(state.stage!=='welcome') return false;
    if(++state.line===welcome.length) {
      state.stage='adopted';
      state.line=0;
      state.hunger=Math.max(state.hunger,80);
      state.happiness=Math.max(state.happiness,72);
      playAction(state,'greet',1.25);
    }
    return true;
  }

  const playAction=(state,kind,remaining=1.45)=>{
    state.action={kind,remaining};
    state.activity=kind;
  };
  const careDone=state=>Object.values(state.care).every(Boolean);
  function interact(state,command,{person,food,water}={}) {
    if(state.stage==='care') {
      const requirement={pet:'pet',feed:'food',water:'water'}[command];
      if(command==='lead'&&careDone(state)) {
        state.action=null;
        state.stage='leading';
        return 'Lucky is following you toward his safe spot.';
      }
      if(!requirement||state.care[requirement]) return '';
      state.care[requirement]=true;
      state.happiness=bound(state.happiness+10);
      playAction(state,{pet:'petted',feed:'eat',water:'drink'}[command]);
      return {pet:'He’s starting to trust us.',feed:'Lucky eats the little rescue portion.',water:'Lucky laps up the fresh water.'}[command];
    }
    if(state.stage!=='adopted') return '';
    if(command==='pet') {
      state.happiness=bound(state.happiness+config.petGain);
      playAction(state,'petted');
      return 'Lucky gives a little tail wag.';
    }
    if(command==='play') {
      state.happiness=bound(state.happiness+config.playGain);
      state.restLoad=Math.min(1,state.restLoad+config.playFatigue);
      playAction(state,'play',2.1);
      return 'Lucky bounces happily.';
    }
    if(command==='follow'&&owner(person)) {
      state.follow=person;
      state.stay=false;
      state.homeOrder=false;
      return 'Lucky will follow you around the farmyard.';
    }
    if(command==='stay') {
      state.follow=null;
      state.homeOrder=false;
      state.stay=true;
      state.activity='sit';
      return 'Lucky sits nearby. He’ll stay here.';
    }
    if(command==='home') {
      state.follow=null;
      state.stay=false;
      state.homeOrder=true;
      return 'Lucky is heading to his resting spot.';
    }
    if(command==='feed'&&!state.bowls.food&&state.action?.kind!=='eat') {
      const serving=food?.();
      if(!serving) return '';
      state.bowls.food=true;
      state.feedHistory.servings++;
      if(typeof serving==='string') state.feedHistory.last=serving.slice(0,64);
      return 'One serving is ready in Lucky’s food bowl.';
    }
    if(command==='water'&&!state.bowls.water&&water?.()) {
      state.bowls.water=true;
      return 'Lucky’s water bowl is full.';
    }
    return '';
  }

  const navigation=()=>({points:[],aim:null,cooldown:0,wander:0,wait:3,watching:false});
  function approachGoal(state,goal,nav,dt,speed) {
    if(distance(state,goal)<.25) return 'arrived';
    nav.cooldown-=dt;
    if(!nav.aim||nav.cooldown<=0&&(!nav.points.length||distance(nav.aim,goal)>.55)) {
      const path=map().findPath(state,goal,null);
      nav.points=path?.every(range)?path:[];
      nav.aim=goal;
      nav.cooldown=.34;
    }
    const point=nav.points[0];
    if(!point) return 'blocked';
    const dx=point.x-state.x,dy=point.y-state.y;
    const len=Math.hypot(dx,dy);
    const ratio=len?Math.min(1,speed*dt/len):1;
    const next={x:state.x+dx*ratio,y:state.y+dy*ratio};
    if(!range(next)||!map().clearSegment(state,next,null)) {
      nav.points=[];
      nav.aim=null;
      return 'blocked';
    }
    Object.assign(state,next);
    if(len>.01) state.facing=dx-dy<0?'left':'right';
    if(ratio===1) nav.points.shift();
    return distance(state,goal)<.25||!nav.points.length?'arrived':'moving';
  }

  function followerGoal(state,person) {
    const dx=state.x-person.x,dy=state.y-person.y;
    const len=Math.hypot(dx,dy);
    if(len<=config.followDistance) return null;
    const angle=Math.atan2(dy,dx);
    for(const offset of [0,.75,-.75,1.5,-1.5,Math.PI]) {
      const point={x:person.x+Math.cos(angle+offset)*config.followDistance,y:person.y+Math.sin(angle+offset)*config.followDistance};
      if(navigable(point)) return point;
    }
    return null;
  }

  function tick(state,nav,{dt,seconds,minute,ready,people,held,fishing=null}) {
    if(!visible(state)) return false;
    if(state.action) {
      state.activity=state.action.kind;
      state.action.remaining-=seconds;
      if(state.action.remaining>0) return false;
      state.action=null;
      state.activity='sit';
      return true;
    }
    if(['rescue','care','welcome'].includes(state.stage)||held&&state.stage==='adopted') {
      if(state.activity!=='sleep') state.activity='sit';
      nav.aim=null;
      return false;
    }
    const bed=home(ready);
    if(state.stage==='leading') {
      state.activity='follow';
      const result=approachGoal(state,bed,nav,dt,config.runSpeed);
      if(result==='moving') return false;
      if(result==='blocked') {
        // Both authored anchors are safe. Recover if an imported position cannot reach either.
        Object.assign(state,bed);
      }
      state.stage='welcome';
      state.line=0;
      state.activity='sit';
      return true;
    }
    const night=minute>=config.night||minute<config.morning;
    state.watchCooldown=Math.max(0,state.watchCooldown-seconds);
    const leader=people.find(person=>person.id===state.follow&&person.zone==='garden');
    const napping=!leader&&(state.restLoad>=1||state.activity==='sleep'&&state.restLoad>0);
    if(napping||state.homeOrder||state.bowls.food||state.bowls.water) {
      const result=approachGoal(state,bed,nav,dt,config.walkSpeed);
      if(result!=='arrived') {
        state.activity=result==='moving'?'walk':'sit';
        return false;
      }
      if(state.bowls.food) {
        state.bowls.food=false;
        state.hunger=bound(state.hunger+config.feedGain);
        state.happiness=bound(state.happiness+9);
        playAction(state,'eat',2.25);
        return true;
      }
      if(state.bowls.water) {
        state.bowls.water=false;
        state.happiness=bound(state.happiness+4);
        playAction(state,'drink',1.55);
        return true;
      }
      const resting=night||napping;
      const changed=(state.activity==='sleep')!==resting;
      state.activity=resting?'sleep':'sit';
      if(resting) state.restLoad=Math.max(0,state.restLoad-seconds*config.napRecovery);
      return changed;
    }
    if(state.stay) {
      state.activity='sit';
      nav.aim=null;
      return false;
    }
    if(fishing&&(!leader||leader.id===fishing.id)&&distance(state,fishing)<=config.watchRadius&&
      (nav.watching||state.activity==='watch'||state.watchCooldown===0)&&(!night||distance(state,fishing)<3)) {
      const goal=followerGoal(state,fishing);
      const before=state.activity;
      nav.watching=true;
      const moved=goal&&approachGoal(state,goal,nav,dt,config.runSpeed)==='moving';
      state.activity=moved?'walk':'watch';
      if(!moved) state.facing=fishing.x-state.x-(fishing.y-state.y)<0?'left':'right';
      return before!=='watch'&&state.activity==='watch';
    }
    if(nav.watching) {
      nav.watching=false;
      state.watchCooldown=config.watchCooldown;
    }
    if(night) {
      const result=approachGoal(state,bed,nav,dt,config.walkSpeed);
      const next=result==='arrived'?'sleep':result==='moving'?'walk':'sit';
      const changed=state.activity!==next;
      state.activity=next;
      return changed&&next==='sleep';
    }
    if(leader) {
      const goal=followerGoal(state,leader);
      const hurry=distance(state,leader)>3.4;
      const moved=goal&&approachGoal(state,goal,nav,dt,hurry?config.runSpeed:config.walkSpeed)==='moving';
      if(!moved&&goal) nav.aim=null;
      if(moved&&hurry) state.restLoad=Math.min(1,state.restLoad+dt*config.exerciseFatigue);
      state.activity=moved?(hurry?'run':'follow'):'sit';
      return false;
    }
    if(state.activity==='sleep') state.activity='sit';
    if(nav.wait>0) {
      nav.wait-=dt;
      state.activity=nav.wait>1.6?'sit':'idle';
      return false;
    }
    const nearby=nav.wander%3===2&&people.find(person=>person.zone==='garden'&&distance(state,person)<5);
    const greeting=nearby&&followerGoal(state,nearby);
    const moved=approachGoal(state,greeting||wander[nav.wander],nav,dt,config.walkSpeed);
    if(moved==='moving') state.restLoad=Math.min(1,state.restLoad+dt*config.exerciseFatigue);
    state.activity=moved==='moving'?'walk':'sit';
    if(moved!=='moving') {
      nav.wander=(nav.wander+1)%wander.length;
      nav.wait=5;
      if(moved==='arrived'&&nearby) playAction(state,'greet',1.1);
      else if(moved==='arrived'&&nav.wander===1) playAction(state,'play',1.6);
      return moved==='arrived';
    }
    return false;
  }

  return {config,spots,activities,rescue,welcome,initial,restore,visible,home,clock,scheduleRescue,worldMorning,advanceNeeds,startRescue,nextLine,careDone,interact,navigation,tick};
})();
