'use strict';

const PeopleArt = (() => {
  const {profiles,imageAnchors,imageScale}=CharacterAssets;
  const images=new Map();
  for(const src of CharacterAssets.sources()) {
    const image=new Image();
    image.decoding='async';
    image.src=src.includes('/thihan/')&&(src.endsWith('/neutral.png')||src.endsWith('/head-front.png'))
      ?`${src}?v=gentle-run2`:src;
    images.set(src,image);
  }
  const gentleClothes={shirt:'#f4f1eb',shaded:'#d4ccca',skirt:'#d63f2d',skirtDark:'#a82d23'};
  for(const frames of Object.values(CharacterAssets.runFrames)) frames.forEach(VisualPacks.ready);
  const outline='#614022', skin='#f9b485', shade='#db9166', hair='#36281b';
  const preferStill=matchMedia('(prefers-reduced-motion: reduce)');

  function path(ctx,data,fill,stroke=outline,size=.94) {
    const shape=new Path2D(data);
    if(fill) { ctx.fillStyle=fill;ctx.fill(shape); }
    if(stroke) { ctx.strokeStyle=stroke;ctx.lineWidth=size;ctx.stroke(shape); }
  }

  function oval(ctx,x,y,rx,ry,fill,stroke=null,weight=1) {
    ctx.beginPath();
    ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2);
    if(fill) {ctx.fillStyle=fill;ctx.fill();}
    if(stroke) {ctx.strokeStyle=stroke;ctx.lineWidth=weight;ctx.stroke();}
  }

  function imageAt(ctx,src,x,y,anchor) {
    const image=images.get(src);
    if(!image?.complete||!image.naturalWidth) return false;
    ctx.drawImage(image,x-anchor.x*imageScale,y-anchor.y*imageScale,
      image.naturalWidth*imageScale,image.naturalHeight*imageScale);
    return true;
  }

  function sideHead(ctx,juju,mood) {
    // Genuine side silhouette for the turnaround. The game uses the four isometric views.
    if(juju) {
      path(ctx,'M-8 -52 Q-13 -62 -20 -58 Q-23 -54 -27 -55 Q-26 -49 -20 -48 Q-13 -48 -10 -51Z',hair);
      path(ctx,'M3 -56 Q9 -63 14 -58 Q17 -55 21 -57 Q21 -51 15 -49 Q8 -48 5 -53Z',hair);
      path(ctx,'M-14 -53 Q-13 -55 -12 -55 M8 -54 Q10 -57 11 -56',null,'#edb755',1.5);
    }
    path(ctx,'M-13 -43 Q-16 -55 -6 -58 Q6 -61 11 -51 L12 -46 Q15 -44 12 -42 Q13 -36 8 -33 Q0 -29 -8 -33 Q-13 -35 -13 -43Z',skin);
    path(ctx,juju?
      'M-14 -42 Q-17 -55 -6 -59 Q3 -61 10 -54 Q5 -55 3 -51 Q-1 -47 -8 -47 L-10 -41 Q-12 -42 -14 -42Z':
      'M-14 -41 Q-17 -53 -8 -57 Q4 -63 11 -53 L11 -48 L6 -51 L7 -49 L2 -51 L3 -49 L-3 -51 Q-9 -53 -10 -42Z',hair);
    oval(ctx,-10,-41,3.1,3.45,skin,outline,.82);
    path(ctx,'M-11 -42 q1.5-1 2 1',null,outline,.75);
    path(ctx,'M4 -48 q2.5-1 4 .1',null,outline,.8);
    if(['neutral','happy','laughing','excited','in-love','asleep','sad','embarrassed','tired'].includes(mood)) path(ctx,'M4 -45 q1.5-1.7 3 0',null,outline,.88);
    else oval(ctx,6,-44.5,.84,1.16,outline);
    if(juju) {
      oval(ctx,3,-39,2.5,2.45,'#f8d99d','#f4c17f',.55);
      path(ctx,'M1.3 -40.2 q1.5-1.5 3.1-.6',null,'#ffebbf',.68);
    }
    if(['laughing','excited','surprised','in-love'].includes(mood)) oval(ctx,8,-37.5,1.4,1.25,outline);
    else path(ctx,mood==='sad'||mood==='worried'?'M6 -37 q1.5 -1 3 .1':'M6 -38 q1.5 1.5 3 .1',null,outline,.78);
  }

  function handPositions(pose,phase,walk,progress) {
    const sway=Math.sin(phase);
    const reach=(x,y,farX=-10.1,farY=-17.3)=>[{x:farX,y:farY},{x,y}];
    switch(pose) {
      case 'run': return reach(11+walk*3,-17+walk*5,-11+walk*3,-17-walk*5);
      case 'walk': return reach(11+walk*2,-15+walk*2,-11+walk*2,-15-walk*2);
      case 'sweep':
      case 'mop': return reach(11+sway*3,-18,3+sway*2,-24);
      case 'fish':
      case 'cast':
      case 'reel': return reach(11+(pose==='cast'?5*sway:0),-20-5*sway,1,-21);
      case 'carry':
      case 'ingredients': return reach(8,-19,-8,-18);
      case 'wipe': return reach(14+3*sway,-20);
      case 'till': return reach(12+3*sway,-22,5,-24);
      case 'plant':
      case 'pick':
      case 'clear':
      case 'harvest': return reach(13,-14+7*Math.sin(progress*Math.PI),-10,-19);
      case 'water': return reach(14,-21+sway*2,5,-20);
      case 'repair': return reach(13,-22+4*sway,-9,-19);
      case 'hang': return reach(11,-37+2*sway,-3,-26);
      case 'cook':
      case 'prep':
      case 'dishes':
      case 'wash':
      case 'fold': return reach(14+2*sway,-21+2*Math.cos(phase),2,-20);
      case 'eat': {
        const lift=(sway+1)/2;
        return reach(11-lift*5,-12-lift*10,-10,-14);
      }
      case 'tea': {
        const lift=(sway+1)/2;
        return reach(11-lift*6,-13-lift*13,-9,-12);
      }
      case 'sit': return reach(10,-10,-10,-10);
      case 'celebrate': return reach(16,-31+sway*2,-16,-31-sway*2);
      case 'give-gift': return reach(12+9*Math.sin(progress*Math.PI),-19-3*Math.sin(progress*Math.PI));
      case 'receive-gift': return reach(10+10*Math.sin(progress*Math.PI),-17-5*Math.sin(progress*Math.PI));
      case 'linked': return reach(12,-17,-12,-17);
      case 'embrace': return reach(12,-23,-8,-23);
      default: return reach(11.4,-14.7,-11.4,-14.7);
    }
  }

  function arm(ctx,fabric,side,hand) {
    const start={x:side*7.0,y:-28};
    const cuff={x:start.x+(hand.x-start.x)*.44+side*1.35,y:start.y+(hand.y-start.y)*.44};
    // The torso covers the shoulder seam. The cuff and hand share one arm silhouette.
    const motion=`M${start.x} ${start.y} Q${cuff.x} ${cuff.y} ${hand.x} ${hand.y}`;
    path(ctx,motion,null,outline,6.1);
    path(ctx,motion,null,skin,4.55);
    path(ctx,`M${start.x} ${start.y} L${cuff.x} ${cuff.y}`,null,outline,7.85);
    path(ctx,`M${start.x} ${start.y} L${cuff.x} ${cuff.y-.42}`,null,fabric.shirt,6.2);
    oval(ctx,hand.x,hand.y,2.85,2.85,skin,outline,.76);
    return cuff;
  }

  function costume(ctx,person,view,seated,walk,normalFacing,feet,floorSeat) {
    const juju=person.id==='juju';
    const side=view==='side';
    const back=view==='back';
    const waist=seated?-16.4:-18.7;
    const hem=side?8.1:juju?10.1:10.6;
    const hemSwing=feet?0:walk*1.3;
    const bend=seated?3.8:0;
    const [far,near]=floorSeat?[[-4,-2],[5,-2]]:
      feet??[[-4.2+bend-walk*2.25,-2.0+walk*1.15],[4.5+bend+walk*2.25,-1.9-walk*1.15]];
    oval(ctx,...far,4,2.65,skin,outline,.82);
    oval(ctx,...near,4.05,2.7,skin,outline,.82);
    if(floorSeat) {
      path(ctx,'M-8 -16.4 Q0 -18 8 -16.4 L13 -8 Q16 -3 9 -2 Q1 1 -11 -2 Q-16 -4 -12 -9Z',person.skirt);
      path(ctx,'M-10 -7 Q-4 -9 7 -3 M10 -7 Q4 -9 -4 -3',null,person.skirtDark,.84);
    } else if(seated) {
      path(ctx,'M-8 -16.4 Q0 -18 8 -16.4 L12 -11 Q15 -9 13 -4.2 Q5 -.7 -4.5 -3 L-8 -6 Q-9 -10 -8 -16.4Z',person.skirt);
      path(ctx,'M-2 -15 Q0 -11 6 -9 Q9 -6 8 -3.8 M5 -12 Q9 -11 11 -8',null,person.skirtDark,.84);
    } else {
      path(ctx,`M-8 ${waist} Q0 ${waist-1.6} 8 ${waist} L${hem+hemSwing} -4.4 Q3.5 -.15 -4.5 -2.1 Q-8 -2.3 ${-hem+hemSwing} -4.45Z`,person.skirt);
      const fold=back?1.4:side?-.5:-2.8;
      path(ctx,`M${fold} ${waist+.7} Q${fold-1} ${waist+7} ${fold+1.5+hemSwing} -3.6 M${hem-2.6} ${waist+1.4} l1.3 7.7`,null,person.skirtDark,.83);
    }
    oval(ctx,0,-31.6,4.6,3.6,back?shade:skin,outline,.77);
    const width=side?7.8:9.2;
    path(ctx,`M-5.6 -32.7 Q-${width} -32.4 -${width} -26.9 L-${width-1.05} ${waist} Q1 ${waist+3} ${width-1.1} ${waist-.3} L${width} -27 Q${width-1.2} -32.1 5.3 -32.7 Q.8 -28.3 -5.6 -32.7Z`,person.shirt,null);
    path(ctx,`M-${width-.4} -29.9 Q-${width-1.4} -32.1 -5.6 -32.7 Q.8 -28.3 5.3 -32.7 Q${width-1.2} -32.1 ${width-.35} -29.9
      M-${width-.4} -22.8 L-${width-1.05} ${waist} Q1 ${waist+3} ${width-1.1} ${waist-.3} L${width-.3} -22.7`,null);
    path(ctx,`M${width-2} -26 Q${width-2.8} -21.8 ${width-2} ${waist-.35}`,null,person.shaded,.8);
    if(!juju&&!back) {
      const knot=normalFacing==='front'?1.0:side?5:2.3;
      oval(ctx,knot,waist+.9,2.7,1.72,'#607147','#4d472d',.69);
    }
  }

  function sleep(ctx,person,state) {
    // Draw a reclining body on the bed's existing anchor. Bedding belongs to the room.
    path(ctx,'M1 -32 Q8 -34 20 -29 L25 -20 Q21 -15 13 -18 L1 -22Z',person.skirt);
    path(ctx,'M6 -27 Q12 -26 22 -20',null,person.skirtDark,.86);
    oval(ctx,23.5,-21,3.9,2.5,skin,outline,.72);
    path(ctx,'M-10 -32 Q-3 -35 5 -33 Q6 -28 3 -22 Q-3 -22 -10 -24Z',person.shirt);
    path(ctx,'M-6 -25 Q-2 -22 0 -25',null,skin,3);
    ctx.save();
    ctx.translate(-14,-27);
    ctx.rotate(-.24);
    if(!imageAt(ctx,state.head,0,1,imageAnchors.head)) {
      ctx.translate(0,32.75);
      sideHead(ctx,person.id==='juju','asleep');
    }
    ctx.restore();
  }

  function drawProp(ctx, pose, hand, clock, tension=0, clearingTool) {
    const {x,y}=hand;
    if(pose==='fish'||pose==='reel'||pose==='cast') {
      const lift=pose==='reel'||pose==='cast'?Math.sin(Math.min(1,clock/5)*Math.PI)*9:0;
      const tip={x:x+11+tension*2,y:y-23-lift+tension};
      path(ctx,`M${x-7} ${y+12} Q${x+4} ${y-15-lift-tension*3} ${tip.x} ${tip.y}`,null,'#775844',1.75);
      path(ctx,`M${x-3} ${y+4} l4 -8`,null,'#b68e65',2.6);
      oval(ctx,x+2,y-1,2.45,2.2,'#b6b39b','#75634d',.75);
      return tip;
    }
    if(pose==='tea') {
      path(ctx,`M${x-3.5} ${y-7}h7l-1 5h-5z`,'#f1dfbd',outline,.75);
      oval(ctx,x,y-7,3.5,1,'#bd8054',outline,.65);
    }
    if(pose==='wipe') {
      path(ctx,`M${x-4} ${y-1} q5 -3 9 0 l3 4 q-5 3 -10 1Z`,'#d5ad80','#896746',.84);
      path(ctx,`M${x-1} ${y-1} l4 3`,null,'#edcca0',.83);
    }
    if (pose === 'sweep' || pose === 'mop') {
      const floorX=x+9+Math.sin(clock)*6;
      path(ctx,`M${x-5} ${y-21} L${floorX} -1`,null,outline,3.2);
      path(ctx,`M${x-5} ${y-21} L${floorX} -1`,null,'#c59765',1.9);
      ctx.save();
      ctx.translate(floorX,0);
      if(pose==='sweep') {
        path(ctx,'M-2 -7 Q0 -9 2 -7 L11 4 Q2 9 -6 5Z','#d9ae58','#936638',.85);
        path(ctx,'M-1 -5 L-5 5 M0 -5 L-2 6 M1 -5 L2 6 M2 -4 L6 6 M2 -4 L9 4',null,'#9b6b3d',.63);
        path(ctx,'M-2 -6 Q0 -4 3 -6',null,'#a85442',1.25);
      } else {
        path(ctx,'M-2 -3 Q2 -7 6 -4 L10 3 Q9 6 6 4 Q4 7 2 4 Q0 6 -2 4 Q-5 6 -5 3Z','#bdcac1','#5c7d75');
        path(ctx,'M0 -2 L-1 4 M3 -2 L4 4 M5 -2 L8 4',null,'#789593',.71);
      }
      ctx.restore();
    }
    if(pose==='clear'&&['axe','hammer','sickle'].includes(clearingTool)) {
      ctx.save();
      ctx.translate(x,y);
      ctx.rotate(.44*Math.sin(clock*1.8));
      path(ctx,'M-3 6 L6 -11',null,'#77543a',2.4);
      if(clearingTool==='axe') path(ctx,'M3 -12 l8 -3 4 7 -12 2Z','#b5bbab',outline,.75);
      if(clearingTool==='hammer') path(ctx,'M2 -13 l10 2 -1 4 -10-2Z','#acac9d',outline,.75);
      if(clearingTool==='sickle') path(ctx,'M5 -10 Q15 -9 16 -18 Q20 -9 10 -6Z','#c5c6af',outline,.75);
      ctx.restore();
    } else if (['pick','clear'].includes(pose) && clock>2) path(ctx,`M${x-2} ${y-4}l4-2 4 3-1 4-4 2-4-3Z`,'#ebd9b1',outline,.75);
    if (pose==='till') {
      const tip=x+12+Math.sin(clock)*5;
      path(ctx,`M${x-4} ${y-15} L${tip} -1 M${tip} -1 l8-1`,null,outline,3);
      path(ctx,`M${x-4} ${y-15} L${tip} -1`,null,'#caa171',1.5);
    }
    if (pose==='plant') {
      oval(ctx,x+2,y+2,4,3,'#d8b47b',outline,.8);
      oval(ctx,x+3,y+9+Math.sin(clock)*2,1.2,1.4,'#854d35');
    }
    if (pose==='water') {
      path(ctx,`M${x-4} ${y-2} l9-3 5 7-2 5-10 1Z M${x+8} ${y} l9 1 3-3`,'#8daaa0',outline,1);
      for(const [dx,dy] of [[21,1],[23,4],[24,8],[21,13]]) {
        oval(ctx,x+dx,y+dy+(clock%2)*2,1.2,1.7,'#add0c9');
      }
    }
    if (pose==='cook'||pose==='prep'||pose==='eat') {
      path(ctx,`M${x-4} ${y+2} l10-10`,null,'#956444',2.0);
      oval(ctx,x+7,y-9,3,2.2,'#bd8a62',outline,.8);
    }
    if (pose==='dishes') {
      oval(ctx,x+2,y+2,6,3.4,'#eddbb0',outline,.8);
      path(ctx,`M${x-2} ${y-3}q3-3 7 0v3q-3 1-7 0Z`,'#d1b467',outline,.6);
    }
    if(['wash','fold','hang'].includes(pose)) path(ctx,`M${x-6} ${y}q4 1 7-1l6 2-2 6-8 1-4-4Z`,
      pose==='wash'?'#a0b7a9':'#d99983',outline,.72);
    if(pose==='repair') {
      path(ctx,`M${x-3} ${y+4} l6 -13`,null,'#89603e',2.15);
      path(ctx,`M${x} ${y-11} l7 3 -1 3 -7-3Z`,'#b9b5a0',outline,.75);
    }
    if(pose==='harvest') {
      oval(ctx,x+1,y-4,3.4,3.8,'#d89164',outline,.7);
      path(ctx,`M${x+1} ${y-7} q3 -5 5 -3 M${x+1} ${y-7} q-4 -4 -5 -2`,null,'#778d58',1.2);
    }
  }

  function drawHeld(ctx,person,pose,near,progress) {
    const carried=pose==='fold'?(person.carried??[]).filter(item=>item.kind!=='laundry'):person.carried??[];
    if(person.dampCarry&&!['bath','wash','fold','hang'].includes(pose)) HouseArt.carriedLaundry(4,-10,.66);
    for(const [index,item] of carried.entries()) {
      if(item.kind==='harvest') HouseArt.carriedProduce(item,near.x+2,near.y);
      else if(item.kind==='goods') HouseArt.looseItem(item,near.x+2,near.y+5);
      else if(item.kind==='laundry') HouseArt.carriedLaundry(5-index*12,-10+index*2,.66);
    }
    if(person.action?.gift&&((pose==='give-gift'&&progress<.5)||(pose==='receive-gift'&&progress>=.5))) {
      PlantResourceArt.draw(ctx,person.action.gift,near.x+2,near.y-3,17);
    }
    if(person.heldFish) HouseArt.drawFish(near.x+4,near.y-1,person.heldFish.species,
      person.heldFish.size==='Large'?.85:person.heldFish.size==='Medium'?.73:.60);
    if(person.mealCarry) HouseArt.servingBowl(near.x+1,near.y-1,.78);
    if(person.plateCarry?.length) HouseArt.carriedPlates(person.plateCarry,near.x,near.y+1);
  }

  function draw(ctx,point,person,now,active,fishing=false,visual={}) {
    const still=visual.reduceMotion||preferStill.matches;
    const runReady=!person.running||CharacterAssets.runFrames[person.id]?.every(VisualPacks.ready);
    const state=CharacterVisual.resolve(person,now,{runReady,...visual,forceRig:visual.floorSeat||visual.forceRig,fishing,reduceMotion:still});
    const {pose,view,mirror,seated,mood,elapsed,frame}=state;
    const juju=person.id==='juju';
    const wear=juju&&!state.outfitId&&(state.sharedBody||pose==='run')?{...person,...gentleClothes}:person;
    const walk=state.sharedBody?state.step.swing:pose==='run'?Math.sin(frame*Math.PI/4):Math.sin(state.steps);
    const pop=pose==='celebrate'&&!still?Math.sin(Math.min(1,elapsed/760)*Math.PI)*3.5:0;
    const bob=still||state.sharedBody?0:state.moving?Math.abs(walk)*1.02:Math.sin((state.clock+(juju?0:534))*.003)*.42;
    const timed=pose==='cast'||pose==='reel'||pose==='pick'||pose==='hang'||pose==='harvest'||pose==='repair'||pose==='clear';
    const phase=still?0:pose==='fish'?state.clock*.003:timed?frame/state.animation.frameCount*Math.PI*2:state.elapsed*.010;
    const bag=state.wearBag&&pose!=='sleep';
    const seatLift=seated?Math.max(0,(visual.seatHeight??15)-13):0;
    const cycle=elapsed/(state.animation.frameCount*state.animation.frameDuration);
    const progress=still?.55:person.action?.quick?cycle%1:state.progress;

    ctx.save();
    ctx.translate(point.x,point.y);
    if(visual.worldScale&&visual.worldScale!==1) ctx.scale(visual.worldScale,visual.worldScale);
    ctx.lineCap='round';
    ctx.lineJoin='round';
    if(!seated&&pose!=='sleep') {
      oval(ctx,0,1,13,4.7,'#5b463c38');
      if(active) {
        const tint=juju?'#a75e44':'#397671';
        oval(ctx,0,1,12.6,5.1,'#fff1cd72','#fff4d7',1.65);
        oval(ctx,0,1,14.4,6.25,null,tint,1.65);
        const pulse=Math.max(0,1-(now-(person.switchAt??-Infinity))/570);
        if(pulse>0&&!still) {
          ctx.globalAlpha=pulse;
          oval(ctx,0,1,14+(1-pulse)*9,6+(1-pulse)*3,null,tint,1.25);
          ctx.globalAlpha=1;
        }
      }
    }
    if(state.runCel&&VisualPacks.draw(ctx,state.runCel,0,0,{
      scale:state.runCel.scale,flip:mirror!==state.runCel.facing,
      fabric:!visual.sourceFrames&&(state.outfitId||juju)?wear:null,
    })) {
      ctx.restore();
      return state;
    }
    const sprite=state.sprite;
    const height=pose==='sleep'&&!visual.sourceFrames?18:seatLift;
    const pillow=sprite?.head&&visual.pillow;
    const x=pillow?pillow.x-point.x:0;
    const y=pillow?pillow.y-point.y-3:-height;
    const ready=sprite&&(state.animation.frameCount===1||VisualPacks.clipReady(state.animation.selection.clip.frames));
    if(ready&&VisualPacks.draw(ctx,sprite.art,x,y,{
      ...sprite,anchor:pillow?sprite.head:sprite.anchor,mask:CharacterPackPoses.mask(sprite.mask),
      gentleSmile:mood==='neutral'&&!visual.sourceFrames,
      fabric:state.outfitId&&!visual.sourceFrames?person:null,
    })) {
      if(bag&&!sprite.bakedBag) ShoulderBag.draw(ctx,state.facing,state.steps);
      if(!visual.sourceFrames&&pose!=='sleep') {
        ctx.save();
        ctx.translate(0,-height);
        ctx.scale(mirror,1);
        const [,near]=handPositions(pose,phase,walk,progress);
        drawHeld(ctx,person,pose,near,progress);
        ctx.restore();
      }
      ctx.restore();
      return {...state,tip:sprite.tip};
    }
    if(pose==='sleep') {
      sleep(ctx,person,state);
      ctx.restore();
      return state;
    }
    ctx.translate(0,-seatLift-bob-pop);
    ctx.scale(mirror,1);
    const [far,near]=handPositions(pose,phase,walk,progress);
    const useTool=!['idle','walk','run','sit','talk','linked','embrace','carry','ingredients','celebrate'].includes(pose);
    arm(ctx,wear,-1,far);
    const cuff=arm(ctx,wear,1,near);
    costume(ctx,wear,view,seated,walk,state.facing,state.sharedBody?state.step.feet:null,visual.floorSeat);
    if(bag) {
      ctx.save();
      ctx.scale(mirror,1);
      ShoulderBag.draw(ctx,state.facing,state.steps);
      ctx.restore();
    }
    const tip=useTool?drawProp(ctx,pose,near,phase,visual.tension,person.action?.item?.tool):null;
    if(useTool||pose==='carry'||pose==='ingredients') {
      path(ctx,`M${cuff.x} ${cuff.y} Q${near.x+1} ${near.y-1} ${near.x} ${near.y}`,null,skin,3.5);
      oval(ctx,near.x,near.y,2.6,2.63,skin,outline,.7);
    }
    const caring=person.cover?.lean??0;
    const bow=['pick','clear','harvest'].includes(pose)?2.1*Math.sin(progress*Math.PI):0;
    if(view==='side'&&mood!=='neutral') sideHead(ctx,juju,mood);
    else if(!imageAt(ctx,state.head,caring*2.3+bow,-31.75+bow-(state.sharedBody?state.step.lift:0),imageAnchors.head)) {
      if(!imageAt(ctx,CharacterAssets.head(person.id,view,'neutral'),0,-31.75,imageAnchors.head)) sideHead(ctx,juju,mood);
    }
    drawHeld(ctx,person,pose,near,progress);
    ctx.restore();
    return tip?{...state,tip:{x:tip.x*mirror,y:tip.y-seatLift-bob-pop}}:state;
  }

  return {profiles,draw};
})();
