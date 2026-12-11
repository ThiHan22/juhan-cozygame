'use strict';

const OutdoorArt = (() => {
  function build({p,box,surface,shape,poly,trace,line,ellipse,bez,shade,bush,grass,pot,hash,
    panel,strokeAlong,ink,wood,teak,label,context}) {
    const yardWood=['#b38150','#8d6140','#62432f'];
    const village=MyanmarVillageArt.build({p,box,shape,line,ellipse,bez,shade,context});
    const foliage={
      banana:{index:0,height:121},palm:{index:1,height:173},
      mango:{index:2,height:146},bamboo:{index:3,height:129},
      padauk:{index:4,height:140},hibiscus:{index:5,height:68},
      shrub:{index:6,height:48},wildflower:{index:7,height:18},
    };
    const atlas=new Image();
    atlas.src='assets/environment/stylized-tropical-atlas.png?v=daily-plants1';

    function plantSprite(q,kind,size,time=0,fresh=false) {
      const ctx=context();
      const loaded=atlas.complete&&atlas.naturalWidth;
      if(!loaded) bush(q.x,q.y-4,Math.max(.25,size/92),q.x+q.y,false);
      const {index}=foliage[kind];
      const cell=atlas.naturalWidth/4;
      ctx.save();
      ctx.translate(q.x,q.y);
      if(time) ctx.transform(1,0,Math.sin(time*.001+q.x)*.011,1,0,0);
      if(loaded) ctx.drawImage(atlas,index%4*cell,Math.floor(index/4)*cell,cell,cell,-size*.50,-size*.90,size,size);
      if(fresh) PlantResourceArt.attached(ctx,kind,size);
      ctx.restore();
    }

    function tropical(o,time,phase) {
      const q=p(o.x+o.w*.5,o.y+o.d*.5);
      const size=foliage[o.species].height*o.scale;
      ellipse(q.x+size*.12,q.y+size*.018,size*.31,size*.065,'#414d2b3c',null,1,.09);
      ellipse(q.x,q.y+1,size*.11,size*.027,'#4b432c5a',null);
      plantSprite(q,o.species,size,time,phase==='ready');
    }

    function flowers(o,time) {
      surface(o.x,o.y,o.w,o.d,.4,'#8e7851','#746344',5);
      for(let i=0;i<12;i++) {
        const q=p(o.x+.18+hash(i+81)*(o.w-.36),o.y+.14+hash(i+712)*(o.d-.28),1);
        if(i%3===0) plantSprite(q,'shrub',18+hash(i)*7,time);
        else plantSprite(q,'wildflower',11+hash(i+12)*8,time);
      }
    }

    function terrain(map,road,frame) {
      const ctx=context();
      // Village grass extends beyond its playable footprint in the scenery layer.
      if(!road) {
        const color=ctx.createLinearGradient(0,0,0,map.view.height);
        color.addColorStop(0,'#a7b67600');
        color.addColorStop(.12,'#a7b67600');
        color.addColorStop(.28,'#a7b6765c');
        color.addColorStop(.54,'#a7b676cf');
        color.addColorStop(.75,'#a7b676');
        color.addColorStop(1,'#8b9f51');
        ctx.fillStyle=color;
        ctx.fillRect(0,0,map.view.width,map.view.height);
        const ground=[p(0,0),p(map.width,0),p(map.width,map.depth),p(0,map.depth)];
        MyanmarMaterials.face(ctx,ground,'grass',map.width/3,map.depth/3,.39);
      }
      for(const [index,[x,y,scale]] of [[3,4,1.25],[6,22,1.1],[12,28,1.5],[20,2,.8],[24,18,1.15],[31,11,1.34],[33,22,1.1],[43,8,2.6],[39,19,1.7],[42,31,2.3],[25,34,2.0],[15,29,1.8]].entries()) {
        if(x>=map.width||y>=map.depth) continue;
        const q=p(x,y);
        ctx.save();
        ctx.translate(q.x,q.y);
        ctx.scale(1,.56);
        const pool=ctx.createRadialGradient(0,0,10,0,0,94*scale);
        pool.addColorStop(0,index%2?'#6a843b64':'#e1bf746c');
        pool.addColorStop(1,'#9ba55a00');
        ctx.fillStyle=pool;
        ctx.fillRect(-94*scale,-94*scale,188*scale,188*scale);
        ctx.restore();
      }
      const segments=road?[-44,0,44]:[0];
      const segmentWidth=road?44:map.width;
      for(const left of segments) for(let index=0;index<(road?1170:2800);index++) {
        const key=index+Math.abs(left)*71+(left>0?127:0);
        const x=left+.12+hash(key*2+1530)*(segmentWidth-.24);
        const y=.12+hash(key*2+1531)*(map.depth-.24);
        const q=p(x,y,.11),size=hash(key*17+57);
        if(frame&&!within(q,frame,22)) continue;
        if(index%11===0) grass(q.x,q.y,.76+size*.74,'#627f42');
        else if(index%7===0) ellipse(q.x,q.y,3+size*7,1.1+size*2.9,'#738b494d',null);
        else ellipse(q.x,q.y,.55+size*1.65,.43+size*.6,index%3?'#90a14e7d':'#eddda97b',null);
        if(index%39===0) rock(q.x,q.y,.37+size*.25);
      }
      for(let i=map.minX;i<map.minX+map.width;i+=.52) {
        const q=p(i,.14+hash(i)*.85);
        if(!frame||within(q,frame,48)) bush(q.x,q.y-1,.55+hash(i*23)*.41,i*82,i%2<.45);
      }
      for(let i=0;i<map.depth;i+=.58) {
        const q=p(map.minX+map.width-.33-hash(i*.2)*.46,i);
        if(!frame||within(q,frame,48)) bush(q.x,q.y-1,.68+hash(i*51)*.32,i*411,false);
      }
    }

    function within(point,frame,pad) {
      return point.x>=frame.x-pad&&point.x<=frame.x+frame.width+pad&&
        point.y>=frame.y-pad&&point.y<=frame.y+frame.height+pad;
    }

    function paths(map,routes,frame) {
      const ctx=context();
      ctx.save();
      const border=[[map.minX,0],[map.minX+map.width,0],[map.minX+map.width,map.depth],[map.minX,map.depth]].map(([x,y])=>p(x,y,.15));
      shape(border,null,null);
      ctx.clip();
      const prepared=routes.map(([points,width])=>({
        points,width,projected:points.map(([x,y])=>p(x,y,.22)),
      }));
      for(const [extra,tint] of [[12,'#a29d5b50'],[6,'#a9935b'],[0,'#d1a977'],[-6,'#d9b583']]) {
        for(const route of prepared) line(route.projected,tint,route.width+extra);
      }
      for(const {points,width} of prepared) for(let i=1;i<points.length;i++) {
        const [x,y]=points[i-1], [endX,endY]=points[i];
        const n=Math.max(1,Math.round(Math.hypot(endX-x,endY-y)*7.6));
        for(let j=1;j<n;j++) {
          const q=p(x+(endX-x)*j/n,y+(endY-y)*j/n,.26);
          if(frame&&!within(q,frame,width)) continue;
          const dx=(hash(j+i*53)-.5)*width*.67;
          const dy=(hash(j+i*67)-.5)*width*.66;
          if(j%9===0) ellipse(q.x+dx,q.y+dy,1.2+hash(j)*1.9,.88,'#e6c895','#a58157',.55,-.32);
          else trace([[q.x+dx,q.y+dy],[q.x+dx+2.5,q.y+dy+1]],'#b99e72a0',.88);
        }
      }
      ctx.restore();
    }

    function gardenBase(map) {
      terrain(map,false);
      const ctx=context();
      ctx.save();
      ctx.lineJoin='round';
      const apron=[p(4.5,13.2),p(11.2,13.1),p(12.88,16.42),p(7.68,17.32),p(3.90,15.7)];
      shape(apron,'#d5b181',null,1,32);
      ctx.restore();
      const patches=[
        [[38.4,5.1],[40.1,2.6],[44.05,4.6],[44.3,10.7],[41.1,12.7],[38.1,10.2]],
        [[36.7,30.1],[39.6,28.9],[44.05,30.1],[44.62,35.2],[40.31,36.4],[36.9,34.4]],
        [[36.5,17.2],[41.4,15.65],[44.4,17.74],[44.7,21.4],[40.2,22.2],[37.0,20.92]],
      ];
      for(const [i,outline] of patches.entries()) {
        shape(outline.map(([x,y])=>p(x,y,.17)),i===2?'#c7b07b42':'#738d3a60',null,1,29);
      }
      paths(map,[...WorldScenes.layout.garden.paths,...WorldScenes.farmLanes]);
      const bay=p(WorldScenes.farmCart.x,WorldScenes.farmCart.y,.12);
      ellipse(bay.x,bay.y,61,22,'#c7a678','#a68961',.8,-.06);
      for(const [index,[x,y,radius]] of [[4.55,21.0,1.25],[16.9,1.8,1.5],[35,9.7,.94],[37,14.1,1.2],
        [44.1,2.42,1.25],[44.4,23.7,1.35],[37.0,27.1,.95],[33.1,34.5,1.65],[15.7,29.4,1.95],
        [2.2,24.4,1.9],[6.1,26.8,2.0],[10.9,30.9,1.75],[8.1,34.2,2.4],[4.1,36.4,1.8]].entries()) {
        for(let i=0;i<23;i++) {
          const angle=(i*.618+hash(index))*Math.PI*2, reach=Math.sqrt(hash(i+index*31))*radius;
          const q=p(x+Math.cos(angle)*reach,y+Math.sin(angle)*reach,.24);
          grass(q.x,q.y,.7+hash(i+99)*.53,i%2?'#748b42':'#526b39');
          if(i%3===0) plantSprite(q,'wildflower',10+hash(i+4)*8);
          if(i%5===0) rock(q.x+2,q.y,.39+hash(i+12)*.38);
          if(index>=9&&i%8===0) plantSprite(q,'shrub',21+hash(i+17)*15);
        }
      }
      for(const [x,y] of [[7.39,14.94],[7.53,15.54],[8.02,16.02],[8.59,16.37],[9.28,16.69]]) {
        const q=p(x,y,.45);
        ellipse(q.x,q.y,10,4.6,'#cebe9b','#a08e6d',.8,.07);
        trace([[q.x-6,q.y-1],[q.x+2,q.y-2.1],[q.x+5,q.y-1.1]],'#f1d8a480',.8);
      }
      const flowers=WorldScenes.layout.garden.reserves[1];
      for(let i=0;i<15;i++) {
        const q=p(flowers.x+hash(i+415)*flowers.w,flowers.y+.18+hash(i+464)*.48);
        grass(q.x,q.y,.8+hash(i)*.58,'#73934e');
        ellipse(q.x+2,q.y-5,2.1,1.6,i%2?'#f9e2a0':'#e58d68',null);
      }
    }

    function roadBase(map,frame,riceReady) {
      const {road}=WorldScenes.layout;
      terrain(map,true,frame);
      paths(map,road.paths,frame);
      for(const offset of [-.56,.53]) {
        line([[.4,6.52],[4.2,6.40],[8.1,6.14],[11.49,6.50],[16.5,6.13],[21.5,6.05],[28.6,5.92]]
          .map(([x,y])=>p(x,y+offset,.34)),'#af8f61a0',1.15);
      }
      surface(-34.6,9.15,8.1,2.08,.22,'#d9bf8a','#be9f6d',15);
      surface(-22.0,17.0,7.1,3.4,.22,'#c6ae7c','#a29662',12);
      for(let i=0;i<5;i++) {
        const x=-21.5+i*.72,y=18.05+(i%2)*.54;
        surface(x,y,.63,.49,.25,'#c6a778','#ebd5a9',4);
      }
      for(const {x,y,w,d} of road.landscapeBeds) {
        const edge=[[.02,.25],[.25,.02],[.64,.08],[.92,.22],[1.07,.52],[.79,.89],[.32,1],[.08,.77]];
        shape(edge.map(([a,b])=>p(x+w*a,y+d*b,.24)),'#768c5570',null,1,22);
      }
      for(const plot of road.riceFields) field(plot,frame,riceReady);
      waterCrossing(road.districtPond,road.bridge);
    }

    function field({x,y,w,d,stage},frame,riceReady) {
      surface(x-.13,y-.15,w+.26,d+.28,.24,'#9b835a','#766846',13);
      surface(x+.16,y+.19,w-.3,d-.37,.35,stage==='ripe'?'#a79753':'#829956',null,10);
      for(let row=.55;row<d-.4;row+=.85) {
        line([p(x+.45,y+row,.38),p(x+w-.35,y+row,.38)],'#6f6b46',1.6);
      }
      for(let row=d-.7;row>=.45;row-=.95) {
        for(let col=.58;col<w-.38;col+=.89) {
          const q=p(x+col+hash(col*20+row)*.13,y+d-row,.39);
          if(frame&&!within(q,frame,39)) continue;
          const size=24+hash(col*13+row)*9;
          if(riceReady) VillageArt.paddy(context(),q,stage,size);
          else grass(q.x,q.y,1.1,stage==='ripe'?'#c9b461':'#557540');
        }
      }
    }

    // The pack has no standalone pond or bridge. Reuse the outdoor wood,
    // lilies and bank colors on a painted water surface underneath the deck.
    function waterCrossing(pond,bridge) {
      const {x,y,w,d}=pond;
      const rim=[[x+.26,y+.67],[x+w*.42,y-.12],[x+w-.15,y+.33],[x+w+.21,y+d*.55],
        [x+w-.2,y+d-.16],[x+w*.54,y+d+.14],[x+.18,y+d-.46],[x-.16,y+d*.47]];
      const q=p(x+w/2,y+d/2);
      shape(rim.map(([a,b])=>p(a,b,.15)),'#b29b64','#788b52',4,27);
      shape(rim.map(([a,b])=>p(x+w/2+(a-x-w/2)*.93,y+d/2+(b-y-d/2)*.91,.22)),
        shade(q.y-90,'#8fb193','#3d827b',180),'#7a9c78',1.4,19);
      for(let i=0;i<30;i++) {
        const a=p(x+.44+hash(i*23+11)*(w-.88),y+.48+hash(i*31+4)*(d-.96),.3);
        ellipse(a.x,a.y,3+hash(i)*6,.68,'#d3ead36b',null);
        if(i%4===0) ellipse(a.x,a.y+4,6+hash(i)*2,3,'#93a75f','#679069',.8,-.2);
      }
      dock(bridge);
      for(const dy of [.11,bridge.d-.10]) {
        const edge=bridge.y+dy;
        line([p(bridge.x+.1,edge,6),p(bridge.x+bridge.w-.09,edge,6)],'#d2a26a',2);
      }
    }

    function rock(x,y,scale=1) {
      poly([[x-8*scale,y+2*scale],[x-7*scale,y-3*scale],[x-2*scale,y-7*scale],
        [x+5*scale,y-6*scale],[x+8*scale,y-2*scale],[x+6*scale,y+4*scale],[x-2*scale,y+5*scale]],
      '#bbb39a','#8d836b',.85,2);
      trace([[x-5*scale,y-2*scale],[x-2*scale,y-5*scale],[x+3*scale,y-5*scale]],'#ded4b5',1);
    }

    function pond(o,time) {
      const q=p(o.x+o.w/2,o.y+o.d/2);
      const rim=(s,dy)=>o.outline.map(([x,y])=>[q.x+x*s,q.y+y*s+dy]);
      poly(rim(1,0),'#8f9a62','#6c8051',1.25,18);
      poly(rim(.93,1),'#b8a472','#8b915d',1.1,15);
      poly(rim(.87,0),shade(q.y-36,'#7db79e','#337b76',76),'#4f8f79',1.25,16);
      for(let i=0;i<19;i++) {
        const x=q.x-73+hash(i*29+1)*151,y=q.y-22+hash(i*71+7)*43;
        ellipse(x,y,2.5+hash(i+55)*11,.43+hash(i+22)*.59,'#d3ecd34c',null,0,-.1);
      }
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
      for(const [dx,dy,r] of [[-52,-12,7],[-37,-5,8],[-43,4,5],[56,8,7],[67,3,5],[72,12,7],[21,-21,5]]) {
        const x=q.x+dx,y=q.y+dy;
        ellipse(x,y,r,r*.51,'#819e58','#466e53',.8,-.13);
        poly([[x,y],[x+r,y-2],[x+r*.83,y+.92]],'#508d7e',null);
        trace([[x-r*.57,y],[x,y],[x+r*.3,y-1.4]],'#d5c78095',.65);
        if(r<8&&r!==5) {
          for(let petal=0;petal<6;petal++) {
            const angle=petal*Math.PI/3;
            ellipse(x+Math.cos(angle)*3.1,y-3+Math.sin(angle)*2.4,2.75,1.22,
              petal%2?'#ebaeaa':'#f8d5bb','#bd7980',.45,angle);
          }
          ellipse(x,y-3,1.7,1.1,'#e3b75e',null);
        }
      }
    }

    function dock(o) {
      box(o.x,o.y,o.w,o.d,5,yardWood,1,.7);
      for(let x=o.x+.16;x<o.x+o.w;x+=.14) {
        line([p(x,o.y,6.2),p(x,o.y+o.d,6.2)],'#6f4c35',.75);
        line([p(x+.034,o.y+.04,6.2),p(x+.034,o.y+o.d-.04,6.2)],'#c9a473',.55);
      }
      for(const y of [o.y+.025,o.y+o.d-.095]) box(o.x+.055,y,.10,.10,14,yardWood,0,.65);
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

    function doghouse(item,repaired,lucky,time) {
      const {x,y}=WorldScenes.doghouseFoot(item);
      const feet=p(x,y);
      LuckyArt.doghouse(context(),feet,repaired,lucky,time);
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
      if(o.type==='stump') {
        ellipse(q.x+2,q.y+2,16,5.5,'#3f4d3451',null);
        bez(`M${q.x-9} ${q.y-13} l-1 10 -6 4 9 -1 6 3 7 -3 7 1 -5 -5 -1 -10Z`,'#865f42','#654a34',1);
        for(const offset of [-6,-2,3,6]) trace([[q.x+offset,q.y-12],[q.x+offset*.83,q.y-5],[q.x+offset*1.2,q.y]],'#b28458',.72);
        ellipse(q.x-.4,q.y-13.8,8.8,4.9,'#bd975f','#76553b',.9);
        ellipse(q.x-.3,q.y-13.8,6.1,3,'#dbb57a','#ab7c4f',.7);
        ellipse(q.x-.4,q.y-14,3,1.4,'#c59160','#ac784d',.65);
      } else if(o.type==='grass') {
        ellipse(q.x,q.y,17,6,'#596b3e50',null);
        for(const [dx,dy,s] of [[-9,0,1.85],[-4,3,2.45],[5,0,2.15],[9,2,1.75]]) {
          grass(q.x+dx,q.y+dy,s,'#56723e');
          grass(q.x+dx+2,q.y+dy,.8*s,'#91a058');
        }
      } else if(o.type==='weeds') {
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

    function machines(o,production) {
      if(!o.blocks()) return;
      const {x,y,w,d,equipment}=o;
      const point=p(x+w*.52,y+d*.75);
      const jobs=production?Production.atStation(production,equipment):[];
      const phase=jobs.some(([,job])=>job.remaining===0)?'completed':jobs.length?'processing':'idle';
      const art=ProductionArt.machineArt(equipment,phase);
      const largest=equipment==='chickenCoop'?123:equipment==='riceGrinder'?74:96;
      ellipse(point.x,point.y,largest*.37,largest*.09,'#44361d35');
      ProductionArt.draw(context(),art,point.x,point.y,largest,largest);
    }

    function piece(o,state,time,resources,lucky,production,light) {
      if(o.art&&['village-house','village-building','village-decor'].includes(o.type)) {
        VillageArt.place(context(),p,o,time,light);
        return true;
      }
      switch(o.type) {
        case 'village-display': {
          const q=p(o.x+o.w/2,o.y+o.d/2);
          ProductionArt.draw(context(),o.art,q.x,q.y,o.size,o.size);
          return true;
        }
        case 'pond': pond(o,time); return true;
        case 'production': machines(o,production); return true;
        case 'steps': village.stairs(o); return true;
        case 'tropical': tropical(o,time,resources?.entries[o.id]?.phase??'ready'); return true;
        case 'landscape-plant': tropical(o,time,'wild'); return true;
        case 'flowers': flowers(o,time); return true;
        case 'water-jar': village.waterJar(o); return true;
        case 'bicycle': village.bicycle(o); return true;
        case 'fishing-deck': dock(o); return true;
        case 'fence-panel': village.fence(o); return true;
        case 'outdoor-pot': {
          const q=p(o.x+o.w/2,o.y+o.d/2);
          pot(q.x,q.y,.79,o.color,1);
          return true;
        }
        case 'gate-arch': gate(o); return true;
        case 'doghouse': doghouse(o,state.repaired.doghouse,lucky,time); return true;
        case 'sign': signpost(o); return true;
        case 'road-bench': bench(o); return true;
        case 'broken-panel':
          if(state.repaired.fence) {village.fence(o);return true;}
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
      }
    }

    return {gardenBase,roadBase,piece,ambience,groundCover:debris,house:village.house};
  }

  return {build};
})();
