'use strict';

const Kitchen = (() => {
  const config={maxStock:9999,energy:6,portions:2,diningSeconds:3.3};
  const recipes={
    soup:{name:'Tomato soup',needs:{tomato:1,carrot:1},seconds:[1,2.4,2.2,5,1.4]},
    stew:{name:'Potato stew',needs:{potato:1,carrot:1,tomato:1},seconds:[1.2,2.5,3,6,1.4]},
    grilled:{name:'Grilled fish',needs:{common:1,seasoning:1},seconds:[1.3,2.3,2,5.3,1.4]},
    spicy:{name:'Spicy fish',needs:{common:1,chili:1,cucumber:1},seconds:[1.1,2.8,2.6,5.3,1.6]},
    salad:{name:'Vegetable salad',needs:{cucumber:1,tomato:1,carrot:1},seconds:[1.1,2.4,3,1.1,1.4]},
    rice:{name:'Rice and tea',needs:{rice:1},seconds:[.8,1.1,.5,3.5,1]},
  };
  const phases=['Gather ingredients','Wash ingredients','Chop ingredients','Cook','Portion and serve'];
  const locations={basket:'Basket',pantry:'General storage',fridge:'Refrigerator'};
  const starters={pantry:{rice:3,seasoning:2},fridge:{tomato:1,carrot:1,potato:1}};
  const actors=['juju','thithi'];
  const mealIds=['breakfast','lunch','dinner'];
  const items={
    ...Object.fromEntries(Object.entries(Farm.catalog).map(([id,value])=>[id,{name:value.name,category:'Vegetables',fridge:true}])),
    ...Object.fromEntries(Object.entries(Fishing.fish).map(([id,value])=>[id,{name:value.name,category:'Fish',fridge:true}])),
    ...Object.fromEntries(Object.entries(Farm.crops).map(([id,value])=>[`seed-${id}`,{name:`${value.name} seeds`,category:'Seeds and supplies'}])),
    ...Object.fromEntries(Object.entries(recipes).map(([id,value])=>[`meal-${id}`,{name:`${value.name} portion`,category:'Prepared meals',fridge:true}])),
    rice:{name:'Dry rice',category:'Dry ingredients'},seasoning:{name:'Seasoning',category:'Dry ingredients'},
    oil:{name:'Cooking oil',category:'Dry ingredients'},
    'meal-market':{name:'Market meal portion',category:'Prepared meals',fridge:true},
    'laundry-soap':{name:'Laundry soap',category:'Seeds and supplies'},
    'dish-soap':{name:'Dishwashing soap',category:'Seeds and supplies'},
    'dog-food':{name:'Dog food',category:'Seeds and supplies'},
    wood:{name:'Wood',category:'Repair materials'},stone:{name:'Stone',category:'Repair materials'},
    nails:{name:'Nails',category:'Repair materials'},hammer:{name:'Hammer',category:'Outdoor gear'},
  };
  const initial=()=>({stock:{basket:{},pantry:{...starters.pantry},fridge:{...starters.fridge}},job:null,cooked:0});
  const isMaterial=id=>['wood','stone','nails'].includes(id);
  const quantity=value=>Number.isSafeInteger(value)?Math.max(0,Math.min(config.maxStock,value)):0;

  function restore(raw) {
    if(!raw?.stock) return initial();
    const state={stock:{basket:{},pantry:{},fridge:{}},job:null,cooked:Number.isSafeInteger(raw.cooked)&&raw.cooked>=0?raw.cooked:0};
    for(const place of Object.keys(locations)) for(const id of Object.keys(items)) {
      if(place==='fridge'&&!items[id].fridge) continue;
      const count=quantity(raw.stock[place]?.[id]);
      if(count) state.stock[place][id]=count;
    }
    const job=raw.job;
    if(!job||!Object.hasOwn(recipes,job.recipe)||!actors.includes(job.worker)) return state;
    const step=Number.isInteger(job.step)?Math.max(0,Math.min(phases.length,job.step)):0;
    state.job={recipe:job.recipe,worker:job.worker,mode:job.mode==='manual'?'manual':'auto',
      meal:mealIds.includes(job.meal)?job.meal:null,step,progress:Math.max(0,Math.min(recipes[job.recipe].seconds[step]??0,Number(job.progress)||0)),
      source:job.source==='fridge'?'fridge':'pantry',
      reserved:Array.isArray(job.reserved)?job.reserved.filter(entry=>Object.hasOwn(items,entry?.id)&&
        Object.hasOwn(locations,entry?.place)&&quantity(entry.count)>0).map(entry=>({id:entry.id,place:entry.place,count:quantity(entry.count)})):[],
      fetched:['fridge','pantry'].filter(place=>job.fetched?.includes?.(place)),
      helper:actors.includes(job.helper?.id)&&job.helper.id!==job.worker?
        {id:job.helper.id,leg:job.helper.leg==='stove'?'stove':'storage',kind:job.helper.kind==='table'?'table':'ingredients'}:null,
      helped:job.helped===true};
    return state;
  }

  function counter(state,context,place,id) {
    if(place==='basket') {
      if(Object.hasOwn(Farm.catalog,id)) return [context.farm.harvest,id];
      if(Object.hasOwn(Fishing.fish,id)) return [context.fishing.inventory,id];
      if(id.startsWith('seed-')) return [context.farm.seeds,id.slice(5)];
    }
    return [state.stock[place],id];
  }
  function amount(state,context,place,id) {
    if(isMaterial(id)) {
      const total=context.materials?.()[id]??0;
      const stored=Math.min(total,quantity(state.stock.pantry[id]));
      return place==='basket'?total-stored:place==='pantry'?stored:0;
    }
    const [bank,key]=counter(state,context,place,id);
    return quantity(bank[key]);
  }
  function change(state,context,place,id,delta) {
    const [bank,key]=counter(state,context,place,id);
    bank[key]=quantity(bank[key])+delta;
    if(delta<0&&place==='basket'&&Object.hasOwn(Farm.catalog,id))
      context.takeCrop?.(id,-delta);
  }
  const capacity=(place,id)=>place==='basket'&&id.startsWith('seed-')?99:config.maxStock;
  const accepts=(place,id)=>Object.hasOwn(locations,place)&&Object.hasOwn(items,id)&&(place!=='fridge'||items[id].fridge);
  function deposit(state,context,place,id,count) {
    if(!accepts(place,id)||!Number.isSafeInteger(count)||count<1||
      amount(state,context,place,id)+count>capacity(place,id)) return false;
    if(id==='hammer') return place==='basket'&&!!context.addHammer?.(count);
    if(isMaterial(id)) return place==='basket'&&!!context.addMaterial?.(id,count);
    change(state,context,place,id,count);
    return true;
  }
  function withdraw(state,context,place,id,count) {
    if(!accepts(place,id)||isMaterial(id)||!Number.isSafeInteger(count)||count<1||
      amount(state,context,place,id)<count) return false;
    change(state,context,place,id,-count);
    return true;
  }
  function transfer(state,context,from,to,id,count) {
    if(from===to||!Object.hasOwn(locations,from)||!Object.hasOwn(locations,to)||!Object.hasOwn(items,id)||
       (to==='fridge'&&!items[id].fridge)) return false;
    if(!Number.isSafeInteger(count)||count<1||amount(state,context,from,id)<count||
      amount(state,context,to,id)+count>capacity(to,id)) return false;
    if(isMaterial(id)) {
      state.stock.pantry[id]=amount(state,context,'pantry',id)+(to==='pantry'?count:-count);
    } else {
      change(state,context,from,id,-count);
      change(state,context,to,id,count);
    }
    return true;
  }
  function stockFor(state,context,id) {
    return Object.keys(locations).reduce((sum,place)=>sum+amount(state,context,place,id),0);
  }
  const canCook=(state,context,id)=>Object.hasOwn(recipes,id)&&
    Object.entries(recipes[id].needs).every(([item,count])=>stockFor(state,context,item)>=count);

  function mealsFromStock(state,context,limit,removed) {
    const ingredients={};
    const available=id=>stockFor(state,context,id)-(removed?.id===id?removed.count:0);
    let prepared=0;
    for(const id of [...Object.keys(recipes),'market']) {
      prepared+=Math.floor(Math.max(0,available(`meal-${id}`))/config.portions);
    }
    if(prepared>=limit) return limit;
    const plans=Object.values(recipes).map(recipe=>Object.entries(recipe.needs));
    for(const plan of plans) for(const [id] of plan) ingredients[id]??=available(id);
    function cookMore(left) {
      if(!left) return 0;
      let best=0;
      for(const plan of plans) {
        if(!plan.every(([id,count])=>ingredients[id]>=count)) continue;
        for(const [id,count] of plan) ingredients[id]-=count;
        best=Math.max(best,1+cookMore(left-1));
        for(const [id,count] of plan) ingredients[id]+=count;
        if(best===left) break;
      }
      return best;
    }
    return prepared+cookMore(limit-prepared);
  }

  function start(state,context,recipe,worker,mode,meal) {
    if(state.job||!canCook(state,context,recipe)) return false;
    const reserved=[];
    let fromFridge=false;
    for(const [id,quantity] of Object.entries(recipes[recipe].needs)) {
      let need=quantity;
      for(const place of ['fridge','pantry','basket']) {
        const taken=Math.min(need,amount(state,context,place,id));
        if(!taken) continue;
        reserved.push({id,place,count:taken});
        change(state,context,place,id,-taken);
        fromFridge||=place==='fridge';
        need-=taken;
      }
    }
    state.job={recipe,worker,mode,meal,step:0,progress:0,source:fromFridge?'fridge':'pantry',reserved,fetched:[],helper:null,helped:false};
    return true;
  }
  function pickupLocations(job) {
    const sources=['fridge','pantry'].filter(place=>job.reserved.some(item=>item.place===place));
    return sources.length?sources:[job.source];
  }
  function progress(job,seconds) {
    if(!job||job.step>=phases.length) return false;
    job.progress+=seconds;
    if(job.progress+1e-8<recipes[job.recipe].seconds[job.step]) return false;
    job.step++;
    job.progress=0;
    return true;
  }
  function finish(state,routine) {
    const job=state.job;
    if(!job||job.step<phases.length) return null;
    const meal=routine.meals[job.meal];
    if(meal&&meal.status!=='completed'&&!meal.portions) {
      meal.recipe=job.recipe;
      meal.portions=config.portions;
      if(meal.status!=='required') meal.status='available';
    } else {
      const id=`meal-${job.recipe}`;
      const fridge=state.stock.fridge;
      fridge[id]=Math.min(config.maxStock,(fridge[id]??0)+config.portions);
    }
    state.job=null;
    state.cooked++;
    return job;
  }
  function fromFridge(state,routine,id) {
    const meal=routine.meals[id];
    if(meal.portions) return true;
    const recipe=[...Object.keys(recipes),'market'].find(key=>(state.stock.fridge[`meal-${key}`]??0)>=config.portions);
    if(!recipe) return false;
    state.stock.fridge[`meal-${recipe}`]-=config.portions;
    meal.recipe=recipe;
    meal.portions=config.portions;
    return true;
  }
  function completeMeal(state,id,people) {
    const meal=state.meals[id];
    if(!meal||meal.status==='completed'||meal.portions!==2||meal.attendance.length!==2) return false;
    meal.portions=0;
    meal.status='completed';
    for(const person of people) person.energy=CharacterEnergy.clamp(person.energy+DailyRoutine.config.meals[id].energy);
    return true;
  }

  return {config,recipes,phases,locations,items,initial,restore,amount,capacity,deposit,withdraw,transfer,canCook,mealsFromStock,start,pickupLocations,progress,finish,fromFridge,completeMeal};
})();
