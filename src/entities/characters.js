'use strict';

const Feelings = (() => {
  const reactions = new Map();
  function express(id, name, until) { reactions.set(id, { name, until }); }
  function get(person, now) {
    if (person.sleeping || person.rest?.item.pose === 'sleep'&&person.rest.remaining>0) return 'sleepy';
    const reaction = reactions.get(person.id);
    if (reaction && reaction.until > now) return reaction.name;
    return CharacterEnergy.low(person.energy) ? 'tired' : 'neutral';
  }
  function portrait(id, mood) {
    const image = mood === 'happy' && id === 'juju' ? 'smile' : mood;
    const extension = mood === 'neutral' || mood === 'sleepy' ? 'svg' : 'png';
    return `assets/${id}-${image}.${extension}`;
  }
  function clear() { reactions.clear(); }
  return { express, get, portrait, clear };
})();

const PeopleArt = (() => {
  const profiles = [
    { id: 'juju', name: 'Juju', shirt: '#f4ebdc', shaded: '#dfcfc0', skirt: '#c75235', skirtDark: '#a6412d' },
    { id: 'thithi', name: 'Thihan', shirt: '#87aca9', shaded: '#68918f', skirt: '#43545a', skirtDark: '#324248' },
  ];
  const images = new Map();
  for (const {id} of profiles) {
    for (const emotion of ['neutral','happy','puzzled','tired','sleepy','celebrate']) {
      const src = Feelings.portrait(id, emotion);
      if (images.has(src)) continue;
      const image = new Image();
      image.src = src;
      images.set(src,image);
    }
  }
  const outline = '#62432d';
  const skin = '#f3a674';
  const darkerSkin = '#db8d62';
  const hair = '#35241a';
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

  function path(ctx, data, fill, stroke = outline, size = 1) {
    const shape = new Path2D(data);
    if (fill) { ctx.fillStyle = fill; ctx.fill(shape); }
    if (stroke) { ctx.strokeStyle=stroke; ctx.lineWidth=size; ctx.stroke(shape); }
  }

  function oval(ctx,x,y,rx,ry,fill,stroke=null, weight=1) {
    ctx.beginPath();
    ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2);
    if (fill) {ctx.fillStyle=fill; ctx.fill();}
    if (stroke) {ctx.strokeStyle=stroke;ctx.lineWidth=weight;ctx.stroke();}
  }

  function imageAt(ctx, src, x, y, width, maxHeight) {
    const image = images.get(src);
    if (!image || !image.complete || !image.naturalWidth) return false;
    const scale = Math.min(width / image.naturalWidth, maxHeight / image.naturalHeight);
    const drawWidth = image.naturalWidth * scale;
    const height = image.naturalHeight * scale;
    ctx.drawImage(image, x - drawWidth / 2, y - height, drawWidth, height);
    return true;
  }

  function backHead(ctx, juju) {
    if (juju) {
      path(ctx,'M-12 -49 Q-18 -59 -22 -54 Q-26 -50 -23 -45 Q-19 -41 -15 -45Z',hair);
      path(ctx,'M12 -50 Q17 -58 22 -55 Q26 -51 23 -46 Q20 -43 15 -46Z',hair);
      path(ctx,'M-17 -51 q1 2 1 4 M17 -51 q-1 2 -1 4',null,'#e5a650',1.65);
    }
    oval(ctx,-13,-38.5,3.2,4.1,skin,outline,.9);
    oval(ctx,13,-38.5,3.2,4.1,skin,outline,.9);
    path(ctx,'M-13 -39 Q-17 -54 -7 -58 Q4 -61 12 -54 Q17 -48 14 -39 L11 -35 Q5 -34 4 -37 Q-3 -33 -6 -36Z',hair);
    path(ctx,'M-10 -50 Q-7 -54 -3 -55 M1 -55 q8 0 11 6',null,'#63402b',.95);
    path(ctx,'M-12 -40 Q-5 -34 0 -37 Q6 -34 12 -39 L11 -34 Q3 -28 -8 -32Z',darkerSkin,outline,.85);
  }

  function arm(ctx, profile, side, end, phase) {
    const s=side;
    const shoulder={x:s*8.8,y:-27};
    const bend={x:(shoulder.x+end.x)/2+s*1.8,y:(shoulder.y+end.y)/2+phase};
    const arc=`M${shoulder.x} ${shoulder.y} Q${bend.x} ${bend.y} ${end.x} ${end.y}`;
    path(ctx,arc,null,outline,6.1);
    path(ctx,arc,null,skin,4.2);
    path(ctx,`M${s*8.3} -27 L${(shoulder.x*.57 + bend.x*.43)} ${(shoulder.y*.57+bend.y*.43)}`,null,outline,7.1);
    path(ctx,`M${s*8.3} -27 L${(shoulder.x*.57 + bend.x*.43)} ${(shoulder.y*.57+bend.y*.43)}`,null,profile.shirt,5.2);
    oval(ctx,end.x,end.y,3,2.8,skin,outline,.72);
  }

  function drawProp(ctx, pose, hand, clock) {
    const {x,y}=hand;
    if(pose==='fish'||pose==='reel'||pose==='cast') {
      const lift=pose==='reel'||pose==='cast'?Math.sin(Math.min(1,clock/5)*Math.PI)*9:0;
      path(ctx,`M${x-7} ${y+12} Q${x+4} ${y-15-lift} ${x+11} ${y-23-lift}`,null,'#775844',1.75);
      path(ctx,`M${x-3} ${y+4} l4 -8`,null,'#b68e65',2.6);
      oval(ctx,x+2,y-1,2.45,2.2,'#b6b39b','#75634d',.75);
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
        path(ctx,'M-2 -5 Q3 -7 5 -3 L10 2 Q4 7 -3 4Z','#d6ab62');
        path(ctx,'M1 -1 L0 4 M4 -1 L5 4 M6 0 L8 3',null,'#9b6b3d',.71);
      } else {
        path(ctx,'M-2 -3 Q2 -7 6 -4 L10 3 Q9 6 6 4 Q4 7 2 4 Q0 6 -2 4 Q-5 6 -5 3Z','#bdcac1','#5c7d75');
        path(ctx,'M0 -2 L-1 4 M3 -2 L4 4 M5 -2 L8 4',null,'#789593',.71);
      }
      ctx.restore();
    }
    if (pose==='pick' && clock>3) path(ctx,`M${x-2} ${y-4}l4-2 4 3-1 4-4 2-4-3Z`,'#ebd9b1',outline,.75);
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
    if (pose==='cook') {
      path(ctx,`M${x-4} ${y+2} l10-10`,null,'#956444',2.0);
      oval(ctx,x+7,y-9,3,2.2,'#bd8a62',outline,.8);
    }
    if (pose==='dishes') {
      oval(ctx,x+2,y+2,6,3.4,'#eddbb0',outline,.8);
      path(ctx,`M${x-2} ${y-3}q3-3 7 0v3q-3 1-7 0Z`,'#d1b467',outline,.6);
    }
    if(pose==='wash' || pose==='fold') path(ctx,`M${x-6} ${y}q4 1 7-1l6 2-2 6-8 1-4-4Z`,
      pose==='wash'?'#a0b7a9':'#d99983',outline,.72);
  }

  function draw(ctx,point,person,now,active,fishing=false) {
    const juju=person.id==='juju';
    const cover=person.cover;
    const face=cover?(cover.blink?'sleepy':cover.emotion):Feelings.get(person,now);
    const casting=fishing&&now-person.castAt<450;
    const pose=person.sleeping?'sleep':person.rest?.item.pose ?? person.action?.pose ?? person.householdPose ??
      (fishing?casting?'cast':'fish':(person.carried.length||person.dampCarry) ? 'carry' : person.moving ? 'walk':'idle');
    const elapsed=casting?now-person.castAt:person.action ? now-person.action.start : now;
    const clock=elapsed*.011;
    const time=now+ (juju?0:601);
    const puzzledGlance = face === 'puzzled' && !person.moving && !person.action;
    const back = !puzzledGlance && (person.facing === 'nw' || person.facing === 'ne');
    const flip = person.facing === 'sw' || person.facing === 'nw' ? -1 : 1;
    const moving = !!person.moving && !person.action;
    const walk= moving ? Math.sin(person.stride*5.7) : 0;
    const bounce= reduced || person.still ? 0 : moving ? Math.abs(walk)*2.1 : Math.sin(time*.0038)*.52;

    ctx.save();
    ctx.translate(point.x,point.y);
    ctx.lineCap='round';
    ctx.lineJoin='round';
    if (pose!=='sit' && pose!=='sleep') {
      oval(ctx,0,1,13,5,'#5b463c38');
      if (active) {
        const tint=juju?'#a75e44':'#397671';
        const switched=Math.max(0,1-(now-person.switchAt)/570);
        oval(ctx,0,1,12.6,5.1,'#fff1cd72','#fff4d7',1.7);
        oval(ctx,0,1,14.4,6.25,null,tint,1.65);
        if(!reduced&&switched>0) {
          ctx.globalAlpha=switched;
          oval(ctx,0,1,14+(1-switched)*11,6+(1-switched)*4,null,tint,1.4);
          ctx.globalAlpha=1;
        }
      }
    }
    if (pose==='celebrate') {
      const jump = reduced ? 0 : Math.sin(Math.min(Math.PI,elapsed/730*Math.PI))*9.6;
      if (imageAt(ctx,Feelings.portrait(person.id,'celebrate'),0,-jump,juju?39:38,56)) {
        ctx.restore();
        return;
      }
    }

    const seated=pose==='sit';
    const asleep=pose==='sleep';
    if (asleep) {
      ctx.translate(-2,-35);
      ctx.rotate(-1.05);
    } else if (seated) ctx.translate(1,-14);
    ctx.scale(flip,1);
    ctx.translate(0,-bounce);
    if (pose==='pick') {
      ctx.translate(3,Math.sin(Math.min(elapsed/900,1)*Math.PI)*10);
      ctx.rotate(Math.sin(Math.min(elapsed/900,1)*Math.PI)*.27);
    }
    if (pose==='sweep' || pose==='mop') ctx.rotate(reduced?0:Math.sin(clock)*.075);

    const f=seated?4:walk*3.2;
    oval(ctx,-5-f, -1+walk*1.9,4.3,2.9,skin,outline,.86);
    oval(ctx, 5+f, -1-walk*1.9,4.3,2.9,skin,outline,.86);
    const hem=(moving?walk*2.2:0)+(seated?3:0);
    const top=seated?-15:-19;
    path(ctx,`M-7 ${top} Q0 ${top-2} 8 ${top} L${11+hem} -4 Q7 0 0 -3 Q-5 0 ${-10+hem*.67} -4Z`,person.skirt);
    path(ctx,`M1 ${top+1} Q3 ${top+8} ${3+hem*.8} -4`,null,person.skirtDark,1.06);
    path(ctx,`M-7 ${top+.5} Q-5 ${top+9} ${-7+hem*.58} -5`,null,person.skirtDark,.72);
    path(ctx,`M-6 -32 Q-10 -29 -9 -23 L-8 ${top-.2} Q-1 ${top+3} 8 ${top} L10 -28 Q7 -33 4 -33Z`,person.shirt);
    path(ctx,`M5 -29 Q7 -23 7 ${top-.5} L4 ${top+.4}`,null,person.shaded,.94);
    if(!juju) oval(ctx,3,top+.5,2.8,1.7,'#52633f','#4b4932',.65);

    const work = ['sweep','mop','pick','cook','dishes','wash','fold','till','plant','water','fish','reel','cast','wipe'].includes(pose);
    const left = {x:-11+(work?2:walk*2),y:seated?-14:work?-17:-17-walk*2.2};
    const right = {x:11+(pose==='wipe'?3+Math.sin(clock)*6:work?4:walk*2.1),y:seated?-14:work?-18+Math.sin(clock)*4:-17+walk*2.4};
    if(pose==='carry'){left.x=-8;left.y=-18;right.x=10;right.y=-18;}
    if(pose==='pick')right.y=-8+Math.cos(clock)*3;
    if(cover?.linked) {
      if(juju) { right.x=13; right.y=-18; }
      else { left.x=-13; left.y=-18; }
    }
    if(cover?.embrace&&!juju) { right.x=-12; right.y=-22; }

    if (back && !asleep && !seated) {
      drawProp(ctx,pose,right,clock);
      arm(ctx,person,-1,left,.8);
      arm(ctx,person,1,right,1.8);
      backHead(ctx,juju);
    } else {
      oval(ctx,0,-32.1,4,4.2,skin,outline,.83);
      const src = Feelings.portrait(person.id,face);
      const neutral = Feelings.portrait(person.id,'neutral');
      const width = juju ? 43 : 32;
      ctx.save();
      if(cover?.lean) {
        ctx.translate(4*cover.lean,-31);
        ctx.rotate(cover.lean*.34);
        ctx.translate(0,31);
      }
      if (!imageAt(ctx,src,0,-30.5,width,28) && !imageAt(ctx,neutral,0,-30.5,width,28)) backHead(ctx,juju);
      ctx.restore();
      arm(ctx,person,-1,left,1.8);
      drawProp(ctx,pose,right,clock);
      arm(ctx,person,1,right,2.15);
    }

    const carried=pose==='fold'?person.carried.filter(item=>item.kind!=='laundry'):person.carried;
    if(person.dampCarry) HouseArt.carriedBasket(5,-10,.68,{kind:'laundry'});
    carried.forEach((item,index)=>HouseArt.carriedBasket(5-index*12,-10+(index*2),.67,item));
    if (pose==='dishes' || pose==='wash' || pose==='cook') {
      for(let i=0;i<4;i++) {
        const t=(elapsed/760+i*.23)%1;
        ctx.globalAlpha=(1-t)*.75;
        oval(ctx,14+i*3+Math.sin(t*5+i)*3,-25-t*18,2.3+t,1.8+t,
          pose==='cook'?'#fff3cf':'#e2f0db',pose==='cook'?null:'#8ba79d',.65);
      }
      ctx.globalAlpha=1;
    }
    ctx.restore();

    if (face==='puzzled' || (asleep && (person.sleeping||person.rest?.remaining>0))) {
      ctx.save();
      ctx.translate(point.x+(asleep?6:17),point.y-(asleep?45:65));
      oval(ctx,0,0,7.4,7.4,'#fbf0d2','#a38a63',.9);
      ctx.font='700 11px Georgia';
      ctx.textAlign='center';
      ctx.textBaseline='middle';
      ctx.fillStyle='#805d44';
      ctx.fillText(asleep?'z':'?',0,.1);
      ctx.restore();
    }
  }
  return { profiles, draw };
})();
