'use strict';

const MovementSettings = (() => {
  const defaults=Object.freeze({indoorWalk:2.25,outdoorRun:3.2,walkFPS:9,runFPS:11,acceleration:18,deceleration:24});
  const ranges=Object.freeze({
    indoorWalk:[1,4,.05],outdoorRun:[1.4,5,.05],walkFPS:[6,14,.5],runFPS:[8,16,.5],
    acceleration:[6,36,1],deceleration:[8,40,1],
  });
  const actors=['juju','thithi'];
  const record=value=>!!value&&typeof value==='object'&&!Array.isArray(value);
  const validFields=value=>record(value)&&Object.entries(value).every(([key,number])=>
    Object.hasOwn(ranges,key)&&Number.isFinite(number)&&number>=ranges[key][0]&&number<=ranges[key][1]);
  const valid=value=>record(value)&&Object.entries(value).every(([key,fields])=>
    key==='shared'||actors.includes(key)?validFields(fields):false);
  function resolve(id,...documents) {
    const result={...defaults};
    for(const doc of documents) Object.assign(result,doc?.shared,doc?.[id]);
    return result;
  }
  function pace(settings,zone,running,carrying) {
    const walking=settings.indoorWalk*(zone==='house'?1:1.08);
    return carrying?walking*.8:running?Math.max(walking,settings.outdoorRun):walking;
  }
  function advance(speed,target,remaining,settings,dt) {
    const goal=Math.min(target,Math.sqrt(2*settings.deceleration*Math.max(0,remaining)));
    const rate=goal>speed?settings.acceleration:settings.deceleration;
    const next=speed+Math.sign(goal-speed)*Math.min(Math.abs(goal-speed),rate*dt);
    return {speed:next,distance:Math.min(remaining,(speed+next)*.5*dt)};
  }
  return {defaults,ranges,valid,resolve,pace,advance};
})();
