'use strict';

const HomeCover = (() => {
  const palette={ink:'#76523e',cream:'#fff1d6',gold:'#e5ad6e',rose:'#d58a87',sage:'#76946c'};
  const displayState=()=>({outdoors:OutdoorProgress.initial(),farm:Farm.initial(),fishing:{attempt:null},people:[]});
  function circle(ctx,x,y,r,color) {
    ctx.beginPath();
    ctx.arc(x,y,r,0,Math.PI*2);
    ctx.fillStyle=color;
    ctx.fill();
  }
  function oval(ctx,x,y,w,h,color) {
    ctx.beginPath();
    ctx.ellipse(x,y,w,h,0,0,Math.PI*2);
    ctx.fillStyle=color;
    ctx.fill();
  }
  function flower(ctx,x,y,scale,phase,color=palette.rose) {
    ctx.save();
    ctx.translate(x,y);
    ctx.scale(scale,scale);
    ctx.rotate(Math.sin(phase)*.11);
    ctx.strokeStyle=palette.sage;
    ctx.lineWidth=2;
    ctx.beginPath();
    ctx.moveTo(0,13);
    ctx.quadraticCurveTo(-2,1,1,-9);
    ctx.stroke();
    for(let i=0;i<5;i++) {
      const angle=i*Math.PI*2/5;
      circle(ctx,1+Math.cos(angle)*3,-10+Math.sin(angle)*3,2.45,color);
    }
    circle(ctx,1,-10,1.75,palette.gold);
    ctx.restore();
  }
  function pair(ctx,x,y,scale,time,view,moving) {
    const lean=view==='title'||view==='dream' ? .54+.42*Math.sin(time*.00092)**2:0;
    ctx.save();
    ctx.translate(x,y);
    ctx.scale(scale,scale);
    oval(ctx,0,3,34,6,'#664a3550');
    for(const profile of [...PeopleArt.profiles].reverse()) {
      const juju=profile.id==='juju';
      const costume=view==='wedding'?{shirt:juju?'#fff3df':'#f3e2b5',shaded:'#dcc59a',skirt:juju?'#ca6563':'#647f70'}:{};
      PeopleArt.draw(ctx,{x:juju?-12.6:12.6,y:0},{
        ...profile,...costume,energy:100,carried:[],facing:'se',still:!time,
        cover:{linked:true,lean:juju?lean:0,embrace:lean>.68,emotion:view==='arrival'&&juju?'neutral':view==='wedding'||view==='dream'?'in-love':'happy',
          blink:time>0&&((time+(juju?80:1300))%4900)<130},
        moving,stride:time/470,
      },time,false);
    }
    if(view==='wedding') {
      for(let i=0;i<5;i++) circle(ctx,-25+i*2.5,-53+Math.sin(i)*2,1.8,i%2?palette.gold:palette.cream);
      for(let i=0;i<5;i++) circle(ctx,-23+i*4,-18+Math.sin(i)*2,2,i%2?palette.gold:palette.rose);
    }
    ctx.restore();
  }

  function arch(ctx,x,y,scale,time) {
    ctx.save();
    ctx.translate(x,y);
    ctx.scale(scale,scale);
    ctx.lineCap='round';
    for(const [width,color] of [[10,palette.ink],[6,'#b78965']]) {
      ctx.lineWidth=width;
      ctx.strokeStyle=color;
      ctx.beginPath();
      ctx.moveTo(-87,5);
      ctx.lineTo(-87,-84);
      ctx.bezierCurveTo(-87,-170,87,-170,87,-84);
      ctx.lineTo(87,5);
      ctx.stroke();
    }
    for(let i=0;i<19;i++) {
      const angle=Math.PI+i*Math.PI/18;
      flower(ctx,Math.cos(angle)*85,-89+Math.sin(angle)*59,.75,time*.002+i,i%3?palette.rose:palette.cream);
    }
    ctx.restore();
  }

  function luggage(ctx,x,y,scale) {
    ctx.save();
    ctx.translate(x,y);
    ctx.scale(scale,scale);
    ctx.fillStyle='#b2845a';
    ctx.strokeStyle=palette.ink;
    ctx.lineWidth=1.6;
    ctx.fillRect(-33,-16,67,16);
    ctx.strokeRect(-33,-16,67,16);
    ctx.fillStyle='#dab48b';
    ctx.fillRect(-29,-36,33,20);
    ctx.fillStyle='#b97d70';
    ctx.fillRect(7,-31,23,15);
    ctx.strokeRect(-29,-36,33,20);
    ctx.strokeRect(7,-31,23,15);
    for(const wheel of [-24,23]) {
      circle(ctx,wheel,2,9,palette.ink);
      circle(ctx,wheel,2,5,'#c49669');
    }
    ctx.restore();
  }

  function night(ctx,w,h,time,morning) {
    const sky=ctx.createLinearGradient(0,0,0,h);
    sky.addColorStop(0,morning?'#f1b793':'#26324f');
    sky.addColorStop(1,morning?'#fff1c6':'#62688c');
    ctx.fillStyle=sky;
    ctx.fillRect(0,0,w,h);
    const radius=Math.min(w,h)*.105;
    const x=w*.5,y=h*.29;
    circle(ctx,x,y,radius,morning?'#fff1ba':'#ffebc2');
    if(!morning) {
      circle(ctx,x+radius*.42,y-radius*.29,radius*.89,'#37415e');
      for(let i=0;i<49;i++) {
        const alpha=.35+.45*(.5+.5*Math.cos(time*.0014+i));
        circle(ctx,(i*103.7%w),(i*67.3%Math.max(h*.66,1)),i%7===0?2:1,`rgba(255,241,199,${alpha})`);
      }
    }
    for(let i=0;i<6;i++) {
      const cx=w*(i*.23-.09)+Math.sin(time*.00027+i)*15;
      oval(ctx,cx,h*(.35+.073*i),w*.135,Math.min(w,h)*.025,morning?'#fff4db96':'#aeb0c637');
    }
  }

  function paint(canvas,backdrops,view,time,dawn) {
    const w=canvas.clientWidth,h=canvas.clientHeight;
    if(!w||!h) return;
    const density=Math.min(2,devicePixelRatio||1);
    const width=Math.round(w*density),height=Math.round(h*density);
    if(canvas.width!==width||canvas.height!==height) { canvas.width=width; canvas.height=height; }
    const ctx=canvas.getContext('2d');
    ctx.setTransform(density,0,0,density,0,0);
    if(view==='night'||view==='morning') {
      if(view==='morning'&&dawn<1) {
        night(ctx,w,h,time,false);
        ctx.globalAlpha=dawn;
      }
      night(ctx,w,h,time,view==='morning');
      ctx.globalAlpha=1;
      return;
    }
    const wide=w/h>1.16;
    const isTitle=view==='title';
    const x=isTitle&&wide?w*.69:w*.5;
    const y=isTitle?(wide?h*.79:h*.49):h*.68;
    const glow=ctx.createRadialGradient(x,h*.24,0,x,h*.36,Math.max(w,h)*.74);
    glow.addColorStop(0,'#fff0c5');
    glow.addColorStop(.51,view==='wedding'?'#eac8b3':'#e8dfb5');
    glow.addColorStop(1,'#b1c399');
    ctx.fillStyle=glow;
    ctx.fillRect(0,0,w,h);
    for(let i=0;i<103;i++) circle(ctx,(i*73.9)%w,(i*49.7)%h,i%4===0?1.3:.8,'#fff5d95e');
    const scale=Math.min(w,h)/(isTitle&&wide?212:250);
    if(view==='wedding') {
      oval(ctx,x,y+10,Math.min(w*.45,280),53,'#9faa745e');
      arch(ctx,x,y,scale*.82,time);
    } else {
      const zone=view==='travel'?'road':'garden';
      const map=WorldScenes.maps[zone];
      const frame=map.view.frame;
      const s=Math.min((isTitle&&wide?w*.72:w*.99)/frame.width,(isTitle&&wide?h*.88:h*.78)/frame.height);
      const centerY=isTitle?(wide?h*.44:h*.30):h*.42;
      ctx.save();
      ctx.translate(x-frame.x*s,centerY-frame.y*s);
      ctx.scale(s,s);
      const worldFrame={x:frame.x-x/s,y:frame.y-centerY/s,width:w/s,height:h/s};
      if(zone==='road') {
        WorldScenery.draw(ctx,worldFrame,zone);
        HouseArt.drawRoadTerrain(ctx,worldFrame);
      } else ctx.drawImage(backdrops[zone],0,0,map.view.width,map.view.height);
      HouseArt.dynamic(ctx,{...displayState(),worldFrame},[],null,[],time,zone,0,time);
      ctx.restore();
    }
    const traveling=view==='travel';
    const travelX=traveling?x+Math.sin(time*.0012)*Math.min(65,w*.09):x;
    if(traveling) luggage(ctx,travelX+scale*49,y+3,scale*.8);
    for(let i=0;i<17;i++) {
      const spread=(i-8)*Math.min(38,w*.049);
      if(Math.abs(spread)>scale*35) flower(ctx,x+spread,y+8+Math.sin(i*5)*15,Math.max(.68,scale*.52),
        time*.0017+i,i%3?palette.rose:palette.cream);
    }
    pair(ctx,travelX,y,scale,time,view,traveling&&!!time);
    for(let i=0;i<7;i++) {
      const t=time*.0006+i*1.79;
      circle(ctx,x+(i-3)*w*.07+Math.sin(t)*10,y-h*.35+Math.cos(t*1.25)*h*.15,1+i%3*.45,'#fff5d7bf');
    }
  }
  return {paint};
})();
