'use strict';

const Kitchen = (() => {
  const config={maxStock:9999,energy:6,portions:2,diningSeconds:3.3,sharedMealHappiness:2,cookingWater:3};
  const recipes={
    soup:{name:'Tomato soup',needs:{tomato:1,carrot:1},seconds:5},
    stew:{name:'Potato stew',needs:{potato:1,carrot:1,tomato:1},seconds:7},
    grilled:{name:'Grilled fish',needs:{fish:1,seasoning:1},seconds:6},
    spicy:{name:'Spicy fish',needs:{fish:1,chili:1,cucumber:1},seconds:7},
    salad:{name:'Vegetable salad',needs:{cucumber:1,tomato:1,carrot:1},seconds:4},
    tomatoSalad:{name:'Tomato salad',needs:{tomato:2,chili:1},seconds:4},
    rice:{name:'Rice and tea',needs:{rice:1},seconds:3.5},
    ...Production.meals,
  };
  const tea={drink:'milk-tea',snack:'tea-snack',seconds:9,happiness:2,prices:{'milk-tea':8,'tea-snack':6}};
  const locations={pantry:'Main Storage',fridge:'Refrigerator',juju:'Juju’s bag',thithi:'Thihan’s bag'};
  const starters={rice:3,seasoning:2,tomato:1,carrot:1,potato:1};
  const legacySeconds={steamed:15,mohinga:30};
  const mealIds=['breakfast','lunch','dinner'];
  const items={
    ...PlantResources.items,
    ...Object.fromEntries(Object.entries(Production.goods).map(([id,good])=>[id,{...good,category:good.dry?'Seeds and supplies':'Farm products',fridge:!good.dry}])),
    ...Object.fromEntries(Object.entries(Farm.catalog).map(([id,value])=>[id,{name:value.name,category:'Vegetables',fridge:true}])),
    ...Object.fromEntries(Object.entries(Fishing.fish).map(([id,value])=>[id,{name:value.name,category:'Fish',fridge:true}])),
    fish:{name:'Freshwater fish',category:'Fish',fridge:true},
    ...Object.fromEntries(Object.entries(Farm.catalog).map(([id,value])=>[`seed-${id}`,{name:`${value.name} seeds`,category:'Seeds and supplies'}])),
    ...Object.fromEntries(Object.entries(recipes).map(([id,value])=>[`meal-${id}`,{name:`${value.name} portion`,category:'Prepared meals',fridge:true}])),
    water:{name:'Water',category:'Dry ingredients'},
    rice:{name:'Dry rice',category:'Dry ingredients'},seasoning:{name:'Seasoning',category:'Dry ingredients'},
    oil:{name:'Cooking oil',category:'Dry ingredients'},
    'market-meat':{name:'Market Meat',category:'Meat',fridge:true},
    'milk-tea':{name:'Milk tea',category:'Prepared meals'},
    'tea-snack':{name:'Steamed beans',category:'Prepared meals'},
    'meal-market':{name:'Market meal portion',category:'Prepared meals',fridge:true},
    'laundry-soap':{name:'Laundry soap',category:'Seeds and supplies'},
    'dish-soap':{name:'Dishwashing soap',category:'Seeds and supplies'},
    'dog-food':{name:'Dog food',category:'Seeds and supplies'},
    wood:{name:'Wood',category:'Repair materials'},stone:{name:'Stone',category:'Repair materials'},
    grass:{name:'Cut grass',category:'Materials',stackLimit:30},
    nails:{name:'Nails',category:'Repair materials'},hammer:{name:'Hammer',category:'Outdoor gear'},
  };
  const initial=()=>({bags:true,stock:{juju:{},thithi:{},pantry:{...starters}},
    job:null,extraJobs:[],jobSerial:0,ready:null,extraReady:[],gift:null,serial:0,cooked:0});
  const destination=context=>context?.owner??'juju';
  const connectedSources=context=>[destination(context),'pantry'];
  function teaStock(state,context,id=tea.drink) {
    return connectedSources(context).reduce((count,place)=>count+amount(state,context,place,id),0);
  }
  function serveTea(state,context,servings,snack=false) {
    if(![1,2].includes(servings)) return false;
    const items={[tea.drink]:servings,...(snack?{[tea.snack]:servings}:{})};
    if(Object.entries(items).some(([id,count])=>teaStock(state,context,id)<count)) return false;
    for(const [id,count] of Object.entries(items)) {
      let remaining=count;
      for(const place of connectedSources(context)) {
        const use=Math.min(remaining,amount(state,context,place,id));
        if(use&&withdraw(state,context,place,id,use)) remaining-=use;
      }
    }
    return true;
  }

  const stockPlace=place=>place==='fridge'?'pantry':place;
  const isMaterial=id=>['wood','stone','nails'].includes(id);
  const isFish=id=>id==='fish'||Object.hasOwn(Fishing.fish,id);
  const quantity=value=>Number.isSafeInteger(value)?Math.max(0,Math.min(config.maxStock,value)):0;

  const jobs=state=>[state.job,...state.extraJobs].filter(Boolean);
  const portionCount=count=>count===1?1:config.portions;
  const readyBatches=state=>[state.ready,...state.extraReady].filter(Boolean);
  const slotLimit=context=>Upgrades.value(context.upgrades,'kitchen-slots');
  const hasSpace=(state,context)=>jobs(state).length+readyBatches(state).length<slotLimit(context);
  const jobById=(state,id)=>id===undefined?state.job:jobs(state).find(job=>job.id===id);
  function addJob(state,job) {
    if(state.job) state.extraJobs.push(job);
    else state.job=job;
  }
  function dropJob(state,id) {
    if(state.job?.id===id) state.job=state.extraJobs.shift()??null;
    else state.extraJobs=state.extraJobs.filter(job=>job.id!==id);
  }
  function addReady(state,batch) {
    if(state.ready) state.extraReady.push(batch);
    else state.ready=batch;
  }
  function takeReady(state) { state.ready=state.extraReady.shift()??null; }

  function restore(raw,prepaid=false,legacySteps=false) {
    if(!raw?.stock) return initial();
    const state=initial();
    state.stock=BagInventory.bank();
    state.cooked=BagInventory.count(raw.cooked);
    for(const place of BagInventory.places) for(const id of Object.keys(items)) {
      const count=BagInventory.count(raw.stock[place]?.[id]);
      if(count&&!isFish(id)&&id!=='hammer') state.stock[place][id]=count;
    }
    state.serial=Number.isSafeInteger(raw.serial)&&raw.serial>=0?raw.serial:0;
    for(const saved of [raw.ready,...(Array.isArray(raw.extraReady)?raw.extraReady:[])].slice(0,3)) {
      if(!saved||!validMeal(saved.recipe)||!/^meal-batch-[1-9]\d{0,12}$/.test(saved.id)||
        readyBatches(state).some(batch=>batch.id===saved.id)) continue;
      const held=!state.ready&&saved.place==='hand';
      addReady(state,{id:saved.id,recipe:saved.recipe,meal:mealIds.includes(saved.meal)?saved.meal:null,
        portions:portionCount(saved.portions),place:held?'hand':'stove',delivery:held&&saved.delivery===true,shared:saved.shared===true,
        requested:!state.ready&&!held&&saved.shared===true&&saved.requested===true});
      state.serial=Math.max(state.serial,Number(saved.id.slice(11)));
    }
    if(validCarryId(raw.gift)) state.gift=raw.gift;
    state.jobSerial=Number.isSafeInteger(raw.jobSerial)&&raw.jobSerial>=0?raw.jobSerial:0;
    for(const job of [raw.job,...(Array.isArray(raw.extraJobs)?raw.extraJobs:[])].slice(0,3)) {
      if(!job||!Object.hasOwn(recipes,job.recipe)||(job.worker!=='juju'&&!(legacySteps&&job.worker==='thithi'))) continue;
      const id=/^cook-job-[1-9]\d{0,12}$/.test(job.id)?job.id:`cook-job-${++state.jobSerial}`;
      if(jobs(state).some(saved=>saved.id===id)) continue;
      state.jobSerial=Math.max(state.jobSerial,Number(id.slice(9)));
      const seconds=Number.isFinite(job.duration)&&job.duration>0?job.duration:legacySeconds[job.recipe]??recipes[job.recipe].seconds;
      const progress=Math.max(0,Number(job.progress)||0);
      const legacy=legacySteps||Number.isInteger(job.step);
      const restored={id,recipe:job.recipe,worker:'juju',meal:mealIds.includes(job.meal)?job.meal:null,
        duration:seconds,progress:Math.min(seconds,legacy?seconds*(Math.max(0,Math.min(5,Number(job.step)||0))+Math.min(.99,progress/8))/5:progress),
        reserved:Array.isArray(job.reserved)?job.reserved.filter(entry=>Object.hasOwn(items,entry?.id)&&
          Object.hasOwn(locations,entry?.place)&&quantity(entry.count)>0).map(entry=>({id:entry.id,place:entry.place,count:quantity(entry.count)})):[],
        fishId:/^fish-[1-9]\d{0,13}$/.test(job.fishId)?job.fishId:null,
        prepaid:prepaid||job.prepaid===true,paused:job.paused===true,autonomous:job.autonomous===true};
      if(job.escrow===true) restored.escrow=true;
      if(validCarryId(job.giftId)) {
        restored.giftId=job.giftId;
        restored.giftUse=Object.fromEntries(Object.entries(recipes[job.recipe].needs).flatMap(([id,count])=>{
          const used=quantity(job.giftUse?.[id]);
          return used?[[id,Math.min(count,used)]]:[];
        }));
      }
      addJob(state,restored);
    }
    return state;
  }

  function amount(state,context,place,id) {
    const source=stockPlace(place);
    if(isFish(id)) return Fishing.at(context.fishing,source).filter(item=>id==='fish'||item.species===id).length;
    const total=BagInventory.count(state.stock[source]?.[id]);
    if(!total) return 0;
    // Older cooking jobs kept reserved units in the source stock.
    const reserved=jobs(state).filter(job=>!job.prepaid&&!job.escrow).flatMap(job=>job.reserved)
      .filter(entry=>entry.place===source&&entry.id===id).reduce((sum,entry)=>sum+entry.count,0);
    return Math.max(0,total-reserved);
  }
  function change(state,place,id,delta) {
    const bank=state.stock[stockPlace(place)];
    bank[id]=BagInventory.count(bank[id])+delta;
  }
  const produceUsed=(state,context,place)=>BagInventory.total(state,context,stockPlace(place));
  const produceLimit=(context,place)=>BagInventory.capacity(stockPlace(place),context.upgrades);
  const produceRoom=(state,context,place,count)=>produceUsed(state,context,place)+count<=produceLimit(context,place);
  function moveFish(state,context,id,from,to) {
    const target=stockPlace(to);
    return BagInventory.places.includes(target)&&produceRoom(state,context,target,1)&&
      Fishing.move(context.fishing,id,stockPlace(from),target);
  }
  const accepts=(place,id)=>Object.hasOwn(locations,place)&&Object.hasOwn(items,id)&&(place!=='fridge'||items[id].fridge);
  const portableStock=id=>Object.hasOwn(items,id)&&!isFish(id)&&id!=='hammer';
  const portable=id=>portableStock(id)&&!isMaterial(id);
  function canDeposit(state,context,place,id,count) {
    return accepts(place,id)&&Number.isSafeInteger(count)&&count>0&&
      (id==='hammer'?BagInventory.owners.includes(place)&&count===1:
        (!isFish(id)||Object.hasOwn(Fishing.legacy,id))&&produceRoom(state,context,place,count));
  }
  function fitsBatch(state,context,place,entries) {
    const units=entries.reduce((total,[id,count])=>total+(id==='hammer'?0:count),0);
    return Object.hasOwn(locations,place)&&produceRoom(state,context,place,units)&&
      entries.every(([id,count])=>canDeposit(state,context,place,id,count));
  }
  function deposit(state,context,place,id,count) {
    if(!canDeposit(state,context,place,id,count)) return false;
    if(Object.hasOwn(Fishing.legacy,id)) return Fishing.addLegacy(context.fishing,id,stockPlace(place),count);
    if(id==='hammer') return !!context.addHammer?.(count);
    change(state,place,id,count);
    return true;
  }
  function withdraw(state,context,place,id,count) {
    if(!accepts(place,id)||!portableStock(id)||!Number.isSafeInteger(count)||count<1||
      amount(state,context,place,id)<count) return false;
    change(state,place,id,-count);
    return true;
  }
  function transfer(state,context,from,to,id,count) {
    return stockPlace(from)!==stockPlace(to)&&portableStock(id)&&canDeposit(state,context,to,id,count)&&
      withdraw(state,context,from,id,count)&&deposit(state,context,to,id,count);
  }
  const storedFish=context=>connectedSources(context).flatMap(place=>Fishing.at(context.fishing,place));
  function stockFor(state,context,id) {
    return connectedSources(context).reduce((sum,place)=>sum+amount(state,context,place,id),0);
  }
  const recipeStock=(state,context,id)=>id==='oil'&&context.connected?
    ['oil','peanut-oil','sesame-oil'].reduce((total,item)=>total+stockFor(state,context,item),0):stockFor(state,context,id);
  const seeds=(state,context)=>({
    amount:id=>recipeStock(state,context,`seed-${id}`),
    spend:id=>connectedSources(context).some(place=>withdraw(state,context,place,`seed-${id}`,1)),
  });
  const canCook=(state,context,id)=>Object.hasOwn(recipes,id)&&!recipes[id].unavailable&&
    Object.entries(recipes[id].needs).every(([item,count])=>recipeStock(state,context,item)>=count);

  function mealsFromStock(state,context,limit,removed) {
    const ingredients={};
    const available=id=>recipeStock(state,context,id)-(removed?.id===id?removed.count:0);
    let prepared=readyBatches(state).length;
    for(const id of [...Object.keys(recipes),'market']) {
      prepared+=Math.floor(Math.max(0,available(`meal-${id}`))/config.portions);
    }
    if(prepared>=limit) return limit;
    const plans=Object.values(context.connected?Production.meals:recipes).filter(recipe=>!recipe.unavailable).map(recipe=>Object.entries(recipe.needs));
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

  const validCarryId=id=>typeof id==='string'&&/^(fish|item)-[1-9]\d{0,13}$/.test(id);
  const reservedGift=(state,id)=>!!id&&(state.gift===id||jobs(state).some(job=>job.giftId===id));
  function plan(state,context,recipe,fishId,gift) {
    if(!Object.hasOwn(recipes,recipe)||recipes[recipe].unavailable) return null;
    const giftStock=gift?(CarryItems.specimen(gift)?{fish:1}:gift.crops):{};
    const giftUse={},needed={};
    for(const [id,count] of Object.entries(recipes[recipe].needs)) {
      const supplied=Math.min(giftStock[id]??0,count);
      if(supplied) giftUse[id]=supplied;
      if(count>supplied) needed[id]=count-supplied;
    }
    if(gift&&!Object.keys(giftUse).length) return null;
    const selected=needed.fish?storedFish(context).find(item=>!fishId||item.id===fishId):null;
    if(needed.fish&&!selected) return null;
    delete needed.fish;
    const oil=context.connected?needed.oil:0;
    if(oil) {
      let remaining=oil;
      delete needed.oil;
      for(const type of ['oil','peanut-oil','sesame-oil']) {
        const count=Math.min(remaining,stockFor(state,context,type));
        if(count) needed[type]=count;
        remaining-=count;
      }
      if(remaining) return null;
    }
    const reserved=Production.allocate(needed,()=>connectedSources(context),(place,id)=>amount(state,context,place,id));
    if(!reserved) return null;
    if(selected) reserved.push({id:'fish',place:selected.place,count:1});
    return {reserved,giftUse,selected};
  }
  function giftRecipe(state,context,gift) {
    if(!CarryItems.edible(gift)||state.job||state.ready) return null;
    return Object.keys(context.connected?Production.meals:recipes).find(id=>plan(state,context,id,null,gift))??null;
  }
  function start(state,context,recipe,worker,meal,fishId=null,gift=null) {
    if(!ContextActions.allowed(worker,'cook')||!hasSpace(state,context)||
      (gift?!CarryItems.isHeld(gift,worker)||!CarryItems.edible(gift):!!state.gift)) return false;
    const preparation=plan(state,context,recipe,fishId,gift);
    if(!preparation) return false;
    const {reserved,giftUse,selected}=preparation;
    if(selected&&!Fishing.move(context.fishing,selected.id,selected.place,'cooking')) return false;
    const job={id:`cook-job-${++state.jobSerial}`,recipe,worker,meal,progress:0,duration:Upgrades.duration(recipes[recipe].seconds,Upgrades.reduction(context.upgrades,'juju-cooking')),reserved,fishId:selected?.id??null};
    for(const entry of reserved) if(entry.id!=='fish') change(state,entry.place,entry.id,-entry.count);
    job.escrow=true;
    if(gift) Object.assign(job,{giftId:gift.id,giftUse});
    addJob(state,job);
    state.gift=null;
    return true;
  }

  function cancel(state,context,worker,id) {
    const job=jobById(state,id);
    if(!job||job.worker!==worker||job.prepaid) return null;
    if(job.fishId) Fishing.move(context.fishing,job.fishId,'cooking',job.reserved.find(entry=>entry.id==='fish')?.place??'pantry');
    if(job.escrow) for(const entry of job.reserved) if(entry.id!=='fish') change(state,entry.place,entry.id,entry.count);
    dropJob(state,job.id);
    return job;
  }

  const jobDuration=job=>job.duration??recipes[job.recipe].seconds;
  function finished(job) { return !!job&&job.progress>=jobDuration(job); }
  function progress(job,seconds) {
    if(!job||job.paused||finished(job)||!Number.isFinite(seconds)||seconds<=0) return false;
    const duration=jobDuration(job);
    job.progress=Math.min(duration,job.progress+seconds);
    return finished(job);
  }
  const validMeal=recipe=>recipe==='market'||Object.hasOwn(recipes,recipe);
  const mealName=recipe=>recipes[recipe]?.name??'Market meal';
  function setReady(state,recipe,meal,shared=false,portions=config.portions) {
    const batch={portions,id:`meal-batch-${++state.serial}`,recipe,meal,place:'stove',delivery:false,shared,requested:false};
    addReady(state,batch);
    return batch;
  }
  function finish(state,context,id) {
    const job=jobById(state,id);
    if(!finished(job)) return null;
    if(!job.prepaid) {
      const gift=job.giftId?CarryItems.find(context.carriedItems,context.fishing,job.giftId):null;
      if(job.giftId&&(!CarryItems.isHeld(gift,job.worker)||!CarryItems.specimen(gift)&&!CarryItems.hasHarvest(gift,job.giftUse))) return null;
      const stillStocked=({id,place,count})=>{
        if(id==='fish') return true;
        return BagInventory.count(state.stock[place]?.[id])>=count;
      };
      if(!job.escrow&&!job.reserved.every(stillStocked)) return null;
      if(job.fishId&&!Fishing.move(context.fishing,job.fishId,'cooking','consumed')) return null;
      if(gift) {
        const used=CarryItems.specimen(gift)?Fishing.move(context.fishing,gift.id,'hands','consumed'):
          CarryItems.consumeHarvest(context.carriedItems,gift,job.giftUse);
        if(!used) return null;
      }
      if(!job.escrow) for(const entry of job.reserved) if(entry.id!=='fish') change(state,entry.place,entry.id,-entry.count);
    }
    const batch=setReady(state,job.recipe,job.meal,!!job.giftId||job.autonomous===true);
    dropJob(state,job.id);
    state.cooked++;
    return batch;
  }
  function storeCookedRice(state,context) {
    if(state.ready?.recipe!=='steamed'||state.ready.place!=='stove') return false;
    if(!deposit(state,context,'fridge','cooked-rice',portionCount(state.ready.portions))) return false;
    takeReady(state);
    return true;
  }
  function storeMeal(state,context,id) {
    const batch=readyBatches(state).find(entry=>entry.id===id);
    if(batch?.place!=='stove'||!deposit(state,context,'fridge',`meal-${batch.recipe}`,portionCount(batch.portions))) return false;
    if(batch===state.ready) takeReady(state);
    else state.extraReady=state.extraReady.filter(entry=>entry!==batch);
    return true;
  }
  function storedMeals(state) {
    return [...Object.keys(recipes),'market'].flatMap(id=>{
      const portions=quantity(state.stock.pantry[`meal-${id}`]);
      return portions?[{id,portions}]:[];
    });
  }
  function fromFridge(state,meal,selected,count=config.portions) {
    if(state.job||state.ready||!Number.isInteger(count)||count<1||count>config.portions) return false;
    const batch=storedMeals(state).find(entry=>(selected===undefined||entry.id===selected)&&entry.portions>=count);
    if(!batch) return false;
    state.stock.pantry[`meal-${batch.id}`]-=count;
    setReady(state,batch.id,meal,false,count);
    return true;
  }
  function fillCookingWater(state,context) {
    return amount(state,context,'pantry','water')<config.cookingWater&&deposit(state,context,'pantry','water',1);
  }
  function recoverPortions(state,recipe,meal=null,count=config.portions) {
    const id=validMeal(recipe)?recipe:'market';
    if(count===config.portions&&!state.ready&&!state.job) setReady(state,id,meal);
    else {
      const storage=state.stock.pantry;
      storage[`meal-${id}`]=(storage[`meal-${id}`]??0)+count;
    }
  }
  function selectReady(state,id) {
    if(!state.ready||state.ready.id===id) return !!state.ready;
    if(state.ready.place==='hand'||state.ready.requested) return false;
    const index=state.extraReady.findIndex(batch=>batch.id===id);
    if(index<0) return false;
    const [selected]=state.extraReady.splice(index,1,state.ready);
    state.ready=selected;
    return true;
  }
  function collect(state,owner) {
    if(!state.ready||!ContextActions.allowed(owner,'cook')||state.ready.delivery) return false;
    state.ready.place='hand';
    state.ready.requested=false;
    state.ready.delivery=true;
    return true;
  }
  function serve(state,routine,plates,id,owner) {
    const batch=state.ready;
    const meal=routine.meals[id];
    if(!batch||batch.place!=='hand'||!batch.delivery||routine.dining||!meal||meal.status==='completed'||meal.portions||
      !ContextActions.allowed(owner,'cook')||!Plates.serve(plates,portionCount(batch.portions),id,owner)) return false;
    Object.assign(meal,{recipe:batch.recipe,portions:portionCount(batch.portions),status:'served',attendance:[]});
    routine.dining={id,phase:routine.world?'served':'gather',remaining:config.diningSeconds};
    takeReady(state);
    return true;
  }

  function completeMeal(state,id,people,minutes=null) {
    const meal=state.meals[id];
    const count=people.length;
    if(!meal||meal.status==='completed'||!count||meal.portions<count||
      (!state.world&&(meal.portions!==2||meal.attendance.length!==2))) return false;
    if(state.world) {
      if(people.some(person=>meal.attendance.includes(person.id))) return false;
      meal.attendance.push(...people.map(person=>person.id));
    }
    meal.portions-=count;
    meal.status=meal.portions?'served':'completed';
    meal.completedAt=minutes;
    for(const person of people) {
      person.energy=CharacterEnergy.clampFor(person,person.energy+DailyRoutine.config.meals[id].energy);
      if(person.needs) {
        PersonalNeeds.eat(person.needs);
        if(count===config.portions) PersonalNeeds.rewardHappiness(person.needs,config.sharedMealHappiness);
      }
    }
    return true;
  }

  return {tea,teaStock,serveTea,config,recipes,locations,items,initial,restore,amount,canDeposit,fitsBatch,connectedSources,destination,portable,portableStock,deposit,withdraw,transfer,produceUsed,produceLimit,produceRoom,moveFish,storedFish,ingredientSource:(place,_id,context)=>connectedSources(context).includes(stockPlace(place)),recipeStock,seeds,canCook,mealsFromStock,giftRecipe,reservedGift,jobs,readyBatches,slotLimit,hasSpace,dropJob,start,cancel,progress,jobDuration,finished,finish,storeCookedRice,storeMeal,storedMeals,fromFridge,fillCookingWater,portionCount,selectReady,recoverPortions,mealName,collect,serve,completeMeal};
})();
