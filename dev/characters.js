'use strict';

(() => {
  const byId=id=>document.getElementById(id);
  const {profiles,emotions,poses,missing}=CharacterAssets;
  const controls=Object.fromEntries(['character','emotion','activity','facing','outfit','scale','animate','anchor','reference']
    .map(id=>[id,byId(id)]));
  const canvas=byId('preview');
  const ctx=canvas.getContext('2d');
  const ground={x:canvas.width/2,y:canvas.height*.74};

  function fill(select,options) {
    select.replaceChildren(...options.map(([value,label])=>new Option(label,value)));
  }
  fill(controls.character,profiles.map(profile=>[profile.id,profile.name]));
  fill(controls.emotion,Object.entries(emotions));
  fill(controls.activity,Object.entries(poses).map(([id,[label]])=>[id,label]));
  fill(controls.facing,[['front','Front'],['back','Back'],['left','Left'],['right','Right'],
    ['se','Isometric south-east'],['sw','Isometric south-west'],['ne','Isometric north-east'],['nw','Isometric north-west']]);
  for(const gap of missing) {
    const item=document.createElement('li');
    item.textContent=gap;
    byId('missing').append(item);
  }
  function chooseOutfits() {
    fill(controls.outfit,Array.from({length:3},(_,index)=>[index,Laundry.palette(controls.character.value,index).name]));
  }
  chooseOutfits();
  controls.character.addEventListener('change',chooseOutfits);

  let started=performance.now();
  document.querySelector('.controls').addEventListener('input',()=>{started=performance.now();});
  function paint(now) {
    const profile=profiles.find(person=>person.id===controls.character.value);
    const mood=controls.emotion.value,pose=controls.activity.value,facing=controls.facing.value;
    const outfitId=Number(controls.outfit.value);
    const scale=Number(controls.scale.value);
    const moving=['walk','carry','ingredients'].includes(pose);
    const animation=CharacterAssets.animation(profile.id,pose,facing);
    const interval=animation.frameCount*animation.frameDuration+400;
    const elapsed=(now-started)%interval;
    const person={...profile,...Laundry.palette(profile.id,outfitId),outfitId,energy:100,facing,moving,
      still:!controls.animate.checked,stride:now/880,carried:[],dampCarry:0,action:{pose,start:now-elapsed}};
    ctx.clearRect(0,0,canvas.width,canvas.height);
    ctx.save();
    ctx.translate(ground.x,ground.y);
    ctx.scale(scale,scale);
    const point={x:0,y:0};
    const state=CharacterVisual.resolve(person,now,{pose,facing,mood});
    const showCutout=controls.reference.checked&&(facing==='front'||facing==='back');
    PeopleArt.draw(ctx,point,person,now,!showCutout,false,
      {pose:showCutout?'idle':pose,facing,mood,sourceFrames:showCutout,wearBag:!showCutout,forceRig:!showCutout});
    if(controls.anchor.checked) {
      ctx.beginPath();
      ctx.moveTo(-19,0);ctx.lineTo(19,0);
      ctx.moveTo(0,-5);ctx.lineTo(0,5);
      ctx.lineWidth=.4;
      ctx.strokeStyle='#805c50';
      ctx.stroke();
    }
    ctx.restore();
    const value=showCutout?`${profile.name} · original ${facing} cutout · 512 × 512`:
      `${profile.name} · ${animation.label} · procedural frame ${state.frame+1} / ${animation.frameCount} · ${scale.toFixed(1)}×`;
    if(byId('sprite-state').textContent!==value) byId('sprite-state').textContent=value;
    const picture=byId('portrait');
    const src=CharacterAssets.portrait(profile.id,mood);
    if(picture.getAttribute('src')!==src) {
      picture.src=src;
      picture.alt=`${profile.name}, ${emotions[mood].toLowerCase()}`;
      byId('portrait-label').textContent=`${profile.name} · ${emotions[mood]}`;
    }
    if(controls.reference.disabled!==!(facing==='front'||facing==='back')) controls.reference.disabled=!(facing==='front'||facing==='back');
    requestAnimationFrame(paint);
  }
  requestAnimationFrame(paint);
})();
