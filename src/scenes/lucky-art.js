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

  function bowl(ctx,point,kind,filled) {
    ctx.save();ctx.translate(point.x,point.y);
    path(ctx,'M-7 -4L7 -4L5.5 0Q0 2-5.5 0Z',kind==='water'?'#7d9c94':'#c7865d');
    oval(ctx,0,-4,7,2.9,'#efdbb4',ink);
    if(filled&&kind==='water') oval(ctx,0,-3.7,5.2,1.8,'#8dbab7');
    if(filled&&kind==='food') for(const [x,y] of [[-3,-4],[0,-5],[3,-3]]) oval(ctx,x,y,1.3,1,'#9c6245');
    ctx.restore();
  }

  function dog(ctx,point,state,time=0,stray=false) {
    const {activity='sit',facing='right'}=state;
    const sleeping=activity==='sleep';
    const bowed=activity==='eat'||activity==='drink';
    const sitting=activity==='sit'||activity==='watch'||activity==='petted'||activity==='greet';
    const moving=['walk','follow','run','play'].includes(activity);
    const worried=state.worried??(state.stage&&state.stage!=='adopted'&&!state.care?.pet);
    const happy=activity==='petted'||activity==='play'||activity==='eat'||activity==='watch'||activity==='greet'||state.happiness>70;
    const step=time&&moving?Math.sin(time*(activity==='run'?.019:.012)):0;
    const wag=happy&&time?Math.sin(time*.02)*.34:.1;
    const pale=stray?'#b18869':'#fff0d8',shading=stray?'#a78267':'#e0ceaf',highlight=stray?'#c8a383':'#fff8e9';
    ctx.save();ctx.translate(point.x,point.y);
    ctx.lineCap=ctx.lineJoin='round';
    oval(ctx,0,0,15,4,'#59453035');
    if(facing==='left') ctx.scale(-1,1);
    if(sleeping) {
      ellipseSleep(ctx,pale,highlight,shading,time);
      ctx.restore();
      return;
    }
    ctx.translate(0,activity==='play'&&time?-Math.abs(step)*5:moving?-Math.abs(step)*1.2:0);
    ctx.save();ctx.translate(-10,-10);ctx.rotate(wag);
    path(ctx,'M1 3Q-5 5-8-1l-3-3 3 1-2-4 4 2Q-1-5 3 1Z',pale);
    ctx.restore();
    if(sitting) {
      path(ctx,'M-13-3Q-15-14-5-16Q6-16 8-7L4-1Q-4 2-13-3Z',shading);
      oval(ctx,-7,-2,5,2.5,highlight,ink);
    } else {
      oval(ctx,-8-step*3,-1,3,2.25,shading,ink);
      oval(ctx,7+step*3,-1,3,2.25,shading,ink);
    }
    path(ctx,'M-12-10Q-11-17-4-18Q2-20 11-15L11-7Q5-3-5-5Q-10-5-12-10Z',pale);
    oval(ctx,sitting?6:8-step*2,-1,3.3,2.35,highlight,ink);
    if(!sitting) oval(ctx,-6+step*3,-1,3.2,2.25,highlight,ink);
    path(ctx,'M0-15Q5-13 12-15L13-12Q7-8 2-11Z',stray?'#72513f':worried?'#d9c9a9':'#a45f4b');
    if(!stray&&!worried) oval(ctx,8,-10.1,1.55,1.3,'#e6b873',ink);
    ctx.translate(bowed?5:0,bowed?6:activity==='watch'&&time?Math.sin(time*.005)*.7:step*.48);
    path(ctx,'M1-25Q-2-36 0-38Q5-36 8-30L11-31Q15-38 17-36L17-25Z',pale);
    path(ctx,'M2-34l3 6-2 1ZM15-33l-3 5 3 1Z',stray?'#956c5d':'#deb3a0',null);
    path(ctx,'M-1-25L1-27L0-29L6-29L7-32L10-30L13-31L14-28Q19-28 20-24L22-22L20-21L22-18L19-14L15-14L12-12L8-14L5-13L2-16L-1-16L1-19L-2-20Z',highlight);
    path(ctx,'M4-26q2-1 3-1M1-22l3-1M3-18l2 1M15-27l3 2',null,shading,1.1);
    oval(ctx,8.2,-23,1.3,1.65,'#362926');
    oval(ctx,14.1,-23.4,1.16,1.55,'#362926');
    oval(ctx,15.5,-19.55,2.6,1.75,'#372b29');
    path(ctx,worried?'M7-26l2-1m6 1 1 1M12-16q2-1 4 0':'M13-16q1.5 1.7 3.1-.1',null,ink,.72);
    if(activity==='bark'||activity==='greet') oval(ctx,14,-15.4,1.4,1,'#bd7665');
    if(activity==='petted') path(ctx,'M2-39Q-3-43 0-44Q2-45 3-42Q5-45 7-43Q8-40 2-39Z','#d38972',null);
    ctx.restore();
  }

  function ellipseSleep(ctx,pale,highlight,shading,time) {
    oval(ctx,-3,-6,13,6.5,pale,ink);
    oval(ctx,4,-3,8,2.7,shading,ink);
    path(ctx,'M6-8L4-17L10-14L15-18L17-9Q21-5 15-3H6Q2-5 6-8Z',highlight);
    path(ctx,'M9-8q2-2 4 0',null,ink);
    oval(ctx,17,-6,1.6,1,'#3b2d29');
    if(time) {
      ctx.font='bold 7px system-ui';ctx.fillStyle='#735d55';
      ctx.fillText('z',18,-21-(Math.sin(time*.003)+1)*2);
      ctx.fillText('z',23,-26-(Math.sin(time*.003)+1)*2);
    }
  }

  function portrait(canvas,state) {
    const ctx=canvas.getContext('2d');
    ctx.scale(canvas.width/110,canvas.height/94);
    oval(ctx,55,47,44,43,'#eeddb2');
    ctx.translate(48,77);
    ctx.scale(1.7,1.7);
    dog(ctx,{x:0,y:0},{...state,facing:'right'});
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
    const pupX=welcome?252:index===0?192+(t?Math.sin(t*.004)*17:0):index<=2?232:261;
    if(!welcome&&index<3) {
      ctx.save();
      ctx.translate(index===2?420+(t?Math.sin(t*.004)*12:0):357,t?173+Math.sin(t*.012)*1.2:173);
      ctx.scale(1.65,1.55);
      dog(ctx,{x:0,y:0},{activity:'run',facing:index===2?'right':'left'},t,true);
      ctx.restore();
    }
    if(welcome||index>0) {
      const profiles=PeopleArt.profiles;
      for(const [i,person] of profiles.entries()) {
        const point=i===0?{x:172,y:177}:{x:welcome?333:index===2?303:119,y:173};
        ctx.save();
        ctx.translate(point.x,point.y);
        ctx.scale(1.65,1.65);
        PeopleArt.draw(ctx,{x:0,y:0},{...person,energy:95,facing:i===0?'se':'sw',still:!t,stride:t/95,
          moving:!welcome&&index===2&&person.id==='thithi',carried:[]},t,false,false,
          {pose:index===3&&i===0&&!welcome?'sit':undefined});
        ctx.restore();
      }
    }
    ctx.save();ctx.translate(pupX,184);ctx.scale(1.32,1.32);
    dog(ctx,{x:0,y:0},{facing:index<3?'left':'right',activity:welcome?'greet':index===0?'bark':'sit',worried:!welcome&&index<4},t);
    ctx.restore();
    if(welcome||index===4) {bowl(ctx,{x:278,y:196},'food',!welcome);bowl(ctx,{x:298,y:197},'water',true);}
  }

  return {dog,bowl,portrait,story};
})();
