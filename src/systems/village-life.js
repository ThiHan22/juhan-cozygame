'use strict';

const VillageLife = (() => {
  const settings=Object.freeze({maximum:100,rewards:Object.freeze({pet:2,feed:5,play:3}),
    food:Object.freeze({cat:'fish',dog:'dog-food'})});
  const roamingPilots=Object.freeze({
    'veranda-cat':{key:'pearl',sprite:'cat_white',speed:1.12,radius:1.35,rest:2.2},
    'orchard-cat':{key:'ginger',sprite:'cat_orange',speed:1.16,radius:1.15,rest:2.4},
    'garden-cat':{key:'patch',sprite:'cat_calico',speed:1.08,radius:1.3,rest:2.3,poseWidth:300},
    'lane-dog':{key:'tamarind',sprite:'dog_tan',speed:1.18,radius:1.4,rest:2.5,poseWidth:300},
    // Take the northwest leg from the open side of the veranda, after the shorter outbound legs.
    'veranda-dog':{key:'pip',sprite:'dog_spotted',speed:1.15,radius:1.15,rest:2.45,poseWidth:296},
  });
  const pilotFor=id=>Object.hasOwn(roamingPilots,id)?roamingPilots[id]:null;
  const headings=[['se',1,0],['sw',0,1],['nw',-1,0],['ne',0,-1]];
  const anchor=[192,496];
  const fps=8, travel={acceleration:6,deceleration:8};
  const range=(value,min,max)=>Number.isFinite(value)&&value>=min&&value<=max;
  const validRoam=cfg=>!!cfg&&typeof cfg==='object'&&!Array.isArray(cfg)&&
    Object.keys(cfg).every(key=>['speed','radius','rest'].includes(key))&&
    (cfg.speed===undefined||range(cfg.speed,.4,2.2))&&
    (cfg.radius===undefined||range(cfg.radius,.65,3))&&
    (cfg.rest===undefined||range(cfg.rest,.5,12));
  const roamingFrame=(pilot,direction,walking,index=0)=>({
    path:'assets/packs/village-final/animals/'+pilot.key+'/'+pilot.sprite+'_'+(walking?'walk':'stand')+
      '_'+direction+'_0'+(walking?index+1:1)+'.png',anchor,
  });
  const roamingImages=pilot=>headings.flatMap(([direction])=>[roamingFrame(pilot,direction,false),
    ...Array.from({length:6},(_,index)=>roamingFrame(pilot,direction,true,index))]);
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

  function place(point,placement={}) {
    return rows.map(([id,sprite,habitat,originalAt,size,pet,medium='ground'],index)=>{
      const metadata=placement[id];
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
      const roam=pilot&&validRoam(metadata?.roam)?{...pilot,...metadata.roam}:null;
      return {id,sprite,habitat,at,medium,pet,poses,target,artItem,metadata,roam,
        authoredTarget:target?{x:target.x,y:target.y,screenHit:{...target.screenHit}}:null,offset:index*1.37};
    });
  }

  const staticGround=site=>site.medium==='ground'&&!site.roam&&site.poses.idle.frames.length===1;
  const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);

  function create(sites,map,ready=()=>false) {
    const roamers=map?sites.filter(site=>site.roam).map(site=>{
      const origin=map.unproject(...site.at);
      if(site.target) Object.assign(site.target,site.authoredTarget);
      return {site,images:roamingImages(site.roam),origin,point:{...origin},direction:'se',step:0,speed:0,phase:0,wait:.65,pose:'sit',goal:null};
    }):[];
    return {phase:'morning',time:0,moving:sites.filter(site=>!staticGround(site)&&!site.roam),roamers,map,ready};
  }

  function clearRoamingSegment(map,from,to,peer) {
    if(map.clearSegment(from,to,peer)) return true;
    if(!peer||map.canStand(from.x,from.y,peer)||!map.canStand(from.x,from.y)) return false;
    // The player can finish a care action within the normal separation distance.
    // Allow the animal to leave that overlap only along a segment that moves away.
    const separation=(from.x-peer.x)*(to.x-from.x)+(from.y-peer.y)*(to.y-from.y);
    return separation>=0&&map.clearSegment(from,to);
  }

  function chooseLeg(actor,map,peer) {
    const {point,origin,site:{roam:{radius}}}=actor;
    const portals=map.objects.filter(item=>item.kind==='portal');
    for(let attempt=0;attempt<headings.length;attempt++) {
      const [direction,dx,dy]=headings[actor.step++%headings.length];
      for(const length of [radius*.85,radius*.48]) {
        const goal={x:point.x+dx*length,y:point.y+dy*length};
        const nearPortal=portals.some(portal=>{
          const x=Math.max(Math.min(point.x,goal.x),Math.min(Math.max(point.x,goal.x),portal.x));
          const y=Math.max(Math.min(point.y,goal.y),Math.min(Math.max(point.y,goal.y),portal.y));
          return distance(portal,{x,y})<1;
        });
        if(distance(goal,origin)>radius||nearPortal||!clearRoamingSegment(map,point,goal,peer)) continue;
        actor.direction=direction;
        actor.goal=goal;
        actor.pose='walk';
        actor.phase=0;
        return;
      }
    }
    actor.wait=.65;
    actor.pose='sit';
  }

  function stopRoaming(actor) {
    actor.goal=null;
    actor.speed=0;
    actor.wait=actor.site.roam.rest;
    actor.pose='sit';
  }

  function moveRoamer(actor,map,dt,peer) {
    if(!actor.goal) {
      actor.wait-=dt;
      if(actor.wait<=0) chooseLeg(actor,map,peer);
      return false;
    }
    const {point,goal,site}=actor;
    const remaining=distance(point,goal);
    if(remaining<.001) return false;
    const {speed,distance:amount}=MovementSettings.advance(actor.speed,site.roam.speed,remaining,travel,dt);
    if(amount<=0) return false;
    const next={x:point.x+(goal.x-point.x)*amount/remaining,y:point.y+(goal.y-point.y)*amount/remaining};
    if(!clearRoamingSegment(map,point,next,peer)) {
      stopRoaming(actor);
      return false;
    }
    actor.point=next;
    actor.speed=speed;
    actor.phase=(actor.phase+amount/site.roam.speed*fps)%6;
    if(site.target) {
      const {authoredTarget:{x,y,screenHit}}=site;
      const projected=map.project(next.x,next.y);
      Object.assign(site.target,{x:x+next.x-actor.origin.x,y:y+next.y-actor.origin.y,
        screenHit:{...screenHit,x:screenHit.x+projected.x-site.at[0],y:screenHit.y+projected.y-site.at[1]}});
    }
    if(remaining-amount<.001) {
      actor.goal=null;
      actor.speed=0;
      actor.pose=++actor.legs%3===0?'sit':'stand';
      actor.wait=actor.pose==='sit'?site.roam.rest:.4;
    }
    return true;
  }

  function tick(state,phase,seconds,{motion=true,holdId,heldPets,careOpen,peer}={}) {
    state.phase=phase;
    state.time+=Math.max(0,seconds);
    let changed=false;
    for(const actor of state.roamers) {
      if(!motion||actor.site.id===holdId||heldPets?.has(actor.site.id)||careOpen||phase==='night') {
        if(actor.pose!=='sit'||actor.goal) stopRoaming(actor);
        continue;
      }
      if(!actor.ready) {
        // Warm all frames together. Until every image is ready, keep the original seated art.
        actor.ready=actor.images.map(state.ready).every(Boolean);
        if(!actor.ready) continue;
        actor.legs=0;
      }
      changed=moveRoamer(actor,state.map,Math.max(0,seconds),peer)||changed;
    }
    return changed;
  }

  function roamerArtwork(actor,map) {
    const {site,point,pose,direction,phase}=actor;
    const {x,y}=map.project(point.x,point.y);
    const animalFrame=actor.ready&&pose!=='sit'?roamingFrame(site.roam,direction,pose==='walk',Math.floor(phase)):null;
    return {...site.artItem,at:[x,y],x:point.x-.17,y:point.y-.24,
      animalFrame:animalFrame&&{...animalFrame,scale:site.artItem.size/(site.roam.poseWidth??244)}};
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

  return {settings,pilotFor,validRoam,headings,fps,roamingFrame,place,staticGround,create,tick,visibleActors,restorePets,progress,problem,reward,foodPortion};
})();
