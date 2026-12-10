'use strict';

const ProgressUI = (() => {
  const clamp=fraction=>Math.max(0,Math.min(1,fraction));
  const palette={crop:'#709346',water:'#4c88a6',work:'#c08435',complete:'#568048',low:'#ae662c'};

  function ring(icon) {
    const element=document.createElement('span');
    element.className='activity-ring';
    element.setAttribute('aria-hidden','true');
    element.innerHTML='<span class="ring-dial"><svg class="ring-track" viewBox="0 0 36 36"><circle cx="18" cy="18" r="15"/><circle class="ring-fill" cx="18" cy="18" r="15" pathLength="1" stroke-dasharray="1"/></svg><span class="ring-icon"></span></span><span class="ring-text"></span>';
    const fill=element.querySelector('.ring-fill');
    const symbol=element.querySelector('.ring-icon');
    const detail=element.querySelector('.ring-text');
    let art=null;
    let remaining=null;
    let lastTone=null;
    let label=null;
    function render({fraction,tone,picture,text=''}) {
      if(tone!==lastTone) {
        lastTone=tone;
        element.style.setProperty('--progress-accent',palette[tone]);
      }
      if(picture!==art) {
        art=picture;
        symbol.innerHTML=icon(picture);
      }
      const offset=1-clamp(fraction);
      if(offset!==remaining) {
        remaining=offset;
        fill.style.strokeDashoffset=offset;
      }
      if(text!==label) {
        label=text;
        detail.textContent=text;
        detail.hidden=!text;
      }
    }
    return {element,render};
  }

  function cropBar(ctx,x,y,fraction,remaining) {
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(x-13,y-3,26,6,3);
    ctx.fillStyle='#f5e8c9';
    ctx.fill();
    ctx.strokeStyle='#536244';
    ctx.lineWidth=.8;
    ctx.stroke();
    const width=24*clamp(fraction);
    if(width>0) {
      ctx.beginPath();
      ctx.roundRect(x-12,y-2,width,4,Math.min(2,width/2));
      ctx.fillStyle=palette.crop;
      ctx.fill();
    }
    if(Number.isFinite(remaining)) {
      ctx.textAlign='center';
      ctx.font='bold 8px system-ui';
      ctx.strokeStyle='#f5e8c9';
      ctx.lineWidth=2.5;
      ctx.strokeText(`${remaining}s`,x,y-5);
      ctx.fillStyle='#3e4b31';
      ctx.fillText(`${remaining}s`,x,y-5);
    }
    ctx.restore();
  }

  return {ring,cropBar};
})();
