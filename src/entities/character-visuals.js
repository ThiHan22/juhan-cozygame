'use strict';

const CharacterAssets = (() => {
  const emotions={
    neutral:'Neutral',happy:'Happy',laughing:'Laughing',excited:'Excited',surprised:'Surprised',
    thinking:'Thinking',worried:'Worried',sad:'Sad',embarrassed:'Embarrassed',tired:'Tired',angry:'Angry','in-love':'In love',
  };
  const poses={
    idle:['Standing idle',1,1000,true],walk:['Walking',8,90,true],
    sit:['Sitting / resting',1,1000,true],sleep:['Sleeping / nap',1,1000,true],
    sweep:['Sweeping',8,120,true],mop:['Mopping',8,120,true],pick:['Picking up / organizing',6,130,false],
    carry:['Carrying clothes, crops or materials',8,90,true],dishes:['Washing dishes',8,100,true],
    wash:['Washing clothes',8,100,true],fold:['Folding clothes',8,100,true],hang:['Hanging clothes',6,120,false],
    clear:['Clearing weeds or gathering materials',6,100,false],till:['Preparing soil',6,120,false],
    plant:['Planting seeds',6,100,false],water:['Watering crops',6,120,false],harvest:['Harvesting',6,100,false],
    repair:['Repairing',6,110,true],fish:['Fishing / waiting',1,1000,true],cast:['Casting',6,75,false],
    reel:['Reeling in',6,90,false],ingredients:['Collecting ingredients',8,90,true],
    prep:['Washing or chopping ingredients',8,100,true],cook:['Cooking / stirring',8,110,true],
    eat:['Eating together',8,125,true],tea:['Drinking tea',8,125,true],
    talk:['Talking',1,1000,true],linked:['Holding hands',1,1000,true],
    embrace:['Hugging',1,1000,true],
    'give-gift':['Offering a gift',8,120,false],'receive-gift':['Receiving a gift',8,120,false],celebrate:['Celebrating',8,95,false],
  };
  const missing=[
    'Bag-free indoor walking cycles',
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
    thinking:'worried',worried:'worried',sad:'sad',embarrassed:'sad',tired:'sad',angry:'angry','in-love':'happy'};
  const gameAnchor=Object.freeze({x:0,y:0});
  const imageAnchors=Object.freeze({full:{x:256,y:448},head:{x:128,y:224}});
  const imageScale=.211;

  function asset(id,relative) {
    const folder=profiles.find(person=>person.id===id)?.folder??profiles[0].folder;
    return `assets/characters/${folder}/${relative}.png`;
  }
  function portrait(id,mood) {
    return asset(id,`emotions/${Object.hasOwn(emotions,mood)?mood:'neutral'}`);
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
  return {profiles,emotions,poses,missing,facings,imageAnchors,imageScale,asset,portrait,head,animation,sources};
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
    return CharacterEnergy.low(person.energy,CharacterEnergy.maxFor(person))?'tired':'neutral';
  }
  return {express,get,normalize,portrait:CharacterAssets.portrait,clear:()=>reactions.clear()};
})();

const CharacterVisual = (() => {
  const walkSpeed=3.88;
  const carrySpeed=3.22;
  const stridesPerSecond=8/6;
  const directions={x:['nw','se'],y:['ne','sw']};
  const onePassWork=new Set(['till','plant','water','harvest']);

  function freshMotion() {
    return {
      action:null,rest:null,sleeping:false,moving:false,stride:0,route:[],intent:null,queued:null,
      followTask:null,householdTrip:null,quickTrip:null,replanned:false,activity:null,householdPose:null,
      gesture:null,notice:null,energyNotice:null,workProgress:null,workCheckUntil:0,
      switchAt:-Infinity,castAt:-Infinity,reelAt:-Infinity,
    };
  }

  function movementFacing(dx,dy,previous) {
    const x=Math.abs(dx),y=Math.abs(dy);
    const alongX=directions.x[Number(dx>0)],alongY=directions.y[Number(dy>0)];
    // A route corner near a diagonal can resolve the same way despite tiny rounding differences.
    if(Math.abs(x-y)<=Math.max(x,y)*.07&&(previous===alongX||previous===alongY)) return previous;
    return x>=y?alongX:alongY;
  }

  function visualState(pose,mood) {
    switch(pose) {
      case 'idle': return mood==='neutral'?'idle':'reaction';
      case 'walk': return 'walking';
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
    wearBag=person.zone==='garden'||person.zone==='road',forceRig=false,sourceFrames=false,tension=0,clock=now}={}) {
    const {action}=person;
    const castElapsed=now-person.castAt;
    const cast=fishing&&castElapsed>=0&&castElapsed<450;
    const carrying=!!(person.mealCarry||person.heldFish||person.carried?.length||person.dampCarry||person.plateCarry?.length);
    const gesture=!person.moving&&person.gesture?.until>now?person.gesture:null;
    const activity=action?.artPose??action?.pose??(!person.moving?person.householdPose:null);
    const pose=previewPose??(person.sleeping?'sleep':person.rest?.item.pose??activity??
      (fishing?(cast?'cast':now-person.reelAt<400?'reel':'fish'):person.cover?.embrace?'embrace':
        person.moving?(carrying?'carry':'walk'):gesture?.pose??(person.cover?.linked?'linked':carrying?'carry':'idle')));
    const facing=previewFacing??action?.visualFacing??person.facing??'front';
    const direction=CharacterAssets.facings[facing]??CharacterAssets.facings.front;
    const mood=pose==='sleep'||person.cover?.blink?'asleep':
      previewMood??(person.cover?.emotion?Feelings.normalize(person.cover.emotion):Feelings.get(person,now));
    const outfitId=person.outfitId??0;
    const useRig=!!person.cover||carrying&&['carry','ingredients'].includes(pose);
    const animation=CharacterAssets.animation(person.id,pose,facing,{
      outdoor:wearBag,mood,forceRig:forceRig||(!sourceFrames&&useRig),sourceFrames,
      refilling:action?.item?.id==='pond-refill',crop:action?.artCrop,bite:tension>0,
    });
    const started=action?.start??gesture?.start;
    const elapsed=cast?castElapsed:Math.max(0,started==null?clock:now-started);
    const moving=!!person.moving&&(pose==='walk'||pose==='carry'||pose==='ingredients');
    const gait=moving?(person.stride??0)/walkSpeed:0;
    const duration=action?.duration??((action?.end??gesture?.until)-started);
    const timed=Number.isFinite(duration)&&duration>0;
    const progress=timed?Math.min(1,elapsed/duration):0;
    const fitted=timed&&(!animation.loop||(action?.targetId!=null&&onePassWork.has(pose)));
    const cycle=animation.frameDuration*animation.frameCount;
    const position=moving?gait*1000/animation.frameDuration:
      fitted?Math.min(animation.frameCount-1,progress*animation.frameCount):elapsed/animation.frameDuration;
    const frame=person.still?0:moving||animation.loop?Math.floor(position)%animation.frameCount:
      Math.min(Math.floor(position),animation.frameCount-1);
    const seated=pose==='sit'||pose==='eat'||pose==='tea';
    // The two seats face the table. An eating sprite keeps its face visible above the table edge.
    const view=pose==='sleep'||(seated&&direction.view==='back')?'front':direction.view;
    const mirror=seated&&facing==='nw'?-1:direction.mirror;
    const sprite=animation.selection?CharacterPackPoses.show(animation.selection,frame):null;
    return {id:person.id,state:visualState(pose,mood),pose,facing,view,mirror,mood,animation,frame,sprite,elapsed,seated,
      outfitId,wearBag,moving,steps:person.still?0:gait*Math.PI*2*stridesPerSecond,
      progress:timed?progress:Math.min(1,elapsed/cycle),clock,
      head:CharacterAssets.head(person.id,view,mood)};
  }
  return {resolve,freshMotion,movementFacing,walkSpeed,carrySpeed};
})();
