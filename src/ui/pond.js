'use strict';

const PondHUD = (() => {
  function build({icon,onChoice,onDismiss,onReel}) {
    const actions=document.getElementById('pond-actions');
    const water=document.getElementById('pond-water');
    const fish=document.getElementById('pond-fish');
    const guide=document.getElementById('pond-guide');
    const status=document.getElementById('fishing-status');
    const phase=document.getElementById('fishing-phase');
    const seconds=document.getElementById('fishing-seconds');
    const progress=document.getElementById('fishing-progress');
    const reel=document.getElementById('reel-fish');
    water.innerHTML=icon('water')+'Collect Water';
    fish.innerHTML=icon('rod')+'Go Fishing';
    water.addEventListener('click',()=>onChoice('water'));
    fish.addEventListener('click',()=>{if(!fish.disabled) onChoice('fish');});
    document.getElementById('close-pond').addEventListener('click',onDismiss);
    reel.addEventListener('click',onReel);

    function show(reason,resuming=false) {
      fish.innerHTML=icon('rod')+(resuming?'Resume Fishing':'Go Fishing');
      fish.disabled=!!reason;
      guide.textContent=reason;
      guide.hidden=!reason;
      actions.hidden=false;
      (reason?water:fish).focus({preventScroll:true});
    }

    function renderCast(cast,casting) {
      status.hidden=!cast;
      if(!cast) return;
      const biting=cast.phase==='bite';
      const label=biting?'Fish biting!':casting?'Casting…':'Watching the bobber…';
      if(phase.textContent!==label) phase.textContent=label;
      const time=biting?'':Math.ceil(cast.remaining)+' s';
      if(seconds.textContent!==time) seconds.textContent=time;
      progress.hidden=biting;
      if(!biting) progress.value=1-cast.remaining/cast.wait;
      reel.hidden=!biting;
    }

    return {show,renderCast,isOpen:()=>!actions.hidden,close:()=>{actions.hidden=true;}};
  }
  return {build};
})();
