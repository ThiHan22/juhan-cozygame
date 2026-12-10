'use strict';

const CharacterHUD = (() => {
  function build() {
    const dom=id=>document.getElementById(id);
    const activeMeter=dom('energy');
    const activeValue=dom('energy-value');
    const notices=dom('character-notices');
    const cards=Object.fromEntries(PeopleArt.profiles.map(({id})=>[id,{
      meter:dom(`${id}-energy`),value:dom(`${id}-energy-value`),status:dom(`${id}-activity`),quick:dom(`${id}-quick-progress`),
    }]));
    const setText=(element,text)=>{if(element.textContent!==text) element.textContent=text;};

    function updateMeter(meter,value,person) {
      const energy=person.energy;
      const max=CharacterEnergy.maxFor(person);
      if(meter.max!==max) meter.max=max;
      if(meter.value!==energy) meter.value=energy;
      const tone=CharacterEnergy.tone(energy,max);
      if(meter.dataset.tone!==tone) meter.dataset.tone=tone;
      setText(value,`${CharacterEnergy.percent(energy,max)}%`);
    }

    function activity(person,washOwner,cast) {
      if(person.activity) return person.activity;
      if(person.sleeping) return 'Sleeping for the night';
      if(person.rest) {
        const {item,remaining}=person.rest;
        if(!remaining) return 'Rested';
        const label=item.pose==='sleep'?'Napping':'Resting';
        return `${label} · ${Math.ceil(remaining)}s`;
      }
      if(person===washOwner) return 'Washing dishes';
      if(cast?.owner===person.id&&!cast.suspended) return cast.phase==='bite'?'Fish biting':'Fishing';
      if(person.workProgress) return `${person.workProgress.label} · ${person.workProgress.status}`;
      if(person.action?.pose==='give-gift') return 'Giving a gift';
      if(person.action?.pose==='receive-gift') return 'Receiving a gift';
      if(person.action&&person.action.pose!=='celebrate') return 'Working';
      if(person.moving||person.route.length) return person.running&&CharacterVisual.canRun(person)?'Running':'Walking';
      return 'Idle';
    }

    function update(people,active,washOwner,now,cast) {
      for(const person of people) {
        const {meter,value,status,quick}=cards[person.id];
        updateMeter(meter,value,person);
        setText(status,activity(person,washOwner,cast));
        const work=person.workProgress;
        quick.hidden=!work;
        if(work) {
          if(quick.dataset.tone!==work.tone) quick.dataset.tone=work.tone;
          if(quick.max!==work.total) quick.max=work.total;
          if(quick.value!==work.elapsed) quick.value=work.elapsed;
          const label=`${person.name} · ${work.label} progress`;
          if(quick.getAttribute('aria-label')!==label) quick.setAttribute('aria-label',label);
        }
      }
      updateMeter(activeMeter,activeValue,active);
      const label=`${active.name}’s active energy`;
      if(activeMeter.getAttribute('aria-label')!==label) activeMeter.setAttribute('aria-label',label);
      const text=people.filter(person=>person.energyNotice?.until>now).map(person=>person.energyNotice.text).join(' ');
      setText(notices,text);
      if(washOwner) {
        setText(dom('dish-owner-name'),washOwner.name);
        setText(dom('dish-energy'),`${CharacterEnergy.percent(washOwner.energy,CharacterEnergy.maxFor(washOwner))}% energy`);
        setText(dom('dish-notices'),text);
        const image=dom('dish-owner-portrait');
        const source=Feelings.portrait(washOwner.id,Feelings.get(washOwner,now));
        if(image.getAttribute('src')!==source) image.setAttribute('src',source);
      }
    }

    return {update};
  }

  return {build};
})();
