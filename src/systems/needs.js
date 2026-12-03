'use strict';

const PersonalNeeds = (() => {
  const config={
    initial:{hunger:16,hygiene:90,bladder:20,oral:88,happiness:80},
    hourly:{hunger:2.35,hygiene:-.42,bladder:2.70,oral:-1.15,happiness:-.24},
    digestionPerHour:6,mealDigestion:17,mealRelief:36,drinkUrgency:12,drinkInterval:28,
    urgent:65,exertionPerEnergy:.65,
  };
  const clamp=value=>Math.max(0,Math.min(100,value));
  function restore(raw) {
    const values={};
    for(const [id,value] of Object.entries(config.initial)) values[id]=Number.isFinite(raw?.[id])?clamp(raw[id]):value;
    values.digestion=Number.isFinite(raw?.digestion)?clamp(raw.digestion):0;
    values.lastDrink=Number.isFinite(raw?.lastDrink)&&raw.lastDrink>=0?raw.lastDrink:null;
    return values;
  }
  function advance(values,minutes) {
    if(minutes<=0) return;
    const hours=minutes/60;
    for(const [key,rate] of Object.entries(config.hourly)) values[key]=clamp(values[key]+rate*hours);
    const digested=Math.min(values.digestion,config.digestionPerHour*hours);
    values.bladder=clamp(values.bladder+digested);
    values.digestion-=digested;
  }
  function eat(values) {
    values.hunger=clamp(values.hunger-config.mealRelief);
    values.digestion=clamp(values.digestion+config.mealDigestion);
    values.oral=clamp(values.oral-5);
    values.happiness=clamp(values.happiness+4);
  }
  function drink(values,minutes) {
    if(values.lastDrink!==null&&minutes-values.lastDrink<config.drinkInterval) return false;
    values.lastDrink=minutes;
    values.bladder=clamp(values.bladder+config.drinkUrgency);
    values.happiness=clamp(values.happiness+2);
    return true;
  }
  function exert(values,cost) {
    values.hygiene=clamp(values.hygiene-cost*config.exertionPerEnergy);
  }
  function freshen(values,activity) {
    if(activity==='toilet') values.bladder=3;
    if(activity==='bath') values.hygiene=100;
    if(activity==='brush') values.oral=100;
    values.happiness=clamp(values.happiness+3);
  }
  function rewardHappiness(values,amount) {
    const before=values.happiness;
    values.happiness=clamp(before+amount);
    return values.happiness-before;
  }
  return {config,restore,advance,eat,drink,exert,freshen,rewardHappiness};
})();
