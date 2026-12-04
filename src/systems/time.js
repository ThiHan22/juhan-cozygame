'use strict';

const GameTime = (() => {
  const config={
    minutesPerDay:1440,speeds:{fast:600,normal:1200,relaxed:1800},manualRate:.25,firstMorning:480,morning:360,lampsAt:1080,overnightMs:4200,
    days:['Our New Home','Planting Hope','Our First Business','A Lucky Encounter',
      'Growing Together','Almost There','A Dream Worth Building'],
    periods:[
      {id:'night',name:'Night',start:0,tint:[56,64,112,.29],windows:1},
      {id:'sunrise',name:'Sunrise',start:300,tint:[244,171,103,.18],windows:.25},
      {id:'sun',name:'Daytime',start:420,tint:[255,235,182,.035],windows:0},
      {id:'sunset',name:'Sunset',start:1020,tint:[206,122,97,.21],windows:.72},
      {id:'night',name:'Night',start:1140,tint:[56,64,112,.29],windows:1},
    ],
  };
  const phases=[
    {id:'morning',label:'Morning',at:360,action:'Start Afternoon'},
    {id:'afternoon',label:'Afternoon',at:720,action:'Start Evening'},
    {id:'evening',label:'Evening',at:1020,action:'Finish Evening'},
    {id:'night',label:'Night',at:1260,action:'Sleep until Morning'},
  ];
  const phaseOf=id=>phases.find(phase=>phase.id===id);
  const phaseAt=(minutes,day)=>phases.findLast(phase=>minutes-(day-1)*1440>=phase.at)??phases.at(-1);
  function world(legacy=null) {
    const day=legacy?.lastOvernight??1;
    const phase=phaseOf(legacy?.phase)??(legacy?phaseAt(legacy.minutes,day):phases[0]);
    const minutes=(day-1)*1440+phase.at;
    return {minutes,phase:phase.id,lastOvernight:day,
      elapsed:phaseOf(legacy?.phase)&&Number.isFinite(legacy.elapsed)?legacy.elapsed:Math.max(legacy?.elapsed??legacy?.minutes??minutes,minutes)};
  }
  function step(time,expected) {
    const index=phases.findIndex(phase=>phase.id===time.phase);
    if(time.phase!==expected||index<0||index>=phases.length-1) return false;
    const next=phases[index+1];
    time.phase=next.id;
    time.minutes=(time.lastOvernight-1)*1440+next.at;
    return true;
  }
  const activityMinutes=seconds=>Math.max(0,seconds)*1.2;

  const clockMode=({blocked=false,manual=false}={})=>blocked?'paused':manual?'slow':'normal';
  const clockRate=(speed='normal',mode='normal')=>mode==='paused'?0:
    config.minutesPerDay/(config.speeds[speed]??config.speeds.normal)*(mode==='slow'?config.manualRate:1);
  const gameMinutes=(seconds,speed,mode)=>seconds*clockRate(speed,mode);
  const day=minutes=>1+Math.floor(minutes/config.minutesPerDay);
  const minuteOfDay=minutes=>Math.floor(minutes)%config.minutesPerDay;
  const title=number=>config.days[number-1]??'Life at Sweet Home';
  const midnight=day=>day*config.minutesPerDay;
  const format=minutes=>{
    const time=minuteOfDay(minutes);
    const hours=Math.floor(time/60);
    return `${hours%12||12}:${String(time%60).padStart(2,'0')} ${hours<12?'AM':'PM'}`;
  };
  function restore(data,version) {
    if(version<5) {
      const legacy=Number.isFinite(data.clock)?Math.max(0,data.clock)*2:0;
      const minutes=Math.min(1440*100_000,config.firstMorning+legacy);
      return {minutes,lastOvernight:day(minutes)};
    }
    const raw=data.time;
    if(phaseOf(raw?.phase)&&Number.isSafeInteger(raw?.lastOvernight)&&raw.lastOvernight>0) return world(raw);
    const minutes=Number.isFinite(raw?.minutes)?Math.max(0,Math.min(1440*100_000,raw.minutes)):config.firstMorning;
    const last=Number.isInteger(raw?.lastOvernight)?raw.lastOvernight:day(minutes);
    return {minutes,elapsed:Number.isFinite(raw?.elapsed)?Math.max(minutes,raw.elapsed):minutes,lastOvernight:Math.max(1,Math.min(day(minutes),last))};
  }
  const initial=()=>({minutes:config.firstMorning,elapsed:config.firstMorning,lastOvernight:1});
  function advance(time,seconds,speed,mode) {
    const passed=gameMinutes(Math.max(0,seconds),speed,mode);
    time.elapsed=(time.elapsed??time.minutes)+passed;
    time.minutes+=passed;
    return passed;
  }
  function lightAt(minutes) {
    const time=minutes%config.minutesPerDay;
    const index=config.periods.findLastIndex(entry=>entry.start<=time);
    const current=config.periods[index];
    const next=config.periods[index+1]??config.periods[0];
    const remaining=(config.periods[index+1]?.start??config.minutesPerDay)-time;
    const progress=Math.max(0,1-remaining/60);
    const blend=progress*progress*(3-2*progress);
    const tint=current.tint.map((value,i)=>value+(next.tint[i]-value)*blend);
    return {id:current.id,name:current.name,color:`rgba(${tint.slice(0,3).map(Math.round).join(',')},${tint[3].toFixed(3)})`,
      lamps:time>=config.lampsAt||time<config.morning,
      windows:current.windows+(next.windows-current.windows)*blend};
  }
  function overnight(time,farm,people,completedDay) {
    const nextDay=completedDay+1;
    if(time.lastOvernight!==completedDay||time.phase&&time.phase!=='night') return false;
    const morning=midnight(completedDay)+config.morning;
    if(time.phase) time.phase='morning';
    else time.elapsed=(time.elapsed??time.minutes)+Math.max(0,morning-time.minutes);
    Farm.finishDay(farm);
    for(const person of people) {
      person.energy=CharacterEnergy.maxFor(person);
      person.rest=null;
      person.sleeping=false;
    }
    time.minutes=morning;
    time.lastOvernight=nextDay;
    return true;
  }
  return {config,phases,phaseOf,world,step,activityMinutes,clockMode,clockRate,gameMinutes,day,title,minuteOfDay,midnight,advance,format,initial,restore,lightAt,overnight};
})();
