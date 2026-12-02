'use strict';

const OutdoorArt = (() => {
  function build({p,box,surface,shape,poly,trace,line,ellipse,bez,shade,bush,grass,pot,hash,
    panel,strokeAlong,ink,wood,teak,label,context}) {
    const dirt='#d7bc91';
    const edge='#a8946d';
    const yardWood=['#c89968','#ad7d54','#885d42'];
    const earth=['#c5cd9c','#a7a478','#8e8e66'];

    function terrain(map,road) {
      const {width,depth}=map;
      box(0,0,width,depth,9,earth,-9,13);
      surface(.10,.10,width-.20,depth-.20,.03,road?'#c2c99e':'#c7cf9e','#a7ab7d',13);
      for(let index=0;index<(road?130:238);index++) {
        const x=.22+hash(index*2+1530)*(width-.44);
        const y=.22+hash(index*2+1531)*(depth-.44);
        const q=p(x,y,.11);
        if(index%4===0) grass(q.x,q.y,.55+hash(index)*.54,'#889a6a');
        else ellipse(q.x,q.y,.85+hash(index)*.6,.63,index%3?'#b0be89':'#e1e6b8',null);
      }
      const shrubs=road?[[.55,3.6,.9],[.75,9.2,.88],[4.9,11.92,1.05],[8.7,11.8,.68],[14.9,10.6,1.15],[14.8,1.1,1.1]]:
        [[.8,1.1,1.2],[1.25,5.8,.65],[.45,10.2,.78],[.62,13.5,1.07],[1.42,20.56,.78],[5.2,22.02,1.05],[9.8,22.1,.83],
          [17.33,22.12,.86],[23.53,21.95,.83],[25.26,11.8,1.15],[25.5,8.6,.96],[24.8,1.05,1.2],[22.1,.62,.85],[18,1.03,.81]];
      for(const [x,y,s] of shrubs) {
        const q=p(x,y);
        bush(q.x,q.y-6,s,x*17+y,(x+y)%3>1);
      }
    }

    function paths(map,routes) {
      const ctx=context();
      ctx.save();
      const border=[[0,0],[map.width,0],[map.width,map.depth],[0,map.depth]].map(([x,y])=>p(x,y,.15));
      shape(border,null,null);
      ctx.clip();
      const prepared=routes.map(([points,width,rough=true])=>({
        points,width,rough,projected:points.map(([x,y])=>p(x,y,.22)),
      }));
      for(const [extra,tint] of [[3,edge],[0,dirt]]) {
        for(const route of prepared) line(route.projected,tint,route.width+extra);
      }
      for(const {points,width,rough} of prepared) for(let i=1;i<points.length;i++) {
        const [x,y]=points[i-1], [endX,endY]=points[i];
        const n=Math.max(1,Math.round(Math.hypot(endX-x,endY-y)*2.6));
        for(let j=1;j<n;j++) {
          const q=p(x+(endX-x)*j/n,y+(endY-y)*j/n,.26);
          const dx=(hash(j+i*53)-.5)*width*.67;
          const dy=(hash(j+i*67)-.5)*width*.66;
          if(rough&&j%4===0) ellipse(q.x+dx,q.y+dy,2+hash(j)*2,1.25,'#eadaa9','#ba9f74',.55,-.32);
          else trace([[q.x+dx,q.y+dy],[q.x+dx+2.5,q.y+dy+1]],'#b99e72a0',.88);
        }
      }
      ctx.restore();
    }

    function gardenBase(map) {
      terrain(map,false);
      surface(16.8,1.65,5.74,11.10,.10,'#aeb98a','#a1ad79',12);
      for(const [x,y,w,d] of [[19.28,1.76,1.06,10.96],[16.9,4.10,5.59,.8],[16.9,6.83,5.59,.8],[16.9,9.56,5.59,.8]]) {
        surface(x,y,w,d,.15,'#d3c097',null,7);
      }
      paths(map,[
        [[[7.34,14.36],[7.34,15.69],[10.44,17.43],[13.28,19.21],[13.28,23.2]],35],
        [[[12.8,18.92],[15.52,15.91],[16.48,13.68],[16.23,8.53],[16.22,3.02]],28],
        [[[14.00,18.46],[17.65,18.46],[21.05,18.31],[23.30,17.53]],29],
        [[[7.3,16.00],[6.68,17.18],[6.82,19.26]],23],
        [[[16.48,13.68],[19.72,13.65],[22.48,12.71]],23],
      ]);
      for(const [x,y] of [[7.34,14.92],[7.44,15.52],[7.95,16.02],[8.57,16.37],[9.22,16.75]]) {
        const q=p(x,y,.45);
        ellipse(q.x,q.y,11,4.7,'#e4d3ad','#b39c77',.85,.07);
        trace([[q.x-6,q.y-1.1],[q.x+2,q.y-2.2],[q.x+5,q.y-1.2]],'#fff1c875',1);
      }
    }

    function roadBase(map,cart) {
      terrain(map,true);
      const bay=p(cart.bay.x,cart.bay.y,.12);
      ellipse(bay.x,bay.y,61,22,'#d7bc91','#ad946d',1.2,-.06);
      paths(map,[
        [[[-.3,6.52],[4.3,6.40],[8.1,6.14],[11.56,6.55],[15.85,6.10]],72,false],
        [[[4.28,1.75],[4.26,3.79],[5.38,5.12],[6.3,6.17]],34],
        [[[6.1,6.34],[6.67,7.80],[cart.bay.x,cart.bay.y],[9.6,8.30],[10.17,6.45]],29],
      ]);
      trace([[bay.x-38,bay.y+5],[bay.x-4,bay.y+17],[bay.x+37,bay.y+4]],'#ead5ad',1.2);
      for(const [ox,oy] of [[-25,3],[-19,6],[-11,8],[20,-8],[28,-7],[33,-5]]) {
        trace([[bay.x+ox,bay.y+oy],[bay.x+ox+3,bay.y+oy+1]],'#a78a62',1);
      }
      for(const route of [
        [[.4,6.03],[4.2,5.95],[8.1,5.68],[11.49,6.08],[15.22,5.66]],
        [[.4,6.94],[4.2,6.85],[8.1,6.62],[11.55,7.01],[15.22,6.60]],
      ]) line(route.map(([x,y])=>p(x,y,.34)),'#b79a71b5',1.5);
      const q=p(15.32,5.8);
      for(const [dx,dy,s] of [[5,-87,1.3],[25,-78,1.08],[54,-65,1.2]]) bush(q.x+dx,q.y+dy,s,dx+137);
    }

    function windowAt(axis,start,end,at,glow,onlyGlow=false) {
      const trim=(a,b,c,d,fill,outline,curve=0)=>panel(axis,a,b,c,d,fill,outline,at,curve);
      if(onlyGlow) {
        if(glow>0) trim(start+.14,end-.14,38,62,`rgba(255,195,103,${glow*.83})`,null,1.8);
        return;
      }
      trim(start-.18,end+.18,29,72,'#976746',ink,4);
      trim(start-.08,end+.08,33,68,'#e5c99a',ink,2.3);
      trim(start+.14,end-.14,38,62,'#a7b8a7','#8b7554',2);
      strokeAlong(axis,start+.21,end-.20,43,55,'#e5e5c1ad',3,at);
      for(const u of [start+.78,end-.78]) strokeAlong(axis,u,u,38,62,'#967e58',1.55,at);
      strokeAlong(axis,start+.14,end-.14,50,50,'#967e58',1.5,at);
      trim(start-.28,end+.24,29,33,'#e7c69a',ink,1.6);
      trim(start-.22,start+.11,35,64,'#a7b48d','#787b55',1.7);
      trim(end-.11,end+.22,35,64,'#a7b48d','#787b55',1.7);
    }
    function cottage(o,glow=null) {
      const {x,y,w,d,doorX}=o;
      const front=y+d;
      const right=x+w;
      const windows=[
        ['x',x+1.52,x+3.70,front+.025],
        ['x',x+8.1,x+10.23,front+.025],
        ['x',x+11.02,x+12.82,front+.025],
        ['y',y+2.81,y+5.1,right+.02],
        ['y',y+7.81,y+10.1,right+.02],
      ];
      if(glow!==null) {
        for(const [axis,start,end,at] of windows) windowAt(axis,start,end,at,glow,true);
        return;
      }
      box(x-.20,y-.17,w+.40,d+.34,12,teak,-2,4);
      box(x,y,w,d,88,['#f4dfb7','#ead2a7','#d7bb8e'],8,2);
      panel('x',x, right,9,27,'#caa779',ink,front,0);
      panel('y',y,front,9,27,'#b99167',ink,right,0);
      for(const [axis,start,end,at] of [['x',x,right,front],['y',y,front,right]]) {
        for(let u=start+.37;u<end;u+=.50) strokeAlong(axis,u,u,11,26,'#8765486f',.9,at);
        for(let u=start+.63;u<end;u+=1.25) {
          const z=38+hash(u*172)*44;
          strokeAlong(axis,u,u+.18,z,z+.2,'#a3825661',.9,at);
        }
        panel(axis,start,end,83,90,'#b4835e',ink,at,1.25);
      }
      for(const [axis,start,end,at] of windows) windowAt(axis,start,end,at,0);
      const door=(left,right,z1,z2,color,stroke=ink)=>panel('x',doorX+left,doorX+right,z1,z2,color,stroke,front+.045,3);
      door(-.93,.93,8,76,'#a67149');
      door(-.77,.77,9,72,'#d29a6e');
      door(-.65,.65,12,69,'#9c7257');
      door(-.53,.53,17,45,'#ac8365','#704f39');
      door(-.50,.50,49,62,'#b2baa0','#704f39');
      strokeAlong('x',doorX-.02,doorX-.02,49,62,'#897458',1.7,front+.055);
      strokeAlong('x',doorX-.49,doorX+.49,55,55,'#897458',1.7,front+.055);
      const knob=p(doorX+.40,front+.12,34);
      ellipse(knob.x,knob.y,3,2.9,'#eed699','#77583c',.9);
      const lamp=p(doorX+1.17,front+.08,57);
      bez(`M${lamp.x} ${lamp.y+7} v-7 q-2 -5 -7 -4`,null,'#856349',1.35);
      bez(`M${lamp.x-11} ${lamp.y-4} h7 l2 9 h-11Z`,'#ebd4a4','#88664a',.95);
      trace([[lamp.x-13,lamp.y+6],[lamp.x-2,lamp.y+6]],'#9a7755',1.3);
      panel('x',doorX-1.19,doorX+1.19,5,10,'#edcca0',ink,front+.09,2);

      const mid=y+d*.49;
      const roof=(u,v,h)=>p(u,v,h);
      const west=x-.60, east=right+.63, back=y-.65, eave=front+.69;
      const eaveZ=95, ridgeZ=165;
      const ridgeA=roof(west,mid,ridgeZ), ridgeB=roof(east,mid,ridgeZ);
      const backA=roof(west,back,eaveZ),backB=roof(east,back,eaveZ);
      const frontA=roof(west,eave,eaveZ),frontB=roof(east,eave,eaveZ);
      shape([p(right,y,96),p(right,mid,160),p(right,front,96)],'#bb996f',ink,1.25,1.8);
      for(let offset=1;offset<d-1;offset+=.66) {
        const top=96+60*(1-Math.abs((y+offset-mid)/(d/2)));
        strokeAlong('y',y+offset,y+offset,97,top,'#8b684f83',.9,right);
      }
      shape([backA,backB,ridgeB,ridgeA],shade(backA.y,'#be9275','#a77055',160),ink,1.3,2.6);
      const backTile=(u,t)=>roof(u,back+(mid-back)*t,eaveZ+(ridgeZ-eaveZ)*t);
      for(let t=.12;t<1;t+=.17) {
        line([backTile(west+.08,t),backTile(east-.08,t)],'#875d4984',1.1);
        for(let u=west+.3+hash(t*174)*.55;u<east-.18;u+=.81) {
          line([backTile(u,t+.009),backTile(u+.025,t+.155)],'#845a486c',.85);
        }
      }
      shape([ridgeA,ridgeB,frontB,frontA],shade(ridgeA.y,'#d7a47e','#b47f66',225),ink,1.35,2.7);

      const layer=(u,t)=>roof(u,mid+(eave-mid)*t,ridgeZ+(eaveZ-ridgeZ)*t);
      for(let t=.13;t<1;t+=.113) {
        line([layer(west+.065,t),layer(east-.07,t)],'#805b4980',1.15);
        line([layer(west+.085,t+.013),layer(east-.09,t+.013)],'#ecd3a290',.85);
        for(let u=west+.23+hash(t*100)*.45;u<east-.2;u+=.71) {
          line([layer(u,t+.018),layer(u+.018,t+.108)],'#92604e72',.78);
          if(hash(u*21+t*39)>.65) line([layer(u+.15,t+.077),layer(u+.40,t+.078)],'#efd0a170',.8);
        }
      }
      shape([frontA,frontB,p(east,eave,88),p(west,eave,88)],'#bc8d65',ink,1.25,1.8);
      shape([backB,ridgeB,frontB,p(east,eave,88),p(east,mid,157),p(east,back,88)],'#875c47',ink,1.1,1.8);
      line([ridgeA,ridgeB],'#a77154',5);
      line([p(west,mid,ridgeZ+1.5),p(east,mid,ridgeZ+1.5)],'#edc49a',2.4);
      line([p(west,eave,eaveZ+.25),p(east,eave,eaveZ+.25)],'#edc497',2);
      box(x+9.33,mid-.5,.74,.74,23,['#d7b28b','#b78c6a','#967351'],152,2);
      box(x+9.25,mid-.59,.91,.92,4,['#e0bd97','#9c7759','#87684c'],174,2);
    }

    function steps(o) {
      for(let index=0;index<3;index++) {
        box(o.x+index*.026,o.y,o.w-index*.052,o.d-index*.29,3.4,yardWood,index*3.1,3);
      }
      const q=p(o.x+o.w*.5,o.y+o.d*.82,3.7);
      trace([[q.x-9,q.y-4],[q.x-1,q.y-1],[q.x+6,q.y+2]],'#ebc596',1.1);
    }

    function rock(x,y,scale=1) {
      poly([[x-8*scale,y+2*scale],[x-7*scale,y-3*scale],[x-2*scale,y-7*scale],
        [x+5*scale,y-6*scale],[x+8*scale,y-2*scale],[x+6*scale,y+4*scale],[x-2*scale,y+5*scale]],
      '#bbb39a','#8d836b',.85,2);
      trace([[x-5*scale,y-2*scale],[x-2*scale,y-5*scale],[x+3*scale,y-5*scale]],'#ded4b5',1);
    }

    function pond(o,time) {
      const q=p(o.x+o.w/2,o.y+o.d/2);
      const outline=[[-125,0],[-118,-20],[-78,-36],[-42,-35],[-5,-49],[35,-43],[65,-27],[102,-19],[114,1],
        [98,27],[60,37],[20,35],[-14,47],[-52,41],[-74,24],[-106,21]];
      const rim=(s,dy)=>outline.map(([x,y])=>[q.x+x*s,q.y+y*s+dy]);
      poly(rim(1,0),'#9ba87c','#84916a',1.25,18);
      poly(rim(.91,1),'#c1b58c','#9b9670',1.1,15);
      poly(rim(.83,0),shade(q.y-35,'#a1bbb0','#739b99',63),'#78948a',1.4,16);
      const flow=time*.0012;
      for(const [dx,dy,s,index] of [[-20,10,1,0],[48,12,.74,2],[-60,-12,.76,4],[17,-23,.68,3]]) {
        const pulse=Math.sin(flow+index)*.5+.5;
        const rx=(8+pulse*7)*s;
        const x=q.x+dx, y=q.y+dy;
        bez(`M${x-rx} ${y} q${rx} ${-5*s} ${rx*2} ${0}`,null,`rgba(228,238,205,${.25+pulse*.34})`,.9);
        bez(`M${x-rx*.7} ${y+3} q${rx*.7} ${-2*s} ${rx*1.4} ${0}`,null,'#a5cebe9e',.85);
      }
      for(const [dx,dy,s] of [[-89,11,1.42],[-78,18,.86],[-101,9,.64],[57,29,1.22],[68,27,.91],[89,-14,1.2],[-42,-33,.69]]) rock(q.x+dx,q.y+dy,s);
      for(const [dx,dy] of [[-66,24],[71,24],[80,-12],[-22,-33]]) {
        const x=q.x+dx,y=q.y+dy,bend=Math.sin(flow+dx)*2;
        bez(`M${x} ${y} q-8 -7 -7 -17 m7 17 q7 -10 ${4+bend} -22 m-4 22 q11 -3 13 -15`,null,'#718557',1.65);
        ellipse(x+4+bend,y-22,1.4,3,'#9a7753',null);
      }
      for(const [x,y] of [[q.x-34,q.y-10],[q.x-43,q.y-16],[q.x+72,q.y+4]]) {
        ellipse(x,y,6,2.6,'#a4b481','#71895d',.7);
        poly([[x-1,y-.5],[x+5,y-1.1],[x+3,y+.5]],'#91afa0',null);
      }
      ellipse(q.x-34,q.y-12,3,2,'#ead1ae','#bd9a87',.55);
    }

    function gate(o) {
      const width=.20, depth=.20;
      for(const x of [o.x,o.x+o.w-width]) {
        box(x,o.y,width,depth,68,teak,0,2.4);
        box(x-.06,o.y-.06,width+.12,depth+.12,3,wood,68,1.8);
        // The gate wings are open against their posts so the center is walkable.
        const length=.87;
        for(const height of [14,26]) box(x,o.y-length,width,length,2,yardWood,height,1.3);
        box(x,o.y-length,width,depth,31,teak,0,2);
      }
      const x=o.x+.09;
      panel('x',x,x+o.w-.19,63,67,'#d5a778',ink,o.y+.07,2);
    }

    function doghouse(o,repaired) {
      const {x,y,w,d}=o;
      const front=y+d;
      box(x-.10,y-.07,w+.20,d+.15,3,teak,0,2);
      box(x,y,w,d,25,repaired?wood:['#b69673','#a88462','#947052'],3,2);
      for(let u=x+.19;u<x+w;u+=.23) strokeAlong('x',u,u,5,25,'#785a43a8',.88,front+.03);
      const door=p(x+w*.53,front+.02,3);
      bez(`M${door.x-9} ${door.y-4} l0 -9 q2 -12 10 -8 q8 4 10 15 l0 10Z`,'#57463b','#6f5039',.94);
      const peak=p(x+w/2,front+.15,42);
      const left=p(x-.14,front+.18,27);
      const right=p(x+w+.14,front+.18,27);
      const ridge=p(x+w/2,y-.15,43);
      shape([left,peak,right],repaired?'#d8aa77':'#b99a76',ink,1.2,1.8);
      shape([p(x-.14,y-.13,25),ridge,peak,left],repaired?'#b68a68':'#8d7157',ink,1.15,2.4);
      shape([ridge,p(x+w+.14,y-.13,27),right,peak],repaired?'#c59572':'#b39777',ink,1.12,2.1);
      line([ridge,peak],'#e1b494',1.9);
      for(let u=.21;u<w-.15;u+=.21) {
        const h=28+13*(1-Math.abs(u-w/2)/(w/2));
        line([p(x+u,y-.10,h),p(x+u,front+.10,h)],'#8a625182',.83);
      }
      if(repaired) {
        const s=p(x+.83,front+.12,26);
        ellipse(s.x,s.y,10,3.85,'#eed2a0','#805b43',.83);
        label(s.x,s.y+.45,'LUCKY');
      } else {
        trace([[right.x-5,right.y-4],[right.x-13,right.y-12],[right.x-11,right.y-18]],'#76553f',1.8);
        box(x+w-.42,front+.04,.51,.18,2,['#baa17b','#a1815e','#8a6c51'],-.4,1.1);
      }
    }

    function signpost(o) {
      const {x,y,w,d,text}=o;
      box(x+w*.28,y+d*.19,.14,.14,34,teak,0,1.5);
      const q=p(x+w/2,y+d/2,31);
      poly([[q.x-24,q.y-9],[q.x+15,q.y-9],[q.x+23,q.y-3],[q.x+16,q.y+4],[q.x-24,q.y+4]],
        '#e4bf8c',ink,1.04,2.4);
      label(q.x-2,q.y-2.1,text);
      ellipse(q.x-20,q.y-5,.9,.9,'#8d6847',null);
      ellipse(q.x+14,q.y+1,.9,.9,'#8d6847',null);
    }

    function debris(o) {
      const q=p(o.x,o.y,.2);
      if(o.type==='weeds') {
        ellipse(q.x,q.y,16,6,'#84916251',null);
        for(const [dx,dy,s] of [[-9,0,1.25],[3,3,1.7],[11,-2,1.15],[-4,-4,1.35]]) {
          grass(q.x+dx,q.y+dy,s,'#648352');
          ellipse(q.x+dx+2,q.y+dy-5*s,1.4,1.65,'#dace9b',null);
        }
      } else if(o.type==='branch') {
        for(const [dx,dy,b] of [[-3,0,1],[6,3,-1]]) {
          bez(`M${q.x+dx-10} ${q.y+dy+3} q10 -2 19 -9 m-11 6 l${b*4} -6`,
            null,'#775b44',2.8);
          trace([[q.x+dx-9,q.y+dy+2],[q.x+dx-2,q.y+dy]],'#c09b70',.8);
        }
      } else {
        rock(q.x-6,q.y,.83);
        rock(q.x+7,q.y-2,.68);
        rock(q.x+2,q.y+5,.48);
      }
    }

    function bench(o) {
      const {x,y,w,d}=o;
      box(x+.12,y+.08,.18,d-.10,12,teak,0,1.7);
      box(x+w-.30,y+.08,.18,d-.10,12,teak,0,1.7);
      box(x,y,w,d,4,yardWood,12,2.3);
      panel('x',x+.07,x+w-.07,22,30,'#c69b6e',ink,y+.07,1.5);
    }

    function piece(o,state,time) {
      switch(o.type) {
        case 'pond': pond(o,time); return true;
        case 'steps': steps(o); return true;
        case 'outdoor-pot': {
          const q=p(o.x+o.w/2,o.y+o.d/2);
          pot(q.x,q.y,.79,o.color,1);
          return true;
        }
        case 'gate-arch': gate(o); return true;
        case 'doghouse': doghouse(o,state.repaired.doghouse); return true;
        case 'sign': signpost(o); return true;
        case 'road-bench': bench(o); return true;
        case 'broken-panel':
          if(state.repaired.fence) return false;
          box(o.x,o.y,.14,.15,o.index%2===0?16:9,teak,0,1.8);
          box(o.x+.03,o.y+.05,o.w,.15,2,yardWood,3,1.1);
          return true;
        case 'town-panel':
          box(o.x,o.y,.17,.18,31,teak,0,2);
          box(o.x,o.y,.18,o.d,5,yardWood,19,2.1);
          return true;
        case 'weeds':
        case 'branch':
        case 'stones':
          if(!state.cleared.includes(o.id)) debris(o);
          return true;
        default: return false;
      }
    }

    function butterfly(point,time,phase) {
      const a=time*.0017+phase;
      const x=point.x+Math.sin(a)*24;
      const y=point.y-22+Math.cos(a*1.32)*12;
      const flap=1+Math.abs(Math.sin(a*10))*2.2;
      ellipse(x-flap,y-1,3,1.7,'#edd6a0','#a28062',.6,.42);
      ellipse(x+flap,y-1.7,3,1.7,'#dfad8f','#a28062',.6,-.55);
      ellipse(x,y,1,1.46,'#805945',null);
    }
    function ambience(map,time) {
      if(map===WorldScenes.maps.garden) {
        for(const o of [map.byId['porch-flowers'],map.byId['gate-flowers']]) {
          butterfly(p(o.x+o.w/2,o.y+o.d/2),time,o.x);
        }
      } else {
        const q=p(6.46,10.18);
        const offset=Math.sin(time*.00051)*25;
        for(let i=0;i<2;i++) {
          const x=q.x+offset+i*14, y=q.y-32-i*8;
          bez(`M${x-5} ${y+2} q3 -5 5 0 q2 -5 5 -3`,null,'#7b805c',1.13);
        }
      }
    }

    return {gardenBase,roadBase,piece,ambience,cottage};
  }

  return {build};
})();
