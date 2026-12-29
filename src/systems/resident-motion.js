'use strict';

const ResidentMotion = (() => {
  const directions=['se','sw','ne','nw'];
  const phases=['morning','afternoon','evening','night'];
  const destinations=['stay','home','work','walk'];
  const stops={morning:'home',afternoon:'work',evening:'walk',night:'home'};
  const width=384,height=512;
  const pngId=/^[a-f0-9]{64}$/;
  const record=value=>!!value&&typeof value==='object'&&!Array.isArray(value);
  const keys=(value,allowed)=>record(value)&&Object.keys(value).every(key=>allowed.includes(key));
  const range=(v,a,b)=>Number.isFinite(v)&&v>=a&&v<=b;
  const pair=(at)=>Array.isArray(at)&&at.length===2&&at.every(v=>range(v,-24000,24000));
  const validAnchor=at=>pair(at)&&at.every(Number.isInteger)&&range(at[0],0,width-1)&&range(at[1],0,height-1);
  const validClip=clip=>Array.isArray(clip)&&clip.length===6&&new Set(clip).size===6&&
    clip.every(id=>typeof id==='string'&&pngId.test(id));
  const six=(values,test)=>Array.isArray(values)&&values.length===6&&values.every(test);
  const validGait=gait=>keys(gait,directions)&&Object.values(gait).every(clip=>
    keys(clip,['scale','soleY','timing'])&&range(clip.scale,.8,1.2)&&
    six(clip.soleY,y=>Number.isInteger(y)&&range(y,0,height-1))&&
    (clip.timing===undefined||six(clip.timing,value=>range(value,.5,1.5))));
  const valid=config=>keys(config,['mode','facing','speed','fps','work','bounds','schedule','anchor','walk','gait','bakedShadow'])&&
    (config.mode===undefined||['static','animated'].includes(config.mode))&&
    (config.facing===undefined||directions.includes(config.facing))&&
    (config.speed===undefined||range(config.speed,.5,3))&&(config.fps===undefined||range(config.fps,4,14))&&
    (config.work===undefined||pair(config.work))&&
    (config.bounds===undefined||Array.isArray(config.bounds)&&config.bounds.length===4&&
      pair(config.bounds.slice(0,2))&&config.bounds.slice(2).every(v=>range(v,1,24000)))&&
    (config.schedule===undefined||keys(config.schedule,phases)&&Object.values(config.schedule).every(v=>destinations.includes(v)))&&
    (config.anchor===undefined||validAnchor(config.anchor))&&
    (config.gait===undefined||validGait(config.gait))&&
    (config.bakedShadow===undefined||typeof config.bakedShadow==='boolean')&&
    (config.walk===undefined||keys(config.walk,directions)&&Object.values(config.walk).every(validClip));

  const complete=config=>valid(config)&&validAnchor(config.anchor)&&directions.every(key=>validClip(config.walk?.[key]));
  function orderedFiles(files,direction) {
    if(!directions.includes(direction)||files.length!==6) return null;
    const suffix=new RegExp('(?:^|[_-])'+direction+'[_-]0?([1-6])\\.png$','i');
    const ordered=files.map(file=>({file,index:Number(suffix.exec(file.name)?.[1])})).sort((a,b)=>a.index-b.index);
    return ordered.every(({index},i)=>index===i+1)?ordered.map(({file})=>file):null;
  }
  const pathFor=id=>'assets/world/npc-frames/'+id+'.png';
  const frameArt=id=>({path:pathFor(id)});
  const transition=.11;
  const transitionProgress=elapsed=>Math.min(1,elapsed/transition);
  function frameAt(config,direction,phase) {
    const timing=config.gait?.[direction]?.timing;
    if(!timing) return Math.floor(phase%6);
    let progress=(phase%6)/6*timing.reduce((sum,value)=>sum+value,0);
    for(let i=0;i<5;i++) {
      if(progress<timing[i]) return i;
      progress-=timing[i];
    }
    return 5;
  }
  function pose(config,direction,frame) {
    const id=config.walk?.[direction]?.[frame];
    if(!id) return null;
    const gait=config.gait?.[direction];
    const anchor=gait?[config.anchor[0],gait.soleY[frame]]:config.anchor;
    return {...frameArt(id),size:[width,height],anchor,scale:gait?.scale??1};
  }
  const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
  function facing(dx,dy,last) {
    const x=dx<0?'nw':'se',y=dy<0?'ne':'sw';
    if(Math.abs(Math.abs(dx)-Math.abs(dy))<=Math.max(Math.abs(dx),Math.abs(dy))*.13&&(last===x||last===y)) return last;
    return Math.abs(dx)>=Math.abs(dy)?x:y;
  }

  function create(entries,map,{bridges=[],portals=[]}={},ready=()=>false) {
    const actors=entries.filter(({npc})=>npc.motion?.mode==='animated'&&complete(npc.motion)).map((entry,index)=>{
      const {npc}=entry,config=npc.motion;
      const start=map.unproject(...npc.at);
      return {entry,config,start,point:{...start},speed:0,phase:0,frame:0,facing:config.facing??'se',status:'idle',
        images:directions.flatMap(key=>config.walk[key]).map(frameArt),path:[],delay:index*.17};
    });
    return {actors,map,bridges,portals,ready,time:0};
  }
  function inside(map,bounds,point) {
    if(!bounds) return true;
    const [x,y,w,h]=bounds,at=map.project(point.x,point.y);
    return at.x>=x&&at.x<=x+w&&at.y>=y&&at.y<=y+h;
  }
  function safeStop(state,point) {
    const at=state.map.project(point.x,point.y);
    return !state.portals.some(portal=>distance(portal,point)<.8)&&
      !state.bridges.some(deck=>VillageLayout.onDeck(deck,at.x,at.y));
  }
  function route(state,actor,kind,blocked=[]) {
    const {map}=state,{entry:{npc},config}=actor;
    const authored=kind==='home'?[npc.home??npc.at]:kind==='work'?[config.work??npc.interaction??npc.at]:
      kind==='walk'?(npc.waypoints??[]):[];
    const result=[];
    let from=actor.point;
    for(const point of authored) {
      const to=map.unproject(...point);
      if(!safeStop(state,to)||!inside(map,config.bounds,to)) {blocked.push(point);return [];}
      const legs=map.findPath(from,to);
      if(!legs||legs.some(leg=>!inside(map,config.bounds,leg))) {blocked.push(point);return [];}
      result.push(...legs);
      from=to;
    }
    return result;
  }
  function hold(actor,time) {
    if(actor.status==='walking') {
      actor.stoppedAt=time;
      actor.stopBlend=transitionProgress(time-actor.startedAt);
    }
    actor.speed=0;
    actor.status='idle';
  }
  function tick(state,{phase,day=1,dt,holdId=null,awayId=null,peer=null}) {
    const {map}=state;
    state.time+=dt;
    for(const actor of state.actors) {
      const {config,entry:{npc,item}}=actor;
      if(!actor.ready) {
        actor.ready=actor.images.every(image=>state.ready(image));
        if(!actor.ready) continue;
      }
      if(npc.id===awayId||npc.id===holdId) {hold(actor,state.time);continue;}
      const key=day+':'+phase;
      if(actor.key!==key) {
        actor.key=key;
        actor.path=[];
        actor.planAt=state.time+actor.delay;
        actor.tries=0;
        hold(actor,state.time);
      }
      const goal=config.schedule?.[phase]??stops[phase];
      if(actor.planAt!==undefined&&state.time>=actor.planAt) {
        actor.path=route(state,actor,goal);
        actor.planAt=undefined;
      }
      while(actor.path.length&&distance(actor.point,actor.path[0])<.001) actor.path.shift();
      if(!actor.path.length) {hold(actor,state.time);continue;}
      const to=actor.path[0],length=distance(actor.point,to);
      let remaining=length;
      for(let i=1;i<actor.path.length;i++) remaining+=distance(actor.path[i-1],actor.path[i]);
      const pace=MovementSettings.advance(actor.speed,config.speed??1.65,remaining,{acceleration:9,deceleration:13},dt);
      const amount=Math.min(length,pace.distance);
      if(!amount) continue;
      const dx=(to.x-actor.point.x)*amount/length,dy=(to.y-actor.point.y)*amount/length;
      const point={x:actor.point.x+dx,y:actor.point.y+dy};
      const yielding=!safeStop(state,point)?false:state.actors.some(other=>other!==actor&&other.ready&&
        distance(point,other.point)<.46&&distance(point,other.point)<distance(actor.point,other.point));
      if(!inside(map,config.bounds,point)||!map.clearSegment(actor.point,point,peer)||yielding) {
        hold(actor,state.time);
        actor.path=[];
        if(actor.tries++<2) actor.planAt=state.time+.7+actor.delay;
        continue;
      }
      actor.point=point;
      actor.speed=pace.speed;
      actor.facing=facing(dx,dy,actor.facing);
      if(actor.status!=='walking') {
        actor.startedAt=state.time;
        if(config.gait) actor.phase=0;
      }
      actor.status='walking';
      // A calibrated stride advances only for distance actually walked, even
      // during acceleration, braking, and short segments at route corners.
      const elapsed=config.gait?amount/(config.speed??1.65):dt;
      actor.phase=(actor.phase+elapsed*(config.fps??8))%6;
      actor.frame=frameAt(config,actor.facing,actor.phase);
      const ground=map.project(point.x,point.y);
      const deck=state.bridges.find(bridge=>VillageLayout.onDeck(bridge,ground.x,ground.y));
      const foot=deck?VillageLayout.bridgeFoot(deck,ground):ground;
      const {screenHit:hit}=actor.entry;
      const start=map.project(actor.start.x,actor.start.y);
      Object.assign(item,point,{screenHit:{...hit,x:hit.x+foot.x-start.x,y:hit.y+foot.y-start.y}});
      if(length-amount<.001) {
        actor.path.shift();
        if(!actor.path.length) hold(actor,state.time);
      }
    }
  }

  function actors(state) {
    return state.actors.map(actor=>{
      const {entry:{artItem},point,config}=actor;
      const {x,y}=state.map.project(point.x,point.y);
      const walking=actor.status==='walking';
      let blend=Number(walking);
      if(config.gait) {
        if(walking) blend=transitionProgress(state.time-actor.startedAt);
        else if(actor.stoppedAt!==undefined) blend=actor.stopBlend*(1-transitionProgress(state.time-actor.stoppedAt));
      }
      const artwork=blend>0?pose(config,actor.facing,actor.frame):null;
      return {...artItem,x:point.x-.13,y:point.y-.13,at:[x,y],npcDynamic:true,
        residentFrame:artwork?{...artwork,blend}:null,residentBakedShadow:config.gait&&config.bakedShadow!==false?blend:0};
    });
  }
  return {directions,phases,destinations,stops,width,height,validAnchor,validClip,valid,complete,orderedFiles,pathFor,frameArt,frameAt,pose,facing,create,route,tick,actors};
})();
