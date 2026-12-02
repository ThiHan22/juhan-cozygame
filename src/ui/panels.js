'use strict';

const GamePanels = (() => {
  function build() {
    const dialog=document.getElementById('info-scene');
    const body=document.getElementById('info-body');
    const title=document.getElementById('info-title');
    const kicker=document.getElementById('info-kicker');
    dialog.querySelector('[data-close]').addEventListener('click',()=>dialog.close());
    function open(mode, heading, category, contents) {
      dialog.dataset.panel=mode;
      title.textContent=heading;
      kicker.textContent=category;
      body.replaceChildren(contents);
      if(!dialog.open) dialog.showModal();
    }
    function close() { dialog.close(); }
    function message(text) {
      const status=textElement(text);
      status.setAttribute('role','status');
      body.append(status);
    }
    function button(label, action, primary=false) {
      const element=document.createElement('button');
      element.type='button';
      element.className=primary?'action-button':'header-button';
      element.textContent=label;
      element.addEventListener('click',action);
      return element;
    }
    function textElement(text, tag='p') {
      const element=document.createElement(tag);
      element.textContent=text;
      return element;
    }
    function itemList(heading,items,verb,action,empty) {
      const section=document.createElement('section');
      section.className='carry-list';
      section.append(textElement(heading,'h3'));
      for(const item of items) {
        const row=document.createElement('div');
        row.className='carry-row';
        const name=CarryItems.label(item);
        const details=document.createElement('div');
        details.append(textElement(name,'strong'),textElement(CarryItems.description(item)||'Empty basket','small'));
        row.append(details,button(`${verb} ${name.toLowerCase()}`,()=>action(item),true));
        section.append(row);
      }
      if(!items.length) section.append(textElement(empty));
      return section;
    }
    function inventory(state,materials,carried,laundryLocation,drop,fishing,trash,groceries,hammer) {
      const contents=document.createElement('div');
      contents.innerHTML='<div class="inventory-heading"><strong>Crop</strong><span>Seeds</span><span>Harvested</span></div>';
      for(const [id,crop] of Farm.seedOptions(state)) {
        const row=document.createElement('div');
        row.className='inventory-row';
        const art=document.createElement('canvas');
        art.width=22;
        art.height=22;
        art.setAttribute('aria-hidden','true');
        HouseArt.cropIcon(art,id);
        const name=textElement(crop.name,'strong');
        name.prepend(art);
        row.append(name,textElement(state.seeds[id],'span'),textElement(state.harvest[id],'span'));
        contents.append(row);
      }
      if(state.harvest.eggplant>0&&!state.seeds.eggplant) {
        contents.append(textElement(`Eggplant from earlier saves · ${state.harvest.eggplant} harvested`));
      }
      if(fishing.rod||hammer) {
        const gear=document.createElement('section');
        gear.className='carry-list';
        gear.append(textElement('Outdoor gear','h3'));
        if(fishing.rod) gear.append(textElement('Old fishing rod · Use at the pond'));
        if(hammer) gear.append(textElement('Hammer · Shared by both characters'));
        contents.append(gear);
      }
      const catches=Object.entries(Fishing.fish).filter(([id])=>fishing.inventory[id]>0);
      if(fishing.rod||catches.length) {
        const fishSection=document.createElement('section');
        fishSection.className='carry-list';
        fishSection.append(textElement(`Fish · ${Fishing.total(fishing)} caught`,'h3'));
        for(const [id,fish] of catches) fishSection.append(textElement(`${fish.name} ×${fishing.inventory[id]}`));
        if(!catches.length) fishSection.append(textElement('No fish in the basket.'));
        contents.append(fishSection);
      }
      const supplies=Object.entries(groceries).filter(([id,count])=>Kitchen.items[id]&&count>0);
      if(supplies.length) {
        const stock=document.createElement('section');
        stock.className='carry-list';
        stock.append(textElement('Groceries and supplies','h3'));
        for(const [id,count] of supplies) stock.append(textElement(`${Kitchen.items[id].name} ×${count}`));
        contents.append(stock);
      }
      if(trash) contents.append(textElement(`Carried rubbish · ${trash} / ${Housekeeping.capacity}`));
      contents.append(textElement(`Watering can ${state.water} / 6 · ${state.money} kyat`));
      contents.append(textElement(`Repair materials · Wood ${materials.wood} · Nails ${materials.nails} · Stone ${materials.stone}`));
      if(laundryLocation) contents.append(textElement(laundryLocation));
      contents.append(itemList('In your hands',carried,'Set down',drop,'Your hands are free.'));
      const wasOpen=dialog.open;
      open('inventory','Your basket','Inventory',contents);
      if(wasOpen) focusItem(contents);
    }
    function storage(place,carried,stored,transfer,supplies) {
      const contents=document.createElement('div');
      contents.append(
        itemList('In your hands',carried,'Store',item=>transfer(item,true),'Your hands are free.'),
        itemList('In storage',stored,'Take',item=>transfer(item,false),'Nothing stored yet.')
      );
      const wasOpen=dialog.open;
      if(supplies) contents.append(button('General supplies',supplies,true));
      const inHouse=place==='chest';
      open('storage',inHouse?'House storage':'Garden basket',inHouse?'Restroom & laundry':'Farmyard',contents);
      if(wasOpen) focusItem(contents);
    }
    function seedShed(state,materials,restocked,refill,rod,supplies,kit) {
      const contents=document.createElement('div');
      if(!kit.taken) {
        const discovery=document.createElement('section');
        discovery.className='shed-discovery';
        discovery.append(textElement('Starter repair kit','h3'),textElement('A free hammer and two nails for the first repair.'),
          button(kit.hammer?'Take the starter nails':'Take the free hammer and nails',kit.take,true));
        contents.append(discovery);
      }
      if(!rod.found) {
        const discovery=document.createElement('section');
        discovery.className='shed-discovery';
        const name=document.createElement('h3');
        name.innerHTML=rod.icon+'Old fishing rod';
        discovery.append(name,textElement(rod.canTake?'A well-used rod leaning by the door. It’s free to take.':'Switch to Thihan to collect the rod.'));
        if(rod.canTake) discovery.append(button('Take the old fishing rod',rod.take,true));
        contents.append(discovery);
      }
      contents.append(textElement(!state.discovered?'Thihan can find the first seeds while clearing weeds.':restocked?'Top up what you’ve used.':'Seed packets are ready for the farm plots.'));
      for(const [id,crop] of Object.entries(Farm.crops)) {
        contents.append(textElement(`${crop.name} · ${state.seeds[id]} ${state.seeds[id]===1?'seed':'seeds'}`));
      }
      contents.append(textElement(`Available supplies · Wood ${materials.wood} · Nails ${materials.nails} · Stone ${materials.stone}`));
      const stock=button('Refill seed packets',refill,true);
      stock.disabled=!state.discovered||(restocked&&Object.keys(Farm.crops).every(id=>state.seeds[id]>=4));
      const actions=document.createElement('div');
      actions.className='panel-actions';
      actions.append(stock);
      if(supplies) actions.append(button('General supplies',supplies));
      if(kit.repair) actions.append(button('Inspect storage shed repair',kit.repair));
      contents.append(actions);
      const wasOpen=dialog.open;
      open('shed','Storage shed','Farmyard',contents);
      if(wasOpen) dialog.querySelector('[data-close]').focus({preventScroll:true});
    }
    function repair({site,stock,job,condition,reason},hammer,start) {
      const contents=document.createElement('div');
      contents.className='repair-details';
      contents.append(textElement(condition,'strong'));
      const info=document.createElement('dl');
      for(const [id,count] of Object.entries(site.materials)) {
        info.append(textElement(Kitchen.items[id].name,'dt'),textElement(`${count} required · ${stock[id]} available`,'dd'));
      }
      info.append(textElement('Energy','dt'),textElement(`${site.energy} energy`,'dd'),
        textElement('Tool','dt'),textElement(`${Repair.tool} · ${hammer?'In shared gear':'Missing'}`,'dd'),
        textElement('Work time','dt'),textElement(`${site.seconds} seconds`,'dd'));
      contents.append(info);
      if(job) {
        const progress=document.createElement('progress');
        progress.max=job.duration;
        progress.value=job.duration-job.remaining;
        progress.setAttribute('aria-label','Repair progress');
        contents.append(progress);
      }
      if(reason) contents.append(textElement(reason));
      const control=button('Repair',start,true);
      control.disabled=!!reason;
      if(condition!=='Repaired') contents.append(control);
      open('repair',site.name,'Farmyard repair',contents);
    }
    function focusItem(contents) {
      (contents.querySelector('button')??dialog.querySelector('[data-close]')).focus({preventScroll:true});
    }
    function plot(index,state,apply) {
      const data=state.plots[index];
      const status=Farm.describe(data);
      const {phase}=status;
      const restoreAction=body.contains(document.activeElement)&&document.activeElement.classList.contains('action-button');
      const contents=document.createElement('div');
      const stat=textElement(status.title,'strong');
      const actions=document.createElement('div');
      actions.className='panel-actions';
      const live=textElement(status.advice);
      live.id='plot-instruction';
      live.setAttribute('aria-live','polite');
      const portrait=document.createElement('canvas');
      portrait.className='plot-portrait';
      portrait.width=640;
      portrait.height=230;
      portrait.setAttribute('aria-hidden','true');
      HouseArt.plotPortrait(portrait,index,state);
      contents.append(portrait,stat,live);
      if(data.crop) {
        const bar=document.createElement('progress');
        bar.max=Farm.duration(data.crop);
        bar.value=data.growth;
        bar.setAttribute('aria-label','Crop growth');
        const phases=document.createElement('ol');
        phases.className='growth-steps';
        phases.setAttribute('aria-label','Crop stages');
        const current=Farm.growthStages.indexOf(phase);
        Farm.growthStages.forEach((stage,index)=>{
          const item=textElement(stage==='harvestable'?'Ready':Farm.stageNames[stage],'li');
          if(index<=current) item.classList.add('has-grown');
          if(index===current) item.setAttribute('aria-current','step');
          phases.append(item);
        });
        contents.append(bar,phases);
      }
      if(phase==='tilled') for(const [id,crop] of Farm.seedOptions(state)) {
        actions.append(button(`Plant ${crop.name} (${state.seeds[id]})`,()=>apply('seed',id),true));
      } else {
        const tool=phase==='untilled'?'hoe':phase==='harvestable'?'hands':'water';
        const name=phase==='untilled'?'Till with hoe':phase==='harvestable'?'Harvest by hand':'Water with can';
        actions.append(button(name,()=>apply(tool),true));
      }
      contents.append(actions);
      open('plot',`Plot ${index+1}`,'Farmyard',contents);
      if(restoreAction) actions.querySelector('button')?.focus({preventScroll:true});
    }
    function sink(remaining,start) {
      const contents=document.createElement('div');
      contents.append(textElement(`${remaining} ${remaining===1?'dish':'dishes'} left. Each dish costs ${CharacterEnergy.costs.house.dishes} energy when placed on the rack.`));
      const actions=document.createElement('div');
      actions.className='panel-actions';
      actions.append(button('Wash Dishes',start,true));
      contents.append(actions);
      open('sink','Kitchen sink','Kitchen',contents);
    }
    function pause({touch,save,load,settings,exit}) {
      const contents=document.createElement('div');
      const status=textElement('');
      status.setAttribute('role','status');
      const controls=document.createElement('dl');
      controls.className='pause-controls';
      const touchControls=[['Tap ground','Walk'],['Tap an object, marker or doorway','Approach and interact'],
        ['Tap a character or portrait','Switch character'],['Hotbar','Equip a tool'],['Pinch / + and −','Zoom the camera'],
        ['Drag the scenery','Pan the camera'],['Tasks / Basket','Open chores or inventory']];
      for(const [key,action] of (touch?touchControls:[['WASD / Arrows','Walk'],['E','Interact'],['Q','Switch character'],
        ['1–6','Equip a tool'],['G','Set down a carried item'],['0','Reset zoom'],['Tab','Open tasks'],['I','Open basket'],['Esc','Pause or close overlay']])) {
        controls.append(textElement(key,'dt'),textElement(action,'dd'));
      }
      contents.append(controls);
      const actions=document.createElement('div');
      actions.className='panel-actions';
      actions.append(button('Resume',close,true),button('Save Game',()=>{
        status.textContent=save()?'Game saved.':'The game could not be saved.';
      }),button('Load Game',load),button('Settings',settings),button('Return to Main Menu',exit));
      contents.append(actions,status);
      open('pause','Paused','Sweet Home',contents);
    }
    function leave({save,discard,back}) {
      const contents=document.createElement('div');
      const status=textElement('');
      status.setAttribute('role','status');
      contents.append(textElement('Save your progress before returning to the main menu. Any changes since the last save will be lost if you leave without saving.'));
      const actions=document.createElement('div');
      actions.className='panel-actions';
      actions.append(button('Save and Exit',()=>{
        if(!save()) status.textContent='The game could not be saved.';
      },true),button('Exit Without Saving',discard),button('Back',back));
      contents.append(actions,status);
      open('exit','Return to Main Menu?','Sweet Home',contents);
      actions.lastChild.focus({preventScroll:true});
    }
    return {dialog,inventory,storage,seedShed,repair,message,plot,sink,pause,leave,close};
  }
  return {build};
})();
