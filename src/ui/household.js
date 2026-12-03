'use strict';

const HouseholdUI = (() => {
  const el=id=>document.getElementById(id);
  function node(tag,text='',className='') {
    const result=document.createElement(tag);
    result.textContent=text;
    if(className) result.className=className;
    return result;
  }
  function button(label,action,{primary=false,disabled=false}={}) {
    const result=node('button',label,primary?'action-button':'header-button');
    result.type='button';
    result.disabled=disabled;
    result.addEventListener('click',action);
    return result;
  }

  function build() {
    const dialog=el('household-scene');
    const body=el('household-body');
    let releaseDrag=null;
    const close=()=>{
      releaseDrag?.();
      dialog.close();
    };
    el('close-household').addEventListener('click',close);
    dialog.addEventListener('cancel',()=>releaseDrag?.());
    let owner=null;

    function render(mode,title,kicker,content,person=null) {
      const fresh=!dialog.open;
      owner=person;
      dialog.dataset.mode=mode;
      el('household-title').textContent=title;
      el('household-kicker').textContent=kicker;
      releaseDrag?.();
      releaseDrag=null;
      body.replaceChildren(content);
      if(fresh) dialog.showModal();
    }
    dialog.addEventListener('close',()=>{if(!dialog.open) owner=null;});

    function schedule({state,bedtime,dishes,canWash,plateActions,cupboard,owned,sleep,minutes,skip,wash,washDishes,breakfast,mealStatus}) {
      const content=node('div');
      const {laundry,needsLaundry,needsDishes,requirements}=bedtime;
      const bedtimeSection=node('section');
      bedtimeSection.append(node('h3',requirements.length?'Before bed':'Ready for bed'));
      if(requirements.length) {
        const list=node('ul');
        for(const requirement of requirements) list.append(node('li',requirement));
        bedtimeSection.append(list);
      } else bedtimeSection.append(button('Go to bed',sleep,{primary:true}));
      content.append(bedtimeSection);
      if(state.manualGather) content.append(node('p','Bring both characters to the dining table when the path is clear.','routine-note'));
      const summary=node('div','','routine-summary');
      summary.append(node('p',`Merchant · ${state.merchant?'At the roadside bay':state.day<Economy.config.firstMarketDay?'Starts on Day 2':Economy.marketHours()}`),
        node('p',`Laundry · ${laundry} to wash or hang · ${state.laundrySkips} skipped${needsLaundry?' · required':''}`),
        node('p',`Plates · ${cupboard} of ${owned} in the cupboard · ${dishes.dirty} to wash · ${dishes.unstored} to put away${needsDishes?' · required before bed':''}`));
      if(dishes.dirty) summary.append(node('p',`Dirty plates · ${Plates.describe(dishes)}`));
      if(dishes.unstored) summary.append(node('p',`Clean plates to put away · ${Plates.describeUnstored(dishes)}`));
      content.append(summary);
      const tasks=node('div','','routine-actions');
      tasks.append(button('Wash Clothes',wash,{disabled:!laundry}),button('Wash Dishes',washDishes,{disabled:!canWash}));
      for(const [label,action] of plateActions) tasks.append(button(label,action));
      if(breakfast) tasks.append(button('Have Breakfast',breakfast));
      if(laundry&&!state.postponed.includes('laundry')) tasks.append(button('Skip laundry today',()=>skip('laundry'),{disabled:needsLaundry}));
      if(dishes.total&&!state.postponed.includes('dishes')) tasks.append(button('Postpone dishes',()=>skip('dishes'),{disabled:needsDishes}));
      content.append(tasks);
      const schedule=node('ol','','routine-timeline');
      for(const [id,minute,label] of DailyRoutine.config.schedule) {
        const status=state.day<Economy.config.firstMarketDay&&Object.hasOwn(Economy.marketNotices,id)?'starts Day 2':
          state.postponed.includes(id)?'postponed':mealStatus?.(id)??state.meals[id]?.status??
          (state.fired.includes(id)?'completed':'upcoming');
        const row=node('li');
        row.append(node('time',GameTime.format(minute)),node('span',label),node('small',status));
        schedule.append(row);
      }
      content.append(schedule);
      render('routine','Daily Routine',`Day ${state.day} · ${GameTime.format(minutes)}`,content);
    }
    function plateCupboard(plates) {
      const content=node('div');
      const descriptions={cupboard:'In the cupboard',table:'On the dining table',sink:'At the sink',rack:'On the drying rack',
        'hand:juju':'With Juju','hand:thithi':'With Thihan'};
      content.append(node('p',`${Plates.at(plates,'cupboard').length} of ${plates.items.length} plates in the cupboard.`));
      const list=node('ul');
      for(const plate of plates.items) {
        list.append(node('li',`${Plates.lookup(plate).name} · ${plate.stage.charAt(0).toUpperCase()}${plate.stage.slice(1)} · ${descriptions[plate.location]}`));
      }
      content.append(list);
      render('plates','Plate cupboard','Kitchen',content);
    }
    function washLaundry({state,person,act,onScrub,save,exit},selected) {
      const content=node('div','','laundry-view');
      const queue=node('div','','laundry-basket');
      queue.append(node('h3','Dirty clothes'));
      const choices=Laundry.available(state);
      let item=choices.find(entry=>entry.id===selected)??choices[0];
      for(const option of choices) {
        const name=`${option.owner==='juju'?'Juju':'Thihan'} · ${Laundry.palette(option.owner,option.color).name}`;
        const pick=button(name,()=>{
          if(option.phase==='dirty'&&!act(option,'collect')) {
            tip.textContent='Recover one energy before collecting this outfit.';
            return;
          }
          washLaundry({state,person,act,onScrub,save,exit},option.id);
        },{primary:option===item});
        pick.title=option.phase;
        queue.append(pick);
      }
      if(!choices.length) queue.append(node('p','The dirty basket is empty.'));
      const board=node('div','','laundry-board');
      board.dataset.filled=String(state.basin);
      const basin=node('div','','laundry-water');
      const garment=node('button','','wash-garment');
      garment.type='button';
      garment.setAttribute('aria-label','Scrub clothing. Drag across the stains or press Space.');
      if(item) garment.style.setProperty('--fabric',Laundry.palette(item.owner,item.color).skirt);
      garment.dataset.phase=item?.phase??'none';
      garment.disabled=item?.phase!=='soaped';
      const points=[[.32,.50],[.65,.36],[.63,.66],[.37,.265]];
      const stains=points.map(([x,y])=>{
        const mark=node('i','','laundry-mark');
        mark.style.left=`${x*100}%`;
        mark.style.top=`${y*100}%`;
        garment.append(mark);
        return mark;
      });
      basin.append(garment);
      board.append(basin);
      const meter=node('progress');
      meter.max=1;
      meter.setAttribute('aria-label','Clothing cleanliness');
      board.append(meter);
      function paint() {
        meter.value=item?DishScene.average(item.marks):0;
        stains.forEach((mark,index)=>{mark.style.opacity=String(1-(item?.marks[index]??0));});
      }
      paint();

      const clean=node('div','','laundry-basket');
      clean.append(node('h3','Washed basket'));
      clean.append(node('p',`${state.items.filter(entry=>entry.location==='washed-basket').length} damp outfits`));
      clean.append(button('Take damp clothes',exit,{primary:true,
        disabled:!state.items.some(entry=>entry.location==='washed-basket')}));
      const stage=node('div','','laundry-work');
      stage.append(queue,board,clean);
      content.append(stage);
      const names={dirty:'Choose an outfit from the dirty basket.',collected:'Soak the outfit in water.',soaked:'Add laundry soap.',
        soaped:'Swipe over all four stains to scrub.',scrubbed:'Rinse the clean clothes.',rinsed:'Squeeze out the water.'};
      const tip=node('p',!state.basin?'Fill the basin first.':names[item?.phase]??'Take the damp outfits to the farmyard clothesline.','routine-note');
      const controls=node('div','','routine-actions');
      controls.append(button(state.basin?'Basin filled':'Fill basin',()=>{
        act(null,'fill'); washLaundry({state,person,act,onScrub,save,exit},item?.id);
      },{disabled:state.basin}));
      const next={collected:['Soak clothes','soak'],soaked:[state.soap?'Use batch suds':'Apply soap','soap'],scrubbed:['Rinse','rinse'],rinsed:['Squeeze into basket','squeeze']}[item?.phase];
      if(next) controls.append(button(next[0],()=>{
        if(act(item,next[1])) washLaundry({state,person,act,onScrub,save,exit},item.id);
        else tip.textContent='Use the daybed or kitchen stool to regain more energy.';
      },{primary:true,disabled:!state.basin}));
      content.append(tip,controls);
      let pointer=null,last;
      function scrubbed() {
        paint();
        if(item.marks.every(mark=>mark>=1)) {
          pointer=null;
          onScrub(item);
          washLaundry({state,person,act,onScrub,save,exit},item.id);
        }
      }
      garment.addEventListener('pointerdown',event=>{
        if(garment.disabled||event.button!==0||pointer!==null) return;
        pointer=event.pointerId;
        garment.setPointerCapture(pointer);
        last=event;
        event.preventDefault();
      });
      garment.addEventListener('pointermove',event=>{
        if(!dialog.open||event.pointerId!==pointer) return;
        const bounds=garment.getBoundingClientRect();
        const point=sample=>({x:(sample.clientX-bounds.left)/bounds.width,y:(sample.clientY-bounds.top)/bounds.height});
        const changed=DishScene.scrubStroke(item.marks,point(last),point(event));
        last=event;
        if(changed) scrubbed();
      });
      for(const event of ['pointerup','pointercancel','lostpointercapture']) garment.addEventListener(event,entry=>{
        if(entry.pointerId===pointer) { pointer=null; save(); }
      });
      garment.addEventListener('click',event=>{
        if(!garment.disabled&&event.detail===0) {
          item.marks=item.marks.map(value=>Math.min(1,value+.34));
          scrubbed();
          save();
        }
      });
      render('laundry','Handwash clothes',`${person.name} · ${Math.floor(person.energy)}% energy · Time slowed`,content,person);
      releaseDrag=()=>{
        const captured=pointer;
        pointer=null;
        if(captured!==null&&garment.hasPointerCapture(captured)) garment.releasePointerCapture(captured);
      };
    }

    function storage({kind,kitchen,context,transfer,resources,person}) {
      const content=node('div');
      const names=Kitchen.locations;
      const rows=node('div','','food-categories');
      const form=node('div','','food-controls');
      function select(values,label) {
        const picker=node('select');
        picker.setAttribute('aria-label',label);
        for(const [id,name] of values) {
          const entry=node('option',name);
          entry.value=id;
          picker.append(entry);
        }
        return picker;
      }
      const from=select(Object.entries(names),'Transfer from');
      const to=select(Object.entries(names),'Transfer to');
      from.value='basket';
      to.value=kind;
      const stock=select(Object.entries(Kitchen.items).map(([id,item])=>[id,item.name]),'Item to transfer');
      const quantity=node('input');
      quantity.setAttribute('aria-label','Transfer quantity');
      Object.assign(quantity,{type:'number',min:1,max:Kitchen.config.maxStock,step:1,value:1});
      const status=node('p');
      status.setAttribute('role','status');
      form.append(from,to,stock,quantity,button('Transfer',()=>{
        const ok=transfer(from.value,to.value,stock.value,Number(quantity.value));
        status.textContent=ok?'Item transferred.':'Choose an eligible destination and a quantity available at the source.';
        if(ok) drawStock();
      },{primary:true}));
      function drawStock() {
        rows.replaceChildren();
        const header=node('div','','food-row');
        header.append(node('strong','Item'),...['Basket','Storage','Fridge'].map(name=>node('span',name)));
        rows.append(header);
        const stocked=Object.entries(Kitchen.items).map(([id,item])=>({...item,
          counts:Object.keys(names).map(place=>Kitchen.amount(kitchen,context,place,id))})).filter(item=>item.counts.some(Boolean));
        for(const category of new Set(stocked.map(item=>item.category))) {
          rows.append(node('h3',category));
          for(const item of stocked.filter(entry=>entry.category===category)) {
            const row=node('div','','food-row');
            row.append(node('strong',item.name),...item.counts.map(count=>node('span',String(count))));
            rows.append(row);
          }
        }
      }
      drawStock();
      content.append(form,status,rows);
      if(kind==='pantry') content.append(node('p',`Shared repair supplies · Wood ${resources.wood} · Nails ${resources.nails} · Stone ${resources.stone}
Reusable tools and laundry soap stay available.`));
      render('storage',Kitchen.locations[kind],`Shared household · ${person.name} · Time paused`,content);
    }

    function cooking({kitchen,context,person,start,advance,help,pauseCooking}) {
      const content=node('div');
      const job=kitchen.job;
      if(!job) {
        content.append(node('p',`Each recipe makes two portions and costs ${Kitchen.config.energy} energy.`));
        for(const [id,recipe] of Object.entries(Kitchen.recipes)) {
          const row=node('div','','routine-actions');
          const need=Object.entries(recipe.needs).map(([item,count])=>`${count} ${Kitchen.items[item].name.toLowerCase()}`).join(' · ');
          row.append(button(recipe.name,()=>start(id),{primary:true,
            disabled:!Kitchen.canCook(kitchen,context,id)||person.energy<Kitchen.config.energy}),node('small',need));
          content.append(row);
        }
        render('cook','Cook a meal',`${person.name} · Time slowed`,content,person);
        return;
      }
      const recipe=Kitchen.recipes[job.recipe];
      if(job.worker!==person.id) {
        content.append(node('p',`Your partner is making ${recipe.name.toLowerCase()}.`));
        content.append(button(person.id==='thithi'?'Help Juju Cook':'Help Thihan Cook',()=>help('ingredients'),
          {primary:true,disabled:!!job.helper||job.helped}));
        content.append(button('Set the dining table',()=>help('table'),{disabled:!!job.helper||job.helped}));
        content.append(node('p','Bring reserved ingredients from storage or set the table. Helping shortens preparation.'));
        render('help','Cook together','Kitchen',content);
        return;
      }
      const progress=node('progress');
      progress.id='meal-progress';
      progress.max=Kitchen.phases.length;
      progress.value=job.step+(recipe.seconds[job.step]?job.progress/recipe.seconds[job.step]:0);
      progress.setAttribute('aria-label','Meal preparation progress');
      const caption=Kitchen.phases[job.step]??'Ready to serve';
      const prep=job.step===1||job.step===2;
      const board=node('div',prep?'Swipe across the board to work. Use the action button for keyboard play.':
        job.step===3?'Let the pot simmer.':caption,'cook-board');
      board.dataset.phase=String(job.step);
      const stillLife=node('div','','cook-still-life');
      stillLife.setAttribute('aria-hidden','true');
      if(job.step===3||job.step>=5) stillLife.append(node('i','','cook-pot'));
      else {
        for(const ingredient of Object.keys(recipe.needs)) {
          if(Object.hasOwn(Farm.catalog,ingredient)) {
            const art=node('canvas');
            art.width=art.height=54;
            HouseArt.cropIcon(art,ingredient);
            stillLife.append(art);
          } else stillLife.append(node('i','','ingredient-bowl'));
        }
      }
      board.prepend(stillLife);
      const actions=node('div','','routine-actions');
      const label=['Collect ingredients','Wash ingredients','Chop ingredients','Cooking…','Prepare two portions','Serve or store'][job.step];
      actions.append(button(label,()=>advance(Infinity),{primary:true,disabled:job.step===3}),
        button('Let my character finish automatically',pauseCooking));
      content.append(node('p',caption,'routine-note'),progress,board,actions);
      let pointer=null,last;
      board.addEventListener('pointerdown',event=>{
        if(!prep||event.button!==0||pointer!==null) return;
        pointer=event.pointerId;
        last=event;
        board.setPointerCapture(pointer);
        event.preventDefault();
      });
      board.addEventListener('pointermove',event=>{
        if(!dialog.open||pointer!==event.pointerId) return;
        const rect=board.getBoundingClientRect();
        const distance=Math.hypot(event.clientX-last.clientX,event.clientY-last.clientY)/Math.max(1,rect.width);
        last=event;
        advance(distance*2.5);
      });
      for(const type of ['pointerup','pointercancel','lostpointercapture'])
        board.addEventListener(type,event=>{if(event.pointerId===pointer) pointer=null;});
      render('cook',recipe.name,`${person.name} · ${Math.floor(person.energy)}% energy · Time slowed`,content,person);
      releaseDrag=()=>{
        const captured=pointer;
        pointer=null;
        if(captured!==null&&board.hasPointerCapture(captured)) board.releasePointerCapture(captured);
      };
    }

    return {dialog,close,render,schedule,plateCupboard,washLaundry,storage,cooking,owner:()=>owner,manual:()=>dialog.open&&['laundry','cook'].includes(dialog.dataset.mode)};
  }
  return {build,node,button};
})();
