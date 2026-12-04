'use strict';

const PondHUD = (() => {
  function build({icon,onChoice,onDismiss,onReel,onStop}) {
    const actions=document.getElementById('pond-actions');
    const water=document.getElementById('pond-water');
    const fish=document.getElementById('pond-fish');
    const guide=document.getElementById('pond-guide');
    const status=document.getElementById('fishing-status');
    const phase=document.getElementById('fishing-phase');
    const seconds=document.getElementById('fishing-seconds');
    const progress=document.getElementById('fishing-progress');
    const reel=document.getElementById('reel-fish');
    const reelActions=reel.closest('.reel-actions');
    const result=document.getElementById('catch-result');
    let shown=null;
    document.getElementById('stop-fishing').addEventListener('click',onStop);
    water.innerHTML=icon('water')+'Refill Can';
    fish.innerHTML=icon('rod')+'Go Fishing';
    water.addEventListener('click',()=>onChoice('water'));
    fish.addEventListener('click',()=>{if(!fish.disabled) onChoice('fish');});
    document.getElementById('close-pond').addEventListener('click',onDismiss);
    reel.addEventListener('click',onReel);

    function show(reason,resuming=false,waterReason='') {
      fish.innerHTML=icon('rod')+(resuming?'Resume Fishing':'Go Fishing');
      fish.disabled=!!reason;
      water.disabled=!!waterReason;
      guide.textContent=[waterReason,reason].filter(Boolean).join(' ');
      guide.hidden=!guide.textContent;
      actions.hidden=false;
      (!reason?fish:!waterReason?water:document.getElementById('close-pond')).focus({preventScroll:true});
    }

    function renderCast(cast,casting) {
      status.hidden=!cast;
      if(!cast) return;
      const biting=cast.phase==='bite';
      status.classList.toggle('is-reeling',biting);
      const label=biting?'Fish biting!':casting?'Casting…':'Watching the bobber…';
      if(phase.textContent!==label) phase.textContent=label;
      const text=biting?`${cast.progress} / ${Fishing.effort(cast)} reels`:`${Math.ceil(cast.remaining)} s`;
      if(seconds.textContent!==text) seconds.textContent=text;
      progress.value=biting?cast.progress/Fishing.effort(cast):1-cast.remaining/cast.wait;
      progress.setAttribute('aria-label',biting?'Catch progress':'Time until bite');
      reelActions.hidden=!biting;
    }

    function renderCatch(item) {
      if(item===shown) return;
      shown=item;
      result.hidden=!item;
      if(!item) return;
      HouseArt.fishIcon(result.querySelector('canvas'),item.species);
      result.querySelector('p').textContent=`${Fishing.describe(item)} · ${item.size} · Estimated ${item.value} kyat`;
    }

    return {show,renderCast,renderCatch,focusReel:()=>{if(!status.hidden&&!reelActions.hidden) reel.focus({preventScroll:true});},
      isOpen:()=>!actions.hidden,close:()=>{actions.hidden=true;}};
  }
  return {build};
})();
