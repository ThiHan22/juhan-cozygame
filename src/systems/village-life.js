'use strict';

const VillageLife = (() => {
  const residents=[
    {id:'u-htun',name:'U Htun',sprite:'htun',home:'village-house-a',
      morning:{x:9.5,y:5.64,poses:['hammer','saw']},afternoon:{x:9.5,y:5.64,poses:['saw','hammer']},
      evening:{x:12.25,y:9.24,poses:['idle']},walk:'walk'},
    {id:'daw-mya',name:'Daw Mya',sprite:'mya',home:'village-house-d',
      morning:{x:24.25,y:4.8,poses:['water','idle']},afternoon:{x:17.65,y:16.88,poses:['sit','idle']},
      evening:{x:17.65,y:16.88,poses:['sit']},walk:'walk'},
    {id:'u-aung',name:'U Aung',sprite:'aung',home:'village-house-b',
      morning:{x:17.95,y:15.64,poses:['carry','idle']},afternoon:{x:23.65,y:9.11,poses:['carry','idle']},
      evening:{x:31.95,y:13.83,poses:['sit','idle']},walk:'walk'},
    {id:'ma-thida',name:'Ma Thida',sprite:'thida',home:'village-house-h',
      morning:{x:14.58,y:10.72,poses:['pour','idle']},afternoon:{x:14.58,y:10.72,poses:['pour','tea']},
      evening:{x:14.58,y:10.72,poses:['tea','idle']},walk:'walk'},
  ];
  const wildlife=[
    {id:'veranda-cat',kind:'cat',x:19,y:14.7,radius:2.1},
    {id:'orchard-cat',kind:'cat',x:39,y:6.2,radius:2.1},
    {id:'garden-hen',kind:'hen',x:8.8,y:18.45,radius:1.8},
    {id:'meadow-hen',kind:'hen',x:19.5,y:28.55,radius:1.65},
    {id:'lane-sparrow',kind:'bird',x:11.8,y:11.5,radius:2.6},
    {id:'orchard-sparrow',kind:'bird',x:34.4,y:7.1,radius:2.1},
    {id:'meadow-sparrow',kind:'bird',x:32.7,y:26.2,radius:2.8},
  ];
  const flowers=[[4.8,10],[15,12.3],[21.3,21.1],[32.4,11.2],[39,19],[36.1,25],[9,24.6]];
  const distance=(from,to)=>Math.hypot(to.x-from.x,to.y-from.y);
  const residentClearance=.50;
  const stopSpacing=.8;
  const routeAttempts=3;
  const phaseNames=['morning','afternoon','evening','night'];
  const daySprites={
    cat:{idle:'idle',rest:'sleep',work:'sit',walk:'walk'},
    hen:{idle:'idle',rest:'idle',work:'peck',walk:'walk'},
    bird:{idle:'idle',rest:'idle',work:'hop',walk:'hop'},
    chick:{idle:'',rest:'',work:'',walk:''},
  };
  const sizes={resident:56,cat:26,hen:24,bird:16,chick:13,butterfly:15,firefly:11};

  function nearest(map,point,available=()=>true) {
    const open=(x,y)=>map.canStand(x,y)&&available({x,y});
    if(open(point.x,point.y)) return {x:point.x,y:point.y};
    for(let r=.3;r<=2.1;r+=.3) for(let i=0;i<12;i++) {
      const angle=i*Math.PI/6;
      const x=point.x+Math.cos(angle)*r,y=point.y+Math.sin(angle)*r;
      if(open(x,y)) return {x,y};
    }
    return null;
  }

  function create(map,homes,door,random=Math.random) {
    const roster=residents.map((resident,index)=>{
      const origin=nearest(map,door(homes.find(home=>home.id===resident.home)));
      return {...resident,...origin,origin,kind:'resident',size:sizes.resident,wait:index*.7,path:[],face:1,pose:'idle',retryDelay:.65+index*.17};
    });
    const animals=wildlife.map(animal=>{
      const origin=nearest(map,animal);
      return {...animal,...origin,origin,kind:animal.kind,size:sizes[animal.kind],wait:random()*3,path:[],face:1,pose:'idle'};
    });
    for(const hen of animals.filter(actor=>actor.kind==='hen')) for(let i=0;i<2;i++) {
      const origin=nearest(map,{x:hen.x+.55+i*.28,y:hen.y+.42});
      animals.push({id:`${hen.id}-chick-${i+1}`,...origin,origin,follow:hen,kind:'chick',size:sizes.chick,
        wait:0,path:[],face:1,pose:'idle',offset:i});
    }
    return {map,roster,animals,random,phase:null,time:0};
  }

  function step(actor,seconds,speed,allow) {
    const next=actor.path[0];
    if(!next) return false;
    const length=distance(actor,next);
    const amount=Math.min(length,seconds*speed);
    const arrives=length<=.02||amount===length;
    const point=arrives?next:{x:actor.x+(next.x-actor.x)*amount/length,y:actor.y+(next.y-actor.y)*amount/length};
    if(allow&&!allow(point)) return null;
    if(arrives) {
      Object.assign(actor,next);
      actor.path.shift();
    } else {
      actor.face=(next.x-actor.x)-(next.y-actor.y)<0?-1:1;
      Object.assign(actor,point);
    }
    return true;
  }

  function blocksStep(actor,point,peer) {
    const dx=point.x-actor.x,dy=point.y-actor.y;
    const length=dx*dx+dy*dy;
    if(!length) return false;
    const t=Math.min(1,Math.max(0,((peer.x-actor.x)*dx+(peer.y-actor.y)*dy)/length));
    // Let actors already too close move apart, including after a scene load.
    return t>0&&Math.hypot(actor.x+t*dx-peer.x,actor.y+t*dy-peer.y)<residentClearance;
  }

  function delayRoute(actor,state) {
    actor.path=[];
    actor.pose='idle';
    actor.routeAt=actor.attempts<routeAttempts?state.time+actor.retryDelay:Infinity;
    if(actor.attempts>=routeAttempts) actor.goal=null;
  }

  function updateResident(actor,state,seconds) {
    const mode=actor[state.phase]??actor.origin;
    const peers=state.roster.filter(peer=>peer!==actor);
    if(state.time>=actor.routeAt) {
      actor.attempts++;
      const goal=nearest(state.map,mode,point=>peers.every(peer=>
        distance(peer.goal??peer,point)>=stopSpacing));
      const path=goal&&state.map.findPath(actor,goal,actor.blocker);
      if(!path) {
        delayRoute(actor,state);
        return;
      }
      actor.goal=goal;
      actor.path=path;
      actor.routeAt=Infinity;
      actor.wait=1;
    }
    if(!actor.goal) return;
    const moved=step(actor,seconds,1.48,point=>{
      actor.blocker=peers.find(peer=>blocksStep(actor,point,peer))??null;
      return !actor.blocker&&state.map.clearSegment(actor,point,null);
    });
    if(moved===null) {
      delayRoute(actor,state);
      return;
    }
    if(moved) {
      actor.pose=actor.walk;
      return;
    }
    if(actor.routeAt!==Infinity) return;
    actor.wait-=seconds;
    if(actor.wait<=0) {
      const poses=mode.poses??['idle'];
      actor.pose=poses[Math.floor(state.random()*poses.length)];
      actor.wait=2.5+state.random()*3.75;
    }
  }

  function moveAnimal(actor,state,seconds) {
    const {map,random,phase}=state;
    if(phase==='night') {
      actor.path=[];
      actor.pose=daySprites[actor.kind].rest;
      return;
    }
    if(step(actor,seconds,actor.kind==='bird'?2.25:1.28)) {
      actor.pose=daySprites[actor.kind].walk;
      return;
    }
    actor.wait-=seconds;
    if(actor.wait>0) return;
    if(actor.follow) {
      const next=nearest(map,{x:actor.follow.x+.43+actor.offset*.32,y:actor.follow.y+.44});
      if(next&&distance(actor,next)>.24&&map.clearSegment(actor,next,null)) actor.path=[next];
      actor.wait=.18+random()*.33;
      return;
    }
    actor.wait=1.1+random()*3.6;
    const angle=random()*Math.PI*2,reaching=.6+random()*(actor.radius-.6);
    const target={x:actor.origin.x+Math.cos(angle)*reaching,y:actor.origin.y+Math.sin(angle)*reaching};
    if(random()<.64&&map.canStand(target.x,target.y)&&map.clearSegment(actor,target,null)) actor.path=[target];
    actor.pose=daySprites[actor.kind][random()<.64?'work':'idle'];
    actor.flight=actor.kind==='bird'&&actor.path.length>0&&random()<.38;
  }

  function tick(state,phase,seconds) {
    if(seconds<=0) return;
    const activePhase=phaseNames.includes(phase)?phase:'morning';
    const changed=activePhase!==state.phase;
    state.phase=activePhase;
    state.time+=seconds;
    if(changed) for(const actor of state.roster) {
      Object.assign(actor,{attempts:0,routeAt:state.time,path:[],goal:null,blocker:null});
    }
    for(const actor of state.roster) updateResident(actor,state,seconds);
    for(const actor of state.animals) moveAnimal(actor,state,seconds);
  }

  function visibleActors(state,motion) {
    if(!state) return [];
    const time=state.time;
    const night=state.phase==='night';
    const critters=night?state.animals.filter(actor=>actor.kind==='cat'||actor.kind==='hen'||actor.kind==='chick'):state.animals;
    const living=[...state.roster,...critters].map(actor=>{
      let pose=actor.pose,z=0,squat=1;
      if(motion&&actor.kind==='bird'&&actor.flight&&actor.path.length) {
        pose=Math.floor(time*7)%2?'up':'down';
        z=13+3*Math.sin(time*7);
      } else if(motion&&actor.kind==='cat'&&pose==='walk'&&Math.floor(time*6)%2) pose='step';
      else if(actor.kind==='cat'&&pose==='sit') {pose='idle';squat=.81;}
      else if(motion&&actor.kind==='hen'&&pose==='walk'&&Math.floor(time*6)%2) pose='idle';
      if(motion&&(pose==='hammer'||pose==='saw')) z=.65+.62*Math.sin(time*(pose==='hammer'?16:12));
      const sprite=actor.kind==='chick'?'chick':`${actor.sprite??actor.kind}-${pose}`;
      return {...actor,frame:sprite,z,squat};
    });
    for(const [index,[x,y]] of flowers.entries()) {
      if(night&&index%2===0) continue;
      const kind=night?'firefly':'butterfly';
      const t=(motion?time:0)*(.6+(index%4)*.14)+index*1.31;
      living.push({id:`${kind}-${index+1}`,kind,frame:night?'firefly':`butterfly-${Math.floor(t*12)%2?'open':'shut'}`,
        x:x+Math.cos(t)*.65,y:y+Math.sin(t*.84)*.40,z:13+Math.sin(t*1.7)*5,size:sizes[kind],face:1,
        alpha:night?.53+Math.sin(t*3.5)*.37:1,squat:1});
    }
    return living;
  }

  return {residents,create,tick,visibleActors};
})();
