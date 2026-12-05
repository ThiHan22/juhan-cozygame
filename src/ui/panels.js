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
      if(supplies) actions.append(button('Open Main Storage',supplies));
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
    function plot(index,state,blocked,apply) {
      const data=Farm.plotAt(state,index);
      if(!data) return;
      const status=Farm.describe(data);
      const {phase}=status;
      const restoreAction=body.contains(document.activeElement)&&document.activeElement.classList.contains('action-button');
      const contents=document.createElement('div');
      const stat=textElement(status.title,'strong');
      const actions=document.createElement('div');
      actions.className='panel-actions';
      const live=textElement(blocked||status.advice);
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
      const action=Farm.plotAction(data);
      if(!blocked&&action?.id==='plant') {
        for(const [id,crop] of ContextActions.stockedSeeds(state)) {
          const control=button(`${crop.name} · Seeds ${state.seeds[id]} · Planted ${Farm.planted(state,id)}/${Farm.capacity(id)}`,()=>apply(id),true);
          const picture=document.createElement('canvas');
          picture.width=48;
          picture.height=48;
          picture.className='seed-choice-icon';
          picture.setAttribute('aria-hidden','true');
          HouseArt.cropIcon(picture,id);
          control.prepend(picture);
          actions.append(control);
        }
      } else if(!blocked&&action) {
        const labels={till:'Till the soil',harvest:'Harvest crop',water:'Water crop'};
        actions.append(button(labels[action.id],()=>apply(),true));
      }
      contents.append(actions);
      open('plot',Farm.name(index),'Farmyard',contents);
      if(restoreAction) actions.querySelector('button')?.focus({preventScroll:true});
    }
    function pause({touch,save,load,settings,exit}) {
      const contents=document.createElement('div');
      const status=textElement('');
      status.setAttribute('role','status');
      const controls=document.createElement('dl');
      controls.className='pause-controls';
      const touchControls=[['Tap ground','Walk'],['Tap an object, marker or doorway','Approach and interact'],
        ['Tap a portrait','Switch character'],['Tap the other character','Open relationship actions'],['Tools','Optional manual selection'],['Pinch / + and −','Zoom the camera'],
        ['Two fingers','Drag to pan or pinch to zoom'],['Tasks / Inventory','Open chores or inventory']];
      for(const [key,action] of (touch?touchControls:[['WASD / Arrows','Walk'],['E','Use nearby action'],['Q','Switch character'],['C','Open relationship actions'],
        ['T / 1–6','Open tools or equip manually'],['G','Set down a carried item'],['0','Reset zoom'],['Tab','Open tasks'],['I','Open inventory'],['Esc','Pause or close overlay']])) {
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
    return {dialog,seedShed,repair,message,plot,pause,leave,close};
  }
  return {build};
})();
