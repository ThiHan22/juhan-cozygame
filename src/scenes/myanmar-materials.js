'use strict';

const MyanmarMaterials=(()=>{
  const size=96;
  const tiles=new Map();
  const patterns=new WeakMap();
  const noise=n=>{const wave=Math.sin(n*17.318+4.78)*43758.54;return wave-Math.floor(wave);};

  function weave(ctx) {
    ctx.fillStyle='#9d632e';
    ctx.fillRect(0,0,size,size);
    // Interlocking bamboo strips, with the darker ends tucked below the next course.
    for(let row=-2;row<10;row++) for(let col=-3;col<11;col++) {
      const horizontal=(row+col)%2===0;
      const x=col*12, y=row*12;
      ctx.save();
      ctx.translate(x+6,y+6);
      ctx.rotate(horizontal?Math.PI/4:-Math.PI/4);
      const shade=ctx.createLinearGradient(0,-3,0,4);
      shade.addColorStop(0,'#ad753b');
      shade.addColorStop(.35,noise(row*37+col)>.48?'#e2b36b':'#cca05e');
      shade.addColorStop(.83,'#c59050');
      shade.addColorStop(1,'#805124');
      ctx.fillStyle=shade;
      ctx.fillRect(-9,-4,18,8);
      ctx.fillStyle='#fff0ac52';
      ctx.fillRect(-8,-2,16,.65);
      ctx.fillStyle='#653d244b';
      ctx.fillRect(-8,1,16,.55);
      ctx.restore();
    }
  }

  function teak(ctx) {
    ctx.fillStyle='#946037';
    ctx.fillRect(0,0,size,size);
    for(let y=0;y<size;y+=24) {
      const grain=ctx.createLinearGradient(0,y,0,y+24);
      grain.addColorStop(0,'#4d2f22');
      grain.addColorStop(.09,'#aa774d');
      grain.addColorStop(.45,'#9a633b');
      grain.addColorStop(.85,'#78482e');
      grain.addColorStop(1,'#65412c');
      ctx.fillStyle=grain;
      ctx.fillRect(0,y,size,24);
    }
    for(let i=0;i<114;i++) {
      const y=noise(i)*size,x=noise(i+441)*size;
      ctx.beginPath();
      ctx.moveTo(x,y);
      ctx.bezierCurveTo(x+15,y+1,x+21,y-1,x+29+noise(i+46)*29,y+.7);
      ctx.strokeStyle=i%3?'#3c261f42':'#ffe0a853';
      ctx.lineWidth=i%2?.45:.86;
      ctx.stroke();
    }
    for(const [x,y] of [[25,16],[68,65]]) {
      ctx.beginPath();
      ctx.ellipse(x,y,7,1.4,0,0,Math.PI*2);
      ctx.strokeStyle='#402a2059';
      ctx.stroke();
    }
  }

  function ground(ctx,material) {
    const colors=material==='concrete'?['#aba397','#504f4635','#efead16b','#756c6154']:
      material==='soil'?['#c99962','#754d343d','#fff0bd67','#af77503e']:
      ['#9aaa64','#4c652637','#e2de8b5c','#77884f4d'];
    ctx.fillStyle=colors[0];
    ctx.fillRect(0,0,size,size);
    for(let i=0;i<480;i++) {
      const x=noise(i*3)*size,y=noise(i*3+1)*size, radius=.3+noise(i*3+2)*2;
      ctx.fillStyle=colors[1+i%3];
      ctx.fillRect(x,y,radius*1.7,radius*.71);
    }
  }

  function textile(ctx,material) {
    const mat=material==='mat';
    ctx.fillStyle=mat?'#d3ab62':'#783e4d';
    ctx.fillRect(0,0,size,size);
    for(let i=0;i<size;i+=4) {
      ctx.fillStyle=mat?(i%8?'#94633285':'#f8da9b9c'):(i%16?'#ecb57855':'#f2d3a2ad');
      ctx.fillRect(0,i,size,mat?1.6:i%16?.5:1);
      ctx.fillStyle=mat?'#8d653239':(i%16?'#dda77b55':'#abbed3a6');
      ctx.fillRect(i,0,mat?.7:i%16?.5:1.3,size);
    }
  }

  function pattern(ctx,material) {
    if(!tiles.has(material)) {
      const canvas=document.createElement('canvas');
      canvas.width=canvas.height=size;
      const tile=canvas.getContext('2d');
      if(material==='bamboo') weave(tile);
      else if(material==='teak') teak(tile);
      else if(material==='mat'||material==='longyi') textile(tile,material);
      else ground(tile,material);
      tiles.set(material,canvas);
    }
    if(!patterns.has(ctx)) patterns.set(ctx,new Map());
    const cache=patterns.get(ctx);
    if(!cache.has(material)) cache.set(material,ctx.createPattern(tiles.get(material),'repeat'));
    return cache.get(material);
  }

  function face(ctx,points,material,columns,rows,opacity=1) {
    const [origin,right,,bottom]=points;
    const w=columns*size,h=rows*size;
    ctx.save();
    ctx.globalAlpha*=opacity;
    ctx.transform((right.x-origin.x)/w,(right.y-origin.y)/w,
      (bottom.x-origin.x)/h,(bottom.y-origin.y)/h,origin.x,origin.y);
    ctx.fillStyle=pattern(ctx,material);
    ctx.fillRect(0,0,w,h);
    ctx.restore();
  }

  return {face,pattern,noise};
})();
