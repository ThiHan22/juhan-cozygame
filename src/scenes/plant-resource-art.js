'use strict';

const PlantResourceArt = (() => {
  const sprites=new Map();
  const anchors={
    mango:[[-.18,-.55,17],[.015,-.47,18],[.19,-.56,17]],
    banana:[[.10,-.44,17],[.15,-.41,18],[.19,-.45,16]],
    palm:[[.105,-.64,14],[.166,-.62,14]],
    padauk:[[-.22,-.57,20],[.035,-.67,22],[.20,-.51,20]],
    bamboo:[[-.10,-.084,16],[.13,-.10,15],[.04,-.21,18]],
    hibiscus:[[-.16,-.48,18],[.16,-.35,20]],
  };

  function paint(ctx,path,color,edge) {
    const shape=new Path2D(path);
    ctx.fillStyle=color;
    ctx.fill(shape);
    if(edge) {
      ctx.strokeStyle=edge;
      ctx.lineWidth=.75;
      ctx.stroke(shape);
    }
  }

  function disc(ctx,x,y,rx,ry,color,angle=0) {
    ctx.beginPath();
    ctx.ellipse(x,y,rx,ry,angle,0,Math.PI*2);
    ctx.fillStyle=color;
    ctx.fill();
  }

  function light(ctx,top,bottom) {
    const gradient=ctx.createLinearGradient(-7,-9,7,9);
    gradient.addColorStop(0,top);
    gradient.addColorStop(1,bottom);
    return gradient;
  }

  const fruit={
    mango(ctx) {
      paint(ctx,'M0 -6 Q-1 -9 3 -10 L7 -10 Q6 -7 0 -6','#708443','#53643d');
      paint(ctx,'M-1 -7 C7 -10 10 -1 6 6 C3 11 -5 9 -7 4 C-10 -1 -6 -5 -1 -7Z',light(ctx,'#f3cf68','#bd713b'),'#916438');
      disc(ctx,-3,-2,1.15,2.55,'#ffe190',.40);
    },
    banana(ctx) {
      paint(ctx,'M5 -7 Q9 -9 9 -5 L7 -3 C7 4 2 10 -6 7 Q-9 6 -8 3 C-1 5 3 0 4 -5Z',light(ctx,'#f4db79','#c39c4e'),'#99753b');
      paint(ctx,'M-7 4 Q1 5 5 -4 Q4 2 2 4 Q-2 7 -7 4Z','#fff0ab');
      disc(ctx,-7.4,5.0,1.35,1.45,'#84633b');
    },
    coconut(ctx) {
      paint(ctx,'M-2 -8 Q3 -10 6 -5 Q10 -1 7 4 Q5 9 0 9 Q-5 9 -8 5 Q-10 1 -7 -4Z',light(ctx,'#c0bd74','#787444'),'#65643a');
      paint(ctx,'M-2 -6 Q-6 0 -4 6 Q-7 -1 -2 -6Z','#e0cf86');
      disc(ctx,2,-6,2.0,1.1,'#79734b');
    },
    'padauk-flower'(ctx) {
      disc(ctx,0,0,7,7,'#b88c3a');
      for(let i=0;i<5;i++) {
        const a=i*Math.PI*.4-Math.PI*.5;
        disc(ctx,Math.cos(a)*4.4,Math.sin(a)*4.4,4.2,3.3,i%2?'#edb947':'#f5cc60',a);
        disc(ctx,Math.cos(a)*5.8-.4,Math.sin(a)*5.8-.5,1.5,1.3,'#ffe08a',a);
      }
      disc(ctx,0,0,2.25,2.1,'#c18537');
    },
    'hibiscus-flower'(ctx) {
      disc(ctx,0,0,7,7,'#a84d40');
      for(let i=0;i<5;i++) {
        const a=i*Math.PI*.4-.4;
        disc(ctx,Math.cos(a)*4.8,Math.sin(a)*4.8,4.5,3.9,light(ctx,'#f09c78','#cb5a50'),a);
        disc(ctx,Math.cos(a)*6.9-.5,Math.sin(a)*6.9-.5,1.55,1.2,'#e88469',a);
      }
      disc(ctx,0,0,2.75,2.2,'#973f35');
      paint(ctx,'M-1 1 Q1 -4 4 -5 L5 -4 L1 2Z','#e6ad57');
      disc(ctx,4,-4.5,1.8,1.4,'#ffce72');
    },
    'bamboo-shoot'(ctx) {
      paint(ctx,'M-6 7 Q-6 .5 -1 -4 L3 -9 Q3 -3 7 5 Q7 9 0 9 Q-6 9 -6 7Z',light(ctx,'#c6c27c','#84804a'),'#6b6b41');
      paint(ctx,'M-5 4 Q-3 4 3 -2 L3 1 Q0 6 -4 7Z','#d2bc72');
      paint(ctx,'M-3 0 L2 -5 L2 -2 L-3 3Z','#a4a860');
      paint(ctx,'M1 8 Q4 4 5 2 L7 6 Q6 8 1 8Z','#a79859');
    },
    'bamboo-material'(ctx) {
      paint(ctx,'M-8 4 L4 -6 Q8 -8 9 -4 L-3 8Z',light(ctx,'#c0ba74','#7b864a'),'#626c41');
      disc(ctx,-5.5,6,3.3,2.3,'#dbc78b',.53);
      disc(ctx,-5.5,6,1.7,1.2,'#8a8c56',.53);
      paint(ctx,'M-4 1 L1 4 L2 3 L-3 0Z','#9a965d');
      paint(ctx,'M1 -3 L6 -.5 L7 -1.5 L2 -4Z','#a69f65');
    },
  };

  function draw(ctx,id,x,y,size,angle=0) {
    if(!sprites.has(id)) {
      const sprite=document.createElement('canvas');
      sprite.width=sprite.height=64;
      const art=sprite.getContext('2d');
      art.setTransform(2.85,0,0,2.85,32,32);
      art.lineJoin='round';
      fruit[id](art);
      sprites.set(id,sprite);
    }
    ctx.save();
    ctx.translate(x,y);
    ctx.rotate(angle);
    ctx.drawImage(sprites.get(id),-size/2,-size/2,size,size);
    ctx.restore();
  }

  const displayItems=Object.fromEntries(Object.entries(PlantResources.species).map(([id,plant])=>[
    id,Object.entries(plant.contents).flatMap(([resource,count])=>Array(count).fill(resource)),
  ]));

  function attached(ctx,kind,size) {
    for(const [index,[x,y,width]] of anchors[kind].entries()) {
      draw(ctx,displayItems[kind][index],x*size,y*size,width*size/125);
    }
  }

  function fallen(ctx,point,kind) {
    const positions=[[-10,-1,-.31],[10,-2,.47],[1,4,1]];
    for(const [index,id] of displayItems[kind].entries()) {
      const [x,y,angle]=positions[index];
      disc(ctx,point.x+x+1,point.y+y+4,5.4,2.1,'#45473150');
      const rotation=id.endsWith('flower')?angle:angle*.79;
      draw(ctx,id,point.x+x,point.y+y-1,18,rotation);
    }
  }

  function expired(ctx,point) {
    for(const [x,y,angle] of [[-8,1,-.45],[7,4,.35]]) {
      disc(ctx,point.x+x,point.y+y,3.8,1.8,'#a5995e',angle);
      disc(ctx,point.x+x+.4,point.y+y-.15,2.9,.38,'#c5ae73',angle);
    }
  }

  const icon=(canvas,id)=>draw(canvas.getContext('2d'),id,canvas.width/2,canvas.height/2,35);
  return {draw,attached,fallen,expired,icon};
})();
