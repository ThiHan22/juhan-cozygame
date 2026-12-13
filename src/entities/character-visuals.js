'use strict';

const CharacterAssets = (() => {
  const emotions={
    neutral:'Neutral',happy:'Happy',laughing:'Laughing',excited:'Excited',surprised:'Surprised',
    thinking:'Thinking',worried:'Worried',sad:'Sad',embarrassed:'Embarrassed',tired:'Tired',angry:'Angry','in-love':'In love',
  };
  const poses={
    idle:['Standing idle',1,1000,true],walk:['Walking',6,125,true],run:['Running',8,1000/11,true],
    sit:['Sitting / resting',1,1000,true],sleep:['Sleeping / nap',1,1000,true],
    sweep:['Sweeping',8,120,true],mop:['Mopping',8,120,true],pick:['Picking up / organizing',6,130,false],
    carry:['Carrying clothes, crops or materials',6,125,true],dishes:['Washing dishes',8,100,true],
    bath:['Bathing with the scoop',1,1000,true],wash:['Washing clothes',8,100,true],fold:['Folding clothes',8,100,true],hang:['Hanging clothes',6,120,false],
    clear:['Clearing weeds or gathering materials',6,100,false],till:['Preparing soil',6,120,false],
    plant:['Planting seeds',6,100,false],water:['Watering crops',6,120,false],harvest:['Harvesting',6,100,false],
    repair:['Repairing',6,110,true],fish:['Fishing / waiting',1,1000,true],cast:['Casting',6,75,false],
    reel:['Reeling in',6,90,false],ingredients:['Collecting ingredients',6,125,true],
    prep:['Washing or chopping ingredients',8,100,true],cook:['Cooking / stirring',8,110,true],
    eat:['Eating together',8,125,true],tea:['Drinking tea',8,125,true],
    talk:['Talking',1,1000,true],linked:['Holding hands',1,1000,true],
    embrace:['Hugging',1,1000,true],
    'give-gift':['Offering a gift',8,120,false],'receive-gift':['Receiving a gift',8,120,false],celebrate:['Celebrating',8,95,false],
  };
  const missing=[
    'Authored north-east and north-west running cels for Juju and Thihan',
    'Matched neutral illustrated idle and walk cels, with a separate optional shoulder bag',
    'Additional directional angles for tools and furniture poses',
    'Animated cooking, seated eating, sleeping, repairs and shared interactions',
    'Multi-frame Lucky movement in the supplied hand-drawn style',
  ];
  const profiles=[
    {id:'juju',name:'Juju',folder:'juju',shirt:'#f4ebdc',shaded:'#dfcfc0',skirt:'#c75235',skirtDark:'#a6412d'},
    {id:'thithi',name:'Thihan',folder:'thihan',shirt:'#87aca9',shaded:'#68918f',skirt:'#43545a',skirtDark:'#324248'},
  ];
  const facings={
    front:{view:'front',mirror:1},back:{view:'back',mirror:1},
    right:{view:'side',mirror:1},left:{view:'side',mirror:-1},
    se:{view:'front',mirror:1},sw:{view:'front',mirror:-1},
    ne:{view:'back',mirror:1},nw:{view:'back',mirror:-1},
  };
  const worldExpressions={happy:'happy',excited:'excited',laughing:'laughing',surprised:'surprised',
    thinking:'worried',worried:'worried',hungry:'worried',sad:'sad',embarrassed:'sad',tired:'sad',angry:'angry','in-love':'happy'};
  const gameAnchor=Object.freeze({x:0,y:0});
  const imageAnchors=Object.freeze({full:{x:256,y:448},head:{x:128,y:224}});
  const imageScale=.211;

  function asset(id,relative) {
    const folder=profiles.find(person=>person.id===id)?.folder??profiles[0].folder;
    return `assets/characters/${folder}/${relative}.png`;
  }
  // The sheets have opposite authored facings. Preserve the original orientation.
  const runArtwork={
    juju:{anchor:[157,424],facing:1},
    thithi:{anchor:[151,426],facing:-1},
  };
  const runFrames=Object.fromEntries(Object.entries(runArtwork).map(([id,{anchor,facing}])=>[
    id,Array.from({length:8},(_,index)=>({path:asset(id,`run/${index+1}`),anchor,scale:.145,facing})),
  ]));
  function portrait(id,mood) {
    return asset(id,`emotions/${mood==='hungry'?'worried':Object.hasOwn(emotions,mood)?mood:'neutral'}`);
  }
  function head(id,view,mood) {
    if(view==='back') return asset(id,'idle/head-back');
    if(mood==='asleep') return asset(id,'activities/sleep-face');
    const expression=worldExpressions[mood];
    if(expression) return asset(id,`activities/${expression}-face`);
    return asset(id,'idle/head-front');
  }
  function animation(id,pose,facing,options={}) {
    const [label,proceduralCount,duration,loop]=poses[pose]??poses.idle;
    const actor=profiles.find(person=>person.id===id)?.name??profiles[0].name;
    const selection=options.forceRig?null:CharacterPackPoses.select(actor,pose,facing,options);
    const clip=selection?.clip;
    return {label,selection,frameCount:clip?.frames.length??proceduralCount,
      frameDuration:clip?1000/clip.fps:duration,loop:clip?.loop??loop,groundAnchor:gameAnchor,
      mode:clip?(clip.frames.length>1?'illustrated':'static'):'procedural'};
  }
  function sources() {
    return profiles.flatMap(({id})=>[
      ...Object.keys(emotions).map(mood=>portrait(id,mood)),
      ...['idle/front','idle/back','idle/head-front','idle/head-back','activities/sleep-face',
        'activities/happy-face','activities/excited-face','activities/laughing-face','activities/surprised-face',
        'activities/worried-face','activities/sad-face','activities/angry-face'].map(name=>asset(id,name)),
    ]);
  }
  return {profiles,emotions,poses,missing,facings,imageAnchors,imageScale,runFrames,asset,portrait,head,animation,sources};
})();

const Feelings = (() => {
  const reactions=new Map();
  function normalize(name) {
    const aliases={puzzled:'thinking',celebrate:'excited',sleepy:'tired',love:'in-love'};
    return aliases[name]??(Object.hasOwn(CharacterAssets.emotions,name)?name:'neutral');
  }
  function express(id,name,until) { reactions.set(id,{name:normalize(name),until}); }
  function get(person,now) {
    if(person.sleeping||person.rest?.item.pose==='sleep') return 'tired';
    const reaction=reactions.get(person.id);
    if(reaction?.until>now) return reaction.name;
    if(reaction) reactions.delete(person.id);
    if(CharacterEnergy.low(person.energy,CharacterEnergy.maxFor(person))) return 'tired';
    return person.needs?.hunger>=PersonalNeeds.config.urgent?'hungry':'neutral';
  }
  return {express,get,normalize,portrait:CharacterAssets.portrait,clear:()=>reactions.clear()};
})();

const CharacterVisual = (() => {
  const {indoorWalk:walkSpeed,outdoorRun:runSpeed}=MovementSettings.defaults;
  const carryingItem=person=>!!(person.mealCarry||person.heldFish||person.carried?.length||person.dampCarry||person.plateCarry?.length);
  const canRun=person=>(person.zone==='garden'||person.zone==='road')&&!carryingItem(person);
  const directions={x:['nw','se'],y:['ne','sw']};
  const onePassWork=new Set(['till','plant','water','harvest']);
  const locomotionPoses=new Set(['idle','walk','carry','ingredients']);
  // Contact, passing and swing cels. A planted foot uses the same local ground plane as idle.
  const standing={feet:[[-4.2,-2],[4.5,-2]],swing:0,lift:0};
  const gait=[
    {feet:[[-7.6,-2],[8,-4]],swing:1,lift:0},
    {feet:[[-6.8,-2],[4,-5.7]],swing:.5,lift:.6},
    {feet:[[-4.4,-2],[1.7,-4.2]],swing:-.3,lift:.35},
    {feet:[[-8,-4],[7.8,-2]],swing:-1,lift:0},
    {feet:[[-4,-5.7],[6.8,-2]],swing:-.5,lift:.6},
    {feet:[[-1.7,-4.2],[4.4,-2]],swing:.3,lift:.35},
  ];

  function freshMotion() {
    return {
      action:null,rest:null,sleeping:false,moving:false,running:false,stride:0,gaitPhase:0,motionSpeed:0,routeDistance:0,keyHeading:null,locomotion:'idle',route:[],intent:null,queued:null,
      followTask:null,householdTrip:null,quickTrip:null,replanned:false,activity:null,householdPose:null,
      gesture:null,notice:null,energyNotice:null,workProgress:null,workCheckUntil:0,
      switchAt:-Infinity,castAt:-Infinity,reelAt:-Infinity,
    };
  }

  function movementFacing(dx,dy,previous) {
    const x=Math.abs(dx),y=Math.abs(dy);
    if(!x&&!y) return previous;
    const alongX=directions.x[Number(dx>0)],alongY=directions.y[Number(dy>0)];
    // A route corner near a diagonal can resolve the same way despite tiny rounding differences.
    if(Math.abs(x-y)<=Math.max(x,y)*.13&&(previous===alongX||previous===alongY)) return previous;
    return x>=y?alongX:alongY;
  }

  function hasRunArtwork(id,facing) {
    return !!CharacterAssets.runFrames[id]&&['se','sw','right','left'].includes(facing);
  }

  function visualState(pose,mood) {
    switch(pose) {
      case 'idle': return mood==='neutral'?'idle':'reaction';
      case 'walk': return 'walking';
      case 'run': return 'running';
      case 'carry':
      case 'ingredients': return 'carrying';
      case 'sit': return 'sitting';
      case 'sleep': return 'sleeping';
      case 'eat':
      case 'tea': return 'eating';
      default: return 'working';
    }
  }

  function resolve(person,now,{fishing=false,pose:previewPose,facing:previewFacing,mood:previewMood,
    wearBag=person.zone==='garden'||person.zone==='road',forceRig=false,sourceFrames=false,tension=0,clock=now,reduceMotion=false,runReady=true}={}) {
    const {action}=person;
    const castElapsed=now-person.castAt;
    const cast=fishing&&castElapsed>=0&&castElapsed<450;
    const carrying=carryingItem(person);
    const gesture=!person.moving&&person.gesture?.until>now?person.gesture:null;
    const activity=action?.artPose??action?.pose??(!person.moving?person.householdPose:null);
    const requestedPose=previewPose??(person.sleeping?'sleep':person.rest?.item.pose??activity??
      (fishing?(cast?'cast':now-person.reelAt<400?'reel':'fish'):person.cover?.embrace?'embrace':
        person.moving?(carrying?'carry':person.running&&canRun(person)?'run':'walk'):gesture?.pose??(person.cover?.linked?'linked':carrying?'carry':'idle')));
    const facing=previewFacing??action?.visualFacing??person.facing??'front';
    const direction=CharacterAssets.facings[facing]??CharacterAssets.facings.front;
    const mood=requestedPose==='sleep'||person.cover?.blink?'asleep':
      previewMood??(person.cover?.emotion?Feelings.normalize(person.cover.emotion):Feelings.get(person,now));
    const outfitId=person.outfitId??0;
    const illustratedRun=requestedPose==='run'&&wearBag&&hasRunArtwork(person.id,facing)&&mood==='neutral'&&!forceRig&&runReady;
    const pose=requestedPose==='run'&&!illustratedRun?'walk':requestedPose;
    const sharedBody=locomotionPoses.has(pose)&&!sourceFrames&&!person.cover;
    const useRig=!!person.cover||sharedBody;
    const animation=CharacterAssets.animation(person.id,pose,facing,{
      outdoor:wearBag,mood,forceRig:forceRig||(!sourceFrames&&useRig),sourceFrames,
      refilling:action?.item?.id==='pond-refill',crop:action?.artCrop,bite:tension>0,
    });
    const tuning=person.movement??MovementSettings.defaults;
    if(illustratedRun) {animation.mode='illustrated';animation.frameDuration=1000/tuning.runFPS;}
    else if(sharedBody) {
      animation.mode='keyframed';
      if(pose!=='idle') animation.frameDuration=1000/tuning.walkFPS;
    }
    const started=action?.start??gesture?.start;
    const elapsed=cast?castElapsed:Math.max(0,started==null?clock:now-started);
    const moving=!!person.moving&&(pose==='walk'||pose==='carry'||pose==='ingredients'||pose==='run');
    const walkSeconds=moving?(person.stride??0)/(pose==='run'?runSpeed:walkSpeed):0;
    const duration=action?.duration??((action?.end??gesture?.until)-started);
    const timed=Number.isFinite(duration)&&duration>0;
    const progress=timed?Math.min(1,elapsed/duration):0;
    const fitted=timed&&(!animation.loop||(action?.targetId!=null&&onePassWork.has(pose)));
    const cycle=animation.frameDuration*animation.frameCount;
    const position=moving?(person.gaitPhase==null?walkSeconds*1000/animation.frameDuration:person.gaitPhase*animation.frameCount):
      fitted?Math.min(animation.frameCount-1,progress*animation.frameCount):elapsed/animation.frameDuration;
    const frame=!moving&&(reduceMotion||sharedBody)?0:moving||animation.loop?Math.floor(position)%animation.frameCount:
      Math.min(Math.floor(position),animation.frameCount-1);
    const seated=pose==='sit'||pose==='eat'||pose==='tea';
    // The two seats face the table. An eating sprite keeps its face visible above the table edge.
    const view=pose==='sleep'||(seated&&direction.view==='back')?'front':direction.view;
    const mirror=seated&&facing==='nw'?-1:direction.mirror;
    const sprite=animation.selection?CharacterPackPoses.show(animation.selection,frame):null;
    const runCel=illustratedRun?CharacterAssets.runFrames[person.id][frame]:null;
    const step=sharedBody&&moving?gait[frame]:standing;
    return {id:person.id,state:visualState(pose,mood),pose,facing,view,mirror,mood,animation,frame,sprite,runCel,elapsed,seated,
      locomotion:moving?person.locomotion??visualState(pose,mood):'idle',
      outfitId,wearBag,moving,sharedBody,step,steps:(person.gaitPhase??walkSeconds*8/6)*Math.PI*2,
      progress:timed?progress:Math.min(1,elapsed/cycle),clock,
      head:CharacterAssets.head(person.id,view,mood)};
  }
  return {resolve,freshMotion,movementFacing,walkSpeed,runSpeed,canRun,hasRunArtwork};
})();
