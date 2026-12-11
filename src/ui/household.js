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
      const heading=el('household-title');
      heading.textContent=title;
      heading.lang=mode==='resident'?'my':'';
      const subtitle=el('household-kicker');
      subtitle.textContent=kicker;
      subtitle.lang=/[\u1000-\u109f]/u.test(kicker)?'my':'';
      releaseDrag?.();
      releaseDrag=null;
      body.replaceChildren(content);
      if(fresh) dialog.showModal();
    }
    dialog.addEventListener('close',()=>{if(!dialog.open) owner=null;});

    function schedule({state,laundry,bedtime,dishes,canWash,plateActions,cupboard,owned,minutes,skip,wash,washDishes,mealStatus}) {
      const content=node('div');
      content.append(button('Bedtime routine',bedtime,{primary:true}));
      const summary=node('div','','routine-summary');
      summary.append(node('p',`Merchant · ${state.merchant?'At the roadside bay':'Afternoon trading'}`),
        node('p',`Laundry · ${laundry} to wash or hang`),
        node('p',`Plates · ${cupboard} of ${owned} in the cupboard · ${dishes.dirty} to wash · ${dishes.unstored} to put away`));
      if(dishes.dirty) summary.append(node('p',`Dirty plates · ${Plates.describe(dishes)}`));
      if(dishes.unstored) summary.append(node('p',`Clean plates to put away · ${Plates.describeUnstored(dishes)}`));
      content.append(summary);
      const tasks=node('div','','routine-actions');
      tasks.append(button('Wash Clothes',wash,{disabled:!laundry}),button('Wash Dishes',washDishes,{disabled:!canWash}));
      for(const [label,action] of plateActions) tasks.append(button(label,action));
      if(laundry&&!state.postponed.includes('laundry')) tasks.append(button('Skip laundry today',()=>skip('laundry')));
      if(dishes.total&&!state.postponed.includes('dishes')) tasks.append(button('Postpone dishes',()=>skip('dishes')));
      content.append(tasks);
      const schedule=node('ol','','routine-timeline');
      for(const [id,minute,label] of (state.world?DailyRoutine.worldSchedule:DailyRoutine.config.schedule)) {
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
      render('laundry','Handwash clothes',`${person.name} · ${Math.floor(person.energy)}% energy`,content,person);
      releaseDrag=()=>{
        const captured=pointer;
        pointer=null;
        if(captured!==null&&garment.hasPointerCapture(captured)) garment.releasePointerCapture(captured);
      };
    }

    function cooking({kitchen,context,person,start,bring,stored,cancel,storeRice,storeMeal,fillWater,hints}) {
      const content=node('div','','simple-cooking');
      const controls=node('div','','routine-actions');
      const jobs=Kitchen.jobs(kitchen);
      const ready=Kitchen.readyBatches(kitchen);
      const slots=Kitchen.slotLimit(context);
      if(slots>1) content.append(node('p',`Cooking slots: ${jobs.length+ready.length}/${slots}`));
      for(const entry of [...ready,...jobs]) {
        const batch=ready.includes(entry);
        const stage=batch?(entry.place==='hand'?'Carrying':'Food Ready'):entry.paused?'Cooking paused':'Cooking';
        const card=node('section','','cooking-batch');
        const art=node('div','','cook-board');
        art.dataset.phase=batch?'ready':'3';
        const stillLife=node('div','','cook-still-life');
        stillLife.append(node('i','','cook-pot'));
        art.append(ProductionArt.has(entry.recipe)?ProductionArt.picture(entry.recipe):stillLife);
        card.append(art,node('h3',stage),node('p',Kitchen.mealName(entry.recipe)));
        if(!batch) {
          const bar=node('progress');
          bar.id=entry.id;
          bar.max=Kitchen.jobDuration(entry);
          bar.value=entry.progress;
          bar.setAttribute('aria-label',`${Kitchen.mealName(entry.recipe)} cooking progress`);
          card.append(bar);
          if(!entry.prepaid) card.append(button('Cancel cooking',()=>cancel(entry.id)));
        } else {
          const count=Kitchen.portionCount(entry.portions);
          card.append(node('small',`${count} ${count===1?'portion':'portions'}`));
          card.append(button('Bring',()=>bring(entry.id),{
            primary:true,disabled:entry.delivery||entry!==kitchen.ready&&(kitchen.ready.place==='hand'||kitchen.ready.requested),
          }));
          if(entry.place==='stove') {
            const actions=node('div','','routine-actions');
            const status=node('p','','recipe-status');
            status.setAttribute('role','status');
            actions.append(button('Store portions',()=>{status.textContent=storeMeal(entry.id)??'';}));
            if(entry===kitchen.ready&&entry.recipe==='steamed') {
              actions.append(button('Store cooked rice',()=>{status.textContent=storeRice()??'';}));
            }
            card.append(actions,status);
          }
        }
        content.append(card);
      }
      if(Kitchen.hasSpace(kitchen,context)) {
        content.append(ProductionUI.recipeBook({
          recipes:Object.entries(Production.meals).map(([id,recipe])=>[id,{
            ...recipe,seconds:Upgrades.duration(recipe.seconds,Upgrades.reduction(context.upgrades,'juju-cooking')),
          }]),
          stock:id=>Kitchen.recipeStock(kitchen,context,id),run:start,label:'Cook',hints,compact:true,
          blocked:person.energy<Kitchen.config.energy?'Rest to recover enough energy.':'',
          specimens:()=>Kitchen.storedFish(context),
        }));
        const water=Kitchen.amount(kitchen,context,'pantry','water');
        if(water<Kitchen.config.cookingWater) {
          const notice=node('small');
          notice.setAttribute('role','status');
          controls.append(button('Fill cooking water',()=>{notice.textContent=fillWater()??'';}),notice);
        }
        const portions=!jobs.length&&!ready.length?Kitchen.storedMeals(kitchen):[];
        if(portions.length) {
          const storedSection=node('section','','kitchen-stored');
          storedSection.append(node('h3','Prepared food in Main Storage'));
          for(const {id,portions:count} of portions) {
            const row=node('div','','kitchen-stored-item');
            const notice=node('small');
            notice.setAttribute('role','status');
            row.append(ProductionArt.picture(id),node('strong',Kitchen.mealName(id)),node('small',`${count} available`),
              button('Take one',()=>{notice.textContent=stored(id,1)??'';}));
            if(count>=2) row.append(button('Take two',()=>{notice.textContent=stored(id,2)??'';}));
            row.append(notice);
            storedSection.append(row);
          }
          controls.append(storedSection);
        }
      }
      content.append(controls);
      render('cook','Cook a meal','Kitchen',content,person);
    }

    return {dialog,close,render,schedule,plateCupboard,washLaundry,cooking,owner:()=>owner,manual:()=>dialog.open&&['laundry','cook','bathroom','brushing'].includes(dialog.dataset.mode)};
  }
  return {build,node,button};
})();
