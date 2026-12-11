'use strict';

const ProductionUI = (() => {
  const {node,button}=HouseholdUI;

  function recipeBook({recipes,stock,run,label='Start',blocked='',specimens=()=>[],hints={},compact=false,machine=false}) {
    const body=node('div','',compact?'recipe-book kitchen-recipes':machine?'recipe-book machine-recipes':'recipe-book');
    const list=node('div','','recipe-list');
    const details=node('div','','recipe-details');
    const tabs=node('div','','recipe-modes');
    const status=node('p','','recipe-status');
    status.setAttribute('role','status');
    let selected=recipes[0]?.[0];
    let preparation=false;
    let added={};
    const cards=new Map();
    const enough=spec=>!spec.unavailable&&Object.entries(spec.needs).every(([id,count])=>stock(id)>=count);
    selected=recipes.find(([,spec])=>enough(spec))?.[0]??selected;

    for(const [id,spec] of recipes) {
      const card=button('',()=>{
        selected=id;
        added={};
        status.textContent='';
        render();
      });
      card.className='recipe-card';
      card.dataset.recipe=id;
      card.append(ProductionArt.picture(spec.art??id),node('strong',spec.name));
      if(!compact&&!machine) card.append(node('small',spec.my));
      card.append(node('small',`${spec.seconds}s`));
      if(spec.unavailable) card.dataset.unavailable='true';
      list.append(card);
      cards.set(id,card);
    }

    function setMode(manual) {
      preparation=manual;
      added={};
      status.textContent='';
      render();
    }
    const quick=button(compact?'Use available ingredients':'Quick Start',()=>setMode(false));
    const prep=button(compact?'Select ingredients':'Prepare ingredients',()=>setMode(true));
    tabs.append(quick,prep);

    function render() {
      const [,spec]=recipes.find(([id])=>id===selected);
      for(const [id,card] of cards) card.setAttribute('aria-pressed',String(id===selected));
      quick.setAttribute('aria-pressed',String(!preparation));
      prep.setAttribute('aria-pressed',String(preparation));
      const needs=node('div','','recipe-ingredients');
      const target=node('p','','recipe-drop');
      target.textContent='Drop ingredients here or tap each ingredient.';
      const start=button(label,()=>{
        const result=run(selected,picker?.value||null);
        if(result?.message) status.textContent=result.message;
      },{primary:true});
      const possible=enough(spec);
      const progress=new Map();
      const addIngredient=id=>{
        if(!preparation) return;
        added[id]=Math.min(spec.needs[id],stock(id),(added[id]??0)+1);
        sync();
      };
      function sync() {
        for(const [id,row] of progress) {
          const have=stock(id),required=spec.needs[id];
          row.textContent=preparation?`${added[id]??0} / ${required} added · ${have} in stock`:`${have} / ${required} available`;
        }
        start.disabled=!!blocked||!possible||preparation&&!Object.entries(spec.needs).every(([id,count])=>added[id]===count);
      }
      for(const [id,count] of Object.entries(spec.needs)) {
        const have=stock(id);
        const item=preparation?button('',()=>addIngredient(id),{disabled:have===0}):node('div');
        item.className='recipe-ingredient';
        item.dataset.stock=have>=count?'enough':'missing';
        const depth=node('small');
        progress.set(id,depth);
        const indicator=node('span',have>=count?'✓':'!','ingredient-stock-mark');
        indicator.setAttribute('aria-hidden','true');
        const heading=node('strong');
        heading.append(indicator,document.createTextNode(Kitchen.items[id].name));
        item.append(ProductionArt.picture(id),heading,depth);
        if(have<count&&hints[id]) item.append(node('small',hints[id]));
        if(preparation) {
          let drag=null;
          let suppressClick=false;
          item.addEventListener('click',event=>{
            if(!suppressClick) return;
            event.stopImmediatePropagation();
            suppressClick=false;
          },true);
          item.addEventListener('pointerdown',event=>{
            if(!event.isPrimary||event.button!==0) return;
            suppressClick=false;
            drag={x:event.clientX,y:event.clientY,id:event.pointerId,moved:false};
            item.setPointerCapture(event.pointerId);
          });
          item.addEventListener('pointermove',event=>{
            if(drag?.id!==event.pointerId||Math.hypot(event.clientX-drag.x,event.clientY-drag.y)<8) return;
            drag.moved=true;
            target.classList.add('is-active');
          });
          item.addEventListener('pointerup',event=>{
            if(drag?.id!==event.pointerId) return;
            target.classList.remove('is-active');
            if(!drag.moved) {drag=null;return;}
            const released=document.elementFromPoint(event.clientX,event.clientY);
            if(target.contains(released)) addIngredient(id);
            // A captured pointer can emit a synthesized click on the source.
            suppressClick=true;
            drag=null;
          });
          item.addEventListener('pointercancel',()=>{drag=null;target.classList.remove('is-active');});
        }
        needs.append(item);
      }
      const fish=spec.needs.fish?specimens():[];
      const picker=fish.length?node('select'):null;
      if(picker) {
        picker.setAttribute('aria-label','Fish for this recipe');
        picker.append(...fish.map(item=>new Option(Fishing.describe(item),item.id)));
      }
      const header=node('div','','recipe-preview');
      const title=node('div');
      title.append(node('h3',spec.name));
      if(!compact&&!machine) title.append(node('p',spec.my));
      title.append(node('small',`${spec.seconds} seconds`));
      header.append(ProductionArt.picture(spec.art??selected),title);
      details.replaceChildren(header,needs,outputList(spec.outputs,machine));
      if(picker) details.append(picker);
      if(preparation) details.append(target,button('Clear preparation',()=>{added={};sync();}));
      if(spec.unavailable||blocked) details.append(node('p',spec.unavailable||blocked,'recipe-status'));
      details.append(start,status);
      sync();
    }
    if(selected) render();
    body.append(list,tabs,details);
    return body;
  }

  function outputList(products={},pictures=false) {
    const outputs=node('div','','recipe-outputs');
    for(const [id,count] of Object.entries(products)) {
      const portion=id.startsWith('meal-');
      const unit=node('span',portion?`${count} portions`:`+${count} ${Kitchen.items[id].name}`);
      if(pictures) unit.prepend(ProductionArt.picture(id,'machine-product'));
      outputs.append(unit);
    }
    return outputs;
  }

  function progressBar(job,key) {
    const bar=node('progress');
    bar.max=job.total;
    bar.value=job.total-job.remaining;
    bar.dataset.productionJob=key;
    bar.setAttribute('aria-label',key==='coop-clean'?'Coop cleaning progress':'Production progress');
    return bar;
  }

  function update(state) {
    for(const bar of document.querySelectorAll('[data-production-job]')) {
      const key=bar.dataset.productionJob;
      const job=key==='coop-clean'?state.coop.cleaning:state.jobs[key];
      if(job) bar.value=job.total-job.remaining;
    }
  }
  return {recipeBook,outputList,progressBar,update};
})();
