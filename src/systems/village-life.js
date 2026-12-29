'use strict';

const VillageLife = (() => {
  const settings=Object.freeze({maximum:100,rewards:Object.freeze({pet:2,feed:5,play:3}),
    food:Object.freeze({cat:'fish',dog:'dog-food'})});
  const roamingPilots=Object.freeze({
    'veranda-cat':{key:'pearl',sprite:'cat_white',speed:1.12,radius:3.7},
    'orchard-cat':{key:'ginger',sprite:'cat_orange',speed:1.16,radius:3.5},
    'garden-cat':{key:'patch',sprite:'cat_calico',speed:1.08,radius:3.4,poseWidth:300},
    'lane-dog':{key:'tamarind',sprite:'dog_tan',speed:1.18,radius:4,poseWidth:300},
    'veranda-dog':{key:'pip',sprite:'dog_spotted',speed:1.15,radius:3.5,poseWidth:296},
  });
  const pilotFor=id=>Object.hasOwn(roamingPilots,id)?roamingPilots[id]:null;
  const headings=[['se',1,0],['sw',0,1],['nw',-1,0],['ne',0,-1]];
  const anchor=[192,496];
  const fps=8, travel={acceleration:6,deceleration:8};
  const range=(value,min,max)=>Number.isFinite(value)&&value>=min&&value<=max;
  const coordinates=(value,length)=>Array.isArray(value)&&value.length===length&&value.every(n=>range(n,-240,240));
  const validRoam=cfg=>!!cfg&&typeof cfg==='object'&&!Array.isArray(cfg)&&
    Object.keys(cfg).every(key=>['continuous','speed','radius','rest','destinations','territory'].includes(key))&&
    (cfg.continuous===undefined||typeof cfg.continuous==='boolean')&&
    (cfg.speed===undefined||range(cfg.speed,.4,2.2))&&
    (cfg.radius===undefined||range(cfg.radius,.65,8))&&
    (cfg.rest===undefined||range(cfg.rest,.5,12))&&
    (cfg.destinations===undefined||Array.isArray(cfg.destinations)&&cfg.destinations.length!==1&&cfg.destinations.length<=16&&
      cfg.destinations.every(p=>coordinates(p,2))&&new Set(cfg.destinations.map(p=>p.join(','))).size===cfg.destinations.length)&&
    (cfg.territory===undefined||coordinates(cfg.territory,4)&&cfg.territory.slice(2).every(n=>range(n,.65,16)));
  const roamingSettings=(pilot,settings={})=>({
    ...pilot,...settings,continuous:settings.continuous!==false,
    radius:settings.rest!==undefined&&settings.continuous===undefined?Math.max(settings.radius??0,pilot.radius):settings.radius??pilot.radius,
  });
  const roamingFrame=(pilot,direction,index=0)=>({
    path:'assets/packs/village-final/animals/'+pilot.key+'/'+pilot.sprite+'_walk_'+direction+'_0'+(index+1)+'.png',anchor,
  });
  const roamingImages=pilot=>headings.flatMap(([direction])=>
    Array.from({length:6},(_,index)=>roamingFrame(pilot,direction,index)));
  const rows=[
    ['veranda-cat','cat_white','central homes',[1458,1118],23,{name:'Pearl',kind:'cat'}],
    ['orchard-cat','cat_orange','east homes',[2895,1195],24,{name:'Ginger',kind:'cat'}],
    ['garden-cat','cat_calico','southwest homes',[1281,1494],24,{name:'Patch',kind:'cat'}],
    ['lane-dog','dog_tan','central homes',[1657,1040],33,{name:'Tamarind',kind:'dog'}],
    ['veranda-dog','dog_spotted','east homes',[2849,1208],32,{name:'Pip',kind:'dog'}],
    ['garden-rooster','rooster','southwest homes',[1154,1462],27],
    ['garden-hen','hen','southwest homes',[1187,1467],23],
    ['garden-chick-1','chick','southwest homes',[1205,1469],10],
    ['garden-chick-2','chick','southwest homes',[1194,1481],10],
    ['meadow-hen','hen','fields',[2236,1459],22],
    ['meadow-chick','chick','fields',[2261,1461],10],
    ['shore-duck','duck_white','pond shore',[934,1199],23],
    ['reed-duck','duck_brown','pond shore',[947,1175],24],
    ['shore-duckling-1','duckling','pond shore',[936,1185],11],
    ['shore-duckling-2','duckling','pond shore',[959,1187],11],
    ['field-cow','cow','fields',[2053,1482],77],
    ['field-buffalo','buffalo','fields',[2306,1434],82],
    ['field-goat','goat','fields',[2169,1463],42],
    ['lane-sparrow','bird_brown','central garden',[1455,1089],14,null,'daylight'],
    ['orchard-bird','bird_blue','east gardens',[2785,1160],14,null,'daylight'],
    ['pond-butterfly','butterfly_yellow','pond garden',[897,1194],11,null,'air'],
    ['garden-butterfly','butterfly_blue','central garden',[1482,1109],12,null,'air'],
    ['meadow-butterfly','butterfly_yellow','fields',[2175,1460],11,null,'air'],
    ['pond-fish','fish_gold','pond',[953,1092],21,null,'water'],
    ['pond-silver-fish','fish_silver','pond',[1011,1114],24,null,'water'],
    ['stream-fish','fish_silver','stream',[2575,1495],25,null,'water'],
    ['river-fish','fish_silver','river',[2035,1710],26,null,'water'],
  ];
  const pets=new Set(rows.filter(row=>row[5]).map(([id])=>id));
  const dayNumber=value=>Number.isSafeInteger(value)&&value>=1?value:0;
  const portrait=id=>`village-final/animals/${id}`;

  function place(point,placement={},worldScale,cast) {
    return rows.flatMap(([id,sprite,habitat,originalAt,size,pet,medium='ground'],index)=>{
      if(cast&&!cast.includes(id)) return [];
      const metadata=placement[id];
      if(worldScale||metadata?.scale!==undefined) size*=VillageDocument.factor(worldScale,'animals',metadata?.scale);
      const at=metadata?.at??metadata?.spawn??originalAt;
      const asset=portrait(sprite);
      const art=SweetHomePackData.assets[asset];
      const [l,t,r,b]=art.bounds;
      const anchor=medium==='air'||medium==='water'?[(l+r)/2,(t+b)/2]:art.anchor;
      const factor=size/(r-l);
      const position=point(at);
      const artItem={id:`animal-${id}`,type:'village-decor',art:'animal',asset,at,size,anchor,
        x:position.x-.17,y:position.y-.24,w:.34,d:.48,contact:medium==='ground'||medium==='daylight',blocks:()=>false};
      // Only approved frame sequences belong here. Ambient movement leaves the pose intact.
      const poses={idle:{frames:[asset],fps:1}};
      const target=pet?{...point(metadata?.interaction??at),id:`village-pet-${id}`,kind:'village-pet',pet:id,reach:.92,
        label:pet.name,symbol:'paw',bubble:Math.ceil((anchor[1]-t)*factor)+11,
        screenHit:{x:at[0]+(l-anchor[0])*factor-4,y:at[1]+(t-anchor[1])*factor-3,width:size+8,height:(b-t)*factor+7}}:null;
      const pilot=pilotFor(id);
      const roam=pilot?roamingSettings(pilot,metadata?.roam):null;
      return {id,sprite,habitat,at,medium,pet,poses,target,artItem,metadata,roam,
        authoredTarget:target?{x:target.x,y:target.y,screenHit:{...target.screenHit}}:null,offset:index*1.37};
    });
  }

  const staticGround=site=>site.medium==='ground'&&!site.roam&&site.poses.idle.frames.length===1;
  const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);

  const inTerritory=(point,origin,{radius,territory})=>distance(point,origin)<=radius+.0001&&
    (!territory||(point.x>=territory[0]&&point.y>=territory[1]&&point.x<=territory[0]+territory[2]&&point.y<=territory[1]+territory[3]));

  function roamingDestinations(map,origin,config) {
    const points=config.destinations?.length?config.destinations.map(([x,y])=>({x,y})):
      Array.from({length:24},(_,index)=>{
        const angle=index*2.39996323,length=config.radius*[.92,.69,.43][index%3];
        return {x:origin.x+Math.cos(angle)*length,y:origin.y+Math.sin(angle)*length};
      });
    return points.filter(point=>inTerritory(point,origin,config)&&map.canStand(point.x,point.y)&&map.onRoamingLand?.(point)!==false);
  }

  function create(sites,map,ready=()=>false) {
    const roamers=map?sites.filter(site=>site.roam).map(site=>{
      const origin=map.unproject(...site.at);
      if(site.target) Object.assign(site.target,site.authoredTarget);
      return {site,images:roamingImages(site.roam),origin,point:{...origin},direction:'se',speed:0,phase:0,
        retry:0,routeOffset:0,path:[],recent:[],headingDistance:{se:0,sw:0,nw:0,ne:0},destinations:roamingDestinations(map,origin,site.roam),pose:'hold'};
    }):[];
    return {phase:'morning',time:0,moving:sites.filter(site=>!staticGround(site)&&!site.roam),roamers,map,ready,
      portals:map?.objects.filter(item=>item.kind==='portal')??[]};
  }

  function avoids(from,to,other,radius,allowExit=false) {
    const dx=to.x-from.x,dy=to.y-from.y;
    const distanceStart=distance(from,other);
    const away=(from.x-other.x)*dx+(from.y-other.y)*dy;
    if(allowExit&&distanceStart<radius&&away>=0) return true;
    const at=Math.max(0,Math.min(1,-away/(dx*dx+dy*dy||1)));
    return Math.hypot(from.x+dx*at-other.x,from.y+dy*at-other.y)>=radius;
  }

  function travelWithin(state,actor,from,to,peer) {
    const {map,portals,roamers}=state;
    if(!inTerritory(to,actor.origin,actor.site.roam)||!map.clearSegment(from,to)||
      peer&&!avoids(from,to,peer,.54,true)||portals.some(portal=>!avoids(from,to,portal,1,true))||
      roamers.some(other=>other!==actor&&!avoids(from,to,other.point,.54,true))) return false;
    const steps=Math.ceil(distance(from,to)/.24);
    for(let i=1;i<=steps;i++) {
      const point={x:from.x+(to.x-from.x)*i/steps,y:from.y+(to.y-from.y)*i/steps};
      if(map.onRoamingLand?.(point)===false) return false;
    }
    return true;
  }

  function facing(from,to,previous) {
    const dx=to.x-from.x,dy=to.y-from.y;
    const x=dx<0?'nw':'se',y=dy<0?'ne':'sw';
    if((previous===x||previous===y)&&Math.abs(Math.abs(dx)-Math.abs(dy))<Math.max(Math.abs(dx),Math.abs(dy))*.18) return previous;
    return Math.abs(dx)>=Math.abs(dy)?x:y;
  }

  function planRoute(state,actor,peer) {
    const {point,destinations,recent}=actor;
    const candidates=destinations.filter(goal=>distance(point,goal)>.28);
    const score=goal=>{
      const direction=facing(point,goal,actor.direction);
      return Math.min(distance(point,goal),3.5)-(recent.includes(goal)?10:0)-
        actor.headingDistance[direction]*.8-(direction===actor.direction?.55:0);
    };
    candidates.sort((a,b)=>score(b)-score(a));
    const clear=(a,b)=>travelWithin(state,actor,a,b,peer);
    const offset=actor.routeOffset%Math.max(1,candidates.length);
    const batch=candidates.slice(offset,offset+8);
    for(const goal of batch) {
      const path=state.map.findPath(point,goal,null,null,clear);
      if(!path?.length) continue;
      actor.path=path;
      actor.routeOffset=0;
      actor.recent=[goal,...recent].slice(0,4);
      return;
    }
    actor.routeOffset=offset+batch.length;
    actor.retry=.28;
  }

  function moveRoamer(state,actor,dt,peer) {
    actor.pose='hold';
    if(!actor.path.length) {
      actor.retry-=dt;
      if(actor.retry>0) return false;
      planRoute(state,actor,peer);
    }
    const goal=actor.path[0];
    if(!goal) return false;
    const {point,site}=actor;
    const remaining=distance(point,goal);
    if(remaining<.001) {actor.path.shift();return false;}
    const {speed,distance:amount}=MovementSettings.advance(actor.speed,site.roam.speed,remaining,travel,dt);
    if(amount<=0) return false;
    const next={x:point.x+(goal.x-point.x)*amount/remaining,y:point.y+(goal.y-point.y)*amount/remaining};
    if(!travelWithin(state,actor,point,next,peer)) {
      actor.path=[];
      actor.speed=0;
      return false;
    }
    actor.direction=facing(point,next,actor.direction);
    actor.headingDistance[actor.direction]+=amount;
    actor.point=next;
    actor.speed=remaining-amount<.001?0:speed;
    actor.phase=(actor.phase+amount/site.roam.speed*fps)%6;
    actor.pose='walk';
    if(remaining-amount<.001) actor.path.shift();
    if(site.target) {
      const {authoredTarget:{x,y,screenHit}}=site;
      const projected=state.map.project(next.x,next.y);
      Object.assign(site.target,{x:x+next.x-actor.origin.x,y:y+next.y-actor.origin.y,
        screenHit:{...screenHit,x:screenHit.x+projected.x-site.at[0],y:screenHit.y+projected.y-site.at[1]}});
    }
    return true;
  }

  function tick(state,phase,seconds,{motion=true,holdId,heldPets,careOpen,peer}={}) {
    state.phase=phase;
    state.time+=Math.max(0,seconds);
    let changed=false;
    for(const actor of state.roamers) {
      if(!actor.ready) actor.ready=actor.images.map(state.ready).every(Boolean);
      if(!actor.ready||!actor.site.roam.continuous||!motion||actor.site.id===holdId||
        heldPets?.has(actor.site.id)||careOpen===true||careOpen===actor.site.id) {
        actor.pose='hold';
        actor.speed=0;
        continue;
      }
      changed=moveRoamer(state,actor,Math.max(0,seconds),peer)||changed;
    }
    return changed;
  }

  function frameFor(actor) {
    return {...roamingFrame(actor.site.roam,actor.direction,Math.floor(actor.phase)),
      scale:actor.site.artItem.size/(actor.site.roam.poseWidth??244)};
  }

  function roamerArtwork(actor,map) {
    const {site,point}=actor;
    const {x,y}=map.project(point.x,point.y);
    return {...site.artItem,at:[x,y],x:point.x-.17,y:point.y-.24,animalFrame:frameFor(actor)};
  }

  function visibleActors(state,motion,frame) {
    const result=state.roamers.map(actor=>roamerArtwork(actor,state.map));
    for(const {artItem,medium,poses,offset,at:[x,y]} of state.moving) {
      if((medium==='daylight'||medium==='air')&&state.phase!=='morning'&&state.phase!=='afternoon') continue;
      if(frame&&(x+55<frame.x||x-55>frame.x+frame.width||y+55<frame.y||y-55>frame.y+frame.height)) continue;
      const {frames,fps}=poses.idle;
      const asset=frames[motion?Math.floor(state.time*fps)%frames.length:0];
      const flight=medium==='air',water=medium==='water';
      const time=(motion?state.time:0)*.85+offset;
      const dx=flight||water?Math.sin(time)*(flight?10:13):0;
      const dy=flight?-16+Math.cos(time*.74)*5:water?Math.cos(time*.81)*4:0;
      result.push({...artItem,asset,at:[x+dx,y+dy],villageAnimal:true,underwater:water,opacity:water?.58:1});
    }
    return result;
  }

  function foodPortion(source,owner,kind) {
    const id=settings.food[kind];
    if(!id) return null;
    if(id==='fish') {
      const [fish]=Fishing.at(source.fishing,owner);
      return fish?()=>Fishing.move(source.fishing,fish.id,owner,'consumed'):null;
    }
    const {kitchen,context}=source;
    return Kitchen.amount(kitchen,context,owner,id)>0?()=>Kitchen.withdraw(kitchen,context,owner,id,1):null;
  }

  function restorePets(raw) {
    const state={};
    for(const id of pets) {
      const saved=raw?.[id];
      if(!saved||typeof saved!=='object') continue;
      state[id]={friendship:Number.isFinite(saved.friendship)?Math.max(0,Math.min(settings.maximum,Math.floor(saved.friendship))):0,
        days:Object.fromEntries(Object.keys(settings.rewards).map(action=>[action,dayNumber(saved.days?.[action])]))};
    }
    return state;
  }

  const progress=(state,id)=>state[id]??{friendship:0,days:{}};
  function problem(state,id,action,day) {
    if(!pets.has(id)||!Object.hasOwn(settings.rewards,action)||!dayNumber(day)) return 'This action is unavailable.';
    const record=progress(state,id);
    if((record.days[action]??0)>=day) return 'Already done today.';
    if(record.friendship>=settings.maximum) return 'Your friendship is already full.';
    return '';
  }

  function reward(state,id,action,day,consumeFood) {
    const message=problem(state,id,action,day);
    if(message) return {ok:false,message};
    if(action==='feed'&&!consumeFood?.()) return {ok:false,message:'Bring suitable food in your bag.'};
    const record=progress(state,id);
    const gain=Math.min(settings.rewards[action],settings.maximum-record.friendship);
    state[id]={friendship:record.friendship+gain,days:{...record.days,[action]:day}};
    return {ok:true,message:`+${gain} Friendship`};
  }

  return {settings,pilotFor,validRoam,roamingSettings,roamingDestinations,headings,fps,roamingFrame,frameFor,place,staticGround,create,tick,visibleActors,restorePets,progress,problem,reward,foodPortion};
})();
