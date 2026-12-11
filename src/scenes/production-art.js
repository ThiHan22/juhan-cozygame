'use strict';

const ProductionArt = (() => {
  const images=Object.fromEntries(['rice','poultry','oil','kitchen'].map(name=>{
    const image=new Image();
    image.src=`assets/production/${name}.png?v=production1`;
    return [name,image];
  }));
  const aliases={chicken:'whiteHen',common:'fish',large:'fish',golden:'fish',fishCurry:'friedFish',chickpeaCurry:'potatoCurry'};
  const sprite=id=>{
    const key=id.replace(/^meal-/,'');
    return ProductionSprites[aliases[key]??key];
  };
  const teaArt={'milk-tea':'milk_tea','tea-snack':'steamed_beans'};
  const machines={riceMill:'rice_mill',oilPress:'bean_oil_machine',riceGrinder:'rice_flour_grinder',noodlePress:'noodle_press'};
  const machineArt=(id,phase='idle')=>machines[id]?`farming/machines/${machines[id]}_${phase}.png`:id;
  const packItems=new Set(['paddy','rice','broken-rice','rice-flour','rice-noodles','chickpea-flour','peanut-oil','sesame-oil','peanut-cake',
    'tomato','chili','onion','mung-bean','cabbage','chickpea','peanut','sesame','water']);
  function packArt(id) {
    const path=Object.hasOwn(teaArt,id)?`farming/food/${teaArt[id]}.png`:
      packItems.has(id)?`farming/items/${id.replaceAll('-','_')}.png`:machineArt(id);
    return VisualPacks.get(path);
  }
  const has=id=>!!packArt(id)||!!sprite(id);

  function draw(ctx,id,x,y,width,height=width,flip=false) {
    const art=packArt(id);
    if(art) {
      const scale=Math.min(width/art.size[0],height/art.size[1]);
      if(VisualPacks.draw(ctx,art,x,y,{scale,flip})) return true;
    }
    const frame=sprite(id);
    if(!frame) return false;
    const [sheet,sx,sy,w,h]=frame;
    const image=images[sheet];
    if(!image.naturalWidth) return false;
    const scale=Math.min(width/w,height/h);
    const dw=w*scale,dh=h*scale;
    ctx.save();
    ctx.translate(x,y);
    if(flip) ctx.scale(-1,1);
    ctx.drawImage(image,sx,sy,w,h,-dw/2,-dh,dw,dh);
    ctx.restore();
    return true;
  }

  function drawHen(ctx,id,x,y,flip) {
    const [, , ,width,height]=sprite(id);
    return draw(ctx,id,x,y,width*.19,height*.19,flip);
  }

  function picture(id,css='recipe-illustration') {
    const art=packArt(id);
    if(art) {
      const image=document.createElement('img');
      image.className=css;
      image.src=art.path;
      image.alt='';
      image.draggable=false;
      image.width=72;
      image.height=72;
      image.style.objectFit='contain';
      return image;
    }
    const canvas=document.createElement('canvas');
    canvas.className=css;
    canvas.width=168;
    canvas.height=112;
    canvas.setAttribute('aria-hidden','true');
    const frame=sprite(id);
    if(!frame) {
      if(id==='water'||id==='onion') {
        const ctx=canvas.getContext('2d');
        ctx.fillStyle='#789f9a';
        ctx.strokeStyle='#69766a';
        ctx.lineWidth=3;
        if(id==='water') {
          ctx.beginPath();
          ctx.moveTo(84,15);
          ctx.bezierCurveTo(69,40,54,57,54,72);
          ctx.ellipse(84,72,30,25,0,Math.PI,0,true);
          ctx.bezierCurveTo(114,57,99,40,84,15);
          ctx.fill();ctx.stroke();
        } else {
          ctx.beginPath();
          ctx.moveTo(82,19);
          ctx.bezierCurveTo(100,39,119,48,119,68);
          ctx.bezierCurveTo(119,96,49,96,49,68);
          ctx.bezierCurveTo(49,48,69,39,82,19);
          ctx.fillStyle='#bd856c';
          ctx.fill();ctx.stroke();
        }
        return canvas;
      }
      MerchantArt.product(canvas,id);
      return canvas;
    }
    const repaint=()=>draw(canvas.getContext('2d'),id,84,107,154,102);
    const image=images[frame[0]];
    if(image.naturalWidth) repaint();
    else image.addEventListener('load',repaint,{once:true});
    return canvas;
  }

  return {has,draw,drawHen,picture,machineArt};
})();
