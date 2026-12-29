'use strict';

const HouseArt = (() => {
  const {view,width,depth}=House;
  let p=House.project;
  const ink = '#614833';
  const softInk = '#856448';
  const wood = ['#bc8552', '#94613d', '#764a33'];
  const teak = ['#a96e46', '#805234', '#624030'];
  const cream = ['#f3e0b9', '#d8be95', '#b99870'];
  const sage = ['#adc09b', '#8a9f79', '#718460'];
  const red = ['#db947e', '#c47865', '#ab6353'];
  let ctx;
  const buildingImages=new Map();

  function shade(y, color1, color2, height = 30) {
    const gradient = ctx.createLinearGradient(0, y, 0, y + height);
    gradient.addColorStop(0, color1);
    gradient.addColorStop(1, color2);
    return gradient;
  }

  function finish(fill, stroke = ink, weight = 1.15) {
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) { ctx.lineWidth = weight; ctx.strokeStyle = stroke; ctx.stroke(); }
  }

  function shape(points, fill, stroke = ink, weight = 1.15, curve = 0) {
    const at = (a, b, n) => {
      const length = Math.hypot(b.x - a.x, b.y - a.y) || 1;
      const t = Math.min(.44, n / length);
      return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
    };
    ctx.beginPath();
    if (curve) {
      const start = at(points[0], points.at(-1), curve);
      ctx.moveTo(start.x, start.y);
      points.forEach((point, i) => {
        const enter = at(point, points[(i + points.length - 1) % points.length], curve);
        const exit = at(point, points[(i + 1) % points.length], curve);
        ctx.lineTo(enter.x, enter.y);
        ctx.quadraticCurveTo(point.x, point.y, exit.x, exit.y);
      });
    } else {
      ctx.moveTo(points[0].x, points[0].y);
      for (const point of points.slice(1)) ctx.lineTo(point.x, point.y);
    }
    ctx.closePath();
    finish(fill, stroke, weight);
  }

  function line(points, color = ink, weight = 1) {
    ctx.beginPath();
    ctx.moveTo(points[0].x, points[0].y);
    for (const point of points.slice(1)) ctx.lineTo(point.x, point.y);
    finish(null, color, weight);
  }

  function ellipse(x, y, rx, ry, fill, stroke = ink, weight = 1, rotation = 0) {
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, rotation, 0, Math.PI * 2);
    finish(fill, stroke, weight);
  }

  function coords(pairs) { return pairs.map(([x, y]) => ({ x, y })); }
  function poly(pairs, fill, stroke = ink, weight = 1.15, curve = 0) { shape(coords(pairs), fill, stroke, weight, curve); }
  function trace(pairs, stroke = ink, weight = 1) { line(coords(pairs), stroke, weight); }
  function bez(d, fill, stroke = ink, weight = 1) {
    const path = new Path2D(d);
    if (fill) { ctx.fillStyle = fill; ctx.fill(path); }
    if (stroke) { ctx.lineWidth = weight; ctx.strokeStyle = stroke; ctx.stroke(path); }
  }

  const hash = n => {
    const v = Math.sin(n * 127.1 + 311.7) * 43758.5453;
    return v - Math.floor(v);
  };
  const tile = (x, y, w, d, z = 0) => [p(x, y, z), p(x + w, y, z), p(x + w, y + d, z), p(x, y + d, z)];
  function surface(x, y, w, d, z, color, outline = null, curve = 0) {
    shape(tile(x, y, w, d, z), color, outline, 1.05, curve);
  }

  function box(x, y, w, d, height, colors, bottom = 0, rounding = 2.4) {
    const [a, b, c, e] = tile(x, y, w, d, bottom + height);
    const [, groundB, groundC, groundE] = tile(x, y, w, d, bottom);
    shape([b, c, groundC, groundB], colors[2], ink, 1.05, rounding);
    shape([e, c, groundC, groundE], colors[1], ink, 1.05, rounding);
    shape([a, b, c, e], colors[0], ink, 1.05, rounding);
  }

  function along(axis, u, z, at = 0) { return axis === 'x' ? p(u, at, z) : p(at, u, z); }
  function panel(axis, start, end, base, top, fill, outline = ink, at = 0, curve = 0) {
    shape([along(axis, start, base, at), along(axis, end, base, at),
      along(axis, end, top, at), along(axis, start, top, at)], fill, outline, 1.05, curve);
  }
  function strokeAlong(axis, start, end, base, top, color, weight = 1, at = 0) {
    line([along(axis, start, base, at), along(axis, end, top, at)], color, weight);
  }

  const interior=MyanmarInteriorArt.build({
    p:(x,y,z)=>p(x,y,z),tile,shape,poly,line,trace,ellipse,bez,shade,along,panel,strokeAlong,context:()=>ctx,
  });

  function bush(x, y, size, seed, flowers = false) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(size, size);
    ellipse(1, 0, 29, 10, '#5b684336', null);
    bez('M-26 -3 Q-31 -12 -20 -17 Q-20 -26 -9 -28 Q-4 -35 5 -29 Q16 -34 21 -24 Q35 -24 33 -13 Q38 -3 25 1 Q3 8 -26 -3Z',
      '#91a479', '#657953');
    bez('M-25 -6 Q-11 -14 -1 -7 Q4 -15 17 -12 Q22 -17 32 -15 Q35 -3 24 1 Q4 7 -25 -6Z', '#7e936c', null);
    for (let i = 0; i < 13; i++) {
      const a = hash(seed + i) * 46 - 23;
      const b = -8 - hash(seed + i + 90) * 16;
      trace([[a, b + 3], [a + 4, b], [a + 7, b + 1]], i % 2 ? '#71865f' : '#b1bc8f', 1.35);
      if (flowers && i % 3 === 0) {
        ellipse(a, b, 2.8, 2.2, '#f2d6ae', '#b18564', .55);
        ellipse(a, b, .8, .8, '#c98d5e', null);
      }
    }
    ctx.restore();
  }

  function pot(x, y, size = 1, color = 'terracotta', variety = 0) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(size, size);
    const tones = color === 'blue' ? ['#8faeaa', '#638582'] :
      color === 'cream' ? ['#ebd099', '#bc9564'] : ['#d29470', '#ab674d'];
    ellipse(2, -1, 13, 5, '#5e4d3232', null);
    bez('M-11 -12 Q-10 -4 -7 -1 Q0 3 8 -1 L11 -12Z', shade(-13, tones[0], tones[1], 15));
    ellipse(0, -12, 11.1, 3.9, tones[0]);
    ellipse(0, -12, 8.2, 2.1, '#66513d', null);
    const leaves = variety ? [[-11,-27],[-5,-36],[3,-34],[9,-38],[13,-24],[-15,-22]] :
      [[-13,-25],[-9,-34],[-1,-38],[7,-34],[14,-28],[7,-22]];
    leaves.forEach(([lx, ly], i) => {
      const lean = lx > 0 ? 6 : -6;
      bez(`M0 -12 Q${lx / 2} ${ly + 7} ${lx} ${ly}`, null, '#556a45', .95);
      bez(`M${lx / 2} ${ly + 7} Q${lx + lean} ${ly + 3} ${lx} ${ly - 5} Q${lx - lean} ${ly - 2} ${lx / 2} ${ly + 7}Z`,
        ['#9cae79', '#7b9266', '#a9b785'][i % 3], '#566b46', .85);
      if (variety && i % 2 === 1) {
        ellipse(lx, ly - 7, 2.8, 2.55, '#dca88d', '#966f54', .75);
        ellipse(lx, ly - 7, .85, .85, '#f6dfaf', null);
      }
    });
    ctx.restore();
  }

  function grass(x, y, size, color = '#97a683') {
    trace([[x - 4 * size, y - 2 * size], [x, y], [x - size, y - 5 * size]], color, .85);
    trace([[x, y], [x + 3 * size, y - 4 * size]], color, .85);
  }

  function exterior() {
    for (let i = 0; i < 95; i++) {
      const x = 30 + hash(i + 1200) * (view.width-60);
      const y = 32 + hash(i + 1300) * (view.height-64);
      grass(x, y, .55 + hash(i + 1400) * .75, i % 4 ? '#a5ae88' : '#b6ae82');
    }

    const shadow = tile(-.38, -.35, width + 1.2, depth + .94, -29);
    shape(shadow, '#5866462e', null, 1, 30);
    shape(tile(-.16, -.28, width + .62, depth + .67, -29), '#58664630', null, 1, 20);
    const stones = [[4.55,2.40],[5.06,1.88],[5.37,1.35],[6.10,.88]];
    for(const [x,offset] of stones) {
      const point=p(x,depth+offset,-26);
      poly([[point.x-16,point.y-1],[point.x-5,point.y-8],[point.x+15,point.y-5],[point.x+20,point.y+1],
        [point.x+7,point.y+7],[point.x-12,point.y+6]], '#d6c8a5', '#a99d79', .9, 4);
      trace([[point.x-8,point.y+4],[point.x+4,point.y+5],[point.x+11,point.y+2]], '#bdab86', 1);
    }
    bush(168, 198, 1.00, 140, true);
    bush(213, 164, .71, 438);
    bush(718, 170, 1.08, 608);
    bush(750, 193, .81, 500, true);
    bush(798, 237, .76, 283);
    bush(133, 273, .78, 892, true);
    bush(653, 437, .87, 660, true);
    bush(692, 411, .66, 275);
    bush(218, 418, .82, 218, true);
    bush(179, 389, .63, 179);
    bush(553, 481, .74, 745, true);
    for (const [x,y] of [[111,241],[179,224],[758,245],[707,448],[575,501],[216,450],[154,409],[96,313],[800,265]]) {
      grass(x,y,1.2,'#8b9d72');
      ellipse(x+3,y-4,2.1,1.65,'#e5c091','#b9976d',.55);
    }
  }

  function base() {
    const pier=['#a39a80','#82765e','#726958'];
    for(const [x,y] of [[.4,13.3],[3.97,13.3],[7.81,13.3],[11.17,13.3],[15.3,13.3],[15.3,9.25],[15.3,5.08],[15.3,.55]]) {
      box(x-.08,y-.08,.55,.55,6,pier,-34,1.8);
      box(x,y,.37,.37,24,teak,-28,1);
      const join=p(x+.36,y+.35,-9),brace=p(x-.4,y+.35,-24);
      line([brace,join],'#744e32',4);
      line([{x:brace.x,y:brace.y-1},{x:join.x,y:join.y-1}],'#a57449',.8);
    }
    box(0,0,width,depth,11,teak,-11,2);
    interior.texture('x',0,width,-10,-.7,'teak',depth+.004,.78);
    interior.texture('y',0,depth,-10,-.7,'teak',width+.004,.64);
    for(let step=0;step<5;step++) {
      const rise=-(step+1)*5.25;
      box(4.30+step*.03,depth+step*.22,2.32-step*.06,.24,3.8,wood,rise-2,1);
    }
    for(const x of [4.35,6.52]) {
      box(x,depth+.02,.14,.16,20,teak,0,1);
      box(x,depth+1.09,.14,.16,17,teak,-31,1);
      line([p(x+.06,depth+.052,17),p(x+.06,depth+1.17,-15)],'#99613c',3.2);
      line([p(x+.06,depth+.052,18),p(x+.06,depth+1.17,-14)],'#d6a36b',.8);
    }
  }

  function planks(room,tint,seed) {
    const {x,y,w,d}=room;
    interior.top(x,y,w,d,0,'teak');
    surface(x,y,w,d,.022,tint,null);
    for(let j=.43;j<d;j+=.43) {
      line([p(x,y+j,.07),p(x+w,y+j,.07)],'#65432e75',.82);
      for(let i=.7+hash(j+seed);i<w-.16;i+=1.48) {
        line([p(x+i,y+j-.43,.08),p(x+i,y+j,.08)],'#4a3023ad',.74);
        const n=p(x+i-.10,y+j-.07,.08);
        ellipse(n.x,n.y,.64,.48,'#3d2b22ad',null);
      }
    }
  }

  function floor() {
    const [living,bedroom,kitchen,laundry]=House.rooms;
    planks(bedroom,'#d7a36942',31);
    planks(living,'#ba835b35',73);
    planks(kitchen,'#8050392c',172);
    interior.concrete(laundry.x,laundry.y,laundry.w,laundry.d);
    for(const [x,y,w,d] of [[7.94,0,.12,depth],[0,6.95,width,.10]]) {
      surface(x,y,w,d,.10,'#704f3c','#4f3728');
    }
    shape(tile(0,0,width,depth,.15),null,ink,1.7,2);
    interior.mat(1.32,7.73,3.70,3.24);
    interior.mat(2.31,3.58,1.69,1.62,0,'#97533d');
    interior.mat(4.92,depth-.89,1.34,.48,0,'#825339');
  }

  function sunOnFloor() {
    for(const [x,y] of [[3.36,2.86],[2.74,8.87],[9.8,2.2]]) {
      const patch=tile(x,y,1.95,1.16,.46);
      const q=p(x,y);
      shape(patch,shade(q.y,'#fff3c782','#fff4cf18',46),null,1,3);
      for(const step of [.61,1.31]) line([p(x+step,y,.49),p(x+step,y+1.16,.49)],'#99755036',1.65);
      line([p(x,y+.60,.49),p(x+1.95,y+.60,.49)],'#9975502b',1.3);
    }
  }

  function wallPicture(axis, start, end, low, high, color) {
    panel(axis,start-.045,end+.045,low-2,high+2,'#a16e4b',ink,0,2);
    panel(axis,start+.045,end-.045,low+1,high-1,'#f3ddb4','#ac8158',.013);
    const a = along(axis,start+.13,low+4,.02);
    const b = along(axis,end-.13,low+4,.02);
    const peak = along(axis,start + (end-start)*.46,high-4,.02);
    shape([a,peak,b],color,null,1,2);
    const q = along(axis,start+(end-start)*.66,high-5,.02);
    ellipse(q.x,q.y,2.0,1.7,'#d7986c',null);
  }

  function walls() {
    interior.wall('y',depth);
    interior.wall('x',width);
    interior.shutter('x',1.42,4.32,48,92);
    interior.shutter('y',1.17,3.52,47,90);
    interior.shutter('y',7.56,10.15,48,94);
    interior.shutter('x',10.08,12.26,53,92);
    interior.shutter('y',12.53,13.68,55,88);
    wallPicture('x',5.13,5.74,65,86,'#a4ab83');
    wallPicture('x',5.96,6.45,60,79,'#c98f78');
    wallPicture('y',4.62,5.29,65,88,'#9ba57a');
    wallPicture('y',6.38,7.03,54,78,'#ca9374');

    panel('x',8.56,9.56,74,78,'#b78859',ink);
    panel('x',12.49,14.54,69,73,'#865238',ink);
    const carrier=p(13.84,.1,87);
    interior.tiffin(carrier.x,carrier.y,.76);
    const vase=p(.11,8.31,66);
    interior.jasmine(vase.x,vase.y,.73);
    for(const [x,z,color] of [[8.75,84,'#afad86'],[9.22,83,'#c88662'],[12.83,82,'#d6a878'],[13.24,83,'#e1b483'],[13.73,80,'#9f9f7c'],[14.22,81,'#c68763']]) {
      const q = p(x,.014,z);
      jar(q.x,q.y, x < 10 ? .61 : .76, color);
    }
    for (const x of [12.78,13.35,13.95]) {
      const q = p(x,.035,67);
      trace([[q.x,q.y],[q.x+1,q.y+13]],'#795842',1.2);
      ellipse(q.x+1,q.y+15,2.7,4.5,'#b68559','#795842',.8);
    }

    panel('y',10.52,11.34,48,78,'#a87555',softInk,0,3);
    panel('y',10.61,11.25,51,75,'#d9b27f','#9c7256',.007,2);
    for(const [lo,hi,c] of [[53,56,'#ba775b'],[58,61,'#8b9c73'],[63,67,'#c38566'],[69,72,'#889b74']]) {
      panel('y',10.64,11.21,lo,hi,c,null,.014,1);
      for(let u=10.7;u<11.19;u+=.13) strokeAlong('y',u,u+.06,lo+.3,hi-.3,'#f5dca4',.7,.017);
    }
    lamp(p(.16,11.65,72),.7);
    lamp(p(15.45,.22,78),.76);
    const clock = p(3.95,0,101);
    ellipse(clock.x,clock.y,7,8.5,'#b67d55',ink,1,-.25);
    ellipse(clock.x,clock.y,5.15,6.5,'#f4dfb9',ink,.65,-.25);
    trace([[clock.x-1,clock.y-3],[clock.x,clock.y],[clock.x+3,clock.y+1]],'#79553d',.9);
  }

  function jar(x,y,s,color) {
    ctx.save();
    ctx.translate(x,y);
    ctx.scale(s,s);
    bez('M-6 -5 Q-7 -1 -5 5 Q0 8 5 5 Q7 1 6 -5 Q4 -8 3 -8 L-3 -8Z',color,ink,.95);
    ellipse(0,-8,4.75,1.74,'#e3b68b',ink,.85);
    trace([[-4,-1],[-4,2]],'#fff0c291',1);
    ctx.restore();
  }

  function tableBase(o, h, colors = wood) {
    const {x,y,w,d} = o;
    for (const dx of [.09,w-.22]) for (const dy of [.10,d-.22]) box(x+dx,y+dy,.13,.13,h-3,colors,0,1.1);
    box(x+.03,y+.035,w-.06,d-.07,4,colors,h-7,2.5);
    box(x,y,w,d,4,colors,h-4,3);
    interior.top(x+.045,y+.05,w-.09,d-.10,h+.12,'teak',.85);
    for (const v of [.24,.49,.72]) line([p(x+.13,y+d*v,h+.13),p(x+w-.17,y+d*v,h+.13)],'#7c523e45',.8);
  }

  function teaAt(q, size = 1) {
    ctx.save();
    ctx.translate(q.x,q.y);
    ctx.scale(size,size);
    ellipse(0,1,15,7,'#e4c190',ink,.9);
    ellipse(0,0,12,5,'#b28058',softInk,.7);
    bez('M-6 -11 Q-10 -8 -8 -3 Q-4 3 3 0 Q9 -1 8 -7 Q8 -13 -1 -13Z','#efdbb3');
    bez('M-7 -9 L-13 -12 Q-14 -12 -11 -6 L-8 -4','#efdbb3');
    bez('M7 -9 Q13 -10 12 -6 Q12 -3 8 -3',null,ink,1.3);
    ellipse(.2,-12,4.25,1.6,'#e2bc8e',ink,.8);
    ellipse(.3,-14,1.45,1.15,'#efdbb3',ink,.7);
    for (const [x,y] of [[-10,2],[9,3]]) {
      ellipse(x,y,3.4,1.5,'#eddfbb',ink,.55);
      ellipse(x,y-1,2.6,1.4,'#f9e6bc',ink,.6);
      ellipse(x,y-1,1.55,.72,'#ac764e',null);
    }
    ctx.restore();
  }

  function lamp(q,scale=1,lit=false) {
    ctx.save();
    ctx.translate(q.x,q.y);
    ctx.scale(scale,scale);
    ellipse(0,0,7,3,'#a27049',ink,.85);
    trace([[0,0],[0,-16]],'#78573f',1.8);
    bez('M-6 -27 L-10 -17 Q0 -12 10 -17 L6 -27Z',lit?'#ffedb2':'#efd297','#906846',1);
    for(const v of [-5,-2,2,5]) trace([[v*.75,-26],[v,-17]],'#cba36a',.75);
    ctx.restore();
  }

  function servingBowl(x,y,scale=1) {
    ctx.save();
    ctx.translate(x,y);
    ctx.scale(scale,scale);
    bez('M-10 0 Q-7 10 0 10 Q7 10 10 0Z','#d69868','#765440',.95);
    ellipse(0,0,10,4.3,'#f1d8a6','#765440',.9);
    ellipse(0,.25,7.6,2.9,'#ba834c','#a26942',.65);
    for(const [dx,dy,color] of [[-4,0,'#a6ad6e'],[0,1,'#e3b171'],[4,-1,'#bd7456']]) ellipse(dx,dy,1.55,1,color,null);
    ctx.restore();
  }

  function surfaceMess(point,amount) {
    for(let i=0;i<amount*4;i++) {
      const x=point.x+(hash(81+i)-.5)*22,y=point.y+(hash(127+i)-.5)*9;
      ellipse(x,y,i%3===0?2.2:1.1,i%3===0?1.3:.8,'#9876559c',null);
    }
  }

  function bedPillows({x,y},made) {
    return {
      juju:{x:x+.38,y:y+.24},
      thithi:{x:x+(made?.38:.68),y:y+(made?1.55:1.41)},
    };
  }

  const kitchenArt=Object.fromEntries(['clay_stove','prep_counter','round_low_table','woven_mat','water_jar','bath_basin','tea_table'].map(name=>[
    name,VisualPacks.get(`environment/interior/${name}.png`),
  ]));
  const coldStove={...kitchenArt.clay_stove,path:'assets/packs/environment/interior/clay_stove_cold.png'};
  const diningHeight=20;
  function kitchenPiece(name,point,scale) {
    return VisualPacks.draw(ctx,kitchenArt[name],point.x,point.y,{scale});
  }
  function diningMat() {
    const table=House.byId['dining-table'];
    const anchor=p(table.x+table.w/2,table.y+table.d/2);
    kitchenPiece('woven_mat',{x:anchor.x,y:anchor.y+44},.35);
  }

  function eachFurniture(o, state) {
    const {x,y,w,d} = o;
    const {done, carriedItems, plates} = state;
    const middle = (z = 0) => p(x + w / 2, y + d / 2, z);
    const art = {
      bed() {
        box(x+.035,y+.03,w-.075,d-.06,17,teak,1,4);
        box(x,y,w,d,8,wood,14,4);
        box(x+.06,y+.055,.21,d-.11,43,teak,0,5);
        panel('y',y+.19,y+d-.19,25,37,'#d8b37f','#a26e47',x+.27,5);
        box(x+.26,y+.11,w-.39,d-.2,9,cream,22,6);
        interior.mat(x+.30,y+.11,w-.37,d-.22,31,'#985243');
        box(x+w-.94,y+.11,.80,d-.22,3,['#9d6160','#804851','#693849'],29,3);
        interior.top(x+w-.90,y+.15,.72,d-.30,32.13,'longyi');
        for(const dx of [.05,w-.17]) for(const dy of [.09,d-.22]) {
          box(x+dx,y+dy,.13,.13,40,teak,0,1.6);
          const post=p(x+dx+.065,y+dy+.065,40.6);
          ellipse(post.x,post.y,3,2.4,'#bb8050','#66412e',.75);
        }
        if (!done.has('bedmake')) {
          const q=p(x+2.83,y+1.52,33);
          cloth(q.x,q.y,'#ad695c',1.14);
          cloth(q.x+12,q.y+5,'#d9a087',.76);
          trace([[q.x-19,q.y+13],[q.x-5,q.y+9],[q.x+13,q.y+12]],'#a76052',1.7);
        }
        for (const j of [.18,d-.18]) line([p(x+.15,y+j,33),p(x+.15,y+j,39)],'#f2cb97',1.3);
        interior.net(o);
        for(const pillow of Object.values(bedPillows(o,done.has('bedmake')))) {
          box(pillow.x,pillow.y,.72,1.05,5,['#faf0d5','#e9d5b5','#d8b591'],31,7);
          line([p(pillow.x+.10,pillow.y+.88,36.12),p(pillow.x+.58,pillow.y+.88,36.12)],'#c7ac84',.8);
        }
      },
      bedside() {
        box(x,y,w,d,24,wood,0,3);
        panel('x',x+.12,x+w-.12,5,17,'#bc8755','#8c5f41',y+d+.004,2);
        const handle = p(x+.56,y+d+.007,11);
        ellipse(handle.x,handle.y,2,1.6,'#ead0a0',ink,.7);
        lamp(p(x+.57,y+.56,24),1,state.lamps);
      },
      wardrobe() {
        box(x,y,w,d,64,teak,0,3);
        box(x-.04,y-.03,w+.09,d+.07,4,wood,63,3);
        panel('y',y+.10,y+d-.10,7,54,'#a36e49','#774f39',x+w+.005,3);
        panel('x',x+.14,x+w-.14,9,24,'#bb8555','#895a3c',y+d+.005,2);
        for (const j of [.14,.84]) {
          panel('y',y+j,y+j+.58,11,50,'#b98354','#835537',x+w+.007,4);
          panel('y',y+j+.09,y+j+.49,18,44,'#c89561','#9b6d46',x+w+.009,4);
        }
        for (const j of [.67,.88]) {
          const q=p(x+w+.01,y+j,31); ellipse(q.x,q.y,2.2,2.4,'#deb881',ink,.75);
        }
        interior.texture('x',x+.13,x+w-.13,27,59,'teak',y+d+.012,.76);
        interior.texture('y',y+.25,y+d-.22,18,44,'teak',x+w+.012,.68);
        const wicker=p(x+.44,y+.48,76);
        basket(wicker.x,wicker.y,.74,false);
        interior.top(x+.52,y+d-.48,.54,.39,67.2,'longyi');
      },
      divider() {
        box(x,y,w,d,19,['#e6c28d','#d7a977','#c28d5c'],0,2);
        box(x-.018,y-.02,w+.04,d+.04,4,wood,19,2);
        for (const [dx,dy] of [[0,0],[w-.18,d-.18]]) box(x+dx,y+dy,.18,.18,28,teak,0,2);
      },
      sofa() {
        box(x,y,w,d,9,teak,1,4);
        box(x,y,w,d,9,wood,8,4);
        box(x+.045,y+.11,.18,d-.20,4,teak,35,1.5);
        for(let j=.22;j<d-.16;j+=.21){
          box(x+.075,y+j,.12,.078,20,['#be8150','#8f5b39','#6c462f'],16,1.15);
        }
        interior.top(x+.23,y+.11,w-.30,d-.22,17.2,'teak');
        for(let j=.26;j<d-.22;j+=.20) line([p(x+.26,y+j,17.4),p(x+w-.11,y+j,17.4)],'#805535',.78);
        box(x+.27,y+.33,w-.38,1.04,4,red,17,3);
        interior.top(x+.31,y+.37,w-.46,.96,21.15,'longyi',.86);
        box(x+.27,y+2.23,w-.38,1.03,4,red,17,3);
        interior.top(x+.31,y+2.27,w-.46,.95,21.15,'longyi',.81);
        for (const j of [.0,d-.21]) {
          box(x,y+j,w,.22,5,wood,22,4);
          box(x+w-.20,y+j,.18,.20,25,teak,0,2.2);
        }
        const arranged=done.has('pillows');
        const a=p(x+.67,y+.54,31), b=arranged?p(x+.67,y+2.99,30):p(x+w+.03,y+2.62,15);
        for (const [q,c] of [[a,'#e4b37f'],[b,'#e7c4a1']]) {
          poly([[q.x-7,q.y+1],[q.x-3,q.y-13],[q.x+8,q.y-8],[q.x+11,q.y+4],[q.x+2,q.y+9]],c,'#986b50',1,4);
          trace([[q.x-3,q.y-7],[q.x+4,q.y-3],[q.x+6,q.y+4]],'#bd8f68',.8);
        }
      },
      table() {
        const q=middle(22);
        if(!kitchenPiece('tea_table',middle(0),.152)) {
          tableBase(o,21);
          teaAt({x:q.x-2,y:q.y-3},.67);
        }
        if (!done.has('wipe')) {
          ellipse(q.x+12,q.y+5,6.2,2.9,'#b17b5e','#997046',.7,.23);
          ellipse(q.x+15,q.y+1,2,1,'#b17b5e',null);
        } else star(q.x+12,q.y+3,3,'#fff1c9','#ad885f');
      },
      radio() {
        box(x,y,w,d,23,teak,0,3);
        box(x-.03,y-.02,w+.06,d+.04,4,wood,22,3);
        panel('x',x+.09,x+w-.09,6,18,'#bc8759','#7e5138',y+d+.01,3);
        const q=middle(32);
        poly([[q.x-12,q.y-5],[q.x+8,q.y-5],[q.x+12,q.y-1],[q.x+11,q.y+7],[q.x-9,q.y+7],[q.x-13,q.y+3]],'#9f7354',ink,1.05,3);
        ellipse(q.x-5,q.y+1,4.3,3.6,'#d9b688',ink,.8);
        trace([[q.x+1,q.y-2],[q.x+8,q.y-2]],'#efcc98',1.5);
        trace([[q.x+7,q.y-5],[q.x+11,q.y-15]],'#795742',1);
        if (!done.has('organize')) {
          box(x+w+.05,y+.12,.40,.51,3,red,0,2);
          box(x+w+.25,y+.40,.44,.42,3,sage,0,2);
        } else {
          box(x+.19,y+.18,.38,.42,2,red,28,1.6);
          box(x+.20,y+.20,.34,.36,2,sage,30,1.6);
        }
        surfaceMess(middle(27),state.dirt?.['dust-radio']??0);
      },
      bin() {
        const q=middle(22);
        bez(`M${q.x-11} ${q.y} l3 16 q8 5 16 0 l3 -16Z`,'#a9b598','#66775d',1.15);
        ellipse(q.x,q.y,11,5,'#c3cfb1','#65765b',1.1);
        ellipse(q.x,q.y+.35,8.4,3.1,'#697661',null);
        for(const i of [-6,-2,2,6]) trace([[q.x+i,q.y+5],[q.x+i*.76,q.y+14]],'#819174',.85);
        trace([[q.x-7,q.y+10],[q.x,q.y+12],[q.x+7,q.y+10]],'#d6dfbf',.78);
      },
      plant() {
        const q = middle();
        pot(q.x,q.y,1,o.color,true);
      },
      pantry() {
        box(x,y,w,d,65,teak,0,2);
        box(x-.025,y-.025,w+.05,d+.05,4,wood,64,2);
        interior.texture('x',x+.06,x+w-.04,5,62,'teak',y+d+.015,.86);
        const front=x+w+.005;
        panel('y',y+.075,y+d-.075,35,61,'#776950','#543927',front,2);
        panel('y',y+.075,y+d-.075,6,33,'#9da696','#745138',front,2);
        for(const z of [37,50]) {
          strokeAlong('y',y+.08,y+d-.08,z,z,'#bd8f59',1.5,front+.012);
          const display=p(front+.012,y+d*.61,z+1);
          interior.tiffin(display.x,display.y,.44);
          const bowl=p(front+.010,y+d*.29,z+2);
          ellipse(bowl.x,bowl.y,4.4,2.0,'#f1dec0','#8a735e',.6);
        }
        for(const z of [47,20]) line([p(front,y+.26,z-4),p(front,y+.26,z+5)],'#695e48',2.2);
        const note=p(front,y+.71,49);
        bez(`M${note.x-5} ${note.y-1} l8 -4 v9 l-8 4Z`,'#f3ddb0','#ab8e62',.68);
        ellipse(note.x-1,note.y-2,1.7,1.4,'#ba7763',null);
      },
      sink() {
        cabinet(o,32);
        const sx=x+.26, sy=y+.22;
        surface(sx,sy,1.06,.79,32.25,'#839a93','#5d756e',5);
        surface(sx+.10,sy+.10,.86,.59,32.3,'#a7b9ad','#748980',4);
        const drain=p(sx+.44,sy+.45,32.42); ellipse(drain.x,drain.y,2.4,1.2,'#6b817a',null);
        const tap=p(sx+.61,y+.11,32.42);
        bez(`M${tap.x} ${tap.y} v-9 q0-6 -5-4 q-4 2 -4 5`,null,'#657d76',2.35);
        trace([[tap.x+1,tap.y-2],[tap.x+4,tap.y-3]],'#526b62',1.3);
        const q=p(x+1.83,y+.69,32.55);
        const dirty=Plates.at(plates,'sink');
        const dry=Plates.at(plates,'rack');
        for(const [i,item] of dirty.entries()) dish(q.x+5,q.y+4-i*2.8,Plates.lookup(item).tint,true);
        trace([[q.x-21,q.y-5],[q.x-12,q.y-10],[q.x-3,q.y-6]],'#9b8061',1.2);
        for(const [i,item] of dry.entries()) dish(q.x-12,q.y-5-i*2.8,Plates.lookup(item).tint,false);
        const sponge=p(x+.23,y+1.08,32.7);
        poly([[sponge.x-5,sponge.y],[sponge.x,sponge.y-3],[sponge.x+6,sponge.y-1],[sponge.x+1,sponge.y+2]],'#e5bf78','#a48050',.7,2);
      },
      stove() {
        const counter=p(x+.54,y+.73);
        const burners=p(x+w*.69,y+d*.69);
        const cooking=state.kitchen&&Kitchen.jobs(state.kitchen).some(job=>!job.paused);
        kitchenPiece('prep_counter',{x:counter.x-12,y:counter.y+15},.185);
        const ricePot=p(x+.13,y+.83,30);
        interior.aluminum(ricePot.x-9,ricePot.y,8);
        const water=p(x+w-.11,y+.29);
        kitchenPiece('water_jar',{x:water.x+11,y:water.y+8},.108);
        const stoveArt=cooking?kitchenArt.clay_stove:coldStove;
        VisualPacks.draw(ctx,stoveArt,burners.x,burners.y+14,{scale:.222});
        const ready=state.kitchen?Kitchen.readyBatches(state.kitchen).filter(batch=>batch.place==='stove'):[];
        for(const [index,batch] of ready.entries()) {
          const portion=p(x+w*.22+index*.29,y+d*.56,29);
          if(!ProductionArt.draw(ctx,batch.recipe,portion.x-10,portion.y+4,17,13)) servingBowl(portion.x-10,portion.y,.57);
        }
        if(cooking) {
          const wave=Math.sin((state.ambientTime??0)*.004)*2;
          const sx=burners.x,sy=burners.y-49;
          bez(`M${sx} ${sy} q${wave} -5 0 -10 m5 7 q${-wave} -4 0 -8`,null,'#f3e8c9a8',1.35);
        }
        surfaceMess(p(x+.58,y+.75,28),state.dirt?.['wipe-stove']??0);
      },
      dining() {
        const base=middle(0);
        const drawn=kitchenPiece('round_low_table',{x:base.x,y:base.y+28},.307);
        if(!drawn) tableBase(o,diningHeight);
        const tablePlates=Plates.at(plates,'table');
        const settings=tablePlates.filter(Plates.clean);
        const used=tablePlates.filter(item=>!Plates.clean(item));
        const attendance=state.mealRecord?.attendance??[];
        const diners=state.meal?.actors??[];
        const sides=diners.length===1&&settings.length===1?diners:['juju','thithi'].filter(id=>!attendance.includes(id));
        const placeAt=side=>p(x+(side==='thithi'?w*.76:w*.24),y+d*.53,diningHeight);
        for(const [index,item] of settings.entries()) {
          const place=placeAt(sides[index]);
          const food=state.mealRecord?.recipe;
          if(!food||!ProductionArt.draw(ctx,food,place.x,place.y+4,21,15))
            dish(place.x,place.y,Plates.lookup(item).tint,false);
        }
        for(const [index,item] of used.entries()) {
          const place=p(x+w*(.31+index*.12),y+d*.19,diningHeight);
          dish(place.x,place.y,Plates.lookup(item).tint,true);
        }
        surfaceMess(middle(diningHeight),state.dirt?.['wipe-dining']??0);
      },
      'floor-seat'() {},
      chair() {
        tableBase(o,13,teak);
        surface(x+.08,y+.09,w-.16,d-.18,13.11,'#dab785','#9b704f',4);
        const back=o.facing==='se'?x:x+w-.11;
        for(const offset of [.04,d-.15]) box(back,y+offset,.11,.11,33,wood,0,1.7);
        panel('y',y+.08,y+d-.08,26,33,'#c69665','#845941',back+.065,3);
        strokeAlong('y',y+.19,y+d-.19,30,30,'#ead1a0',.85,back+.075);
      },
      washstand() {
        box(x,y,w,d,23,['#bcb7a6','#9b9386','#81776b'],0,2);
        interior.top(x+.035,y+.035,w-.07,d-.07,23.12,'concrete',.90);
        const q=middle(24);
        box(x+.08,y+d-.15,w-.16,.13,5,teak,27,2);
        panel('x',x+.1,x+w-.1,32,72,'#a9825d','#785c47',y+d-.06,3);
        panel('x',x+.22,x+w-.22,36,67,'#a8c2b2','#f5dfb0',y+d-.077,3);
        line([p(x+.36,y+d-.091,58),p(x+.74,y+d-.091,64)],'#e8f0db',1.6);
        line([p(x+.44,y+d-.093,54),p(x+.88,y+d-.093,61)],'#dce8d4',.9);
        ellipse(q.x,q.y,11,6,'#dae5d7','#688476',1.1);
        ellipse(q.x,q.y+.2,8,4,'#abcbc1','#799991',.82);
        ellipse(q.x+1,q.y+.6,1.4,1,'#6c8e80',null);
        const tap=p(x+.16,y+.46,25);
        bez(`M${tap.x} ${tap.y} v-5 q1-4 5-4 l2 1 v3`,null,'#657d76',1.45);
        const cup=p(x+w-.29,y+.26,24);
        bez(`M${cup.x-3} ${cup.y-6} l1 7 q3 2 5 0 l1-7Z`,'#ca9a80','#785649',.8);
        ellipse(cup.x,cup.y-6,3.7,1.6,'#e2b29a','#785649',.7);
        for(const [offset,color] of [[-1.4,'#c46755'],[1.1,'#658e89']]) {
          trace([[cup.x+offset,cup.y-5],[cup.x+offset+.7,cup.y-14]],color,1.7);
          ellipse(cup.x+offset+.6,cup.y-14,1.35,1.05,'#f0e5cc',null);
        }
        const paste=p(x+w-.42,y+.62,25);
        bez(`M${paste.x-5} ${paste.y-1} l2-3 8 2 -1 3Z`,'#e6d8aa','#876649',.7);
        line([{x:paste.x+4,y:paste.y},{x:paste.x+7,y:paste.y+1}],'#689584',2);
      },
      'bath-screen'() {
        box(x,y,w,d,45,['#ddc194','#bc956d','#a57a59'],0,2);
        const axis=w>d?'x':'y';
        const start=axis==='x'?x:y;
        const end=start+Math.max(w,d);
        const layer=axis==='x'?y+d+.007:x+w+.008;
        interior.texture(axis,start,end,20,44,'bamboo',layer,.93);
        interior.texture(axis,start,end,0,20,'concrete',layer,.90);
        strokeAlong(axis,start,end,20,20,'#795b42',1.3,layer+.01);
        box(x-.02,y-.02,w+.04,d+.04,3,wood,44,2);
      },
      'privacy-door'() {
        const closed=!!state.bathroom?.privacy;
        if(closed) {
          box(x,y,w,d,48,teak,0,2);
          panel('x',x+.12,x+w-.11,7,43,'#bd9768','#74563e',y+d+.005,3);
          for(let offset=.19;offset<w-.10;offset+=.18) strokeAlong('x',x+offset,x+offset,10,40,'#a7815a',.63,y+d+.012);
          const q=p(x+w-.19,y+d+.01,23);
          ellipse(q.x,q.y,2.4,2.2,'#e5bd7f','#76553d',.8);
        } else {
          box(x,y-.05,.12,d+.05,48,teak,0,2);
          box(x+w-.11,y-.035,.12,d+.045,48,teak,0,2);
          box(x-.028,y-.02,w+.05,d+.045,3,wood,45,2);
        }
      },
      toilet() {
        const q=middle(12);
        box(x+.05,y+.04,w-.09,.25,23,['#f3e8cf','#e0d0b5','#bcb69b'],0,3);
        const lid=p(x+w*.53,y+.14,24);
        ellipse(lid.x+4,lid.y,1.6,1,'#b7a276',null);
        bez(`M${q.x-12} ${q.y+1} q3 13 12 16 q8-1 10-15Z`,'#dbd2b7','#7d735e',1);
        ellipse(q.x,q.y,13,7,'#f6efd9','#7d735e',1);
        ellipse(q.x,q.y+.3,8,4,'#a8bbae','#7c9686',.75);
      },
      'bath-bucket'() {
        const at=middle(0);
        kitchenPiece('water_jar',{x:at.x+14,y:at.y-11},.101);
        const basin=p(x+w*.43,y+d*.69);
        // The supplied basin includes the scoop. While it is in use, show the basin without it.
        if(state.bathroom?.soak||!kitchenPiece('bath_basin',basin,.145)) {
          const {x:cx,y:cy}=basin;
          ellipse(cx,cy+1,23,7,'#6c553c27',null);
          bez(`M${cx-25} ${cy-18} l5 13 q20 11 40 0 l5-13Z`,
            shade(cy-18,'#a89679','#77644f',23),'#635545',1);
          ellipse(cx,cy-18,25,12,'#bba98b','#6f5c48',1);
          ellipse(cx,cy-17,21,9,'#789a91','#716754',.9);
          bez(`M${cx-14} ${cy-16} q10 4 22 0 M${cx-8} ${cy-12} q10 3 20-1`,null,'#a8c4b7',.9);
        }
        const soap=p(x+w+.11,y+.30,3);
        ellipse(soap.x,soap.y,5.4,3.4,'#bd9474','#88664a',.76);
        ellipse(soap.x,soap.y-1.4,3.7,2.1,'#ead8a6',null);
      },
      towels() {
        const a=p(x,y,40),b=p(x,y+d,40);
        line([a,b],'#7a5e47',2);
        for(const [offset,color] of [[.12,'#b66f58'],[.45,'#7b9c91']]) {
          panel('y',y+offset,y+offset+.23,17,40,color,'#775947',x-.014,2);
          interior.texture('y',y+offset+.013,y+offset+.217,17,40,'longyi',x-.019,.56);
          strokeAlong('y',y+offset+.02,y+offset+.20,21,20,'#e3c6a0',.75,x-.029);
        }
      },
      hamper() {
        const q=middle(8);
        basket(q.x,q.y,.65,true);
      },
      wash() {
        const q=middle(30);
        ellipse(q.x,q.y+30,33,12,'#74654d2b',null);
        bez(`M${q.x-31} ${q.y} l5 24 q25 17 52 0 l5-24Z`,shade(q.y,'#a5babc','#779496',28),'#526e6e',1.15);
        for (let i=-22;i<=22;i+=5) {
          trace([[q.x+i,q.y+9+Math.abs(i)*-.14],[q.x+i*.88,q.y+25+Math.abs(i)*-.23]],'#6e8b8c',.8);
        }
        ellipse(q.x,q.y,31,13,'#c4d0c3','#526e6e',1.35);
        ellipse(q.x,q.y+.5,26,9.6,done.has('laundry')?'#a4bfc0':'#929f90','#5c7774',.9);
        poly([[q.x-24,q.y-9],[q.x-14,q.y-15],[q.x+3,q.y-1],[q.x-7,q.y+4]],'#cca378','#795d44',1,2.6);
        for(let i=0;i<5;i++) trace([[q.x-22+i*3,q.y-8+i*2],[q.x-14+i*3,q.y-12+i*2]],'#94704d',.72);
        if (!done.has('laundry')) {
          cloth(q.x+10,q.y+2,'#b77665',.81);
          cloth(q.x-2,q.y+6,'#b0a27b',.73);
          cloth(q.x+18,q.y-3,'#b5b7a0',.56);
        } else {
          for(const [dx,dy] of [[-7,5],[10,5],[15,-3]]) trace([[q.x+dx-3,q.y+dy],[q.x+dx,q.y+dy-1],[q.x+dx+4,q.y+dy]],'#e1ebd5',.87);
        }
        if (CarryItems.laundry(carriedItems)?.place==='tub') {
          const b = p(x + w*.72,y+d+.02,7);
          basket(b.x,b.y,.74,true);
        }
      },
      chest() {
        box(x,y,w,d,15,['#c69463','#a8744d','#8c5c3e'],0,3);
        box(x-.05,y-.05,w+.10,d+.10,6,['#d6a979','#b68458','#986849'],15,3);
        const front=y+d+.02;
        panel('x',x+.10,x+w-.10,2,12,'#b88556','#81583d',front,2);
        panel('x',x+w*.43,x+w*.58,10,18,'#ccb182','#745b40',front+.02,1.5);
        const clasp=p(x+w*.505,front+.035,14);
        ellipse(clasp.x,clasp.y,1.6,1.5,'#674d36',null);
        for(const offset of [.25,.74]) line([p(x+w*offset,y+.05,21.12),p(x+w*offset,y+d-.034,21.12)],'#876042a0',.8);
      },
      fold() {
        tableBase(o,29);
        surface(x+.13,y+.16,w-.26,d-.34,29.15,'#ead4aa','#b99267',4);
        const q=middle(29);
        if (!done.has('fold')) {
          cloth(q.x-2,q.y-2,'#cb8b76',1.16);
          cloth(q.x+12,q.y+1,'#9aaf9e',.82);
        } else {
          for (const [dy,c,side] of [[2,'#a1b5a8','#82988f'],[-3,'#e2c6a4','#bfa687'],[-8,'#d99580','#b47765']]) {
            box(x+.36,y+.38,w-.75,d-.79,3,[c,side,side],29-dy+2,3);
          }
          star(q.x+14,q.y-17,4,'#fff2c7','#a5805b');
        }
      },
    };
    art[o.type]();
  }

  function cloth(x,y,color,scale) {
    ctx.save();
    ctx.translate(x,y);
    ctx.scale(scale,scale);
    bez('M-13 0 Q-14 -6 -7 -7 L-3 -6 Q1 -12 5 -7 L12 -5 L14 1 Q11 4 3 4 L-1 7 L-7 5Z',color,'#83654d',.94);
    bez('M-5 -4 Q2 -4 4 1 L8 2 M-10 -1 L-5 1 L-3 4',null,'#7353446e',.82);
    ctx.restore();
  }

  function dish(x,y,color,dirty) {
    ellipse(x,y,9,4.6,color,'#a65e42',.8);
    ellipse(x,y-.4,6.1,2.62,dirty?'#c7aa76':'#f9ead0','#ac8a63',.58);
    interior.folkPlate(x,y-.1,9,4.6);
    if (dirty) {
      ellipse(x-2,y,.95,.66,'#977452',null);
      ellipse(x+2,y-1,1.2,.64,'#a28056',null);
    }
  }

  function cabinet(o,h) {
    const {x,y,w,d}=o;
    box(x,y,w,d,h-5,teak,1,2);
    for(const i of [.10,w/2+.03]){
      panel('x',x+i,x+i+w/2-.16,6,23,'#96613d','#64412d',y+d+.008,1.5);
      interior.texture('x',x+i+.07,x+i+w/2-.23,8,19,'teak',y+d+.015,.93);
      const q=p(x+i+w/4-.07,y+d+.014,19);
      ellipse(q.x,q.y,2.2,1.38,'#e1bb83','#73634a',.67);
    }
    box(x-.035,y-.035,w+.07,d+.09,5,cream,h-5,4);
  }

  function clayPot(x,y,scale,cooked) {
    ctx.save(); ctx.translate(x,y); ctx.scale(scale,scale);
    bez('M-12 -13 Q-14 -7 -9 -2 Q0 3 9 -2 Q14 -7 12 -13Z',shade(-12,'#bd7f61','#92573f',14),ink,1.05);
    bez('M-12 -12 Q-23 -14 -17 -8 L-12 -6 M12 -12 Q22 -14 17 -8 L12 -6',null,'#79553f',1.5);
    ellipse(0,-13,12.4,4.75,'#d09671',ink,.9);
    ellipse(0,-13,9.8,3.4,cooked?'#d79753':'#bc8260',softInk,.65);
    if (!cooked) ellipse(0,-15,3,2,'#a9684c',ink,.75);
    if (cooked) for (const i of [-4,4]) bez(`M${i} -19 q-5-5 0-9 q3-3 0-6`,null,'#fff3cf',1.75);
    ctx.restore();
  }

  function basket(x,y,scale=1,full=true) {
    ctx.save(); ctx.translate(x,y); ctx.scale(scale,scale);
    bez('M-14 -9 L-11 0 Q0 5 11 0 L14 -9Z','#c49b6b',ink,1.02);
    for(let i=-10;i<=10;i+=3) {
      trace([[i,-7],[i*.90,1]],'#835b39',.73);
      trace([[i+.84,-6],[i*.91+.8,1]],'#e4bc76',.64);
    }
    bez('M-13 -6 Q0 -1 13 -6 M-12 -3 Q0 2 12 -3 M-11 -.4 Q0 4 11 -.4',null,'#e7c68a',.77);
    ellipse(0,-9,14,4.8,'#e0b783',ink,.85);
    ellipse(0,-9,11.7,3.08,'#997552',null);
    if(full){ cloth(-3,-10,'#e6ccb1',.66); cloth(4,-10,'#a8beb1',.53); }
    bez('M-9 -11 Q-5 -20 0 -20 Q6 -20 10 -11',null,'#875e42',1.33);
    ctx.restore();
  }

  function carriedPlates(items,x,y) {
    for(const [i,item] of items.entries()) {
      dish(x,y-i*2.5,Plates.lookup(item).tint,!Plates.clean(item));
    }
  }

  function carriedLaundry(x,y,scale) {
    basket(x,y,scale,true);
  }
  function carriedProduce(item,x,y) {
    const id=Object.keys(item.crops)[0];
    crops.produce(x,y,id,true,1.25);
    if(item.crops[id]>1) crops.produce(x-5,y+3,id,true,.92);
  }

  function looseItem(item,x,y) {
    if(item.species) drawFish(x,y-4,item.species,.75);
    else if(item.kind==='harvest') carriedProduce(item,x,y-5);
    else if(item.kind==='goods'&&Object.hasOwn(PlantResources.items,item.stockId)) PlantResourceArt.draw(ctx,item.stockId,x,y-7,19);
    else if(item.kind==='goods') {
      ctx.save();
      ctx.translate(x,y);
      bez('M-8 -2 L-7 -12 L-4 -15 L4 -15 L7 -12 L8 -2 Q0 2 -8 -2Z','#d6b483',ink,1);
      trace([[-5,-11],[5,-11]],'#9f704f',1.2);
      bez('M-3 -8 Q0 -5 3 -8',null,'#f1e0b9',1.1);
      ctx.restore();
    } else if(item.kind==='laundry') carriedLaundry(x,y,.76);
  }

  function drawFish(x,y,id,scale=1) {
    ctx.save();
    ctx.translate(x,y);
    ctx.scale(scale,scale);
    const fill=Fishing.fish[id].color;
    const long=id==='snakehead';
    bez(`M-15 0 Q-8 ${long?-6:-10} 5 -4 L11 -8 L10 0 L11 7 L5 4 Q-6 9 -15 0Z`,fill,'#735346',1.1);
    bez('M-12 2 Q-4 6 5 2',null,'#f5e1c8',1);
    bez('M-6 -4 Q-3 -1 -6 4 M-2 0 l4 -2',null,'#776050',.8);
    ellipse(-10.2,-1.5,1.25,1.3,'#493d30',null);
    if(id==='catfish') trace([[-12,1],[-18,4],[-20,3]],'#725541',.85);
    if(id==='tilapia') for(const offset of [-2,1,4]) trace([[offset,-3],[offset+1,2]],'#6d8a7a',.8);
    ctx.restore();
  }

  function fishIcon(canvas,id) {
    ctx=canvas.getContext('2d');
    ctx.clearRect(0,0,canvas.width,canvas.height);
    drawFish(canvas.width*.54,canvas.height*.51,id,canvas.width/34);
  }

  function star(x,y,r,fill='#fff1bf',outline='#a98b58') {
    poly([[x,y-r],[x+r*.30,y-r*.29],[x+r,y],[x+r*.32,y+r*.28],[x,y+r],
      [x-r*.28,y+r*.30],[x-r,y],[x-r*.28,y-r*.28]],fill,outline,.65,1.1);
  }

  function mess(item) {
    const q=p(item.x,item.y,.12);
    const {x,y}=q;
    if(item.category==='dust') {
      poly([[x-22,y+2],[x-17,y-4],[x-6,y-5],[x+2,y-8],[x+8,y-4],[x+19,y-3],[x+21,y+1],[x+15,y+6],[x+4,y+7],[x-6,y+4],[x-17,y+7]],
        '#b58f688c','#9d7b5f96',.9,4);
      for(let i=0;i<13;i++) ellipse(x+(hash(i+78)-.5)*42,y+(hash(i+183)-.5)*12,.8+hash(i+2)*1.25,.72,'#99775c',null);
      trace([[x-6,y-2],[x-3,y+.3],[x+1,y-1]],'#e1c094',.9);
    } else if(item.id==='stain-laundry') {
      for(const [dx,dy,turn] of [[-19,5,-.65],[-8,-1,-.65],[5,1,-.52],[16,-5,-.52]]) {
        ellipse(x+dx,y+dy,4.7,2.55,'#83998c9d','#708d7d85',.64,turn);
        ellipse(x+dx+3.5,y+dy-2.1,2.1,1.6,'#83998ca0',null,.8,turn);
      }
    } else if(item.category==='stain') {
      poly([[x-23,y+2],[x-16,y-5],[x-8,y-5],[x-2,y-9],[x+5,y-6],[x+6,y-3],[x+18,y-1],[x+21,y+4],[x+9,y+8],[x+1,y+5],[x-6,y+8],[x-17,y+6]],
        '#96b0a8','#6d8d87',1,5);
      trace([[x-14,y+1],[x-8,y-1],[x-3,y-1],[x+1,y-5]],'#d8e0c7',1.2);
      ellipse(x+25,y-1,3.8,1.8,'#a7bbb0','#78958d',.76);
      ellipse(x-19,y-4,2.1,1.2,'#a7bbb0','#78958d',.68);
    } else if(item.id==='bottle') {
      poly([[x-11,y+3],[x-7,y-3],[x+3,y-4],[x+6,y-7],[x+11,y-5],[x+8,y-1],[x+5,y-1],[x+2,y+5],[x-6,y+7]],
        '#a9bbaa','#6e8673',.92,2);
      trace([[x-4,y-1],[x+2,y+1],[x,y+4]],'#dce8cd',1.9);
    } else if(item.category==='trash') {
      poly([[x-11,y+2],[x-9,y-3],[x-4,y-3],[x-1,y-6],[x+6,y-3],[x+5,y+2],[x,y+4],[x-3,y+6]],'#ede0b8','#936e50',.95,1.5);
      trace([[x-7,y+1],[x-3,y-2],[x+1,y+1],[x-2,y+4]],'#b69871',.9);
      if(item.id!=='paper') poly([[x+7,y+2],[x+11,y],[x+15,y+3],[x+12,y+6]],'#bc8f73','#96694b',.78,1.2);
      ellipse(x-12,y+6,1.8,.9,'#a87953',null);
    }
  }

  function route(marker,time,animated) {
    const q=p(marker.x,marker.y,1);
    ctx.save();
    if(marker.until&&animated) ctx.globalAlpha=Math.min(1,(marker.until-time)/230);
    ellipse(q.x,q.y,10+(animated?Math.sin(time*.006)*2:0),4.8,'#f9e9b56f','#867a59',.9);
    ellipse(q.x,q.y,2.5,1.25,'#6d805b',null);
    ctx.restore();
  }

  function outsideForeground() {
    for(const [x,y,scale,color] of [[6.62,depth+.72,.79,'terracotta'],[7.45,depth+.67,.65,'cream'],
      [width-.42,depth+.32,.77,'blue'],[width+.48,5.8,.85,'terracotta']]) {
      const q=p(x,y,-23);
      pot(q.x,q.y,scale,color,true);
    }
    for(const [x,y] of [[2.8,depth+.7],[4,depth+1.8],[12.1,depth+.7],[width+.6,8.3],[width+.4,11.7]]) {
      const q=p(x,y,-25);
      grass(q.x,q.y,1.1,'#879b71');
    }
  }

  function makeBase(context, scale) {
    ctx=context;
    p=House.project;
    ctx.setTransform(scale,0,0,scale,0,0);
    ctx.lineJoin='round';
    ctx.lineCap='round';
    exterior();
    base();
    floor();
    walls();
    outsideForeground();
  }

  const outdoors=OutdoorArt.build({
    p:(x,y,z)=>p(x,y,z),box,surface,shape,poly,trace,line,ellipse,bez,shade,bush,grass,pot,hash,
    panel,strokeAlong,ink,wood,teak,label:vignetteGarden,context:()=>ctx,
  });
  function makeOutdoorBase(context,scale,zone) {
    const map=WorldScenes.maps[zone];
    ctx=context;
    p=map.project;
    ctx.setTransform(scale,0,0,scale,0,0);
    ctx.lineJoin='round';
    ctx.lineCap='round';
    if(zone==='garden') outdoors.gardenBase(map);
    else VillageTerrain.draw(ctx,map,{x:0,y:0,width:map.view.width,height:map.view.height},false);
    // Blend the finite terrain canvas into the fullscreen field at camera limits.
    ctx.save();
    ctx.globalCompositeOperation='destination-out';
    const {width,height}=map.view;
    for(const [x,y,length,breadth,vertical,invert] of [
      [0,0,width,56,true,false],[0,height-56,width,56,true,true],
      [0,0,56,height,false,false],[width-56,0,56,height,false,true],
    ]) {
      const gradient=ctx.createLinearGradient(x,y,x+(vertical?0:length),y+(vertical?breadth:0));
      gradient.addColorStop(invert?1:0,'#000');
      gradient.addColorStop(invert?0:1,'#0000');
      ctx.fillStyle=gradient;
      ctx.fillRect(x,y,length,breadth);
    }
    ctx.restore();
    for(const item of map.furniture.filter(object=>object.type==='cottage'||object.type==='village-house'&&!object.art)) {
      bakeBuilding(item,Math.min(2,scale*1.43));
    }
  }

  function backdrop(zone,canvas=document.createElement('canvas')) {
    const {width,height}=WorldScenes.maps[zone].view;
    const scale=zone==='house'?2:zone==='garden'?Math.min(2,5120/width):Math.min(1.5,3072/width);
    canvas.width=Math.round(width*scale);
    canvas.height=Math.round(height*scale);
    const context=canvas.getContext('2d');
    if(zone==='house') makeBase(context,scale);
    else makeOutdoorBase(context,scale,zone);
    return canvas;
  }

  const forestSites=new WeakMap();
  function borderSite(zone,bounds,anchors) {
    const map=WorldScenes.maps[zone],paths=zone==='road'?VillageLayout.paths:WorldScenes.layout.garden.paths;
    const key=bounds?.join(',')??'default',prior=forestSites.get(map);
    if(prior?.key===key&&prior.paths===paths&&prior.anchors===anchors) return prior.site;
    const wet=zone==='road'?VillageLayout.waters:[];
    const portals=(zone==='road'?map.objects:WorldScenes.portals.garden).filter(item=>item.kind==='portal');
    const site=WorldScenery.forestScene(map,paths,wet,[...portals,...anchors??[]],bounds);
    forestSites.set(map,{key,paths,anchors,site});
    return site;
  }
  function frameBase(context,zone,frame,base,background,forest,bounds,anchors) {
    const site=zone==='house'?null:borderSite(zone,bounds,anchors);
    const scenery=site&&EnvironmentPreview.resolveForest(forest,zone==='garden'?zone:site.region);
    const backdrop=WorldScenery.resolveBackdrop(zone==='road'?site.region:zone,background);
    const newMap=site&&zone==='road'&&VillageDocument.independent(site.region);
    const groundLine=newMap?site.boundary[0][1]-scenery.width*House.view.tileY-145:undefined;
    const painting=site&&WorldScenery.draw(context,frame,zone,backdrop,groundLine,site,scenery)===true;
    // The legacy village and Farmyard use irregular terrain paintings. Keep
    // their transparent shoulders grounded when the old panorama is absent.
    if(site&&!newMap&&WorldScenery.surroundKey(backdrop,site)) {
      context.save();
      context.beginPath();
      context.moveTo(...site.boundary[0]);
      for(const point of site.boundary.slice(1)) context.lineTo(...point);
      context.closePath();
      context.clip();
      VillageTerrain.previewGrass(context,frame);
      context.restore();
    }
    if(zone==='road') {
      if(!painting||!newMap||VillageLayout.paths.length||VillageLayout.waters.length) drawRoadTerrain(context,frame,painting);
    }
    else if(zone==='garden'&&painting) {
      if(!gardenOverlay||gardenOverlay.base!==base) {
        const layer=document.createElement('canvas');
        // Keep the Farmyard lane layer sharp without a full 3x map allocation.
        layer.width=Math.max(base.width,WorldScenes.maps.garden.view.width*2);
        layer.height=Math.max(base.height,WorldScenes.maps.garden.view.height*2);
        const front=layer.getContext('2d'),map=WorldScenes.maps.garden;
        front.scale(layer.width/map.view.width,layer.height/map.view.height);
        const previous=ctx,project=p;
        ctx=front;p=map.project;
        front.lineJoin=front.lineCap='round';
        try {outdoors.gardenBase(map,true);} finally {ctx=previous;p=project;}
        gardenOverlay={base,layer};
      }
      const {width,height}=WorldScenes.maps.garden.view;
      VillageTerrain.update('grass');
      context.save();
      context.beginPath();
      context.moveTo(...site.boundary[0]);
      for(const point of site.boundary.slice(1)) context.lineTo(...point);
      context.clip();
      VillageTerrain.grain(context,'grass',frame,.85);
      context.restore();
      context.drawImage(gardenOverlay.layer,0,0,width,height);
    }
    else {
      const {width,height}=WorldScenes.maps[zone].view;
      context.drawImage(base,0,0,width,height);
    }
    if(site&&!painting) {
      if(zone==='road') VillageTerrain.drawBorderWater(context,frame,site);
      WorldScenery.drawApprovedRim(context,frame,zone,scenery,site);
      if(scenery.visible!==false) WorldScenery.drawForest(context,frame,scenery,site);
    }
  }

  let gardenOverlay;
  const roadTiles=new Map();
  const roadTileSize=768;
  let roadRiceReady=false;

  function drawRoadTerrain(context,frame,painting=false) {
    if(!orders.road) refreshRoad();
    const map=WorldScenes.maps.road;
    const {x:left,y:top,width,height}=map.view.terrainBounds??{width:map.view.width,height:map.view.height,x:0,y:0};
    const ready=VillageArt.riceReady();
    if(VillageTerrain.update()||ready!==roadRiceReady) {
      roadTiles.clear();
      roadRiceReady=ready;
    }
    if(!painting) VillageTerrain.drawWaterMargins(context,frame);
    // Overview tiles cover more world space at lower raster resolution. Keep
    // the visible set smaller than the LRU budget even at the largest bounds.
    const lod=2**Math.max(context.getTransform().a>1.5?-1:0,Math.ceil(Math.log2(Math.max(frame.width,frame.height)/(roadTileSize*3))));
    const span=roadTileSize*lod;
    const maxX=Math.min(left+width,frame.x+frame.width),maxY=Math.min(top+height,frame.y+frame.height);
    for(let y=top+Math.max(0,Math.floor((frame.y-top)/span)*span);y<maxY;y+=span) {
      for(let x=left+Math.max(0,Math.floor((frame.x-left)/span)*span);x<maxX;x+=span) {
        const w=Math.min(span,left+width-x),h=Math.min(span,top+height-y);
        const key=(painting?'clearing:':'')+lod+':'+x+','+y;
        let tile=roadTiles.get(key);
        if(!tile) {
          tile=document.createElement('canvas');
          tile.width=Math.ceil(w/lod)+4;
          tile.height=Math.ceil(h/lod)+4;
          ctx=tile.getContext('2d');
          p=map.project;
          ctx.setTransform(1/lod,0,0,1/lod,2-x/lod,2-y/lod);
          ctx.lineJoin='round';
          ctx.lineCap='round';
          VillageTerrain.draw(ctx,map,{x:x-2*lod,y:y-2*lod,width:tile.width*lod,height:tile.height*lod},ready,lod,painting);
        }
        roadTiles.delete(key);
        roadTiles.set(key,tile);
        context.drawImage(tile,2,2,w/lod,h/lod,x,y,w,h);
        if(roadTiles.size>18) roadTiles.delete(roadTiles.keys().next().value);
      }
    }
  }

  function roadTerrainStats() {
    return {tiles:roadTiles.size,marginBytes:VillageTerrain.marginBytes(),bytes:[...roadTiles.values()].reduce((sum,tile)=>sum+tile.width*tile.height*4,0)};
  }

  function bakeBuilding(item,scale) {
    const {x,y,w,d}=item;
    const left=Math.floor(p(x-1.2,y+d+1.4).x);
    const top=Math.floor(p(x-1,y-1,205).y);
    const width=Math.ceil(p(x+w+1.4,y-1.2).x-left);
    const height=Math.ceil(p(x+w+1.25,y+d+1.5).y-top);
    const pixelWidth=Math.ceil(width*scale), pixelHeight=Math.ceil(height*scale);
    function render(lit) {
      const canvas=document.createElement('canvas');
      canvas.width=pixelWidth;
      canvas.height=pixelHeight;
      ctx=canvas.getContext('2d');
      ctx.setTransform(scale,0,0,scale,-left*scale,-top*scale);
      ctx.lineJoin='round';
      ctx.lineCap='round';
      const geometry=outdoors.house(item,lit);
      return {canvas,geometry};
    }

    const {canvas}=render(false);
    const {geometry:{glass,roofs}}=render(true);
    function clipShapes(polygons) {
      ctx.beginPath();
      for(const [first,...rest] of polygons) {
        ctx.moveTo(first.x,first.y);
        for(const point of rest) ctx.lineTo(point.x,point.y);
        ctx.closePath();
      }
      ctx.fill();
    }
    ctx.save();
    ctx.fillStyle=ctx.strokeStyle='#000';
    ctx.globalCompositeOperation='destination-in';
    clipShapes(glass);
    ctx.globalCompositeOperation='destination-out';
    // Use the actual roof projection to remove any fractional pixels at eaves.
    // Fill each face separately because overlapping faces can have opposite winding.
    ctx.lineWidth=3.2;
    for(const roof of roofs) {
      clipShapes([roof]);
      ctx.stroke();
    }
    ctx.restore();
    const original=canvas.getContext('2d').getImageData(0,0,pixelWidth,pixelHeight);
    const illuminated=ctx.getImageData(0,0,pixelWidth,pixelHeight);
    const day=original.data, night=illuminated.data;
    // Keep only visible lighting changes after every shutter, post and roof
    // surface has been composited. No light polygon is drawn over the roof.
    let lowX=pixelWidth, lowY=pixelHeight, highX=-1, highY=-1;
    for(let index=0;index<night.length;index+=4) {
      if(night[index+3]!==255||day[index+3]!==255||
        (night[index]===day[index]&&night[index+1]===day[index+1]&&night[index+2]===day[index+2])) {
        night[index+3]=0;
        continue;
      }
      const x=(index/4)%pixelWidth, y=Math.floor(index/(4*pixelWidth));
      lowX=Math.min(lowX,x);
      highX=Math.max(highX,x);
      lowY=Math.min(lowY,y);
      highY=Math.max(highY,y);
    }
    let lighting=null;
    if(highX>=0) {
      const mask=document.createElement('canvas');
      mask.width=highX-lowX+1;
      mask.height=highY-lowY+1;
      mask.getContext('2d').putImageData(illuminated,-lowX,-lowY,lowX,lowY,mask.width,mask.height);
      lighting={canvas:mask,x:lowX,y:lowY};
    }
    buildingImages.set(item.id,{canvas,left,top,width,height,pixelWidth,pixelHeight,lighting});
  }

  function vignetteGarden(x,y,text) {
    ctx.font='700 7px Georgia';
    ctx.textAlign='center';
    ctx.textBaseline='middle';
    ctx.fillStyle='#634932';
    ctx.fillText(text,x,y);
  }

  const crops=CropArt.build({ellipse,trace,bez,context:()=>ctx});
  function cropIcon(canvas,id) {
    ctx=canvas.getContext('2d');
    ctx.lineJoin='round';
    ctx.lineCap='round';
    crops.produce(canvas.width/2,canvas.height/2,id,true,1.6);
  }

  const fieldBed=cell=>({id:cell.id,type:'plot',x:cell.x+.10,y:cell.y+.1,w:1.30,d:1.30});

  function farmTiles(state) {
    const layers=[];
    const hovered=state.farmHover&&FarmTerrain.targetAt(state.farmHover.x,state.farmHover.y);
    for(const cell of Object.values(FarmTerrain.cells)) {
      const record=FarmTerrain.record(state.farm.terrain,cell.id);
      const {x,y}=cell.center;
      const blocked=cell.obstacle&&!record?.cleared;
      if(state.buildMode) {
        const current=hovered===cell;
        const edge=blocked?'#a97142':record?.plot?'#dbbc80':'#627a45';
        surface(cell.x+.018,cell.y+.018,cell.w-.036,cell.d-.036,.5,
          blocked?(current?'#c98e477f':'#d49b4847'):(current?'#fbefb88e':'#f5f0ae35'),edge,current?2.8:1.1);
      }
      if(record?.plot) {
        layers.push({id:cell.id,x,y,draw:()=>gardenPiece(fieldBed(cell),state.farm,state.ambientTime)});
      } else if(blocked) {
        layers.push({id:cell.obstacle.id,x,y,draw:()=>outdoors.groundCover({x,y,type:cell.cover})});
      } else if(record?.cleared) {
        const q=p(x,y);
        ellipse(q.x,q.y,13,3.7,'#978e5e49',null);
        for(const [dx,dy,rx] of [[-7,1,2],[2,-2,3],[8,2,1.5]]) ellipse(q.x+dx,q.y+dy,rx,.65,'#b5ab74aa',null);
      }
    }
    if(state.buildMode&&state.farmHover&&!hovered) {
      const {x,y}=state.farmHover;
      const map=WorldScenes.maps.garden;
      if(x>=0&&y>=0&&x<map.width&&y<map.depth) {
        const {step}=FarmTerrain;
        surface(Math.floor(x/step)*step,Math.floor(y/step)*step,step,step,1,'#b8624e44','#aa553a',2.5);
      }
    }
    return layers;
  }

  function gardenPiece(o, state, time, repairedShed=false,upgrades) {
    const {x,y,w,d}=o;
    const center=(z=0)=>p(x+w/2,y+d/2,z);
    if(o.type==='plot') {
      const key=state.terrain?o.id:Farm.indexOf(o.id);
      const index=state.terrain?Math.round(x*17+y*37):key;
      const plot=Farm.plotAt(state,key);
      if(!plot) return;
      const {phase,soil,ready,remaining}=Farm.describe(plot);
      const width=Math.abs(p(x+w,y).x-p(x,y+d).x);
      const foot=p(x+w,y+d);
      ctx.save();
      if(time&&plot.crop&&!plot.harvested) {
        const lean=EnvironmentEffects.wind({id:key,species:'crop'},{seconds:time/1000,settings:{wind:.7}},width);
        ctx.transform(1,0,-lean/width,1,foot.y*lean/width,0);
      }
      const illustrated=CropArt.bed(ctx,foot,width,plot.crop??plot.lastCrop,plot.harvested?'harvested':phase);
      ctx.restore();
      const damp=soil==='damp';
      if(!illustrated) {
        const top={packed:'#bc956c',loose:'#a47554',dry:'#b78a62',damp:'#75513d'}[soil];
        box(x,y,w,d,5,['#c09465','#966649','#77543a'],0,4);
        surface(x+.085,y+.085,w-.17,d-.17,5.16,top,'#78543e',3.5);
        if(soil==='packed') {
          for(let i=0;i<10;i++){
            const q=p(x+.2+hash(i*2+index)*1.23,y+.2+hash(i*2+1+index)*1.06,5.4);
            ellipse(q.x,q.y,1.4+hash(i+18)*2,.73+hash(i)*.9,i%2?'#a07754':'#d4ae80','#896447',.5);
          }
        } else {
          for(const j of [.25,.49,.73,.97,1.22]) {
            line([p(x+.17,y+j,5.38),p(x+.63,y+j-.025,5.38),p(x+1.40,y+j,5.38)],damp?'#513f34':'#7c5239',1.25);
            line([p(x+.22,y+j+.072,5.4),p(x+.67,y+j+.061,5.4),p(x+1.32,y+j+.07,5.4)],damp?'#9b80638f':'#e4b687a1',.8);
          }
          if(soil==='dry') for(const [dx,dy] of [[.28,.68],[1.21,1.10],[1.11,.38]]) {
            const q=p(x+dx,y+dy,5.6);
            trace([[q.x-4,q.y],[q.x,q.y+1],[q.x+1,q.y+4],[q.x+5,q.y+5]],'#77573e',.8);
          }
          if(damp) for(const [dx,dy] of [[.34,.57],[1.25,.91],[.81,1.2]]) {
            const q=p(x+dx,y+dy,5.6);
            ellipse(q.x,q.y,3.2,1.15,'#bdc4ad75',null);
          }
        }
        if(plot.crop){
          for(const [dx,dy,i] of [[.44,.44,index],[1.13,.75,index+7],[.55,1.13,index+13]]) {
            crops.plant(p(x+dx,y+dy,5.52),plot.crop,phase,time,i);
          }
        }
        if(plot.harvested) {
          for(const [dx,dy] of [[.37,.53],[.93,.29],[1.05,.97]]) {
            const q=p(x+dx,y+dy,5.5);
            ellipse(q.x,q.y,3.1,1.45,'#6d4936','#c9a578',.65);
          }
        }
      }
      if(ready) {
        const q=center(34);
        const shimmer=time?Math.sin(time*.005+index)*.9:0;
        star(q.x+15,q.y-3,4+shimmer,'#fff3bc','#9f8e58');
        if(shimmer>.3) star(q.x+22,q.y+4,2.2,'#fff3bc','#9f8e58');
      } else if(damp&&plot.crop) {
        const q=center(2);
        ProgressUI.cropBar(ctx,q.x,q.y+6,plot.growth/Farm.duration(plot.crop),remaining);
      }
      return;
    }
    if(o.type==='shed'){
      box(x+.10,y+.07,w-.27,d-.17,37,repairedShed?['#bd865b','#cb9666','#a36c4c']:['#a07a5c','#a88362','#8b674f'],0,3);
      box(x+.02,y+.1,w-.05,d-.10,7,wood,35,5);
      panel('x',x+.18,x+w-.2,3,36,'#a97450','#7f5a3e',y+d-.1,3);
      const top=p(x+w/2,y+d-.02,48), left=p(x-.15,y+d+.13,37), right=p(x+w+.15,y+d+.13,37);
      const far=p(x+w/2,y-.21,53);
      shape([p(x-.15,y-.2,42),far,top,left],repairedShed?'#ba825f':'#a58469',ink,1.2,3);
      shape([far,p(x+w+.19,y-.17,42),right,top],repairedShed?'#ce9573':'#b49178',ink,1.2,3);
      for(let dx=.10;dx<w-.05;dx+=.22) {
        const r=p(x+dx,y+d+.13,37), t=p(x+dx,y-.16,42);
        line([r,t],'#81563b72',.8);
      }
      for(const offset of [.24,.45,.65,1.89,2.08,2.27]) {
        strokeAlong('x',x+offset,x+offset,6,31,'#dab08375',.85,y+d-.08);
      }
      const q=p(x+1.19,y+d+.03,28);
      poly([[q.x-13,q.y-4],[q.x+13,q.y-1],[q.x+13,q.y+9],[q.x-13,q.y+6]],'#e1be8d','#855c40',.85,2);
      vignetteGarden(q.x,q.y+2,'SEEDS');
      for (const [dx,c] of [[.58,'#d58e70'],[.95,'#a5b48b'],[1.23,'#dcbc80']]){
        const a=p(x+dx,y+d+.04,11);
        jar(a.x,a.y,.58,c);
      }
      if(!repairedShed) {
        const dent=p(x+w*.76,y+d*.73,40);
        poly([[dent.x-13,dent.y-4],[dent.x-4,dent.y-8],[dent.x+10,dent.y+2],[dent.x-1,dent.y+6]],'#725841','#87684d',.9,1);
        const front=p(x+w*.78,y+d+.04,19);
        trace([[front.x-2,front.y-12],[front.x+4,front.y-5],[front.x-3,front.y+1],[front.x+4,front.y+9]],'#6d5240',1.7);
        box(x+w-.55,y+d-.07,.36,.12,3,['#b79c7a','#9e8166','#927158'],2,1);
      }
      return;
    }
    if(o.type==='storage'){
      const q=center();
      if(InventoryArt.draw(ctx,'storage',Upgrades.level(upgrades,'storage'),q.x,q.y+8,58)) return;
      box(x+.14,y+.24,.84,.79,10,wood,0,2.5);
      box(x+.20,y+.23,.77,.72,5,teak,10,1.7);
      return;
    }

  }

  function segmentFences(item) {
    if(!['fence','broken-fence','town-barrier'].includes(item.type)) return [item];
    const longX=item.w>item.d;
    const length=longX?item.w:item.d;
    const sections=Math.ceil(length/.68);
    const step=length/sections;
    const type={'fence':'fence-panel','broken-fence':'broken-panel','town-barrier':'town-panel'}[item.type];
    return Array.from({length:sections},(_,index)=>({
      ...item,type,id:`${item.id}-${index}`,longX,index,
      x:item.x+(longX?index*step:0),y:item.y+(longX?0:index*step),
      w:longX?step:item.w,d:longX?item.d:step,
    }));
  }

  const roadPaintedBounds=new WeakMap(),gardenPaintedBounds=new WeakMap();
  const orders={
    house:IsometricDepth.prepare(House.furniture),
    road:null,
  };
  function refreshRoad(terrainChanged=true) {
    orders.road=IsometricDepth.prepare(WorldScenes.maps.road.furniture.filter(item=>!item.rail&&!item.npcDynamic).flatMap(segmentFences));
    if(terrainChanged) {
      VillageTerrain.configure(VillageLayout);
      roadTiles.clear();
    }
    WorldLighting.invalidate();
    NightLighting.invalidate();
  }
  function refreshHouseDepth() {
    orders.house=IsometricDepth.prepare(House.furniture);
    WorldLighting.invalidate();
    NightLighting.invalidate();
  }
  function refreshGardenDepth() {
    orders.garden=IsometricDepth.prepare([
      ...WorldScenes.maps.garden.furniture.filter(item=>item.type!=='plot').flatMap(segmentFences),
      WorldScenes.gateOpening,...WorldScenes.debris.map(item=>({...item,w:.45,d:.38})),
    ]);
  }
  refreshGardenDepth();

  function placementOutline(item,valid,dashed=false) {
    const {x,y,w,d}=item;
    const vertices=[[x,y],[x+w,y],[x+w,y+d],[x,y+d]].map(([x,y])=>p(x,y,.8));
    ctx.save();
    if(dashed) ctx.setLineDash([5,4]);
    shape(vertices,valid?'#75ab5c37':'#df77684f',valid?'#d2eea5':'#ffe2c6',2.1);
    ctx.restore();
  }

  function farmPlacementGrid() {
    const {width,depth}=WorldScenes.maps.garden;
    ctx.save();
    ctx.beginPath();
    for(let x=0;x<=width;x+=FarmLayout.grid) {
      const a=p(x,0,.28),b=p(x,depth,.28);
      ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);
    }
    for(let y=0;y<=depth;y+=FarmLayout.grid) {
      const a=p(0,y,.28),b=p(width,y,.28);
      ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);
    }
    ctx.lineWidth=.65;
    ctx.strokeStyle='#fff2c34a';
    ctx.stroke();
    ctx.restore();
  }

  function farmPlacementGuide(state) {
    const {selected,preview,reason}=state.farmEdit;
    if(preview) {
      placementOutline(FarmLayout.footprint(preview,preview),!reason);
      ctx.save();
      ctx.globalAlpha=.64;
      outdoors.piece(preview,state.outdoors,0,state.plantResources,null,state.production);
      ctx.restore();
      return;
    }
    if(!selected) return;
    const isMovable=!!WorldScenes.movable[selected.id];
    const box=Number.isFinite(selected.w)?selected:{...selected,x:selected.x-.42,y:selected.y-.42,w:.84,d:.84};
    placementOutline(box,true,!isMovable);
    if(isMovable) return;
    const q=p(box.x+box.w/2,box.y+box.d/2,(WorldTargets.heights[selected.type]??28)+9);
    ellipse(q.x,q.y,11,11,'#fff0c9','#8b7650',1);
    ctx.save();
    ctx.fillStyle='#7c6844';
    ctx.strokeStyle='#7c6844';
    ctx.lineWidth=1.5;
    ctx.beginPath();
    ctx.arc(q.x,q.y-2.5,3.2,Math.PI,0);
    ctx.stroke();
    ctx.fillRect(q.x-4.5,q.y-2,9,7);
    ctx.restore();
  }

  function foregroundObstruction(item,actor) {
    if(!actor||!['cottage','village-house','village-building','tropical','landscape-plant','production','shed','doghouse'].includes(item.type)||
      item.type==='production'&&!item.blocks()) return false;
    const feet=p(actor.x,actor.y);
    const front=p(item.x+item.w,item.y+item.d);
    if(feet.y>=front.y-2) return false;
    const crown=item.type==='tropical'||item.type==='landscape-plant';
    const pad=crown?.72:.18;
    const silhouette={x:item.x-pad,y:item.y-pad,w:item.w+2*pad,d:item.d+2*pad,
      z:WorldTargets.heights[item.type]??106};
    return [19,38].some(lift=>WorldTargets.inFootprint({x:feet.x,y:feet.y-lift},p,silhouette));
  }

  function cleaningFloor(state,time) {
    for(const item of Housekeeping.floors) {
      if(state.done.has(item.id)) continue;
      const action=state.washing.find(person=>person.action.item?.id===item.id)?.action;
      const progress=action?Math.max(0,Math.min(1,(time-action.start)/(action.duration??item.ms))):0;
      ctx.save();
      ctx.globalAlpha=(1-progress)*(state.dirt?.[item.id]===1?.75:1);
      mess(item);
      ctx.restore();
      if(!action) continue;
      const q=p(item.x,item.y);
      const dust=item.category==='dust';
      for(let i=0;i<5;i++) {
        const spread=(progress*2+i*.19)%1;
        const x=q.x-18+i*9+Math.sin(progress*9+i)*3;
        const y=q.y-(dust?22:9)*spread;
        ctx.save();
        ctx.globalAlpha=(1-spread)*.68;
        ellipse(x,y,1.5+spread,1+spread*.4,dust?'#e6cda7':'#c4e1d7',null);
        ctx.restore();
      }
    }
  }

  function fishingLine(state,time,rodTip,zone,look) {
    const cast=state.fishing.attempt;
    const person=state.people.find(person=>person.id===cast?.owner);
    if(!person||cast.suspended||person.zone!==zone||(cast.zone??'garden')!==zone) return;
    const at=p(person.x,person.y);
    const pond=WorldScenes.pond;
    const river=VillageLayout.fishingWater;
    const water=zone==='road'?p(river.x,river.y):p(pond.x+pond.w*.53,pond.y+pond.d*.53);
    const biting=cast.phase==='bite';
    const pulse=Math.sin(time*(biting?.022:.006));
    const tension=biting?2+cast.progress*.5:0;
    const bobberY=water.y+pulse*(cast.phase==='bite'?3:1);
    const direction=person.facing==='sw'||person.facing==='nw'?-1:1;
    const tip=rodTip??{x:direction*20,y:-50};
    bez(`M${at.x+tip.x} ${at.y+tip.y} Q${(at.x+water.x)/2} ${Math.min(at.y,water.y)-38-tension} ${water.x} ${bobberY}`,
      null,'#e9debf',1.2);
    ctx.save();
    WorldLighting.waterClip(ctx,zone);
    ellipse(water.x,bobberY+2,9+Math.abs(pulse)*3.8,2.5,null,'#d9e6c68f',1);
    ctx.restore();
    LivingWater.fishing(ctx,zone,look,water.x,water.y,time);
    ellipse(water.x,bobberY-1,3.8,3,'#d78367','#845c49',.8);
    trace([[water.x-2,bobberY],[water.x+2,bobberY]],'#fbefd0',1.25);
    if(cast.phase==='bite') {
      const x=water.x+8+pulse*4;
      for(const [dx,dy] of [[-6,10],[4,15],[9,6]]) ellipse(water.x+dx,bobberY-dy-Math.abs(pulse)*4,1.8,1.1,'#e1f1e5','#7a9f95',.6);
      ellipse(water.x,bobberY-27,7,8,'#fbebbd','#8b664b',.85);
      trace([[water.x,bobberY-31],[water.x,bobberY-27]],'#995e46',1.7);
      ellipse(water.x,bobberY-24,1.05,1.05,'#995e46',null);
      bez(`M${x-7} ${water.y+5} q7 -5 11 0 l3 -3 v6 l-3 -3 q-5 3 -11 0Z`,'#648d8488',null);
    }
  }

  function merchantCart(context,point,step=0) {
    ctx=context;
    const {x,y}=point;
    ellipse(x,y+10,37,11,'#5d66513f',null);
    for(const dx of [-25,24]) {
      ellipse(x+dx,y+1,10,12,'#936646','#694934',1.4);
      ellipse(x+dx,y+1,5,6,'#d0a477','#7b553c',.8);
      for(let i=0;i<3;i++) {
        const angle=i*Math.PI/3+step*.6;
        const ax=Math.cos(angle)*6,ay=Math.sin(angle)*7;
        trace([[x+dx-ax,y+1-ay],[x+dx+ax,y+1+ay]],'#704d34',.6);
      }
    }
    poly([[x-32,y-26],[x+33,y-23],[x+29,y-4],[x-29,y-6]],'#aa7650','#6d4e37',1.4,3);
    for(const dx of [-27,26]) trace([[x+dx,y-24],[x+dx,y-57]],'#8f613e',3);
    poly([[x-36,y-52],[x-29,y-67],[x+25,y-66],[x+37,y-49]],'#c99575','#795241',1.4,4);
    for(let i=0;i<6;i++) trace([[x-27+i*10,y-65],[x-33+i*13,y-51]],'#f2cd9b',2);
    for(const [dx,color] of [[-17,'#bec29b'],[0,'#cd9e68'],[16,'#b98366']])
      ellipse(x+dx,y-28,7,5,color,'#795b42',.9);
  }

  function clothesline(item,clothing,time) {
    const from=p(item.x,item.y),to=p(item.x+item.w,item.y);
    for(const point of [from,to]) {
      ellipse(point.x,point.y,7,3,'#69735357',null);
      trace([[point.x,point.y],[point.x,point.y-59]],'#866346',6);
      trace([[point.x+1,point.y-2],[point.x+1,point.y-58]],'#bc9466',1.4);
    }
    bez(`M${from.x} ${from.y-57} Q${(from.x+to.x)/2} ${(from.y+to.y)/2-47} ${to.x} ${to.y-57}`,null,'#e7d1a5',1.6);
    const hanging=clothing?Laundry.line(clothing):[];
    for(const [i,outfit] of hanging.slice(0,6).entries()) {
      const q=(i+1)/7;
      const x=from.x+(to.x-from.x)*q,y=from.y+(to.y-from.y)*q-57+18*q*(1-q);
      const drift=Math.sin(time*.002+i)*2.1;
      const color=Laundry.palette(outfit.owner,outfit.color);
      bez(`M${x-5} ${y} l10 3 l${drift+1} 19 q-6 1 -11 -3Z`,outfit.phase==='dry'?color.shirt:color.skirt,'#72553f',.8);
      for(let j=3;j<18;j+=4) trace([[x-4+drift*j*.044,y+j],[x+5+drift*j*.048,y+j+2]],'#e4cea9a2',.64);
      for(const offset of [-2,1,4]) trace([[x+offset,y+2],[x+offset+drift*.86,y+20]],'#77533e85',.60);
      trace([[x-3,y-3],[x-3,y+3]],'#c89353',2);
    }
  }

  // Only blade tips move. Path and ground coordinates stay fixed.
  const verges=new WeakMap();
  function movingGrass(zone,frame,seconds) {
    const scene=WorldScenes.maps[zone];
    if(!verges.has(scene)) {
      const routes=zone==='road'?VillageLayout.paths:
        [...WorldScenes.layout.garden.paths,...WorldScenes.farmLanes].map(([tiles,size])=>({
          size,points:tiles.map(([x,y])=>{const q=scene.project(x,y);return [q.x,q.y];})}));
      const tufts=[];
      for(const {points,size} of routes) for(let i=1;i<points.length;i++) {
        const [x,y]=points[i-1],dx=points[i][0]-x,dy=points[i][1]-y;
        const length=Math.hypot(dx,dy);
        for(let d=10;d<length;d+=21) {
          const id=tufts.length;
          const offset=(size*.5+3+hash(id+17)*6)*(id%2?1:-1);
          tufts.push({id:'verge-'+id,species:'grass',x:x+(dx*d-dy*offset)/length,y:y+(dy*d+dx*offset)/length});
        }
      }
      verges.set(scene,tufts);
    }
    const fx={seconds,settings:{wind:1}};
    ctx.save();
    ctx.globalAlpha=.58;
    for(const tuft of verges.get(scene)) {
      const {x,y}=tuft;
      if(x<frame.x-8||x>frame.x+frame.width+8||y<frame.y||y>frame.y+frame.height+8) continue;
      const bend=EnvironmentEffects.wind(tuft,fx,90);
      trace([[x-2+bend,y-3],[x,y],[x+1+bend,y-5],[x,y],[x+3+bend,y-2]],'#769339',.68);
    }
    ctx.restore();
  }

  function dynamic(context,state,actors,marker,effects,time,zone='house',windows=0,ambientTime=time) {
    ctx=context;
    p=WorldScenes.maps[zone].project;
    ctx.lineJoin='round';
    ctx.lineCap='round';
    const living=zone!=='house'&&state.environment?.mode==='enhanced';
    const waterConfig=living?(state.waterSettings??{}):null;
    const look=living?{...state.lighting,livingWater:{zone,config:waterConfig,lightweight:state.environment.lightweight}}:state.lighting;
    const environment=state.environment&&EnvironmentEffects.frame(state.environment,zone,state.worldFrame,look,ambientTime,state.environmentGlobal);
    NightLighting.begin(zone,state.worldFrame,look);
    if(environment) {
      EnvironmentEffects.terrain(ctx,environment);
      EnvironmentEffects.ground(ctx,environment,p,WorldScenes.maps[zone].furniture,actors,state.hidden);
    }
    WorldLighting.ground(ctx,zone,state.worldFrame,look,ambientTime,state.hidden,environment&&
      (item=>EnvironmentEffects.inside(item,p,environment)&&(EnvironmentEffects.structure(item)||EnvironmentEffects.plant(item))));
    if(zone==='house') {
      const daylight=look?.id==='disabled'?1:look?.sun??1;
      if(daylight>.04) {
        ctx.save();
        ctx.globalAlpha*=daylight;
        sunOnFloor();
        ctx.restore();
      }
      diningMat();
      const sofa=House.byId.sofa;
      kitchenPiece('woven_mat',p(sofa.x+sofa.w+.28,sofa.y+sofa.d*.55),.285);
      cleaningFloor(state,time);
    }
    if(zone==='road') {
      VillageArt.beginFrame();
      if(living) LivingWater.scene(ctx,zone,waterConfig,state.worldFrame,look,ambientTime,state.environment.lightweight,actors);
      const fish=actors.filter(actor=>actor.underwater);
      if(fish.length) {
        ctx.save();
        VillageTerrain.clipWater(ctx);
        for(const actor of fish) VillageArt.place(ctx,p,actor,0,look);
        ctx.restore();
        actors=actors.filter(actor=>!actor.underwater);
      }
      for(const {object} of VillageLayout.bridges) {
        if(!state.hidden?.(object)&&(!state.worldFrame||WorldScenery.intersects(state.worldFrame,VillageArt.paintedBounds(p,object)))) VillageArt.bridgeBack(ctx,p,object,look);
      }
    }
    if(zone==='garden'&&state.farm.terrain) actors.push(...farmTiles(state));
    if(zone==='garden'&&state.farmEdit) {
      farmPlacementGrid();
      ctx.save();
      ctx.globalAlpha=.46;
      for(const item of Object.values(WorldScenes.movable)) {
        if(item.type!=='production'||item.blocks()) placementOutline(item,true);
      }
      ctx.restore();
    }
    if(marker&&(!marker.until||marker.until>time)) route(marker,time,ambientTime!==0);
    if(zone==='road'&&!orders.road) refreshRoad();
    const drawables=orders[zone](actors);
    const deckActors=new Map(),deckFeet=new Map();
    if(zone==='road') {
      for(const item of drawables) {
        if(!item.draw&&item.art!=='resident') continue;
        const at=item.art==='resident'?{x:item.at[0],y:item.at[1]}:p(item.x,item.y);
        const actorArea={x:at.x-42,y:at.y-100,width:84,height:112};
        if(state.worldFrame&&!WorldScenery.intersects(state.worldFrame,actorArea)) continue;
        const deck=VillageLayout.bridges.find(bridge=>VillageLayout.onDeck(bridge,at.x,at.y));
        if(deck&&!state.hidden?.(deck.object)) {
          deckActors.set(deck,item);
          deckFeet.set(item,VillageLayout.bridgeFoot(deck,at));
        }
      }
    }
    if(zone==='road') for(const deck of VillageLayout.bridges) {
      const object=deck.object;
      if(!deckActors.has(deck)&&!state.hidden?.(object)&&
        (!state.worldFrame||WorldScenery.intersects(state.worldFrame,VillageArt.paintedBounds(p,object)))) {
        VillageArt.foregroundRail(ctx,object);
      }
    }
    const playerIndex=drawables.findIndex(item=>item.draw&&item.id===state.active?.id);
    // Keep foliage responsive even on maps without the enhanced lighting pass.
    const breeze=zone!=='house'&&ambientTime?{global:true,windOnly:true,
      seconds:ambientTime/1000,settings:{wind:.85,lightweight:true}}:null;
    if(breeze&&state.environment?.movement!==false) {
      const area=state.worldFrame;
      movingGrass(zone,area,breeze.seconds);
      ctx.save();
      for(let i=0;i<3;i++) {
        const phase=breeze.seconds*.13+i*7.31;
        const t=phase%1;
        if(t>.31) continue;
        const x=area.x+area.width*(.2+i*.26)+t*86+9*Math.sin(phase*32);
        const y=area.y+area.height*(.16+i*.14)+t*260;
        ctx.globalAlpha=.64*Math.sin(t*Math.PI/.31);
        ctx.fillStyle=i===1?'#c8a348':'#889432';
        ctx.beginPath();
        ctx.ellipse(x,y,4,1.45,phase*17,0,2*Math.PI);
        ctx.fill();
      }
      ctx.restore();
    }
    const foreground=environment&&EnvironmentEffects.occluders(drawables,state.active,state.visualFocus);
    const pillows=zone==='house'?bedPillows(House.byId.bed,state.done.has('bedmake')):null;
    let rodTip=null;
    for(const [index,item] of drawables.entries()) {
      if(item.id===state.awayResident||state.hidden?.(item)) continue;
      if(zone==='road'&&state.worldFrame) {
        // Retain offscreen nodes in the depth graph. Their constraints can order visible objects.
        if(!item.draw&&!item.villageAnimal&&!item.npcDynamic&&!roadPaintedBounds.has(item)) roadPaintedBounds.set(item,VillageArt.paintedBounds(p,item));
        const bounds=item.draw||item.villageAnimal||item.npcDynamic?VillageArt.paintedBounds(p,item):roadPaintedBounds.get(item);
        if(bounds&&!WorldScenery.intersects(state.worldFrame,bounds)) continue;
      }
      const obscures=zone==='garden'&&index>playerIndex&&playerIndex>=0&&!item.draw&&foregroundObstruction(item,state.active);
      let bounds=roadPaintedBounds.get(item);
      if(environment&&zone==='garden'&&!item.draw) {
        if(!gardenPaintedBounds.has(item)) gardenPaintedBounds.set(item,VillageArt.paintedBounds(p,item));
        bounds=gardenPaintedBounds.get(item);
      }
      const softened=environment&&!item.draw&&EnvironmentEffects.fade(environment,item,p,bounds,index,foreground);
      const source=!!state.farmEdit?.preview&&state.farmEdit.selected?.id===item.id;
      if(obscures||source||softened) {ctx.save();ctx.globalAlpha*=source?.43:softened?.63:.46;}
      if(item.draw) {
        const foot=deckFeet.get(item)??p(item.x,item.y);
        if(item.id==='juju'||item.id==='thithi') WorldLighting.contact(ctx,look,zone,foot,11,true);
        if(item.id==='farm-gate-customer') WorldLighting.contact(ctx,look,zone,p(item.x,item.y),11);
        const pillow=item.pose==='sleep'&&item.on==='bed'?pillows?.[item.id]:null;
        NightLighting.actor(foot);
        const visual=item.draw(ctx,foot,pillow?p(pillow.x+.36,pillow.y+.52,36):null);
        if(item.id===state.fishing?.attempt?.owner) rodTip=visual?.tip;
        if(item.pose==='sleep'&&pillow&&ambientTime>0&&item.id==='juju') {
          const head=p(pillow.x+.36,pillow.y+.52,36);
          const phase=ambientTime%3000/3000;
          ctx.save();
          ctx.globalAlpha=.4*Math.sin(phase*Math.PI);
          ctx.fillStyle='#f5e1b4';
          ctx.font='bold 11px Georgia';
          ctx.fillText('z',head.x+8+phase*6,head.y-15-phase*9);
          ctx.restore();
        }
      }
      else if(zone==='house') {
        if(item.flipX) {
          const center=AreaLayout.center(item);
          AreaLayout.mirrorDrawing(ctx,p(center.x,center.y).x,()=>eachFurniture(AreaLayout.mirrorBox(item,center),state));
        } else eachFurniture(item,state);
      }
      else if(buildingImages.has(item.id)) {
        const building=buildingImages.get(item.id);
        const {canvas,left,top,width,height,pixelWidth,pixelHeight,lighting}=building;
        ctx.drawImage(canvas,left,top,width,height);
        NightLighting.home(ctx,building,left,top,width,height,windows);
        if(windows>0&&lighting&&look?.night!==1) {
          const {canvas:mask,x,y}=lighting;
          const horizontal=width/pixelWidth, vertical=height/pixelHeight;
          ctx.save();
          ctx.globalAlpha*=windows*(1-(look?.night??0));
          ctx.drawImage(mask,left+x*horizontal,top+y*vertical,mask.width*horizontal,mask.height*vertical);
          ctx.restore();
        }
      } else if(item.type==='clothesline') clothesline(item,state.clothing,ambientTime);
      else {
        const foot=deckFeet.get(item);
        if(zone==='road'&&(item.art==='resident'||item.art==='animal'&&item.contact)) {
          const alpha=ctx.globalAlpha;
          ctx.globalAlpha*=1-(item.residentBakedShadow??0);
          WorldLighting.contact(ctx,look,zone,foot??{x:item.at[0],y:item.at[1]},Math.max(2.5,item.size*(item.art==='resident'?.24:.30)));
          ctx.globalAlpha=alpha;
        }
        const renderItem=living&&zone==='road'&&item.at?
          LivingWater.foliage(item,WaterSettings.resolve(waterConfig,'road','pond'),ambientTime,state.environment.lightweight):item;
        const placed=foot?{...renderItem,at:[foot.x,foot.y]}:renderItem;
        if(!outdoors.piece(placed,state.outdoors,ambientTime,state.plantResources,state.lucky,state.production,look,state.worldFrame,environment?.seconds?environment:breeze)) {
          const draw=object=>gardenPiece(object,state.farm,ambientTime,state.outdoors.repaired.shed,state.upgrades);
          if(item.flipX) {
            const center=AreaLayout.center(item);
            AreaLayout.mirrorDrawing(ctx,p(center.x,center.y).x,()=>draw(AreaLayout.mirrorBox(item,center)));
          } else draw(placed);
        }
      }
      if(obscures||source||softened) ctx.restore();
      for(const [deck,last] of deckActors) if(last===item) VillageArt.foregroundRail(ctx,deck.object);
    }
    if(zone==='road') VillageArt.endFrame();
    if(zone==='garden'&&state.farmEdit) farmPlacementGuide(state);
    if(zone!=='house'&&(!look||look.lamps<.6)) outdoors.ambience(WorldScenes.maps[zone],ambientTime,state.worldFrame);
    if(zone!=='house') fishingLine(state,ambientTime,rodTip,zone,look);
    WorldLighting.atmosphere(ctx,zone,state.worldFrame,look);
    NightLighting.finish(ctx);
    for(const effect of effects) {
      if(time<effect.start) continue;
      const progress=(time-effect.start)/(effect.duration??790);
      const q=p(effect.x,effect.y,effect.z);
      ctx.save();
      if(effect.kind==='heart') {
        q.x+=effect.dx??0;
        const y=q.y-20*progress;
        ctx.globalAlpha=Math.min(1,(1-progress)*2.4);
        bez(`M${q.x} ${y+6}C${q.x-17} ${y-2} ${q.x-8} ${y-15} ${q.x} ${y-7}C${q.x+8} ${y-15} ${q.x+17} ${y-2} ${q.x} ${y+6}Z`,'#db8d86','#966257',1);
        ctx.restore();
        continue;
      }
      if(effect.crop||effect.resource||['gift-reward','terrain-reward'].includes(effect.kind)) {
        const label=effect.label??(effect.resource?`+${effect.count} ${PlantResources.items[effect.resource][effect.count===1?'name':'plural']}`:`${Farm.catalog[effect.crop].name} +${effect.count}`);
        const gift=['gift-reward','terrain-reward'].includes(effect.kind);
        const y=q.y-(gift?0:68)-(ambientTime?progress*22:0);
        ctx.globalAlpha=Math.min(1,(1-progress)*3);
        ctx.font='700 13px system-ui, sans-serif';
        const width=ctx.measureText(label).width+(gift?20:37);
        ctx.beginPath();
        ctx.roundRect(q.x-width/2,y-14,width,28,10);
        ctx.fillStyle=effect.kind==='terrain-reward'?'#f3f1d5':gift?'#fff1dc':'#fff2d5';
        ctx.fill();
        ctx.strokeStyle=effect.kind==='terrain-reward'?'#879755':gift?'#bc827c':'#b98e53';
        ctx.lineWidth=1;
        ctx.stroke();
        if(effect.resource) PlantResourceArt.draw(ctx,effect.resource,q.x-width/2+15,y,21);
        else if(!gift) crops.produce(q.x-width/2+15,y,effect.crop,true,1.1);
        ctx.textAlign=gift?'center':'left';
        ctx.textBaseline='middle';
        ctx.fillStyle='#674733';
        ctx.fillText(label,gift?q.x:q.x-width/2+28,y);
        ctx.restore();
        continue;
      }
      ctx.globalAlpha=Math.max(0,1-progress);
      if(effect.fish) {
        const y=q.y-Math.sin(progress*Math.PI)*35;
        bez(`M${q.x-8} ${y} q6 -5 12 0 l4 -3 v6 l-4 -3 q-6 5 -12 0Z`,effect.fish,'#728678',.9);
      }
      for (const [dx,dy,r] of [[-15,0,4],[3,7,5],[15,1,3.5],[-3,-6,2.8]]) {
        const x=q.x+dx*(1+progress*.9),y=q.y-dy-progress*26;
        if(effect.kind==='splash') ellipse(x,y,r*.67,r*.42,'#d5eee3','#86a9a2',.75,-.4);
        else if(effect.kind==='wood') ellipse(x,y,r*.73,r*.27,'#d5a874','#936847',.68,dx*.16);
        else star(x,y,r,'#fff0ae','#a78c58');
      }
      ctx.restore();
    }
  }

  function plotPortrait(canvas, index, farm) {
    const bed=farm.terrain?fieldBed(FarmTerrain.cells[index]):Farm.beds[index];
    p=WorldScenes.maps.garden.project;
    const center=p(bed.x+bed.w/2,bed.y+bed.d/2,6);
    const zoom=2.7;
    ctx=canvas.getContext('2d');
    ctx.setTransform(zoom,0,0,zoom,canvas.width/2-center.x*zoom,canvas.height*.68-center.y*zoom);
    ctx.lineJoin='round';
    ctx.lineCap='round';
    gardenPiece(bed,farm,0);
  }
  function previewRoadObject(context,item,state) {
    ctx=context;
    p=WorldScenes.maps.road.project;
    outdoors.piece(item,state.outdoors,0,state.plantResources,state.lucky,state.production,state.lighting,state.worldFrame);
  }

  return {borderSite,previewRoadObject,refreshHouseDepth,makeBase,makeOutdoorBase,backdrop,frameBase,drawRoadTerrain,roadTerrainStats,refreshRoad,refreshGardenDepth,dynamic,carriedLaundry,carriedPlates,servingBowl,looseItem,carriedProduce,drawFish,fishIcon,plotPortrait,cropIcon,merchantCart};
})();
