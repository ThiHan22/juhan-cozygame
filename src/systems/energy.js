'use strict';

const CharacterEnergy = (() => {
  const maximum=100;
  const recoverySeconds=30;
  const lowThreshold=34;
  const costs={
    house:{rubbish:2,dust:5,spill:5,dishes:2,laundry:10,fold:5,bedmake:5,wipe:3,organize:2,cook:10},
    farm:{till:5,plant:5,water:3,harvest:5},
    weeds:5,
    repair:15,
    fish:5,
  };
  const clamp=(energy,fallback=maximum)=>Number.isFinite(energy)?Math.max(0,Math.min(maximum,energy)):fallback;
  const low=energy=>energy<=lowThreshold;
  const tone=energy=>energy===0?'empty':low(energy)?'low':'normal';
  const percent=energy=>Math.floor(energy);
  const canSpend=(person,cost)=>person.energy>=cost;

  function spend(person,cost) {
    const prior=person.energy;
    person.energy=clamp(prior-cost);
    if(person.energy===0&&prior>0) return 'empty';
    if(low(person.energy)&&!low(prior)) return 'low';
    return null;
  }

  function startRest(item,energy) {
    return {item,remaining:energy<maximum?recoverySeconds:0};
  }

  function restoreRest(item,energy,record) {
    if(!item||!Number.isFinite(record?.remaining)||record.remaining<0) return null;
    if(energy===maximum) return startRest(item,energy);
    if(record.remaining===0) return null;
    return {item,remaining:Math.min(recoverySeconds,record.remaining)};
  }

  function tickRest(person,seconds) {
    const rest=person.rest;
    if(!rest?.remaining||seconds<=0) return false;
    if(seconds>=rest.remaining-.000001) {
      rest.remaining=0;
      person.energy=maximum;
      return true;
    }
    person.energy=clamp(person.energy+(maximum-person.energy)*seconds/rest.remaining);
    rest.remaining-=seconds;
    return false;
  }

  return {maximum,recoverySeconds,costs,clamp,low,tone,percent,canSpend,spend,startRest,restoreRest,tickRest};
})();
