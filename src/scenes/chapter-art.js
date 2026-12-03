'use strict';

const ChapterArt = (() => {
  const ink='#644c3b';
  function outline(ctx,data,fill,line=ink,width=1.05) {
    const shape=new Path2D(data);
    if(fill) {ctx.fillStyle=fill;ctx.fill(shape);}
    if(line) {ctx.strokeStyle=line;ctx.lineWidth=width;ctx.stroke(shape);}
  }
  function ellipse(ctx,x,y,rx,ry,color) {
    ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2);
    ctx.fillStyle=color;ctx.fill();
  }
  function oliver(ctx,point,time=0) {
    ctx.save();ctx.translate(point.x,point.y);
    ctx.lineJoin=ctx.lineCap='round';
    ellipse(ctx,0,0,13,4,'#61483242');
    ellipse(ctx,-4,-1,5,2.6,'#675241');ellipse(ctx,5,-1,4.6,2.5,'#675241');
    outline(ctx,'M-9-22Q0-24 8-22L11-4Q0 1-11-4Z','#566778');
    outline(ctx,'M-6-19l1 14M1-19l1 14M6-18l2 12',null,'#849197',.8);
    outline(ctx,'M-7-35Q-13-34-14-25L-12-21L-8-24L-8-20Q1-17 11-21L12-24L14-26Q13-34 7-35Z','#e5c49e');
    outline(ctx,'M-8-34L-2-33L1-26L6-34L10-33L10-21Q3-18-8-21Z','#858d69');
    outline(ctx,'M1-26l-1 6m-6-5 3 0m6 0h4',null,'#59624a',.7);
    outline(ctx,'M6-25L11-27L14-23L10-18L6-20Z','#b78b66');
    ctx.translate(0,Math.sin(time*.002)*.42);
    ellipse(ctx,-11,-44,3,3.4,'#ca8e62');ellipse(ctx,11,-44,3,3.4,'#ca8e62');
    ellipse(ctx,0,-46,12,13,'#e2aa7b');
    outline(ctx,'M-11-43Q-16-49-12-55Q-13-60-4-61L1-63L4-61Q15-60 13-50l-3 8-2-10-1-3Q0-49-8-52Z','#b2a596');
    outline(ctx,'M-10-55q8-1 13-5M-8-53q10-1 14-5',null,'#d3c6b2',.8);
    const glasses='M-10-47h8v5q-4 4-8 0Zm12 0h8v5q-4 4-8 0Zm-4 1h4';
    outline(ctx,glasses,null,'#75563d',.84);
    ellipse(ctx,-6,-45,1.1,1.35,'#4e382d');ellipse(ctx,6,-45,1.1,1.35,'#4e382d');
    ellipse(ctx,-7,-40,1.65,1,'#dc9173');ellipse(ctx,7,-40,1.65,1,'#dc9173');
    outline(ctx,'M-3-37q4 3 7-.5',null,ink,.88);
    ctx.restore();
  }
  function portrait(canvas) {
    const ctx=canvas.getContext('2d');
    ctx.scale(canvas.width/100,canvas.height/100);
    ellipse(ctx,50,51,47,43,'#eaddba');
    ctx.scale(1.45,1.45);
    oliver(ctx,{x:34,y:65});
  }
  function night(canvas,{backdrops,state,people,adopted},time) {
    const ctx=canvas.getContext('2d');
    const w=canvas.width,h=canvas.height;
    ctx.save();
    ctx.clearRect(0,0,w,h);
    const sky=ctx.createLinearGradient(0,0,0,h);
    sky.addColorStop(0,'#27394e');sky.addColorStop(1,'#6d7180');
    ctx.fillStyle=sky;ctx.fillRect(0,0,w,h);
    ellipse(ctx,w*.14,53,22,22,'#eadbb0');
    ellipse(ctx,w*.14+7,47,20,19,'#2d4054');
    for(let i=0;i<30;i++) ellipse(ctx,15+i*88%w,12+i*29%(h*.4),i%6===0?1.6:.75,1,'#eee6c486');
    const map=WorldScenes.maps.garden;
    const focus=map.project(8.5,15.75,20);
    const zoom=w/1040;
    ctx.save();
    ctx.translate(w*.49-focus.x*zoom,h*.67-focus.y*zoom);
    ctx.scale(zoom,zoom);
    ctx.drawImage(backdrops.garden,0,0,map.view.width,map.view.height);
    HouseArt.dynamic(ctx,state,[],null,[],time,'garden',1,time);
    ctx.restore();
    ctx.fillStyle='#36426355';ctx.fillRect(0,0,w,h);

    ctx.save();ctx.translate(w*.49,h*.83);ctx.scale(1.66,1.66);
    outline(ctx,'M-35-13H35V-7H-35ZM-29-7H-25V4H-29ZM25-7H29V4H25Z','#a37d5c');
    for(const [i,person] of people.entries()) {
      PeopleArt.draw(ctx,{x:i===0?-14:14,y:0},{...person,facing:i===0?'se':'sw',moving:false,still:!time,
        action:null,rest:null,sleeping:false,carried:[],cover:{emotion:'in-love'}},time,false,false,{pose:'sit',seatHeight:14});
    }
    if(adopted) LuckyArt.dog(ctx,{x:47,y:5},{activity:'sleep',facing:'left',stage:'adopted'},time);
    ctx.restore();
    for(let i=0;i<8;i++) {
      const x=w*.16+i*w*.095+Math.sin(time*.001+i*2)*7;
      const y=h*.8+Math.cos(time*.0016+i*4)*21;
      ellipse(ctx,x,y,2.1,2.1,'#f2d790bd');
    }
    ctx.restore();
  }
  return {oliver,portrait,night};
})();
