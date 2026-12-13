const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');

const root=path.resolve(__dirname,'..');
function load() {
  const context=vm.createContext({});
  for(const module of ['assets/packs/catalog','assets/characters/wardrobe-masks','assets/characters/gentle-mouths','src/scenes/visual-packs','src/systems/energy','src/systems/needs','src/systems/laundry',
    'src/entities/character-pack-poses','src/systems/movement-settings','src/entities/character-visuals']) {
    vm.runInContext(fs.readFileSync(path.join(root,module+'.js'),'utf8'),context);
  }
  return vm.runInContext('({CharacterAssets,CharacterVisual,Feelings,CharacterEnergy,SweetHomePackData,VisualPacks,WardrobeMasks,GentleMouths,Laundry,MovementSettings})',context);
}

test('both actors have all twelve expression portraits and transparent registered cutouts',()=>{
  const {CharacterAssets}=load();
  assert.equal(Object.keys(CharacterAssets.emotions).length,12);
  const sources=Array.from(CharacterAssets.sources());
  assert.equal(new Set(sources).size,48);
  for(const asset of sources) {
    const png=fs.readFileSync(path.join(root,asset));
    const size=/\/idle\/(front|back)\.png$/.test(asset)?512:256;
    assert.equal(png.toString('ascii',12,16),'IHDR',asset);
    assert.equal(png.readUInt32BE(16),size,asset);
    assert.equal(png.readUInt32BE(20),size,asset);
    assert.equal(png[25],6,asset);
  }
  assert.match(CharacterAssets.portrait('thithi','thinking'),/\/thihan\/emotions\/thinking\.png$/);
});

test('temporary reactions expire independently back to neutral or tired without changing a pose',()=>{
  const {Feelings,CharacterVisual}=load();
  const juju={id:'juju',energy:100,facing:'se',outfitId:2,householdPose:'cook'};
  const thihan={id:'thithi',energy:22,facing:'sw',outfitId:1,castAt:800};
  Feelings.express(juju.id,'puzzled',1500);
  Feelings.express(thihan.id,'excited',1900);
  const cooking=CharacterVisual.resolve(juju,1100);
  const casting=CharacterVisual.resolve(thihan,1100,{fishing:true});
  assert.equal(cooking.pose,'cook');
  assert.equal(cooking.mood,'thinking');
  assert.equal(cooking.outfitId,2);
  assert.equal(casting.pose,'cast');
  assert.equal(casting.mood,'excited');
  assert.equal(casting.outfitId,1);
  assert.equal(CharacterVisual.resolve(juju,1600).mood,'neutral');
  const fishing=CharacterVisual.resolve(thihan,2000,{fishing:true});
  assert.equal(fishing.pose,'fish');
  assert.equal(fishing.mood,'tired');
});

test('upright directions share a foot anchor and route to the appropriate front, back and side art',()=>{
  const {CharacterAssets,CharacterVisual}=load();
  const person={id:'thithi',energy:100,moving:true,stride:.45,outfitId:2};
  const facings=[['se','front',1],['sw','front',-1],['ne','back',1],['nw','back',-1],['left','side',-1],['right','side',1]];
  for(const [facing,view,mirror] of facings) {
    const state=CharacterVisual.resolve(person,1000,{facing});
    assert.equal(state.pose,'walk');
    assert.equal(state.view,view);
    assert.equal(state.mirror,mirror);
    assert.equal(state.animation.groundAnchor.x,0);
    assert.equal(state.animation.groundAnchor.y,0);
    assert.equal(state.animation.frameCount,6);
    assert.equal(state.animation.mode,'keyframed');
    assert.equal(state.sprite,null);
    assert.equal(state.outfitId,2);
  }
  const staticBack=CharacterVisual.resolve({...person,moving:false},1000,{facing:'back'});
  assert.equal(staticBack.sprite,null);
});

test('the four packs resolve registered PNG geometry, and shared animation images use a single source file',()=>{
  const {SweetHomePackData:{assets,clips},VisualPacks}=load();
  const unique=new Set();
  for(const [id,asset] of Object.entries(assets)) {
    if(asset.kind==='manifest') continue;
    const filename=path.join(root,asset.path);
    if(!unique.has(filename)) {
      unique.add(filename);
      const png=/\.png$/.test(filename)&&fs.readFileSync(filename);
      if(png) {
        assert.equal(png.readUInt32BE(16),asset.size[0],id);
        assert.equal(png.readUInt32BE(20),asset.size[1],id);
      } else assert(fs.existsSync(filename),id);
    }
    const [left,top,right,bottom]=asset.bounds;
    assert(left>=0&&top>=0&&right<=asset.size[0]&&bottom<=asset.size[1]&&left<right&&top<bottom,id);
    assert.equal(!!VisualPacks.get(id),asset.kind==='sprite',id);
  }
  assert.equal(unique.size,506);
  for(const actor of Object.values(clips)) {
    for(const clip of Object.values(actor)) {
      assert(clip.fps>0&&clip.scale>0&&clip.frames.length>0);
      for(const frame of clip.frames) {
        const art=VisualPacks.get(frame.id);
        const original=assets[frame.id.replace('animation/sprites/','character/')];
        assert.equal(art.path,original.path);
        assert(frame.anchor.every((value,index)=>value>=0&&value<=art.size[index]));
      }
    }
  }
});

test('indoor and outdoor locomotion use a shared body while activity cels retain their original anchors',()=>{
  const {CharacterVisual}=load();
  for(const id of ['juju','thithi']) {
    const walking={id,energy:100,zone:'garden',moving:true,stride:.7};
    for(const [facing,direction] of [['sw','front_left'],['se','front_right'],['nw','rear_left'],['ne','rear_right']]) {
      const step=CharacterVisual.resolve(walking,1500,{facing});
      assert.equal(step.animation.frameCount,6);
      assert(step.sharedBody);
      assert(step.wearBag);
      assert.equal(step.sprite,null);
      const reference=CharacterVisual.resolve(walking,1500,{facing,sourceFrames:true});
      assert(reference.sprite.art.path.includes(`/walk/${direction}_`));
    }
    const inside={...walking,zone:'house',moving:false};
    assert.equal(CharacterVisual.resolve({...inside,moving:true},1000,{facing:'se'}).sprite,null);
    const indoorIdle=CharacterVisual.resolve(inside,1000,{facing:'se'});
    assert.equal(indoorIdle.wearBag,false);
    assert.match(indoorIdle.head,/head-front\.png/);
    assert.equal(indoorIdle.sharedBody,true);
    assert.equal(CharacterVisual.resolve(inside,1000,{facing:'nw'}).sprite,null);
    const holding=CharacterVisual.resolve({...walking,heldFish:{species:'tilapia'}},1000,{facing:'se'});
    assert.equal(holding.pose,'carry');
    assert.equal(holding.sprite,null);
    for(const pose of ['eat','sit','sleep']) {
      const visual=CharacterVisual.resolve(inside,1000,{pose,facing:'se'});
      assert.equal(visual.animation.mode,'static');
      assert.match(visual.sprite.mask,/^M/);
    }
    const fishing=CharacterVisual.resolve({...walking,moving:false,castAt:600,reelAt:0},2000,{facing:'se',fishing:true});
    assert(fishing.sprite.tip.x>0&&fishing.sprite.tip.y<0);
    assert(fishing.sprite.mask);
    const cooking=CharacterVisual.resolve(inside,1000,{pose:'cook'});
    assert.equal(cooking.animation.mode,'static');
    assert.match(cooking.sprite.art.path,/stir_pot/);
    const sweeping=CharacterVisual.resolve({...inside,action:{pose:'sweep',start:0}},180);
    assert.equal(sweeping.animation.frameCount,4);
    const ready=CharacterVisual.resolve(walking,1300,{pose:'water'});
    assert.match(ready.sprite.art.path,/farm_frames\/water_/);
    const rear=CharacterVisual.resolve(walking,1300,{pose:'water',facing:'nw'});
    assert.equal(rear.animation.mode,'static');
    assert.match(rear.sprite.art.path,/farm_rear\/water_left/);
    const gather=CharacterVisual.resolve(walking,1300,{pose:'pick',facing:'se'});
    assert.match(gather.sprite.art.path,/farm_directional\/collect_right/);
    assert.match(CharacterVisual.resolve({...inside,outfitId:1},1000,{pose:'eat'}).sprite.art.path,/eat_stool/);
  }
});

test('morning wardrobe rotation and saved outfits retain the same clips, frame timing and pivots',()=>{
  const {CharacterVisual,Laundry,WardrobeMasks}=load();
  let laundry=Laundry.restore(null,1);
  const samples=[
    {zone:'garden',facing:'se',moving:true,stride:1.1},{zone:'garden',facing:'sw',moving:true,stride:1.6},
    {zone:'garden',facing:'ne',moving:true,stride:.9},{zone:'garden',facing:'nw',moving:true,stride:.4},
    {zone:'house',facing:'se'},{zone:'house',facing:'sw',action:{pose:'sweep',start:650}},
    {zone:'garden',facing:'se',action:{pose:'water',start:500,end:1120,targetId:'field-1-1'}},
  ];
  const shape=(id,outfitId,sample)=>{
    const {sprite,frame,animation}=CharacterVisual.resolve({id,outfitId,energy:100,...sample},1000);
    if(sprite) assert(Number.isInteger(WardrobeMasks.paths[sprite.art.path]),sprite.art.path);
    return [sprite?.art.path,frame,animation.frameDuration,sprite?.scale,sprite?.anchor?.[0],sprite?.anchor?.[1]];
  };
  for(let day=1;day<=10;day++) {
    Laundry.change(laundry,day);
    laundry=Laundry.restore(JSON.parse(JSON.stringify(laundry)),day);
    for(const id of ['juju','thithi']) {
      assert.equal(laundry.outfits[id],day===1?0:2);
      for(const sample of samples) {
        const original=shape(id,0,sample);
        assert.deepEqual(shape(id,laundry.outfits[id],sample),original);
        assert.deepEqual(shape(id,1,sample),original);
      }
    }
  }
});

test('a fresh morning drops temporary motion and leaves persistent state on the actor',()=>{
  const {CharacterVisual}=load();
  const inventory=[{id:'story-fish'}];
  const sleeping={
    id:'juju',energy:100,outfitId:2,zone:'house',facing:'se',needs:{energy:100},carried:inventory,
    sleeping:true,moving:true,stride:43,rest:{item:{pose:'sleep'}},action:{pose:'water',end:44000},
    gesture:{pose:'repair',until:45000},queued:{},quickTrip:{},workProgress:{},workCheckUntil:45000,
  };
  const awake=Object.assign(sleeping,CharacterVisual.freshMotion());
  assert.equal(CharacterVisual.resolve(awake,41000).pose,'carry');
  assert.equal(awake.carried,inventory);
  assert.equal(awake.outfitId,2);
  assert.equal(awake.action,null);
  assert.equal(awake.quickTrip,null);
  assert.equal(awake.queued,null);
  assert.equal(awake.workProgress,null);
  const free={...awake,carried:[]};
  const idle=CharacterVisual.resolve(free,41000);
  assert.equal(idle.pose,'idle');
  assert.equal(idle.frame,0);
  assert.equal(CharacterVisual.resolve({...free,zone:'garden',moving:true},41010).frame,0);
});

test('six gait cels in every direction share the neutral idle head, facing and ground plane',()=>{
  const {CharacterVisual}=load();
  const {walkSpeed,movementFacing}=CharacterVisual;
  for(const id of ['juju','thithi']) {
    for(const zone of ['house','garden','road']) for(const [dx,dy,facing] of [[1,0,'se'],[0,1,'sw'],[-1,0,'nw'],[0,-1,'ne']]) {
      const person={id,energy:100,zone,facing,needs:{hunger:16,happiness:100}};
      const idle=CharacterVisual.resolve(person,2000);
      const poses=new Set();
      assert.equal(movementFacing(dx,dy,'front'),facing);
      for(let frame=0;frame<7;frame++) {
        const stride=walkSpeed*(frame+.05)/9;
        const visual=CharacterVisual.resolve({...person,stride,moving:true},2000);
        assert.equal(visual.state,'walking');
        assert.equal(visual.frame,frame%6);
        assert.equal(visual.facing,idle.facing);
        assert.equal(visual.head,idle.head);
        assert.equal(visual.mood,'neutral');
        assert.equal(visual.wearBag,zone!=='house');
        assert.equal(Math.max(...visual.step.feet.map(foot=>foot[1])),-2);
        poses.add(JSON.stringify(visual.step));
      }
      assert.equal(poses.size,6);
    }
  }
  assert.equal(movementFacing(-.99,1,'nw'),'nw');
  assert.equal(movementFacing(-.5,1,'nw'),'sw');
});

test('event faces expire without interrupting gait or overriding saved needs',()=>{
  const {CharacterVisual,Feelings}=load();
  const person={id:'juju',zone:'house',facing:'se',moving:true,stride:2,energy:90,needs:{hunger:20,happiness:100}};
  const normal=CharacterVisual.resolve(person,0);
  Feelings.express('juju','happy',2450);
  const reaction=CharacterVisual.resolve(person,1500);
  assert.equal(reaction.state,'walking');
  assert.equal(reaction.frame,normal.frame);
  assert.equal(reaction.step,normal.step);
  assert.match(reaction.head,/happy-face\.png$/);
  assert.equal(CharacterVisual.resolve(person,2450).head,normal.head);
  assert.equal(CharacterVisual.resolve({...person,needs:{hunger:85}},2450).mood,'hungry');
});

test('animation transitions follow live work and fitted farm frames complete within the action',()=>{
  const {CharacterVisual,Feelings}=load();
  const person={id:'juju',energy:100,zone:'garden',facing:'se',householdPose:'cook'};
  const walking=CharacterVisual.resolve({...person,moving:true,stride:.2},1000);
  assert.equal(walking.state,'walking');
  for(const pose of ['till','plant','water','harvest']) {
    const action={pose,artPose:pose,start:1000,end:1620,targetId:'field-1-1'};
    const sample=[1000,1160,1315,1470,1610].map(now=>CharacterVisual.resolve({...person,action},now));
    assert.deepEqual(sample.map(visual=>visual.frame),[0,1,2,3,3],pose);
    assert(sample.every(visual=>visual.state==='working'));
  }
  const action={pose:'sweep',quick:true,start:6000,end:Infinity,duration:8000};
  const working=CharacterVisual.resolve({...person,zone:'house',action},8300);
  const paused=CharacterVisual.resolve({...person,zone:'house',action:{...action,start:7000}},9300);
  assert.equal(working.frame,paused.frame);
  assert.equal(working.progress,paused.progress);
  Feelings.express('juju','happy',2200);
  const idle={...person,householdPose:null};
  assert.equal(CharacterVisual.resolve(idle,2100).state,'reaction');
  assert.equal(CharacterVisual.resolve(idle,2300).state,'idle');
});

test('rest and sleep use furniture poses while a gesture never overrides ongoing work',()=>{
  const {CharacterVisual}=load();
  const person={id:'juju',energy:78,facing:'ne',outfitId:1};
  const sit=CharacterVisual.resolve({...person,rest:{item:{pose:'sit'},remaining:22}},2000);
  assert(sit.seated);
  assert.equal(sit.pose,'sit');
  const sleep=CharacterVisual.resolve({...person,sleeping:true},2000);
  assert.equal(sleep.pose,'sleep');
  assert.match(sleep.head,/sleep-face\.png$/);
  assert.equal(CharacterVisual.resolve({...person,plateCarry:[{id:'plate-01'}]},2000).pose,'carry');
  const gesture={pose:'repair',start:1800,until:2400};
  assert.equal(CharacterVisual.resolve({...person,gesture},2000).pose,'repair');
  assert.equal(CharacterVisual.resolve({...person,gesture},2500).pose,'idle');
  assert.equal(CharacterVisual.resolve({...person,gesture,householdPose:'cook'},2000).pose,'cook');
  assert.equal(CharacterVisual.resolve({...person,householdPose:'mop'},2000,{reduceMotion:true}).frame,0);
});

test('both characters use eight fixed-scale running cels and mirror from their authored facing',()=>{
  const {CharacterVisual,WardrobeMasks}=load();
  assert(CharacterVisual.runSpeed/CharacterVisual.walkSpeed>=1.35&&CharacterVisual.runSpeed/CharacterVisual.walkSpeed<=1.5);
  for(const [id,folder,ground,originalFacing] of [['juju','juju',424,1],['thithi','thihan',426,-1]]) {
    const person={id,zone:'garden',energy:100,moving:true,running:true,facing:'se',outfitId:2};
    for(let frame=0;frame<8;frame++) {
      const stride=(frame+.1)*CharacterVisual.runSpeed/11;
      const right=CharacterVisual.resolve({...person,stride},1000);
      const left=CharacterVisual.resolve({...person,stride,facing:'sw'},1000);
      assert.equal(right.frame,frame);
      assert.equal(right.runCel.path,`assets/characters/${folder}/run/${frame+1}.png`);
      assert.equal(right.runCel.anchor[1],ground);
      assert.equal(right.runCel.scale,.145);
      assert.equal(right.runCel.facing,originalFacing);
      assert.equal(left.runCel.path,right.runCel.path);
      assert.equal(left.mirror,-1);
      assert(Number.isInteger(WardrobeMasks.paths[right.runCel.path]));
      const png=fs.readFileSync(path.join(root,right.runCel.path));
      assert.equal(png.readUInt32BE(16),320);
      assert.equal(png.readUInt32BE(20),443);
    }
    const rear=CharacterVisual.resolve({...person,zone:'road',facing:'ne'},1000);
    assert.equal(rear.pose,'walk');
    assert.equal(rear.runCel,null);
    assert.equal(rear.view,'back');
    assert.equal(CharacterVisual.resolve({...person,zone:'house'},1000).pose,'walk');
    assert.equal(CharacterVisual.resolve({...person,carried:[{}]},1000).pose,'carry');
    const idle=CharacterVisual.resolve({...person,moving:false},1000);
    assert.equal(idle.pose,'idle');
    assert.equal(idle.head,`assets/characters/${folder}/idle/head-front.png`);
  }
});

test('gentle expression overlays fit their source cels and leave authored emotions available',()=>{
  const {GentleMouths,CharacterVisual}=load();
  const atlas=fs.readFileSync(path.join(root,'assets/characters/gentle-mouths.png'));
  const contacts=Object.entries(GentleMouths);
  assert(contacts.length>70);
  for(const [asset,[sx,sy,w,h,x,y]] of contacts) {
    const frame=fs.readFileSync(path.join(root,asset));
    assert(!asset.includes('/emotions/'));
    assert(sx+w<=atlas.readUInt32BE(16)&&sy+h<=atlas.readUInt32BE(20));
    assert(x>=0&&y>=0&&x+w<=frame.readUInt32BE(16)&&y+h<=frame.readUInt32BE(20),asset);
  }
  for(const id of ['juju','thithi']) {
    const person={id,energy:100,facing:'se',action:{pose:'cook',start:0}};
    const state=CharacterVisual.resolve(person,1000);
    assert(GentleMouths[state.sprite.art.path]);
    assert.match(CharacterVisual.resolve(person,1000,{mood:'happy'}).head,/happy-face/);
  }
});


test('normal and reduced motion share the six grounded gait frames and keep idle registration',()=>{
  const {CharacterVisual}=load();
  for(const id of ['juju','thithi']) for(const zone of ['house','garden','road']) {
    for(const facing of ['se','sw','ne','nw']) {
      const person={id,zone,facing,energy:100,outfitId:0};
      const idle=CharacterVisual.resolve(person,1000,{reduceMotion:true});
      for(let index=0;index<6;index++) {
        const stride=(index+.1)*CharacterVisual.walkSpeed/9;
        const moving={...person,moving:true,stride};
        const normal=CharacterVisual.resolve(moving,1000);
        const reduced=CharacterVisual.resolve(moving,1000,{reduceMotion:true});
        assert.equal(reduced.frame,index);
        assert.deepEqual(reduced.step,normal.step);
        assert.equal(reduced.sharedBody,true);
        assert.equal(reduced.head,idle.head);
        assert.equal(reduced.wearBag,idle.wearBag);
      }
      const stopped=CharacterVisual.resolve({...person,stride:4},1000,{reduceMotion:true});
      assert.equal(stopped.pose,'idle');
      assert.equal(stopped.facing,facing);
      assert.deepEqual(stopped.step,idle.step);
    }
  }
});

test('isometric headings select both front and rear quarters and keep diagonal facing stable',()=>{
  const {CharacterVisual}=load();
  for(const [x,y,direction] of [[1,0,'se'],[0,1,'sw'],[-1,0,'nw'],[0,-1,'ne']]) {
    assert.equal(CharacterVisual.movementFacing(x,y,'front'),direction);
    assert.equal(CharacterVisual.movementFacing(0,0,direction),direction);
  }
  assert.equal(CharacterVisual.movementFacing(.91,1,'se'),'se');
  assert.equal(CharacterVisual.movementFacing(.6,1,'se'),'sw');
});

test('rear jog requests and unloaded running art use the complete walking gait, including reduced motion',()=>{
  const {CharacterVisual}=load();
  for(const id of ['juju','thithi']) for(const facing of ['se','sw','ne','nw']) {
    assert.equal(CharacterVisual.hasRunArtwork(id,facing),facing==='se'||facing==='sw');
    const frames=Array.from({length:6},(_,i)=>CharacterVisual.resolve({
      id,zone:'road',facing,moving:true,running:true,gaitPhase:(i+.1)/6,energy:100,
    },1000,{runReady:false,reduceMotion:true}));
    assert(frames.every(frame=>frame.pose==='walk'&&frame.animation.frameCount===6&&!frame.runCel));
    assert.deepEqual(frames.map(frame=>frame.frame),[0,1,2,3,4,5]);
    assert(frames.every(frame=>frame.step.feet.some(([,y])=>y===-2)));
  }
});

test('fresh motion state clears speed, routes and gait on every wake or reload without changing facing',()=>{
  const {CharacterVisual}=load();
  for(const day of [1,2,3,5]) for(const id of ['juju','thithi']) {
    const person={id,zone:'house',day,energy:100,facing:'nw',route:[{x:2,y:4}],motionSpeed:1.7,gaitPhase:.8,running:true};
    Object.assign(person,CharacterVisual.freshMotion());
    assert.equal(person.route.length,0);
    assert.equal(person.motionSpeed,0);
    const idle=CharacterVisual.resolve(person,1000);
    assert.equal(idle.pose,'idle');
    assert.equal(idle.facing,'nw');
    const walk=CharacterVisual.resolve({...person,moving:true,gaitPhase:.5},1200);
    assert.equal(walk.pose,'walk');
    assert.equal(walk.frame,3);
  }
});

test('locomotion accelerates and brakes without overshooting short or long destinations',()=>{
  const {MovementSettings}=load();
  const settings=MovementSettings.defaults;
  for(const distance of [.035,.14,1,12]) {
    let remaining=distance,speed=0,peak=0;
    const history=[];
    for(let tick=0;tick<900&&remaining>.001;tick++) {
      const step=MovementSettings.advance(speed,settings.outdoorRun,remaining,settings,1/60);
      assert(step.speed<=settings.outdoorRun);
      assert(step.distance<=remaining);
      remaining-=step.distance;
      speed=step.speed;
      history.push(speed);
      peak=Math.max(peak,speed);
    }
    assert(remaining<=.001);
    assert(history[0]<peak);
    assert(history.at(-1)<peak);
  }
  assert.equal(MovementSettings.pace(settings,'road',false,false),2.43);
  assert.equal(MovementSettings.pace(settings,'house',false,false),2.25);
});

test('per-character and room movement settings inherit valid values without affecting other actors',()=>{
  const {MovementSettings}=load();
  const home={shared:{indoorWalk:2.6,walkFPS:10},juju:{walkFPS:12}};
  const kitchen={shared:{indoorWalk:1.65},thithi:{walkFPS:7}};
  assert(MovementSettings.valid(home));
  assert(MovementSettings.valid(kitchen));
  assert.equal(MovementSettings.resolve('juju',home,kitchen).walkFPS,12);
  assert.equal(MovementSettings.resolve('thithi',home,kitchen).walkFPS,7);
  assert.equal(MovementSettings.resolve('juju',home,kitchen).indoorWalk,1.65);
  for(const invalid of [{juju:{walkFPS:100}}, {juju:{unknown:1}}, {all:{walkFPS:7}}, {shared:{walkFPS:'9'}}]) {
    assert(!MovementSettings.valid(invalid));
  }
});
