'use strict';

const DishScene = (() => {
  const get=id=>document.getElementById(id);
  const dishes=[
    {id:'soup-plate',name:'Soup plate',shape:'plate',tint:'#e8c79d'},
    {id:'rice-bowl',name:'Rice bowl',shape:'bowl',tint:'#aebea2'},
    {id:'tea-plate',name:'Tea plate',shape:'plate',tint:'#d7ad98'},
    {id:'dinner-plate',name:'Dinner plate',shape:'plate',tint:'#c7b999'},
    {id:'broth-bowl',name:'Broth bowl',shape:'bowl',tint:'#a4bdb6'},
    {id:'tea-cup',name:'Tea cup',shape:'cup',tint:'#d6ae91'},
  ];
  const stages=['dirty','soaped','scrubbed','rinsed','clean'];
  const captions=['Needs soap','Soaped','Ready to rinse','Rinsed','On the rack'];
  const instructions={
    dirty:'Apply soap to loosen the food marks.',
    soaped:'Drag the sponge over each food mark. The bubbles follow your strokes.',
    scrubbed:'Turn on the tap to rinse away the suds.',
    rinsed:'Set the rinsed dish on the drying rack.',
  };
  const original=[{x:.32,y:.50},{x:.65,y:.36},{x:.63,y:.66},{x:.37,y:.265}];
  const marksFor=index=>index===0?original:original.map(({x,y},i)=>({
    x:Math.min(.74,Math.max(.23,x+Math.sin(index*2+i*1.25)*.12)),
    y:Math.min(.72,Math.max(.25,y+Math.cos(index*2+i*1.65)*.10)),
  }));
  const isMealDish=id=>typeof id==='string'&&/^meal-[1-9]\d{0,5}-(breakfast|lunch|dinner)-(plate|cup)-[12]$/.test(id);
  const definition=id=>dishes.find(item=>item.id===id)||(isMealDish(id)?{id,name:id.includes('-cup-')?'Meal cup':'Meal bowl',
    shape:id.includes('-cup-')?'cup':'bowl',tint:id.includes('-cup-')?'#d6ae91':'#aebea2'}:null);
  const empty=()=>dishes.map(()=> 'dirty');
  const emptyProgress=()=>dishes.map(()=>[0,0,0,0]);
  const readProgress=(raw,states)=>states.map((_,dish)=>original.map((_,mark)=>{
    if(stages.indexOf(states[dish])>=2) return 1;
    const value=raw?.[dish]?.[mark];
    return states[dish]==='soaped'&&Number.isFinite(value)?Math.min(1,Math.max(0,value)):0;
  }));
  const average=values=>values.reduce((sum,value)=>sum+value,0)/values.length;

  function scrubStroke(values,from,to,surface=original) {
    const dx=to.x-from.x;
    const dy=to.y-from.y;
    const distance=Math.hypot(dx,dy*.72);
    if(distance===0) return false;
    const steps=Math.ceil(distance/.037);
    let changed=false;
    for(let index=0;index<steps;index++) {
      const t=(index+.5)/steps;
      const x=from.x+dx*t;
      const y=from.y+dy*t;
      if(Math.hypot((x-.5)*2,(y-.5)*2)>1) continue;
      surface.forEach((mark,i)=>{
        const away=Math.hypot(mark.x-x,(mark.y-y)*.75);
        if(away>=.232 || values[i]>=1) return;
        const pressure=Math.max(.27,1-away/.27);
        values[i]=Math.min(1,values[i]+distance/steps*pressure*7.7);
        changed=true;
      });
    }
    return changed;
  }

  function build({changed,finish,close,chime,canWash,charge,setPause,selection,soundCue}) {
    const dialog=get('dish-scene');
    const basin=get('sink-rim');
    const plate=get('wash-plate');
    const sponge=get('drag-sponge');
    const faucet=get('rinse');
    const rack=get('drying-rack');
    const soap=get('dish-soap');
    const instruction=get('dish-instruction');
    const pauseButton=get('dish-pause');
    const continueButton=get('dish-continue');
    const pauseNotice=get('dish-paused');
    const scrubProgress=get('scrub-progress');
    const scrubPercent=get('scrub-percent');
    const stains=[...plate.querySelectorAll('.stain')];
    const soapSteps=[...get('wash-steps').children];
    const trail=get('scrub-trail');
    const reduced=matchMedia('(prefers-reduced-motion: reduce)');
    const particles=Array.from({length:8},()=>{
      const bubble=document.createElement('i');
      trail.append(bubble);
      return bubble;
    });
    let particleIndex=0,lastBubble=-Infinity;
    let states=[], scrub=[], load=[], marks=[], stack=[], selected=-1, running=false, pointer=null, last=null, rinseTime=0, paused=false;

    function buildStack() {
      get('dirty-stack').replaceChildren();
      stack=load.map(({id,name,shape,tint},index)=>{
      const button=document.createElement('button');
      button.type='button';
      button.className='dish-choice';
      button.dataset.shape=shape;
      button.dataset.dishId=id;
      button.style.setProperty('--dish-tint',tint);
      button.innerHTML=`<span class="dish-token" aria-hidden="true"></span><span><strong>${name}</strong><small></small></span>`;
      button.addEventListener('click',()=>{
        if(!button.disabled&&pointer===null) { select(index); changed(); }
      });
      get('dirty-stack').append(button);
      return { button,caption:button.querySelector('small') };
      });
    }

    function select(index) {
      selected=index;
      selection(load[index]?.id??null);
      sponge.style.left='';
      sponge.style.top='';
      marks[index]?.forEach(({x,y},i)=>{
        stains[i].style.left=`${x*100}%`;
        stains[i].style.top=`${y*100}%`;
      });
      render();
    }
    function renderScrub() {
      const values=scrub[selected];
      const value=values?average(values):0;
      const percent=Math.floor(value*100);
      scrubProgress.value=percent;
      scrubPercent.textContent=`${percent}%`;
      stains.forEach((stain,i)=>stain.style.setProperty('--mark-opacity',String(1-(values?.[i]??0))));
      plate.style.setProperty('--lather',String(.54+value*.46));
    }
    function render() {
      const state=states[selected]??'none';
      const step=stages.indexOf(state);
      const clean=states.filter(value=>value==='clean').length;
      get('dish-total').value=clean;
      get('dish-count').textContent=`${clean} / ${load.length} clean`;
      get('rack-plates').innerHTML=load.slice(0,24).map(({shape,tint},i)=>states[i]==='clean'?
        `<i data-shape="${shape}" style="--dish-tint:${tint}"></i>`:'').join('');
      const full=clean===load.length;
      get('dish-total').max=load.length;
      continueButton.hidden=!full;
      pauseNotice.hidden=!paused;
      pauseButton.textContent=paused?'Resume':'Pause';
      pauseButton.setAttribute('aria-pressed',String(paused));
      const affordable=canWash();
      stack.forEach(({button,caption},index)=>{
        const phase=stages.indexOf(states[index]);
        button.disabled=states[index]==='clean'||running||paused;
        button.dataset.state=states[index];
        button.setAttribute('aria-pressed',String(index===selected));
        caption.textContent=states[index]==='soaped'&&average(scrub[index])>0?'Partly scrubbed':captions[phase];
      });
      soapSteps.forEach((item,index)=>{
        item.classList.toggle('step-complete',index<step||clean===load.length);
        if(index===step) item.setAttribute('aria-current','step');
        else item.removeAttribute('aria-current');
      });
      basin.dataset.state=state;
      basin.dataset.dish=load[selected]?.id??'none';
      basin.dataset.shape=load[selected]?.shape??'plate';
      plate.style.setProperty('--dish-tint',load[selected]?.tint??'#e8c79d');
      basin.classList.toggle('rinsing',running);
      dialog.classList.toggle('rack-complete',full);
      dialog.classList.toggle('sink-pausing',paused);
      soap.disabled=state!=='dirty'||running||paused||!affordable;
      sponge.disabled=state!=='soaped'||running||paused||!affordable;
      faucet.disabled=state!=='scrubbed'||running||paused||!affordable;
      rack.disabled=state!=='rinsed'||running||paused||!affordable;
      instruction.textContent=full?'All dishes are clean!':paused?'Washing and recovery are paused.':
        !affordable?`You need ${CharacterEnergy.costs.house.dishes} energy for another dish. Your progress is saved.`:
        running?'The tap is rinsing away the suds…':instructions[state]??'Choose a dish from the stack.';
      renderScrub();
    }
    function write(state) {
      states[selected]=state;
      changed();
      render();
    }
    function checkScrub(byKeyboard=false) {
      if(scrub[selected].every(value=>value>=1)) {
        release();
        write('scrubbed');
        if(byKeyboard) faucet.focus({preventScroll:true});
      } else renderScrub();
    }
    soap.addEventListener('click',()=>{
      if(soap.disabled||states[selected]!=='dirty') return;
      write('soaped');
      soundCue('soap');
      sponge.focus({preventScroll:true});
    });
    faucet.addEventListener('click',()=>{
      if(faucet.disabled||running||states[selected]!=='scrubbed') return;
      running=true;
      rinseTime=.68;
      soundCue('water');
      render();
    });
    function tick(seconds) {
      if(!running||paused) return;
      rinseTime-=seconds;
      if(rinseTime>0) return;
      running=false;
      write('rinsed');
      rack.focus({preventScroll:true});
    }
    rack.addEventListener('click',()=>{
      if(rack.disabled||states[selected]!=='rinsed'||!canWash()) return;
      states[selected]='clean';
      charge();
      soundCue('rack');
      const next=states.findIndex(value=>value!=='clean');
      select(next);
      if(next<0) {
        finish();
        continueButton.focus({preventScroll:true});
      } else {
        chime();
        changed();
        (soap.disabled?stack[next].button:soap).focus({preventScroll:true});
      }
    });
    function togglePause() {
      if(!dialog.open) return;
      release();
      paused=!paused;
      setPause(paused);
      render();
    }
    pauseButton.addEventListener('click',togglePause);
    continueButton.addEventListener('click',()=>dialog.close());
    dialog.addEventListener('cancel',event=>{
      if(!paused) return;
      event.preventDefault();
      togglePause();
    });

    function release(event) {
      if(pointer===null || (event&&event.pointerId!==pointer)) return;
      const captured=pointer;
      pointer=null;
      last=null;
      basin.classList.remove('scrubbing','on-dish');
      if(basin.hasPointerCapture(captured)) basin.releasePointerCapture(captured);
      soundCue('scrub');
      changed();
    }
    basin.addEventListener('pointerdown',event=>{
      if(paused||!canWash()||pointer!==null||states[selected]!=='soaped'||running||event.button!==0) return;
      if(event.target!==sponge && !plate.contains(event.target) && event.target!==basin) return;
      pointer=event.pointerId;
      basin.setPointerCapture(pointer);
      last={x:event.clientX,y:event.clientY};
      basin.classList.add('scrubbing');
      event.preventDefault();
    });
    basin.addEventListener('pointermove',event=>{
      if(event.pointerId!==pointer) return;
      const bounds=plate.getBoundingClientRect();
      if(!bounds.width||!bounds.height) return;
      const point=sample=>({x:(sample.clientX-bounds.left)/bounds.width,y:(sample.clientY-bounds.top)/bounds.height});
      let from=point({clientX:last.x,clientY:last.y});
      const samples=event.getCoalescedEvents?.();
      let moved=false;
      for(const sample of samples?.length?samples:[event]) {
        const to=point(sample);
        moved=scrubStroke(scrub[selected],from,to,marks[selected])||moved;
        from=to;
      }
      last={x:event.clientX,y:event.clientY};
      const to=point(event);
      const rim=basin.getBoundingClientRect();
      sponge.style.left=`${Math.min(92,Math.max(8,(event.clientX-rim.left)/rim.width*100))}%`;
      sponge.style.top=`${Math.min(92,Math.max(8,(event.clientY-rim.top)/rim.height*100))}%`;
      const onDish=Math.hypot((to.x-.5)*2,(to.y-.5)*2)<1;
      basin.classList.toggle('on-dish',onDish);
      if(moved) {
        if(onDish && !reduced.matches && event.timeStamp-lastBubble>65) {
          lastBubble=event.timeStamp;
          const bubble=particles[particleIndex++%particles.length];
          bubble.style.left=`${to.x*100}%`;
          bubble.style.top=`${to.y*100}%`;
          bubble.getAnimations().forEach(animation=>animation.cancel());
          bubble.animate([{transform:'scale(.45)',opacity:.9},{transform:'translate(3px,-18px) scale(1.4)',opacity:0}],{duration:440});
        }
        checkScrub();
      }
    });
    for(const event of ['pointerup','pointercancel','lostpointercapture']) basin.addEventListener(event,release);
    sponge.addEventListener('click',event=>{
      if(sponge.disabled||event.detail!==0 || states[selected]!=='soaped') return;
      scrub[selected]=scrub[selected].map(value=>Math.min(1,value+.34));
      changed();
      checkScrub(true);
    });
    dialog.addEventListener('close',()=>{
      if(dialog.open) return;
      running=false;
      paused=false;
      setPause(false);
      release();
      close();
    });
    dialog.querySelector('[data-close]').addEventListener('click',()=>dialog.close());

    function open(storedDishes,progress,remembered,ids=dishes.map(item=>item.id)) {
      load=ids.map(definition);
      marks=load.map((_,index)=>marksFor(index));
      buildStack();
      states=storedDishes;
      scrub=progress;
      running=false;
      paused=false;
      const unfinished=states.findIndex(value=>value!=='dirty'&&value!=='clean');
      const picked=load.findIndex((item,i)=>item.id===remembered&&states[i]!=='clean');
      const index=picked>=0?picked:unfinished<0?states.findIndex(value=>value!=='clean'):unfinished;
      select(index);
      dialog.showModal();
      const state=states[index];
      const control={dirty:soap,soaped:sponge,scrubbed:faucet,rinsed:rack}[state];
      control?.focus({preventScroll:true});
    }
    return {open,tick};
  }
  return {build,dishes,stages,empty,emptyProgress,readProgress,isMealDish,definition,scrubStroke,average};
})();
