'use strict';

const LuckyArt = (() => {
  const ink='#674d3d';
  const shapes=new Map();
  function path(ctx,shape,fill,outline=ink,width=.87) {
    let form=shapes.get(shape);
    if(!form) {form=new Path2D(shape);shapes.set(shape,form);}
    if(fill) {ctx.fillStyle=fill;ctx.fill(form);}
    if(outline) {ctx.strokeStyle=outline;ctx.lineWidth=width;ctx.stroke(form);}
  }

  function oval(ctx,x,y,rx,ry,fill,outline) {
    ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2);
    ctx.fillStyle=fill;ctx.fill();
    if(outline) {ctx.strokeStyle=outline;ctx.lineWidth=.86;ctx.stroke();}
  }

  const atlases=Object.fromEntries(Object.entries(PetSpriteManifest.atlases).map(([name,meta])=>{
    const image=new Image();
    image.decoding='async';
    image.src=`${meta.file}?v=lucky-assets1`;
    return [name,{...meta,image}];
  }));
  const poses=Object.fromEntries(['idle_front','idle_back','walk','run','sit','sleep','eat','wag'].map(name=>{
    const clip=VisualPacks.clip('Lucky',name);
    const [frame]=clip.frames;
    VisualPacks.warm(clip.frames);
    return [name,{art:VisualPacks.get(frame.id),anchor:frame.anchor,scale:clip.scale}];
  }));
  const portraitReady=()=>VisualPacks.ready(poses.sit.art)&&VisualPacks.ready(poses.wag.art);

  function sprite(ctx,atlas,index,x=0,y=0,flip=false,zoom=1) {
    const {image,columns,cell:[w,h],anchor:[ax,ay],scale}=atlases[atlas];
    if(!image.complete||!image.naturalWidth) return;
    const size=scale*zoom;
    ctx.save();
    ctx.translate(x,y);
    if(flip) ctx.scale(-1,1);
    ctx.drawImage(image,index%columns*w,Math.floor(index/columns)*h,w,h,-ax*size,-ay*size,w*size,h*size);
    ctx.restore();
  }

  function frame(clip,time) {
    const index=Math.floor(Math.max(0,time)*(clip.fps??1)/1000);
    return clip.frames[index%clip.frames.length];
  }

  function bowl(ctx,point,kind,filled) {
    sprite(ctx,'accessories',PetSpriteManifest.accessories[filled?kind:'empty'],point.x,point.y);
  }

  function doghouse(ctx,point,repaired,state,time) {
    ctx.save();
    ctx.translate(point.x,point.y);
    oval(ctx,16,1,43,10,'#50412c28');
    sprite(ctx,'doghouse',PetSpriteManifest.doghouse[repaired?'repaired':'damaged'],11,8);
    if(state&&Lucky.insideDoghouse(state,repaired)) {
      ctx.save();
      ctx.translate(11,8);
      ctx.beginPath();
      ctx.moveTo(-22,-8);
      ctx.lineTo(-22,-25);
      ctx.quadraticCurveTo(-11,-42,1,-22);
      ctx.lineTo(1,-5);
      ctx.closePath();
      ctx.clip();
      ctx.translate(-11,-8);
      ctx.scale(.56,.56);
      dog(ctx,{x:0,y:0},{...state,facing:'left'},time);
      ctx.restore();
    }
    ctx.restore();
  }

  function luckyPose(state,joyful) {
    if(state.activity==='sleep') return 'sleep';
    if(state.activity==='eat'||state.activity==='drink') return state.activity;
    if(state.activity==='bark') return 'bark';
    const wary=state.worried??(state.stage&&state.stage!=='adopted'&&!state.care?.pet);
    if(wary&&!['walk','follow','run'].includes(state.activity)) return 'wary';
    if(['walk','run','follow'].includes(state.activity)) {
      if(['ne','nw','back'].includes(state.facing)) return 'walkBack';
      return state.activity==='run'?'run':'walkFront';
    }
    if(state.activity==='play') return 'play';
    if(state.activity==='petted'||state.activity==='greet') return joyful?'happy':'sit';
    return state.activity==='idle'?'idle':'sit';
  }

  function dog(ctx,point,state,time=0) {
    const joyful=Lucky.friendshipLevel(state)>=Lucky.config.joyfulHearts;
    const pose=luckyPose(state,joyful);
    const clip=PetSpriteManifest.lucky[pose];
    const left=['left','sw','nw'].includes(state.facing);
    const flip=(clip.facing==='left')!==left;
    const breath=time?Math.sin(time*.004):0;
    const lift=pose==='play'&&time?-Math.abs(Math.sin(time*.009))*(joyful?6:3):0;
    ctx.save();
    ctx.translate(point.x,point.y);
    oval(ctx,0,0,pose==='sleep'?20:16,4,'#59453035');
    if(pose==='drink') bowl(ctx,{x:left?-12:12,y:4},'water',true);
    if(pose==='play'&&state.action?.command==='play') {
      const bounce=time?Math.abs(Math.sin(time*.008))*(-5):0;
      sprite(ctx,'accessories',PetSpriteManifest.accessories.ball,left?-24:24,3+bounce);
    }
    const walking=['walkFront','walkBack','run'].includes(pose)&&time;
    const stride=walking?-Math.abs(Math.sin(time*(pose==='run'?.023:.014)))*(pose==='run'?2.2:1.1):0;
    const movement=pose==='sleep'?breath*.45:pose==='eat'||pose==='drink'?breath*.55:lift+stride;
    const name={
      idle:['ne','nw','back'].includes(state.facing)?'idle_back':'idle_front',walkBack:'idle_back',
      walkFront:'walk',run:'run',play:'run',sleep:'sleep',drink:'idle_front',
      eat:'eat',wary:'sit',sit:'sit',happy:'wag',bark:'wag',
    }[pose];
    const supplied=poses[name];
    const x=pose==='wary'&&time?Math.sin(time*.022)*.6:0;
    const strideTime=pose==='walkBack'&&state.activity==='run'?time*11/7:time;
    if(!VisualPacks.draw(ctx,supplied.art,x,movement,{...supplied,flip:!left}))
      sprite(ctx,'lucky',frame(clip,strideTime),0,movement,flip);
    ctx.restore();
  }

  function stray(ctx,point,pose,facing,time) {
    const clip=PetSpriteManifest.stray[pose];
    oval(ctx,point.x,point.y,23,5,'#59453035');
    sprite(ctx,'stray',frame(clip,time),point.x,point.y,clip.facing!==facing);
  }

  function portrait(canvas,state) {
    const ctx=canvas.getContext('2d');
    ctx.setTransform(canvas.width/110,0,0,canvas.height/94,0,0);
    ctx.clearRect(0,0,110,94);
    oval(ctx,55,47,44,43,'#eeddb2');
    ctx.save();
    ctx.translate(54,80);
    ctx.scale(1.34,1.34);
    const joyful=Lucky.friendshipLevel(state)>=Lucky.config.joyfulHearts;
    dog(ctx,{x:0,y:0},{...state,facing:'right',activity:joyful?'greet':'sit',
      worried:state.stage!=='adopted'});
    ctx.restore();
  }

  function story(canvas,index,time,welcome=false) {
    const ctx=canvas.getContext('2d');
    ctx.setTransform(canvas.width/480,0,0,canvas.height/220,0,0);
    ctx.lineJoin=ctx.lineCap='round';
    ctx.fillStyle='#d9dcb6';ctx.fillRect(0,0,480,220);
    oval(ctx,379,47,39,35,'#f4df9e');
    path(ctx,'M0 112Q97 56 177 101T340 91Q410 60 480 92V220H0Z','#b7c093',null);
    path(ctx,'M0 147Q110 99 220 136T480 121V220H0Z','#a8b487',null);
    path(ctx,'M-10 201Q125 156 247 165Q376 167 487 144L487 203Q383 228 188 223H-10Z','#dfc293',null);
    for(const [x,y] of [[48,113],[93,104],[421,118],[445,113],[19,149],[453,156],[402,136]]) {
      oval(ctx,x,y,25,12,'#82946d');
      oval(ctx,x+5,y-9,13,10,'#91a078');
      for(const f of [-6,5]) oval(ctx,x+f,y+1,2.4,2,'#e6c89c');
    }
    path(ctx,'M0 124L124 109L124 119L0 135ZM0 151L124 133V143L0 164ZM358 121L480 130V142L358 135ZM358 145L480 159V171L358 155Z','#bb8c61','#76573d',1.8);
    for(const [x,y] of [[22,110],[67,107],[124,98],[358,108],[411,115],[461,117]]) {
      path(ctx,`M${x} ${y}l6-6 6 5v59l-12 3Z`,'#c2996e','#78583e',1.85);
    }
    const t=time||0;
    const part=Math.min(1,t/1250);
    if(index===0&&!welcome) {
      path(ctx,'M0 134V56L55 34L116 53V132Z','#a87c53',ink,1.8);
      path(ctx,'M0 60L56 24L123 52L115 64L55 40L0 74Z','#8b8c79',ink,2);
      path(ctx,'M16 103h24v28H16zm44-25h29v24H60z','#69563a',ink,1.2);
      for(const x of [64,74,84]) path(ctx,`M${x} 79v22`,null,'#ca9f70',2);
      path(ctx,'M9 136h106l-14 8H0z','#c29a70',ink);
    }
    const pupX=welcome?252:index===1?344-(t?part:1)*109:index===2?223:254;
    if(!welcome&&[1,2].includes(index)) {
      const retreat=Math.max(0,t-950);
      const pose=index===1?(part<1||!t?'run':'stand'):!t||t<310?'stand':t<620?'bark':t<950?'turn':'away';
      const x=index===1?452-(t?part:1)*91:360+retreat*.14;
      if(x<534) stray(ctx,{x,y:179},pose,pose==='away'||pose==='turn'?'right':'left',pose==='turn'?t-620:t);
    }
    if(welcome||index!==1) {
      for(const [i,person] of PeopleArt.profiles.entries()) {
        const protecting=index===2&&!welcome&&i===1;
        const point=i===0?{x:index===0?140:index===3?202:172,y:177}:
          {x:index===0?225:protecting?278+(t?part:1)*25:329,y:174};
        ctx.save();
        ctx.translate(point.x,point.y);
        ctx.scale(1.65,1.65);
        PeopleArt.draw(ctx,{x:0,y:0},{...person,energy:95,facing:i===0?'se':protecting?'ne':'sw',still:!t,stride:t/95,
          moving:protecting&&part<1,carried:[]},t,false,false,
          {pose:index===3&&i===0&&!welcome?'sit':undefined,wearBag:true});
        ctx.restore();
      }
    }
    if(welcome||index>0) {
      ctx.save();
      ctx.translate(pupX,184);
      ctx.scale(1.32,1.32);
      const activity=welcome||index>4?'greet':index===1?(part<1||!t?'run':'sit'):index===2?'idle':index===3?'petted':index===4?(t%2600>1350?'drink':'eat'):'sit';
      dog(ctx,{x:0,y:0},{facing:index===1?'left':'right',activity,worried:!welcome&&index<3},t);
      ctx.restore();
    }
    if(index===0&&!welcome) {
      ctx.font='bold 16px system-ui';
      ctx.fillStyle='#755241';
      ctx.globalAlpha=t?.53+.47*Math.sin(t*.006)**2:1;
      ctx.fillText('Bark! Bark!',298,101);
      ctx.globalAlpha=1;
    }
    if(welcome||index>4) {
      bowl(ctx,{x:280,y:192},'food',false);
      bowl(ctx,{x:299,y:196},'water',true);
    }
  }

  return {dog,doghouse,bowl,portrait,portraitReady,story};
})();
