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
    eat:['Eating together',8,125,true],talk:['Talking',1,1000,true],linked:['Holding hands',1,1000,true],
    embrace:['Hugging',1,1000,true],
    'give-gift':['Offering a gift',8,120,false],'receive-gift':['Receiving a gift',8,120,false],celebrate:['Celebrating',8,95,false],
  };
  const missing=[
    'Hand-illustrated walking cycles in each direction',
    'Turnaround drawings for true side and rear three-quarter faces',
    'Clean, character-only keyframes for cooking, washing, farming, fishing, repairs and tool changes',
    'Chair sit-down and stand-up, bed entry and exit, and illustrated couple interaction sequences',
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
  const authoredFrames={idle:{front:['idle/front'],back:['idle/back']}};
  const definitions=new Map();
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
  function animation(id,pose,facing) {
    const key=`${id}/${pose}/${facing}`;
    if(!definitions.has(key)) {
      const [label,proceduralCount,frameDuration,loop]=poses[pose]??poses.idle;
      const {view}=facings[facing]??facings.front;
      const frames=authoredFrames[pose]?.[facing]?.map(name=>asset(id,name));
      const fallback=asset(id,`idle/${view==='back'?'back':'front'}`);
      definitions.set(key,{id,pose,facing,label,frameCount:frames?.length??proceduralCount,frameDuration,loop,
        groundAnchor:gameAnchor,mode:frames?'illustrated':'procedural',assetPaths:frames??[head(id,view,'neutral')],fallback});
    }
    return definitions.get(key);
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
  function resolve(person,now,{fishing=false,pose:previewPose,facing:previewFacing,mood:previewMood}={}) {
    const castElapsed=now-person.castAt;
    const cast=fishing&&castElapsed>=0&&castElapsed<450;
    const carrying=!!(person.mealCarry||person.heldFish||person.basketCarry||person.carried?.length||person.dampCarry||person.plateCarry?.length);
    const gesture=!person.moving&&person.gesture?.until>now?person.gesture:null;
    const activity=person.action?.artPose??person.action?.pose??person.householdPose;
    const pose=previewPose??(person.sleeping?'sleep':person.rest?.item.pose??activity??
      (fishing?(cast?'cast':now-person.reelAt<400?'reel':'fish'):person.cover?.embrace?'embrace':
        person.moving?(carrying?'carry':'walk'):gesture?.pose??(person.cover?.linked?'linked':carrying?'carry':'idle')));
    const facing=previewFacing??person.action?.visualFacing??person.facing??'front';
    const animation=CharacterAssets.animation(person.id,pose,facing);
    const direction=CharacterAssets.facings[facing]??CharacterAssets.facings.front;
    const mood=pose==='sleep'||person.cover?.blink?'asleep':
      previewMood??(person.cover?.emotion?Feelings.normalize(person.cover.emotion):Feelings.get(person,now));
    const elapsed=cast?castElapsed:Math.max(0,now-(person.action?.start??gesture?.start??0));
    const moving=!!person.moving&&(pose==='walk'||pose==='carry'||pose==='ingredients');
    const walking=moving?(person.stride??0)*5.7:0;
    const frameIndex=moving?Math.floor(walking/(Math.PI*2)*animation.frameCount):Math.floor(elapsed/animation.frameDuration);
    const frame=person.still?0:animation.loop?frameIndex%animation.frameCount:Math.min(frameIndex,animation.frameCount-1);
    const seated=pose==='sit'||pose==='eat';
    // The two seats face the table. An eating sprite keeps its face visible above the table edge.
    const view=pose==='sleep'||(seated&&direction.view==='back')?'front':direction.view;
    const mirror=seated&&facing==='nw'?-1:direction.mirror;
    const frameAsset=animation.mode==='illustrated'?animation.assetPaths[frame]:null;
    return {id:person.id,pose,facing,view,mirror,mood,animation,frame,frameAsset,elapsed,seated,
      outfitId:person.outfitId??0,moving,steps:person.still?0:walking,
      head:CharacterAssets.head(person.id,view,mood)};
  }
  return {resolve};
})();
