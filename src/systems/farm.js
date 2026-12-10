'use strict';

const Farm = (() => {
  const {minutesPerDay}=GameTime.config;
  const moisturePerPour=1;
  const watering={capacity:10,lowAt:2,refillSeconds:3};
  const crops={
    tomato:{seconds:45,name:'Tomato',days:3,seedPrice:10,yield:5,price:15,color:'#d96f59',seed:'#e8cca0',leaf:'#789051'},
    potato:{seconds:30,name:'Potato',days:2,seedPrice:5,yield:3,price:10,color:'#bc965f',seed:'#ba9b74',leaf:'#718e62'},
    carrot:{seconds:35,name:'Carrot',days:2,seedPrice:5,yield:3,price:12,color:'#e09250',seed:'#9f7c58',leaf:'#81a16c'},
    cucumber:{seconds:50,name:'Cucumber',days:3,seedPrice:8,yield:4,price:12,color:'#7c9c67',seed:'#e8ddac',leaf:'#77995f'},
    cabbage:{seconds:30,name:'Cabbage',days:2,seedPrice:5,yield:3,price:10,color:'#8aa45e',seed:'#795d49',leaf:'#79905d'},
    'mung-bean':{seconds:40,name:'Mung Bean',days:3,seedPrice:9,yield:4,price:11,color:'#7d8c51',seed:'#8b9561',leaf:'#789353'},
    onion:{seconds:40,name:'Onion',days:3,seedPrice:8,yield:4,price:11,color:'#c59565',seed:'#716054',leaf:'#6e945d'},
    chili:{seconds:35,name:'Chili',days:3,seedPrice:8,yield:6,price:8,color:'#c85e42',seed:'#e1b777',leaf:'#759059'},
  };
  const special={
    peanut:{seconds:50,name:'Peanut',days:3,seedPrice:12,yield:5,price:12,color:'#ca8f60',seed:'#9c584a',leaf:'#739752',requires:'oilPress'},
    chickpea:{seconds:45,name:'Chickpea',days:3,seedPrice:12,yield:5,price:12,color:'#c7ac72',seed:'#d5b372',leaf:'#779057',requires:'oilPress'},
    sesame:{seconds:50,name:'Sesame',days:3,seedPrice:14,yield:6,price:11,color:'#e1cf91',seed:'#e8d495',leaf:'#7c925c',requires:'oilPress'},
    paddy:{seconds:60,name:'Paddy Rice',days:3,seedPrice:12,yield:6,price:10,color:'#c6a45e',seed:'#bf9b60',leaf:'#809454',requires:'riceMill'},
  };
  const catalog={...crops,...special,eggplant:{seconds:25,name:'Eggplant',days:3,yield:1,price:12,color:'#84617d',seed:'#c39e72',leaf:'#809269'}};
  const legacySeconds={chili:22,tomato:27,eggplant:32};
  const previousSeconds={potato:18,carrot:16,tomato:20,cucumber:22,chili:15,eggplant:25};
  const v30Seconds={chili:60,peanut:55,chickpea:50,sesame:60};
  const starter={tomato:2,potato:2,carrot:2,cucumber:1,chili:1};
  const duration=crop=>catalog[crop].seconds;
  const savedDayDuration=crop=>catalog[crop].days*minutesPerDay;
  function restorePlot(stored,version=Infinity) {
    if(stored?.soil!=='tilled') return empty('untilled');
    const crop=Object.hasOwn(catalog,stored.crop)?stored.crop:null;
    if(!crop) return {...empty('tilled'),...(stored.harvested===true?{harvested:true}:{}),
      ...(Object.hasOwn(catalog,stored.lastCrop)?{lastCrop:stored.lastCrop}:{})};
    const old=version<4?legacySeconds[crop]??savedDayDuration(crop):version<12?savedDayDuration(crop):
      version<23?(previousSeconds[crop]??v30Seconds[crop]??duration(crop)):
      version<31?(v30Seconds[crop]??duration(crop)):duration(crop);
    const progress=Number.isFinite(stored.growth)?Math.max(0,Math.min(old,stored.growth)):0;
    const total=duration(crop);
    const growth=old===total?progress:progress*total/old;
    return {soil:'tilled',crop,growth,moisture:stored.moisture>0||growth>0?1:0};
  }
  const seedOptions=state=>Object.entries(catalog).filter(([id])=>Object.hasOwn(crops,id)||state.seeds[id]>0);
  function discover(state) {
    if(state.discovered) return false;
    for(const [id,qty] of Object.entries(starter)) state.seeds[id]=Math.min(99,state.seeds[id]+qty);
    state.discovered=true;
    return true;
  }
  const startingPlots=8;
  let fieldCount=startingPlots;
  const field={x:18.05,y:3.62,rows:2,columns:5,columnStep:2.72,rowStep:3.05};
  // The IDs and save indices stay stable when the field layout changes.
  const beds=Array.from({length:field.rows*field.columns},(_,index)=>({
    id:`bed-${index+1}`,type:'plot',x:field.x+(index%field.columns)*field.columnStep,
    y:field.y+Math.floor(index/field.columns)*field.rowStep,w:1.62,d:1.52,blocks:()=>index<fieldCount,
  }));
  const tools = [
    { id: 'hands', label: 'Hands', key: '1' },
    { id: 'hoe', label: 'Hoe', key: '2' },
    { id: 'seed', label: 'Seeds', key: '3' },
    { id: 'water', label: 'Watering can', key: '4' },
    { id: 'inspect', label: 'Inspect', key: '5' },
    { id: 'rod', label: 'Fishing rod', key: '6' },
  ];
  const chores = [
    { id:'till', label:'Till a plot', room:'Garden', tool:'hoe' },
    { id:'plant', label:'Plant a seed', room:'Garden', tool:'seed' },
    { id:'water', label:'Water a crop', room:'Garden', tool:'water' },
    { id:'harvest', label:'Harvest a crop', room:'Garden', tool:'hands' },
  ];
  const plots = beds.map((bed,i) => ({id:bed.id,target:bed.id,label:`Tend plot ${i+1}`,bubble:24,kind:'plot'}));
  const empty = soil => ({ soil, crop:null, growth:0, moisture:0 });
  const growthStages=['seed','sprout','growing','mature','harvestable'];
  const stageNames={untilled:'Packed soil',tilled:'Tilled soil',seed:'Seed',sprout:'Sprout',
    growing:'Young plant',mature:'Mid-growth',harvestable:'Ready to pick'};
  const initial = (plotCount=beds.length) => ({
    plotCount,
    plots:beds.map(() => empty('untilled')),
    seeds:Object.fromEntries(Object.keys(catalog).map(id=>[id,0])),
    harvest:Object.fromEntries(Object.keys(catalog).map(id=>[id,0])),
    discovered:false,
    milestones:[], water:watering.capacity, money:0, totalHarvested:0,
  });
  function waterStatus(state) {
    const {lowAt}=watering;
    const capacity=state.waterCapacity??watering.capacity;
    const remaining=state.water;
    return {remaining,capacity,fraction:remaining/capacity,low:remaining<=lowAt,full:remaining>=capacity};
  }
  function refillWater(state,limit=waterStatus(state).capacity) {
    if(state.water>=limit) return false;
    state.water=limit;
    return true;
  }
  function restoreField(raw,plots) {
    const lastUsed=plots.findLastIndex(plot=>plot.soil==='tilled')+1;
    return Math.min(beds.length,Math.max(startingPlots,lastUsed,Number.isInteger(raw)?raw:0));
  }
  function useTerrain(state) {
    fieldCount=state.terrain?0:state.plotCount;
    FarmTerrain.use(state.terrain);
  }
  function convertTerrain(state) {
    if(state.terrain) return;
    state.terrain=FarmTerrain.restore(null,state.plots);
    delete state.plots;
    delete state.plotCount;
  }
  const plotAt=(state,key)=>typeof key==='number'?state.plots?.[key]:
    state.terrain?(FarmTerrain.open(state.terrain,key)?FarmTerrain.record(state.terrain,key)?.plot??empty('untilled'):null):
      state.plots?.[indexOf(key)];
  const entries=state=>state.terrain?FarmTerrain.entries(state.terrain):state.plots.map((plot,index)=>[index,plot]);
  const planted=(state,crop)=>entries(state).filter(([,plot])=>plot.crop===crop).length;
  const capacity=crop=>FarmTerrain.limits[crop]??Infinity;
  const canPlant=(state,crop)=>planted(state,crop)<capacity(crop);
  const target=key=>typeof key==='number'?plots[key]:FarmTerrain.target(key);
  const name=key=>typeof key==='number'?`Plot ${key+1}`:`Field tile ${FarmTerrain.label(key)}`;
  function stage(plot) {
    if (!plot.crop) return plot.soil;
    const ratio = plot.growth / duration(plot.crop);
    if (ratio >= 1) return 'harvestable';
    if (ratio >= .75) return 'mature';
    if (ratio >= .50) return 'growing';
    if (ratio >= .25) return 'sprout';
    return 'seed';
  }
  const plotActions={untilled:{id:'till',tool:'hoe'},tilled:{id:'plant',tool:'seed'},
    harvestable:{id:'harvest',tool:'hands'},dry:{id:'water',tool:'water'}};
  function plotAction(plot) {
    return plotActions[stage(plot)]??(plot.moisture>0?null:plotActions.dry);
  }
  function describe(plot) {
    const phase=stage(plot);
    const crop=plot.crop?catalog[plot.crop]:null;
    const ready=phase==='harvestable';
    const soil=plot.moisture>0?'damp':crop&&!ready?'dry':phase==='untilled'?'packed':'loose';
    const title=crop?`${crop.name} · ${stageNames[phase]}`:plot.harvested?'Harvested soil':stageNames[phase];
    const remaining=crop&&!ready&&plot.moisture>0?Math.ceil(duration(plot.crop)-plot.growth):null;
    const advice=ready?'Ready to harvest.':remaining!==null?`${crop.name} — Ready in ${remaining}s`:
      soil==='dry'?'Water once to start growth.':phase==='untilled'?
        'Break up the soil with the hoe.':'Choose a seed to plant.';
    const symbol=ready?'hands':soil==='dry'?'water':soil==='damp'?'inspect':phase==='untilled'?'hoe':'seed';
    return {phase,soil,title,advice,symbol,ready,remaining,percentage:crop?Math.min(100,Math.floor(plot.growth/duration(plot.crop)*100)):0};
  }
  function tick(state, seconds) {
    let changed = false;
    for (const [,plot] of entries(state)) {
      if (!plot.crop || !plot.moisture || stage(plot)==='harvestable') continue;
      const prior=stage(plot);
      plot.growth=Math.min(duration(plot.crop),plot.growth+Math.max(0,seconds));
      changed ||= prior!==stage(plot);
    }
    return changed;
  }
  function finishDay(state) {
    state.milestones.length=0;
  }
  function apply(state,index,tool,crop,energy=CharacterEnergy.maximum,owner,reduction=0,seeds=null) {
    const dynamic=typeof index==='string'&&!!state.terrain;
    const plot=plotAt(state,index);
    if(!plot||!dynamic&&(index<0||index>=state.plotCount)) return {text:'Clear the obstacle or choose an open farm tile.',error:true};
    const action=plotAction(plot);
    if(!action) return {text:'The soil is still damp. This crop is growing.',error:false};
    if(!dynamic&&!ContextActions.allowed(owner,action.id)) return {text:ContextActions.hint(action.id,action.id+' this plot'),error:true};
    if (tool!==action.tool) return {text:{
      hoe:'This plot needs the hoe first.',seed:'Pick a seed to plant in the tilled soil.',
      hands:'This crop is ready. Harvest it with Hands.',water:plot.moisture?'It’s growing. Come back when the crop is ready.':'This crop needs water.',
    }[action.tool],error:true};
    if(tool==='seed'&&(!Object.hasOwn(catalog,crop)||!(seeds?seeds.amount(crop):state.seeds[crop]))) return {text:'This seed packet is empty. Refill it at the tool shed.',error:true};
    if(tool==='seed'&&dynamic&&!canPlant(state,crop)) {
      return {text:`You have ${capacity(crop)} ${catalog[crop].name.toLowerCase()} tiles planted. Harvest one or choose another seed.`,error:true};
    }
    if(tool==='water'&&!state.water) return {text:'The watering can is empty. Refill it at the pond.',error:true};
    const milestone=action.id;
    const cost=CharacterEnergy.farmCost(CharacterEnergy.costs.farm[milestone],reduction);
    if(energy<cost) return {needsEnergy:true};
    let text;
    let harvested=0;
    if(tool==='hoe') {
      if(dynamic&&!FarmTerrain.till(state.terrain,index,plot)) return {text:'This tile is already prepared.',error:true};
      plot.soil='tilled';
      text='The soil is loose and ready for seeds.';
    } else if(tool==='seed') {
      if(seeds) seeds.spend(crop);
      else state.seeds[crop]--;
      plot.crop=crop;
      delete plot.harvested;
      delete plot.lastCrop;
      text=`${catalog[crop].name} seeds planted. Give them a drink to start growing.`;
    } else if(tool==='water') {
      state.water--;
      plot.moisture=moisturePerPour;
      text='Watered. It will grow while we play.';
    } else {
      const entry=catalog[plot.crop];
      state.totalHarvested+=entry.yield;
      if(dynamic) Object.assign(plot,empty('tilled'),{harvested:true,lastCrop:plot.crop});
      else state.plots[index]=empty('tilled');
      text=`${entry.yield} × ${entry.name} in hand.`;
      harvested=entry.yield;
    }
    if (!state.milestones.includes(milestone)) state.milestones.push(milestone);
    return {text,milestone,cost,yield:harvested};
  }
  const indexOf = id => beds.findIndex(bed => bed.id===id);
  return {watering,waterStatus,refillWater,startingPlots,restoreField,setField:useTerrain,convertTerrain,plotAt,entries,target,name,capacity,canPlant,planted,crops,special,catalog,moisturePerPour,starter,duration,restorePlot,seedOptions,discover,field,beds,tools,plots,chores,initial,stage,plotAction,stageNames,growthStages,describe,tick,finishDay,apply,indexOf};
})();
