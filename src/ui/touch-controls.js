'use strict';

const TouchControls = (() => {
  // Screen-aligned directions projected onto the two isometric floor axes.
  const directions={up:[-1,-1],left:[-1,1],right:[1,-1],down:[1,1]};

  function attach(root,{icon,canMove,onMove,onInteract,onZoom,onReset}) {
    const buttons=[...root.querySelectorAll('[data-move]')];
    const interact=root.querySelector('#touch-interact');
    interact.innerHTML=icon('hands')+'<span>Interact</span>';
    const label=interact.querySelector('span');
    let held=null;
    let tap=null;

    function release(event) {
      if(!held || (event&&held.id!==event.pointerId)) return;
      const {id,button}=held;
      held=null;
      button.classList.remove('is-held');
      if(button.hasPointerCapture(id)) button.releasePointerCapture(id);
    }

    for(const button of buttons) {
      button.innerHTML=icon('arrow');
      button.addEventListener('pointerdown',event=>{
        if(event.button!==0||held||!canMove()) return;
        event.preventDefault();
        button.setPointerCapture(event.pointerId);
        button.classList.add('is-held');
        held={id:event.pointerId,button};
        tap=button.dataset.move;
        onMove();
      });
      button.addEventListener('pointerup',release);
      for(const event of ['pointercancel','lostpointercapture']) {
        button.addEventListener(event,pointer=>{
          if(held?.id===pointer.pointerId) clear();
        });
      }
      button.addEventListener('click',event=>{
        if(event.detail!==0||!canMove()) return;
        tap=button.dataset.move;
        onMove();
      });
    }

    interact.addEventListener('click',onInteract);
    for(const [id,symbol,action] of [['zoom-in','plus',()=>onZoom(1.25)],
      ['zoom-out','minus',()=>onZoom(.8)],['zoom-reset','overview',onReset]]) {
      const button=root.querySelector('#'+id);
      button.innerHTML=icon(symbol);
      button.addEventListener('click',action);
    }

    function takeDirection() {
      const vector=directions[held?.button.dataset.move??tap];
      tap=null;
      return vector;
    }

    function clear() {
      release();
      tap=null;
    }

    function updateAction(text,ready) {
      if(label.textContent!==text) label.textContent=text;
      interact.classList.toggle('is-ready',ready);
    }

    return {takeDirection,clear,updateAction};
  }
  return {attach};
})();
