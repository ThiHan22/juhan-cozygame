const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');

const root=path.resolve(__dirname,'..');
function load() {
  const context=vm.createContext({});
  for(const module of ['systems/energy','entities/character-visuals']) {
    vm.runInContext(fs.readFileSync(path.join(root,'src',module+'.js'),'utf8'),context);
  }
  return vm.runInContext('({CharacterAssets,CharacterVisual,Feelings,CharacterEnergy})',context);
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
    assert.equal(state.animation.frameCount,8);
    assert(state.frame>0);
    assert.equal(state.frameAsset,null);
    assert.equal(state.outfitId,2);
  }
  const staticBack=CharacterVisual.resolve({...person,moving:false},1000,{facing:'back'});
  assert.equal(staticBack.animation.frameCount,1);
  assert.equal(staticBack.frameAsset,CharacterAssets.asset('thithi','idle/back'));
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
  assert.equal(CharacterVisual.resolve({...person,moving:true,still:true,stride:3},2000).frame,0);
});
