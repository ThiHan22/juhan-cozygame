'use strict';

const Production = (() => {
  const recipe=(name,my,needs,outputs,seconds,equipment,art)=>({name,my,needs,outputs,seconds,equipment,art});
  const machines={
    eggs:recipe('Feed Chicken','ကြက်စာကျွေး',{'chicken-feed':1},{egg:1},60,'chickenCoop','egg'),
    grindChickpeas:recipe('Grind Chickpeas','ကုလားပဲကြိတ်', {chickpea:2},{'chickpea-flour':1},35,'oilPress','chickpea-flour'),
    pressPeanuts:recipe('Press Peanut Oil','မြေပဲဆီကြိတ်', {peanut:3},{'peanut-oil':1,'peanut-cake':1},45,'oilPress','peanut-oil'),
    pressSesame:recipe('Press Sesame Oil','နှမ်းဆီကြိတ်', {sesame:3},{'sesame-oil':1},45,'oilPress','sesame-oil'),
    riceFlour:recipe('Grind Rice Flour','ဆန်မှုန့်ကြိတ်',{rice:2},{'rice-flour':1},30,'riceGrinder','rice-flour'),
    riceNoodles:recipe('Press Rice Noodles','ဆန်ခေါက်ဆွဲထုတ်',{'rice-flour':1},{'rice-noodles':2},30,'noodlePress','rice-noodles'),
    mill:recipe('Mill Paddy','စပါးကြိတ်', {paddy:3},{rice:2,'broken-rice':1},40,'riceMill','rice'),
  };
  const kitchenSeconds={steamed:30,mohinga:60,fishCurry:45,chickpeaCurry:45};
  const meals={
    steamed:recipe('Steamed Rice','ထမင်း',{rice:1,water:1},{'meal-steamed':2},kitchenSeconds.steamed,'kitchen','steamed'),
    mohinga:recipe('Mohinga','မုန့်ဟင်းခါး',{fish:1,'chickpea-flour':1,'rice-noodles':1},{'meal-mohinga':2},kitchenSeconds.mohinga,'kitchen','mohinga'),
    fishCurry:recipe('Fish Curry','ငါးဟင်း',{fish:1,onion:1,'peanut-oil':1},{'meal-fishCurry':2},kitchenSeconds.fishCurry,'kitchen','fishCurry'),
    chickpeaCurry:recipe('Chickpea Curry','ကုလားပဲဟင်း',{chickpea:2,onion:1,'peanut-oil':1},{'meal-chickpeaCurry':2},kitchenSeconds.chickpeaCurry,'kitchen','chickpeaCurry'),
    potatoCurry:recipe('Potato Curry','အာလူးဟင်း',{potato:2,oil:1},{'meal-potatoCurry':2},20,'kitchen','potatoCurry'),
    tomatoCurry:recipe('Tomato Curry','ခရမ်းချဉ်သီးချက်',{tomato:2,oil:1},{'meal-tomatoCurry':2},20,'kitchen','tomatoCurry'),
    friedFish:recipe('Fried Fish','ငါးကြော်',{fish:1,oil:1},{'meal-friedFish':2},20,'kitchen','friedFish'),
    stirFry:recipe('Vegetable Stir-fry','ဟင်းသီးဟင်းရွက်ကြော်',{carrot:1,tomato:1,oil:1},{'meal-stirFry':2},20,'kitchen','stirFry'),
    friedRice:recipe('Fried Rice','ထမင်းကြော်',{'cooked-rice':1,egg:1,oil:1},{'meal-friedRice':2},25,'kitchen','friedRice'),
    montLinMayar:recipe('Mont Lin Mayar','မုန့်လင်မယား',{'rice-flour':1,egg:1,oil:1},{'meal-montLinMayar':2},25,'kitchen','montLinMayar'),
    ricePancake:recipe('Rice Pancake','မုန့်ပြားသလက်',{'rice-flour':1,chickpea:1,oil:1},{'meal-ricePancake':2},25,'kitchen','ricePancake'),
    chickpeaFritter:recipe('Chickpea Fritter','ပဲကြော်',{'chickpea-flour':1,oil:1},{'meal-chickpeaFritter':2},20,'kitchen','chickpeaFritter'),
    shanFishRice:recipe('Shan Fish Rice','ငါးထမင်းနယ်',{'cooked-rice':1,fish:1,oil:1},{'meal-shanFishRice':2},25,'kitchen','shanFishRice'),
  };
  const goods={
    'chicken-feed':{name:'Chicken Feed',art:'chicken-feed',dry:true},
    egg:{name:'Egg',art:'egg'},
    'chickpea-flour':{name:'Chickpea Flour',art:'chickpea-flour'},
    'peanut-oil':{name:'Peanut Oil',art:'peanut-oil'},
    'sesame-oil':{name:'Sesame Oil',art:'sesame-oil'},
    'peanut-cake':{name:'Peanut Cake',art:'peanut-cake'},
    'sesame-cake':{name:'Sesame Cake',art:'sesame-cake'},
    'rice-flour':{name:'Rice Flour',art:'rice-flour'},
    'rice-noodles':{name:'Rice Noodles',art:'rice-noodles'},
    'cooked-rice':{name:'Cooked Rice',art:'steamed'},
    'broken-rice':{name:'Broken Rice',art:'broken-rice'},
  };
  const initial=()=>({jobs:{}});
  const failure=message=>({ok:false,message});

  function allocate(needs,sources,available) {
    const entries=[];
    for(const [id,count] of Object.entries(needs)) {
      let remaining=count;
      for(const place of sources(id)) {
        const used=Math.min(remaining,available(place,id));
        if(used>0) entries.push({id,place,count:used});
        remaining-=used;
        if(!remaining) break;
      }
      if(remaining) return null;
    }
    return entries;
  }

  const stationKey=(equipment,index)=>index===1?equipment:`${equipment}:${index}`;
  const atStation=(state,equipment)=>Object.entries(state.jobs).filter(([key])=>key===equipment||key.startsWith(`${equipment}:`));
  const slotLimit=(upgrades,equipment)=>Upgrades.value(upgrades,`${equipment}-slots`);

  const storage='pantry';
  const stock=(kitchen,context,id)=>Kitchen.amount(kitchen,context,storage,id);

  function start(state,key,id,{economy,kitchen,context,upgrades}) {
    const spec=Object.hasOwn(machines,id)?machines[id]:null;
    const hen=id==='eggs';
    const valid=spec&&(hen?Economy.hens(economy).some(bird=>bird.id===key):key===spec.equipment);
    if(!valid||!Economy.installed(economy,spec.equipment)) return failure('Install the required equipment first.');
    const slots=hen?[key]:Array.from({length:slotLimit(upgrades,key)},(_,i)=>stationKey(key,i+1));
    const open=slots.find(slot=>!state.jobs[slot]);
    if(!open) return failure(hen?'Collect the current egg first.':'All slots are busy. Collect a completed batch first.');
    const entries=allocate(spec.needs,()=>hen?Kitchen.connectedSources(context):[storage],(place,item)=>Kitchen.amount(kitchen,context,place,item));
    if(!entries) return failure('The shared ingredients are short.');
    for(const entry of entries) Kitchen.withdraw(kitchen,context,entry.place,entry.id,entry.count);
    const total=Upgrades.machineSeconds(upgrades,spec);
    state.jobs[open]={id,total,remaining:total,outputs:{...spec.outputs}};
    return {ok:true,message:`${spec.name} started.`};
  }

  function tick(state,seconds) {
    if(!Number.isFinite(seconds)||seconds<=0) return false;
    let finished=false;
    for(const job of Object.values(state.jobs)) {
      if(job.remaining===0) continue;
      job.remaining=Math.max(0,job.remaining-seconds);
      finished ||= job.remaining===0;
    }
    return finished;
  }

  function restore(raw) {
    const state=initial();
    for(const [key,job] of Object.entries(raw?.jobs??{})) {
      const spec=Object.hasOwn(machines,job?.id)?machines[job.id]:null;
      if(!spec) continue;
      const plain=key===spec.equipment;
      const parallel=key.startsWith(`${spec.equipment}:`)&&/^[2-4]$/.test(key.slice(spec.equipment.length+1));
      if((job.id==='eggs'?!/^hen-[1-9]\d{0,8}$/.test(key):!plain&&!parallel)||
        !Number.isFinite(job.remaining)||!Number.isFinite(job.total)||job.total<=0) continue;
      const outputs={};
      for(const id of Object.keys(spec.outputs)) {
        const count=job.outputs?.[id];
        if(Number.isSafeInteger(count)&&count>0&&count<=9999) outputs[id]=count;
      }
      if(Object.keys(outputs).length!==Object.keys(spec.outputs).length) continue;
      // Pre-phase sesame jobs already reserved a secondary output. Honor that batch.
      if(job.id==='pressSesame'&&job.outputs?.['sesame-cake']===1) outputs['sesame-cake']=1;
      state.jobs[key]={id:job.id,total:job.total,remaining:Math.max(0,Math.min(job.total,job.remaining)),outputs};
    }
    return state;
  }

  function collect(state,key,{kitchen,context}) {
    const job=state.jobs[key];
    if(!job||job.remaining>0) return failure('The batch is still processing.');
    const entries=Object.entries(job.outputs);
    const destination=job.id==='eggs'?Kitchen.destination(context):storage;
    if(!Kitchen.fitsBatch(kitchen,context,destination,entries)) return failure(`${BagInventory.noRoom(destination)} Your products will be here when you’re ready.`);
    for(const [id,count] of entries) Kitchen.deposit(kitchen,context,destination,id,count);
    delete state.jobs[key];
    return {ok:true,message:`Stored ${entries.map(([id,count])=>`${count} × ${Kitchen.items[id].name}`).join(' and ')}.`};
  }

  const recipesFor=equipment=>Object.entries(machines).filter(([,recipe])=>recipe.equipment===equipment);
  return {machines,meals,goods,stock,initial,restore,allocate,recipesFor,atStation,slotLimit,start,tick,collect};
})();
