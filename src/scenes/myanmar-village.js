'use strict';

const MyanmarVillageArt=(()=>{
  function build({p,box,shape,line,ellipse,bez,shade,context}) {
    const {face,noise}=MyanmarMaterials;
    const teak=['#a46b43','#755035','#563c2c'];
    const trim=['#ba8556','#895d38','#67442f'];
    const pier=['#a9a18a','#817a67','#6e6c56'];
    const dark='#493326';
    const palette={
      zinc:['#b6b7a8','#747b72','#e0ded0','#8b5036'],
      green:['#849d87','#4f7263','#c0c5a0','#6a5436'],
      rust:['#be866b','#885c4e','#e2ad88','#784437'],
    };

    function facePoints(axis,from,to,y,top,bottom) {
      const project=(u,z)=>axis==='x'?p(u,y,z):p(y,u,z);
      return [project(from,top),project(to,top),project(to,bottom),project(from,bottom)];
    }

    function wall(axis,from,to,at,top,bottom,material,light) {
      const points=facePoints(axis,from,to,at,top,bottom);
      shape(points,material==='bamboo'?'#b78c52':'#855337',dark,.9);
      face(context(),points,material,(to-from)*1.25,(top-bottom)/65,.96);
      shape(points,light,null);
    }

    function timber(axis,from,to,at,top,bottom,light='#905936') {
      const points=facePoints(axis,from,to,at,top,bottom);
      shape(points,light,dark,.85);
      if(to-from>.30) face(context(),points,'teak',(to-from)*.74,Math.max(.22,(top-bottom)/49),.81);
      line([points[0],points[1]],'#e7b97a9c',.9);
    }

    function shutters(axis,from,to,at,low,high,glow) {
      const b=(a,c,top,bottom,material)=>timber(axis,a,c,at,top,bottom,material);
      const mid=(from+to)/2;
      const points=facePoints(axis,from+.12,to-.12,at,high-3,low+2);
      b(from-.17,to+.17,high+4,low-3,'#774b30');
      shape(points,shade(points[0].y,'#293e37','#698351',56),'#332a22',1);
      const landscape=facePoints(axis,from+.14,to-.14,at,high-5,low+(high-low)*.57);
      shape(landscape,'#b5c59360',null);
      if(glow) shape(points,'#ffc374bd',null);
      for(const ratio of [.31,.51,.7]) b(from+(to-from)*ratio,from+(to-from)*ratio+.045,high-2,low+2,'#b27c48');
      for(const [left,right] of [[from-.40,from+.26],[to-.26,to+.4]]) {
        b(left,right,high,low,'#9b633d');
        for(let z=low+4;z<high-3;z+=4) {
          const [first,last]=facePoints(axis,left+.055,right-.055,at,z,z);
          line([first,last],'#4d3227',.8);
          line([{x:first.x,y:first.y+1},{x:last.x,y:last.y+1}],'#d6a16b',.75);
        }
      }
      b(from-.29,to+.27,low+2,low-4,'#a47045');
      const q=axis==='x'?p(mid,at,low):p(at,mid,low);
      ellipse(q.x,q.y+1,1.1,1.25,'#b59355',null);
      return points;
    }

    function roofSheet(west,east,fromY,toY,z0,z1,colors,lit) {
      const at=(x,t)=>p(x,fromY+(toY-fromY)*t,z0+(z1-z0)*t);
      const rim=[at(west,0),at(east,0),at(east,1),at(west,1)];
      shape(rim,shade(rim[0].y,colors[0],colors[1],157),dark,1.15);
      const ctx=context();
      ctx.save();
      shape(rim,null,null);
      ctx.clip();
      const pitch=.11;
      for(let i=0;west+i*pitch+.065<east;i++) {
        const x=west+i*pitch;
        const vent=noise(i*2.15+z0);
        line([at(x,0),at(x,1)],vent>.34?'#424e4897':'#4f3a32a6',lit?1.2:1);
        line([at(x+.04,.015),at(x+.04,.993)],colors[2]+(lit?'a0':'65'),.68);
        if(vent>.67) {
          const start=noise(i*13)*.69;
          const end=Math.min(.996,start+.08+noise(i*30)*.31);
          line([at(x+.035,start),at(x+.045,end)],colors[3]+'be',.95+vent*.95);
        }
        if(i%9===5) for(const t of [.26,.61,.93]) {
          const bolt=at(x+.045,t);
          ellipse(bolt.x,bolt.y,.77,.47,'#4e473f',null);
        }
      }
      for(const t of [.34,.68]) {
        line([at(west,t),at(east,t)],'#46443881',1.3);
        line([at(west,t+.012),at(east,t+.012)],colors[2]+'90',.77);
      }
      line([at(west,1),at(east,1)],colors[2],1.35);
      ctx.restore();
      return rim;
    }

    function house(o,glow=false) {
      const {x,y,w,d,doorX,veranda}=o;
      const large=o.type==='cottage', unit=large?1:.65;
      const deck=y+d, front=deck-veranda, right=x+w;
      const floor=30*unit, eaves=115*unit, ridge=181*unit;
      const wallDepth=front-y;
      const panes=[
        ['x',x+w*.12,x+w*.27,front+.035],
        ['x',x+w*.67,x+w*.83,front+.035],
        ['y',y+wallDepth*.34,y+wallDepth*.55,right+.03],
      ];
      if(large) panes.push(['y',y+wallDepth*.73,y+wallDepth*.87,right+.03]);

      const shadow=[p(x+.27,y+.18),p(right+.88,y+.32),p(right+1.06,deck+.97),p(x+.42,deck+.58)];
      shape(shadow,'#43472e46',null,0,7);
      const piers=[x+.18,x+w*.41,right-.38];
      for(const u of piers) for(const v of [y+.21,front-.54,deck-.27]) {
        box(u-.09,v-.08,.46,.43,5*unit,pier,0,.9);
        box(u,v,.28,.26,floor-4*unit,teak,4*unit,1);
      }
      for(const [u,v] of [[x+.29,deck-.16],[x+w*.42,deck-.16],[right-.38,deck-.16]]) {
        const start=p(u,v,10*unit), end=p(u+.72,v,floor-3*unit);
        line([start,end],'#684832',4*unit);
        line([{x:start.x+.7,y:start.y-1},{x:end.x+.7,y:end.y-1}],'#ad8051b0',1);
      }

      box(x-.09,y-.11,w+.18,d+.23,7*unit,teak,floor-6*unit,1);
      const verandaTop=[p(x,front,floor+1),p(right,front,floor+1),p(right,deck,floor+1),p(x,deck,floor+1)];
      face(context(),verandaTop,'teak',2.6,Math.max(.3,veranda),.98);
      for(let v=front+.20;v<deck;v+=.24) line([p(x,v,floor+1.15),p(right,v,floor+1.15)],'#422b24b0',.82);

      box(x,y,w,d-veranda,eaves-floor,teak,floor,1);
      wall('x',x,right,front+.018,eaves,floor+4*unit,'bamboo','#f6c57826');
      wall('y',y,front,right+.018,eaves,floor+4*unit,'bamboo','#392a2c3c');
      for(const [axis,start,end,at] of [['x',x,right,front+.022],['y',y,front,right+.022]]) {
        timber(axis,start,end,at,eaves,eaves-7*unit);
        timber(axis,start,end,at,floor+10*unit,floor+4*unit);
        if(axis==='y') for(let u=start;u<end;u+=(end-start)/4) timber(axis,u,u+.09,at,eaves,floor+7*unit);
      }

      const doorWidth=large?.78:w*.105;
      timber('x',doorX-doorWidth-.10,doorX+doorWidth+.12,front+.055,floor+69*unit,floor+2*unit);
      const door=facePoints('x',doorX-doorWidth,doorX+doorWidth,front+.058,floor+64*unit,floor+3*unit);
      shape(door,shade(door[0].y,'#2b231e','#554333',60*unit),'#553b29',1);
      timber('x',doorX+doorWidth*.42,doorX+doorWidth,front+.061,floor+63*unit,floor+4*unit);
      const knob=p(doorX+doorWidth*.54,front+.071,floor+28*unit);
      ellipse(knob.x,knob.y,1.35,1.8,'#d2a95d','#64462f',.7);
      const glass=panes.map(([axis,left,end,at])=>
        shutters(axis,left,end,at,floor+22*unit,Math.min(floor+62*unit,eaves-13*unit),glow));
      for(const u of [x+.05,doorX-doorWidth-.14,doorX+doorWidth+.17,right-.17]) {
        timber('x',u,u+.115,front+.068,eaves,floor+6*unit);
      }

      const rail=[[x+.14,doorX-doorWidth-.30],[doorX+doorWidth+.30,right-.14]].filter(([a,b])=>b-a>.35);
      for(const [a,b] of rail) {
        for(let u=a;u<b;u+=.23) {
          const base=p(u,deck-.13,floor+3*unit),top=p(u,deck-.13,floor+23*unit);
          line([base,top],'#754932',2.55*unit);
          line([{x:base.x-.55,y:base.y},{x:top.x-.55,y:top.y}],'#cc9963ad',.8);
        }
        timber('x',a,b,deck-.13,floor+25*unit,floor+21*unit);
        timber('x',a,b,deck-.13,floor+7*unit,floor+4*unit);
      }
      const mat=[p(doorX-.69,front+.15,floor+1.4),p(doorX+.59,front+.15,floor+1.4),
        p(doorX+.59,deck-.10,floor+1.4),p(doorX-.69,deck-.10,floor+1.4)];
      face(context(),mat,'mat',1,1,.95);
      for(const u of [x+.12,doorX-doorWidth-.26,doorX+doorWidth+.28,right-.30]) {
        box(u,deck-.17,.19,.18,eaves-floor-10*unit,trim,floor,1);
        line([p(u+.10,deck-.13,eaves-34*unit),p(u+.66,deck-.13,eaves-12*unit)],'#835332',3.7*unit);
      }
      if(large) {
        const lantern=p(doorX+1.89,deck-.58,eaves-16);
        line([lantern,{x:lantern.x,y:lantern.y+15}],'#7a562d',1.3);
        ellipse(lantern.x,lantern.y+22,10,6,'#e4b967','#935f34',1);
        for(let n=-6;n<=6;n+=3) line([{x:lantern.x+n*.48,y:lantern.y+17},{x:lantern.x+n,y:lantern.y+25}],'#956032',.72);
        const cloth=facePoints('x',doorX+3.02,doorX+3.52,deck-.065,floor+24,floor+3);
        face(context(),cloth,'longyi',.65,1.08);
        shape(cloth,null,'#6a40355c',.75);
      }

      const middle=y+(front-y)*.49, west=x-.48, east=right+.49, back=y-.48, overhang=deck+.25;
      const cap=[p(right,y,eaves),p(right,middle,ridge-7*unit),p(right,front,eaves)];
      shape(cap,shade(cap[1].y,'#a7805b','#644935',90),dark,1);
      for(let u=y+.16;u<front;u+=.19) {
        const ratio=u<middle?(u-y)/(middle-y):(front-u)/(front-middle);
        line([p(right+.015,u,eaves),p(right+.015,u,eaves+(ridge-eaves-8)*ratio)],'#4034286d',.74);
      }
      for(const [a,b] of [[p(right,y,eaves),p(right,middle,ridge-7*unit)],[p(right,middle,ridge-7*unit),p(right,front,eaves)]]) line([a,b],'#bc9568',2);
      const colors=palette[o.roof??'zinc'];
      const lower=front+.26;
      // The main eave overlaps the attached veranda roof at their joint.
      const roofs=[
        cap,
        roofSheet(west,east,back,middle,eaves,ridge,colors,false),
        roofSheet(x-.30,right+.38,front-.22,overhang,eaves-6*unit,eaves-17*unit,colors,true),
        roofSheet(west,east,middle,lower,ridge,eaves,colors,true),
      ];
      const eave=[p(x-.30,overhang,eaves-17*unit),p(right+.38,overhang,eaves-17*unit)];
      line(eave,'#65432e',3.3*unit);
      line(eave.map(q=>({x:q.x,y:q.y-1.2})),'#d7c5a1',1.25*unit);
      line([p(west,middle,ridge+1),p(east,middle,ridge+1)],'#d9d2bb',2.15*unit);
      line([p(east,back,eaves),p(east,middle,ridge),p(east,lower,eaves)],'#5d4635',2.2*unit);
      if(!large) stairs({x:doorX-w*.095,y:deck,w:w*.19,d:.54},unit,false);
      return {glass,roofs};
    }

    function stairs(o,unit=1,details=true) {
      const levels=5;
      for(let i=0;i<levels;i++) {
        const z=(levels-i)*5.65*unit, depth=o.d/levels;
        box(o.x+.05,o.y+i*depth,o.w-.10,depth+.018,3.15*unit,trim,z-3*unit,.6);
        const a=p(o.x+.10,o.y+(i+.81)*depth,z+.3),b=p(o.x+o.w-.10,o.y+(i+.81)*depth,z+.3);
        line([a,b],'#e5b57a',.8);
      }
      for(const x of [o.x+.06,o.x+o.w-.13]) {
        box(x,o.y+o.d-.06,.11,.15,15*unit,teak,0,1);
        box(x,o.y+.03,.11,.15,17*unit,teak,24*unit,1);
        line([p(x+.07,o.y+.10,39*unit),p(x+.07,o.y+o.d,14*unit)],'#895737',3.4*unit);
        line([p(x+.07,o.y+.10,40*unit),p(x+.07,o.y+o.d,15*unit)],'#d5a467',.8);
      }
      if(!details) return;
      const broom=p(o.x-.17,o.y+o.d*.78);
      line([{x:broom.x-1,y:broom.y-9},{x:broom.x+4,y:broom.y-35}],'#b68c4b',2.25);
      for(let i=-4;i<=4;i++) line([{x:broom.x-1,y:broom.y-12},{x:broom.x+i,y:broom.y+1}],'#af8143',.76);
      for(const [offset,color] of [[.5,'#4d6554'],[.72,'#6a784f']]) {
        const shoe=p(o.x+o.w*offset,o.y+o.d+.28,1);
        ellipse(shoe.x,shoe.y,5,2.1,'#594236',null,1,-.36);
        line([{x:shoe.x-3,y:shoe.y+.2},{x:shoe.x,y:shoe.y-1.6},{x:shoe.x+2,y:shoe.y+.35}],color,1.1);
      }
    }

    function fence(o) {
      const long=o.longX,len=long?o.w:o.d;
      const at=(along,z)=>long?p(o.x+along,o.y+.048,z):p(o.x+.048,o.y+along,z);
      for(let s=.025;s<len;s+=.138) {
        const h=23+noise((o.x+o.y+s)*34)*5;
        line([at(s,1),at(s,h)],'#9c6f3a',2.85);
        line([at(s+.014,1.8),at(s+.014,h-.5)],'#eaca7c',.92);
      }
      for(const z of [9,18]) {
        line([at(0,z),at(len,z)],'#a57841',2.3);
        line([at(0,z+.55),at(len,z+.55)],'#dfb779',.75);
      }
      if(o.index%2===0) {
        line([at(.047,0),at(.047,31)],'#9a6a3e',4);
        line([at(.075,1),at(.075,30)],'#dcb271',1.15);
        for(const z of [9,18]) line([at(-.01,z-1.5),at(.10,z+1.2)],'#e7cf8e',1.25);
      }
    }

    function waterJar(o) {
      const q=p(o.x+o.w/2,o.y+o.d/2);
      ellipse(q.x+1.5,q.y+1,13,4.1,'#52473264',null);
      bez(`M${q.x-8} ${q.y-21} C${q.x-20} ${q.y-14} ${q.x-14} ${q.y} ${q.x-6} ${q.y+1} H${q.x+7} C${q.x+16} ${q.y} ${q.x+19} ${q.y-13} ${q.x+8} ${q.y-21} Z`,
        shade(q.y-24,'#ba7954','#80452e',31),'#633e2a',1);
      ellipse(q.x,q.y-21,9.2,3.7,'#5b432e','#bf8152',2.2);
      ellipse(q.x-.3,q.y-20.5,6.4,1.65,'#648078',null);
      for(let n=-8;n<=8;n+=4) {
        const a={x:q.x+n-2,y:q.y-13},b={x:q.x+n,y:q.y-16},c={x:q.x+n+2,y:q.y-13};
        line([a,b,c],'#754c37',.9);
      }
    }

    function bicycle(o) {
      const a=p(o.x+.08,o.y+.18,9),b=p(o.x+o.w-.09,o.y+.18,9);
      for(const q of [a,b]) {
        ellipse(q.x,q.y,8.2,9.2,null,'#343e34',1.8,-.17);
        ellipse(q.x,q.y,6.95,8.1,null,'#bcae8b',.7,-.17);
        for(const dx of [-4,0,4]) line([{x:q.x+dx,y:q.y-6},{x:q.x-dx,y:q.y+6}],'#867f69a3',.5);
      }
      const seat={x:a.x+12,y:a.y-10},crank={x:a.x+11,y:a.y+4},steer={x:b.x-3,y:b.y-10};
      line([a,seat,crank,a,steer,crank,b,steer],'#3f7263',1.85);
      line([seat,{x:seat.x+5,y:seat.y-1}],'#47372d',2.5);
      line([steer,{x:steer.x-2,y:steer.y-5},{x:steer.x+3,y:steer.y-5}],'#615744',1.4);
    }

    return {house,stairs,fence,waterJar,bicycle};
  }
  return {build};
})();
