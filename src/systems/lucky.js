'use strict';

const Lucky = (() => {
  const config={
    night:1260,morning:360,
    hungerDrain:.02,feedGain:48,hearts:5,pointsPerHeart:20,joyfulHearts:3,
    followDistance:1.48,walkSpeed:2.2,runSpeed:3.6,watchRadius:10,watchCooldown:40,exerciseFatigue:.045,playFatigue:.36,napRecovery:.48,
  };
  const careActions={
    pet:{pose:'petted',seconds:3,cooldown:45,friendship:5,happiness:14},
    feed:{pose:'eat',seconds:5,cooldown:90,friendship:8,happiness:9},
    play:{pose:'play',seconds:10,cooldown:60,friendship:12,happiness:18},
  };
  const spots={
    gate:{x:12.7,y:20.24},porch:{x:8.92,y:15.42},doghouse:{x:9.5272,y:21.04},livingRoom:{x:4.83,y:10.84},
  };
  const wander=[{x:12.25,y:17.51},{x:8.84,y:17.12},{x:14.07,y:18.6},{x:10.84,y:19.01}];
  const stages=['waiting','queued','rescue','care','leading','welcome','adopted'];
  const mood=state=>{
    if(state.stage!=='adopted') return 'Wary';
    if(state.activity==='sleep') return 'Sleepy';
    if(state.activity==='play') return 'Playful';
    if(state.happiness>=70) return 'Happy';
    return 'Content';
  };
  const activities={
    idle:'Idle',walk:'Walking',run:'Running',follow:'Following',sit:'Sitting',eat:'Eating',
    drink:'Drinking',play:'Playing',sleep:'Sleeping',greet:'Greeting',petted:'Being petted',bark:'Barking',watch:'Watching the bobber',
  };
  const rescue=[
    ['Juju',"Thihan! There's a little puppy outside!",'Barking outside wakes the quiet farmyard.'],
    ['Lucky','Bark! Bark!','A frightened white terrier runs toward the farm. A larger dog follows.'],
    ['Thihan',"Don't worry, little guy. You're safe now.",'Thihan steps between them. The larger dog turns and trots away.'],
    ['Juju','Come here, little one.','Juju kneels beside the puppy and waits for him to come closer.'],
    ['Juju','Here’s a little food and some fresh water.','The puppy eats and drinks beside them.'],
    ['Juju',"Can we keep him?"],
    ['Thihan',"Of course. He's part of our family now."],
    ['Juju',"Let's call him Lucky!"],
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
    stage:'waiting',balanceDay:null,rescueMorning:null,rescueCompleted:false,line:0,...spots.gate,facing:'left',activity:'sit',hunger:42,happiness:30,
    care:{food:false,water:false,pet:false},bowls:{food:false,water:false},action:null,follow:null,
    homeOrder:false,stay:false,indoor:false,indoorRest:0,restLoad:0,watchCooldown:0,friendship:0,cooldowns:{},
    feedHistory:{servings:0,last:null},
  });
  const visible=state=>['rescue','care','leading','welcome','adopted'].includes(state.stage);
  const home=ready=>ready?spots.doghouse:spots.porch;
  const insideDoghouse=(state,ready)=>ready&&state.activity==='sleep'&&distance(state,spots.doghouse)<.3;
  const friendshipMax=()=>config.hearts*config.pointsPerHeart;
  const friendshipLevel=state=>Math.min(config.hearts,Math.floor((state.friendship??0)/config.pointsPerHeart));
  const range=p=>Number.isFinite(p.x)&&Number.isFinite(p.y)&&p.x>=.65&&p.x<=map().width-.65&&p.y>=.75&&p.y<=map().depth-.75;
  const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
  const map=()=>WorldScenes.maps.garden;
  const navigable=p=>range(p)&&map().canStand(p.x,p.y);

  function restore(raw,legacyAdopted=false,version=25) {
    const state=initial();
    if(!raw) {
      if(legacyAdopted) Object.assign(state,spots.porch,{stage:'adopted',rescueCompleted:true,hunger:75,happiness:75});
      return state;
    }
    if(stages.includes(raw.stage)) state.stage=raw.stage;
    if(Number.isSafeInteger(raw.rescueMorning)&&raw.rescueMorning>0) state.rescueMorning=raw.rescueMorning;
    if(legacyAdopted||raw.rescueCompleted===true) state.stage='adopted';
    state.rescueCompleted=state.stage==='adopted';
    if(Number.isSafeInteger(raw.balanceDay)&&raw.balanceDay>=0) state.balanceDay=raw.balanceDay;
    else if(state.rescueMorning!==null) state.balanceDay=state.rescueMorning-1;
    if(state.rescueMorning===null&&state.balanceDay!==null) state.rescueMorning=state.balanceDay+1;
    if(Number.isFinite(raw.friendship)) state.friendship=Math.max(0,Math.min(friendshipMax(),raw.friendship));
    for(const [command,spec] of Object.entries(careActions)) {
      const remaining=raw.cooldowns?.[command];
      if(Number.isFinite(remaining)&&remaining>0) state.cooldowns[command]=Math.min(remaining,spec.cooldown);
    }
    const fallback=['leading','welcome','adopted'].includes(state.stage)?spots.porch:spots.gate;
    Object.assign(state,navigable(raw)?{x:raw.x,y:raw.y}:fallback);
    if(['left','right','front','back','se','sw','ne','nw'].includes(raw.facing)) state.facing=raw.facing;
    if(Object.hasOwn(activities,raw.activity)) state.activity=raw.activity;
    for(const id of ['hunger','happiness']) if(Number.isFinite(raw[id])) state[id]=bound(raw[id]);
    for(const id of Object.keys(state.care)) state.care[id]=raw.care?.[id]===true;
    for(const id of Object.keys(state.bowls)) state.bowls[id]=raw.bowls?.[id]===true;
    const lines=state.stage==='rescue'?rescue:state.stage==='welcome'?welcome:null;
    if(lines&&Number.isSafeInteger(raw.line)) {
      const step=state.stage==='rescue'&&version<25?([1,1,2,3,4][raw.line]??0):raw.line;
      state.line=Math.max(0,Math.min(lines.length-1,step));
    }
    if(owner(raw.follow)&&state.stage==='adopted') state.follow=raw.follow;
    state.indoor=state.stage==='adopted'&&raw.indoor===true;
    state.indoorRest=state.indoor&&Number.isFinite(raw.indoorRest)?Math.min(20,Math.max(0,raw.indoorRest)):0;
    state.homeOrder=!state.indoor&&raw.homeOrder===true;
    if(state.indoor) state.follow=null;
    state.stay=raw.stay===true&&!state.follow&&!state.homeOrder;
    state.watchCooldown=Number.isFinite(raw.watchCooldown)?Math.max(0,Math.min(config.watchCooldown,raw.watchCooldown)):0;
    if(Number.isSafeInteger(raw.feedHistory?.servings)) state.feedHistory.servings=Math.max(0,raw.feedHistory.servings);
    if(typeof raw.feedHistory?.last==='string') state.feedHistory.last=raw.feedHistory.last.slice(0,64);
    if(Number.isFinite(raw.restLoad)) state.restLoad=Math.max(0,Math.min(1,raw.restLoad));
    const {kind,remaining,command,actor,duration}=raw.action??{};
    if(Number.isFinite(remaining)&&remaining>0) {
      const spec=Object.hasOwn(careActions,command)?careActions[command]:null;
      if(spec&&state.stage==='adopted'&&kind===spec.pose) {
        const total=Number.isFinite(duration)&&duration>0?Math.min(120,duration):spec.seconds;
        state.action={kind,remaining:Math.min(total,remaining),duration:total,command,actor:owner(actor)?actor:null};
      } else if(['eat','drink','play','petted','greet'].includes(kind)) {
        state.action={kind,remaining:Math.min(5,remaining)};
      }
    }
    return state;
  }

  function scheduleRescue(state,day,balance) {
    if(state.stage!=='waiting'||state.balanceDay!==null||state.rescueMorning!==null||balance<Economy.config.luckyBalance) return false;
    state.balanceDay=day;
    state.rescueMorning=day+1;
    return true;
  }

  function worldMorning(state,day) {
    if(state.stage==='waiting'&&state.rescueMorning!==null&&state.rescueMorning<=day) {
      state.stage='queued';
      return true;
    }
    if(!state.homeOrder) return false;
    state.homeOrder=false;
    return true;
  }

  function advanceNeeds(state,minutes) {
    if(state.stage==='adopted') state.hunger=bound(state.hunger-minutes*config.hungerDrain);
  }

  function startRescue(state) {
    if(state.stage!=='queued') return false;
    state.stage='rescue';
    state.line=0;
    return true;
  }

  function adopt(state,ready) {
    if(!['rescue','care','leading','welcome'].includes(state.stage)) return false;
    const bed=home(ready);
    Object.assign(state,bed,{stage:'adopted',rescueCompleted:true,line:0,hunger:Math.max(state.hunger,80),
      happiness:Math.max(state.happiness,72),care:{food:true,water:true,pet:true}});
    playAction(state,'greet',1.25);
    return true;
  }

  function nextLine(state,ready=false) {
    const lines=state.stage==='rescue'?rescue:state.stage==='welcome'?welcome:null;
    if(!lines) return false;
    if(state.line+1>=lines.length) return adopt(state,ready);
    state.line++;
    return true;
  }

  const playAction=(state,kind,remaining=1.45)=>{
    state.action={kind,remaining};
    state.activity=kind;
  };
  const careProblem=(state,command)=>{
    if(state.action?.command) return 'Lucky is already enjoying an activity.';
    if(state.cooldowns[command]>0) return `Try again in ${Math.ceil(state.cooldowns[command])}s.`;
    if(command==='feed'&&(state.bowls.food||state.action?.kind==='eat')) return 'Lucky already has a serving.';
    return '';
  };
  function finishCare(state,command) {
    const spec=careActions[command];
    state.friendship=Math.min(friendshipMax(),state.friendship+spec.friendship);
    state.happiness=bound(state.happiness+spec.happiness);
    state.cooldowns[command]=spec.cooldown;
    if(command==='feed') state.hunger=bound(state.hunger+config.feedGain);
    if(command==='play') state.restLoad=Math.min(1,state.restLoad+config.playFatigue);
  }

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
    if(['inside','outside','indoor-rest'].includes(command)&&!state.action) {
      if(command==='indoor-rest'&&!state.indoor) return '';
      if(command==='indoor-rest') {
        state.indoorRest=20;
        state.activity='sleep';
        return 'Lucky curls up for a nap.';
      }
      state.indoor=command==='inside';
      state.indoorRest=0;
      state.stay=false;
      state.follow=null;
      state.homeOrder=false;
      state.activity='sit';
      if(!state.indoor) Object.assign(state,spots.porch);
      return state.indoor?'Lucky will wait in the living room.':'Lucky heads back to the porch.';
    }
    if(state.indoor&&!['play','pet','stay'].includes(command)) return '';
    if(Object.hasOwn(careActions,command)) {
      if(careProblem(state,command)) return '';
      const spec=careActions[command];
      if(command==='feed') {
        const serving=food?.();
        if(!serving) return '';
        state.feedHistory.servings++;
        if(typeof serving==='string') state.feedHistory.last=serving.slice(0,64);
      }
      state.indoorRest=0;
      state.action={kind:spec.pose,duration:spec.seconds,remaining:spec.seconds,command,actor:owner(person)?person:null};
      state.activity=spec.pose;
      return {pet:'Lucky leans in for a pet.',feed:'Lucky tucks into his serving.',play:'Lucky is ready to play!'}[command];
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
    if(command==='water'&&!state.bowls.water&&water?.()) {
      state.bowls.water=true;
      return 'Lucky’s water bowl is full.';
    }
    return '';
  }

  const navigation=()=>({points:[],aim:null,cooldown:0,wander:0,wait:3,watching:false});
  const facing=(dx,dy)=>dx+dy<0?(dx-dy<0?'nw':'ne'):(dx-dy<0?'sw':'se');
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
    if(len>.01) state.facing=facing(dx,dy);
    if(ratio===1) nav.points.shift();
    if(distance(state,goal)<.25) return 'arrived';
    if(!nav.points.length) nav.aim=null;
    return 'moving';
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
    for(const command of Object.keys(state.cooldowns)) {
      state.cooldowns[command]-=seconds;
      if(state.cooldowns[command]<=0) delete state.cooldowns[command];
    }
    if(state.action) {
      state.activity=state.action.kind;
      state.action.remaining-=seconds;
      if(state.action.remaining>0) return false;
      if(state.action.command) finishCare(state,state.action.command);
      state.action=null;
      state.activity='sit';
      return true;
    }
    if(state.indoor) {
      const night=minute>=config.night||minute<config.morning;
      state.indoorRest=Math.max(0,state.indoorRest-seconds);
      state.activity=night||state.indoorRest>0?'sleep':'sit';
      nav.aim=null;
      nav.points=[];
      return false;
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
      if(!moved) state.facing=facing(fishing.x-state.x,fishing.y-state.y);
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

  return {config,careActions,spots,activities,mood,rescue,welcome,initial,restore,visible,home,insideDoghouse,scheduleRescue,worldMorning,advanceNeeds,startRescue,nextLine,adopt,friendshipMax,friendshipLevel,careProblem,careDone,interact,navigation,tick};
})();
