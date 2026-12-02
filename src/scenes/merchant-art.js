'use strict';

const MerchantArt = (() => {
  const ink='#684831';
  const mealColors={
    'meal-soup':'#c57d57','meal-stew':'#bc925a','meal-grilled':'#d0a879',
    'meal-spicy':'#b96849','meal-salad':'#819963','meal-rice':'#ddd3aa','meal-market':'#a99d70',
  };
  function drawPath(ctx,data,fill,stroke=ink,width=1.1) {
    const shape=new Path2D(data);
    if(fill){ctx.fillStyle=fill;ctx.fill(shape);}
    if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.stroke(shape);}
  }
  function ellipse(ctx,x,y,rx,ry,fill,stroke) {
    ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2);
    ctx.fillStyle=fill;ctx.fill();
    if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=1.05;ctx.stroke();}
  }

  function person(ctx,point,{step=0,facing='front',activity='idle',clock=0,shadow=true}={}) {
    ctx.save();
    ctx.translate(point.x,point.y);
    ctx.lineJoin=ctx.lineCap='round';
    const skin='#d39969',shirt='#f5e3bd',apron='#9b633e',beard='#65432e';
    const side=facing==='left'||facing==='right';
    const back=facing==='back';
    const wave=activity==='wave'||activity==='greet';
    const pushing=activity==='push';
    const arm=wave?Math.sin(clock*.016)*2:pushing?step*1.15:Math.sin(clock*.003)*.6;
    if(shadow) ellipse(ctx,0,0,13,4,'#65492f39');
    if(facing==='left') ctx.scale(-1,1);
    ellipse(ctx,-5-step*2,-1,4.6,2.4,'#805f44',ink);
    ellipse(ctx,5+step*2,-1,4.6,2.4,'#805f44',ink);
    drawPath(ctx,'M-9-22Q0-24 10-21L11-4Q0 1-11-4Z','#677165');
    drawPath(ctx,'M-7-18l1 13m4-14 1 15m5-14 1 13m3-8 1 7',null,'#9ca28b',.65);
    drawPath(ctx,'M-6-37Q-13-36-14-27L-10-23L-8-25L-8-20Q1-17 10-21L10-26L14-27Q13-36 6-37Z',shirt);
    drawPath(ctx,'M-8-34L-5-35L-3-28L6-28L8-35L11-34L10-21Q0-17-9-21L-7-27Z',apron);
    drawPath(ctx,'M-4-24Q1-25 5-24L4-21L-3-21Z','#b47d51',null);
    const handX=pushing?18:wave?-19:activity==='trade'?15:13;
    const handY=(pushing?-29:wave?-43:activity==='trade'?-29:activity==='prepare'?-24:-25)+arm;
    drawPath(ctx,`M${wave?-11:10} -29 Q${handX} -29 ${handX} ${handY}`,null,shirt,5.1);
    ellipse(ctx,handX,handY,3,3.2,skin,ink);
    if(!wave&&!side) ellipse(ctx,-12,-24,2.7,2.7,skin,ink);
    ctx.translate(side?2:0,pushing?Math.abs(step)*.8:Math.sin(clock*.002)*.42);
    ellipse(ctx,-11.5,-46,3.4,4,skin,ink);
    if(!side) ellipse(ctx,11.5,-46,3.4,4,skin,ink);
    ellipse(ctx,0,-46,12.4,13,back?'#71503a':skin,ink);
    if(!back) {
      drawPath(ctx,'M-11-49Q-11-39-7-36Q1-30 8-35Q12-38 12-46Q8-40 6-42Q3-45 1-42Q-2-45-5-42Q-9-42-11-49Z',beard);
      const eye=side?5:4.8;
      ellipse(ctx,eye,-47,1.28,1.9,'#3b2a20');
      if(!side) ellipse(ctx,-5,-47,1.28,1.9,'#3b2a20');
      drawPath(ctx,'M3-51q3-2 5 .3M-8-51q3-1.7 5 0',null,beard,.88);
      ellipse(ctx,side?10:1,-44,3.05,2.15,'#e6aa78',ink);
      ellipse(ctx,-7,-43,2.2,1.15,'#d18066');
      drawPath(ctx,activity==='talk'?'M-2-39q3 2 6 0q-1 5-4 4Z':'M-2-38q3 2 6-1',
        activity==='talk'?'#d98270':null,'#e1a279',.9);
    }
    drawPath(ctx,'M-14-55Q-14-62-7-64Q3-66 10-61L14-55Q5-51-14-55Z','#555c40');
    drawPath(ctx,'M-14-55Q-2-57 9-56Q16-57 17-54Q13-51 8-52L-12-53Z','#454d37');
    drawPath(ctx,'M-12-58Q-4-62 8-59',null,'#929271',.9);
    ctx.restore();
  }

  function portrait(canvas) {
    const ctx=canvas.getContext('2d');
    ctx.save();ctx.scale(canvas.width/96,canvas.height/96);
    ellipse(ctx,48,48,46,46,'#eee2bd');
    ctx.translate(48,107);ctx.scale(1.45,1.45);
    person(ctx,{x:0,y:0});
    ctx.restore();
  }

  function product(canvas,id) {
    const seed=id.startsWith('seed-');
    const crop=seed?id.slice(5):id;
    if(!seed&&Object.hasOwn(Farm.catalog,crop)) { HouseArt.cropIcon(canvas,crop);return; }
    const ctx=canvas.getContext('2d');
    ctx.scale(canvas.width/40,canvas.height/40);
    ctx.lineCap=ctx.lineJoin='round';
    ellipse(ctx,20,31,13,3,'#67493a28');
    if(seed) {
      drawPath(ctx,'M10 7H30L32 31H8Z','#e7c48f');
      drawPath(ctx,'M10 10h20M12 28h16',null,'#9d744e');
      ellipse(ctx,20,19,6,6,Farm.catalog[crop].color);
      drawPath(ctx,'M20 17q-.5-6 4-6',null,'#62764b',1.3);
    } else if(Object.hasOwn(Fishing.fish,id)) {
      drawPath(ctx,'M6 20Q15 7 29 18l7-5v14l-7-5Q17 32 6 20Z',Fishing.fish[id].color);
      drawPath(ctx,'M16 15q3 5 0 10',null,'#6a7361');
      ellipse(ctx,11,19,1,1,ink);
    } else if(id.startsWith('meal-')) {
      ellipse(ctx,20,19,14,6,mealColors[id],ink);
      drawPath(ctx,'M7 19Q9 31 20 31Q31 31 33 19Q20 24 7 19Z','#e1bf9e');
      for(const [x,y] of [[15,18],[22,17],[25,20]]) ellipse(ctx,x,y,1.8,1.3,'#ce8c61');
      drawPath(ctx,'M17 14q-3-3 0-5M23 14q-3-3 0-5',null,'#a89162');
    } else if(id==='hammer') {
      drawPath(ctx,'M11 29L23 13L27 16L15 32Z','#b98457');
      drawPath(ctx,'M15 12L19 7L32 17L29 22Z','#aaa9a0');
    } else if(id==='nails') {
      drawPath(ctx,'M11 11l2-3 9 7-2 3-3-2-8 11-2-2 7-11Z','#a5a49a');
      drawPath(ctx,'M24 12l3-3 7 7-3 3-2-2-9 12-2-2 8-12Z','#bfbaaa');
    } else if(id==='wood'||id==='stone') {
      const shapes=id==='wood'?['M8 26l7-17 8 3-7 17Z','M17 28l9-17 7 3-8 17Z']:['M6 26l6-9 9 1 4 9-7 4Z','M19 17l6-8 9 4 1 9-8 5Z'];
      for(const shape of shapes) drawPath(ctx,shape,id==='wood'?'#b58558':'#aea69b');
    } else if(id.endsWith('soap')) {
      drawPath(ctx,'M6 22l10-10 17 4 1 9-12 6-16-4Z',id==='dish-soap'?'#a6c0ac':'#d8aa9d');
      drawPath(ctx,'M6 22l16 4 11-7',null,'#866c55');
      ellipse(ctx,25,10,2.3,2.3,'#eef3dd','#9ba78f');
    } else if(id==='rice'||id==='dog-food') {
      drawPath(ctx,'M12 8Q20 10 28 8L26 13Q32 21 31 29Q20 35 9 29Q8 21 14 13Z',id==='rice'?'#e9d6a1':'#c68964');
      drawPath(ctx,'M14 13Q20 15 26 13',null,'#8a6d4a');
      if(id==='rice') {
        for(const [x,y] of [[17,22],[22,20],[21,25]]) ellipse(ctx,x,y,1.3,2.2,'#fff5d4');
      } else {
        drawPath(ctx,'M16 20Q13 17 12 20Q11 22 15 23Q13 26 16 27Q18 27 19 25L23 25Q26 29 28 26Q29 24 26 23Q29 20 26 19Q24 19 23 21Z','#f7d9ad',null);
      }
    } else if(id==='oil'||id==='seasoning') {
      drawPath(ctx,'M15 8h10v6l4 4 2 11q-11 4-22 0l2-11 4-4Z',id==='oil'?'#e0af56':'#d6b98f');
      drawPath(ctx,'M15 8h10m-11 5h12',null,'#8a6d4a',2);
      drawPath(ctx,'M13 20h14v6H13Z','#f2dfad');
      drawPath(ctx,'M17 23h6',null,'#a27b4c');
    }
  }

  function stall(canvas,activity='trade') {
    const ctx=canvas.getContext('2d');
    const width=440,height=360;
    ctx.scale(canvas.width/width,canvas.height/height);
    ctx.lineJoin=ctx.lineCap='round';
    const wall=ctx.createLinearGradient(0,0,width,height);
    wall.addColorStop(0,'#f4dba0');wall.addColorStop(1,'#b77948');
    ctx.fillStyle=wall;ctx.fillRect(0,0,width,height);
    drawPath(ctx,'M125 201V94Q128 59 161 55H285Q318 62 319 97V201Z','#735743',ink,5);
    drawPath(ctx,'M153 200V97Q151 75 171 71H278Q299 74 298 97V201Z','#ccb68a',ink,2);
    drawPath(ctx,'M168 103H285V197H168Z','#a8bbb0',ink,3);
    drawPath(ctx,'M226 104V196M169 144H284',null,'#f2dfaf',5);
    for(const x of [15,327]) {
      drawPath(ctx,`M${x} 97h95v137h-95Z`,'#806449',ink,3);
      for(const y of [135,177,221]) drawPath(ctx,`M${x-2} ${y}h99v7h-99Z`,'#bc8b56',ink,2);
    }
    for(const [id,x,y] of [['rice',28,107],['oil',52,106],['seasoning',76,108],['seed-tomato',30,150],
      ['seed-carrot',54,146],['seed-chili',79,150],['dish-soap',29,191],['laundry-soap',54,190],['hammer',78,192],
      ['oil',337,107],['meal-market',364,109],['rice',390,108],['seed-potato',337,148],['seed-cucumber',365,147],
      ['seed-chili',390,149],['wood',338,193],['nails',367,192],['stone',390,191]]) {
      const icon=document.createElement('canvas');icon.width=icon.height=42;product(icon,id);
      ctx.drawImage(icon,x,y,30,30);
    }
    drawPath(ctx,'M0 14Q218 47 440 14V43Q215 76 0 43Z','#c17f54',ink,3);
    for(let x=0;x<440;x+=44) {
      const sag=31*Math.sin(x/440*Math.PI);
      drawPath(ctx,`M${x} ${17+sag}h44l-23 28Z`,x%88===0?'#ebcb89':'#a36048',ink,1.4);
    }
    ellipse(ctx,222,296,200,36,'#71493242');
    ctx.save();
    ctx.translate(224,274);ctx.scale(3.18,3.18);person(ctx,{x:0,y:0},{activity,clock:230,shadow:false});ctx.restore();
    drawPath(ctx,'M35 214L404 214L420 237L19 237Z','#d8a779',ink,3);
    drawPath(ctx,'M19 237H420V264H19Z','#9a623f',ink,3);
    drawPath(ctx,'M42 264H397V344H42Z','#ad7b54',ink,3);
    for(let x=54;x<398;x+=23) drawPath(ctx,`M${x} 268v73`,null,'#82573b',1.4);
    drawPath(ctx,'M40 254q58 5 119-1m117-6q61 6 131-2M83 317q25-10 61 0q-36 10-61 0M305 293q33 8 72 0',null,'#e8ae7b',1.7);
    for(const [x,color] of [[83,'#c66a4d'],[348,'#718754']]) {
      for(let i=0;i<5;i++) ellipse(ctx,x+i*10,218-i%2*7,8,8,color,ink);
      drawPath(ctx,`M${x-11} 221h63l-7 19h-49Z`,'#bd925a',ink,2);
      for(let i=0;i<6;i++) drawPath(ctx,`M${x-7+i*10} 224l4 12`,null,'#845c3e',1);
    }
    drawPath(ctx,'M181 277q42-8 82 0v28q-42 8-82 0Z','#e3c38b',ink,2);
    ctx.font='bold 16px Georgia';ctx.textAlign='center';ctx.fillStyle='#694b38';ctx.fillText('UNCLE BEN',222,297);
  }

  return {person,portrait,product,stall};
})();
