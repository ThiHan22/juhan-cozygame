'use strict';

const CharacterEnergy = (() => {
  const maximum=100;
  const recoverySeconds=30;
  const lowThreshold=34;
  const costs={
    house:{rubbish:2,dust:5,spill:5,dishes:2,laundry:10,fold:5,bedmake:5,wipe:3,organize:2,cook:10},
    farm:{till:5,plant:5,water:3,harvest:5},
    weeds:5,
    fish:5,
  };
  const clamp=(energy,fallback=maximum)=>Number.isFinite(energy)?Math.max(0,Math.min(maximum,energy)):fallback;
  const maxFor=person=>person?.maxEnergy??maximum;
  const clampFor=(person,energy)=>Number.isFinite(energy)?Math.max(0,Math.min(maxFor(person),energy)):maxFor(person);
  const percent=(energy,max=maximum)=>Math.floor(energy*100/max);
  const low=(energy,max=maximum)=>energy*100<=lowThreshold*max;
  const tone=(energy,max=maximum)=>energy===0?'empty':low(energy,max)?'low':'normal';
  const farmCost=(cost,reduction=0)=>Math.max(1,cost*(1-reduction));
  const canSpend=(person,cost)=>person.energy>=cost;

  function spend(person,cost) {
    const prior=person.energy;
    person.energy=clampFor(person,prior-cost);
    if(person.energy===0&&prior>0) return 'empty';
    if(low(person.energy,maxFor(person))&&!low(prior,maxFor(person))) return 'low';
    return null;
  }

  function startRest(item,energy,person) {
    const target=maxFor(person);
    const remaining=energy<target?person?.recoverySeconds??recoverySeconds:0;
    return target===maximum?{item,remaining}:{item,remaining,target};
  }

  function restoreRest(item,energy,record,person) {
    if(!item||!Number.isFinite(record?.remaining)||record.remaining<0) return null;
    const target=Number.isFinite(record.target)?Math.max(maximum,Math.min(maxFor(person),record.target)):maximum;
    if(energy>=target) return {item,remaining:0,...(target===maximum?{}:{target})};
    if(record.remaining===0) return null;
    return {item,remaining:Math.min(recoverySeconds,record.remaining),...(target===maximum?{}:{target})};
  }

  function tickRest(person,seconds) {
    const rest=person.rest;
    if(!rest?.remaining||seconds<=0) return false;
    const target=rest.target??maximum;
    if(seconds>=rest.remaining-.000001) {
      rest.remaining=0;
      person.energy=Math.max(person.energy,target);
      return true;
    }
    person.energy=clampFor(person,person.energy+Math.max(0,target-person.energy)*seconds/rest.remaining);
    rest.remaining-=seconds;
    return false;
  }

  return {maximum,recoverySeconds,costs,clamp,clampFor,maxFor,farmCost,low,tone,percent,canSpend,spend,startRest,restoreRest,tickRest};
})();
