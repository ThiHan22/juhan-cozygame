'use strict';

const Economy = (() => {
  const config={
    startingMoney:500,walletLimit:1_000_000,
    firstMarketDay:2,opens:660,warns:990,closes:1020,travel:9,
    rentDay:7,rent:700,historyLimit:40,
    daytimeTrading:['afternoon'],luckyBalance:1000,
    equipmentPrices:{riceMill:10000,chickenCoop:5000,chicken:1000,oilPress:10000,storageUpgrade:3000,riceGrinder:4500,noodlePress:6500},
  };
  const equipment={
    riceMill:{name:'Rice Mill',orderable:true,icon:'mill',art:'riceMill',purpose:'Mills paddy into rice and broken rice.',product:'Rice',site:'Farm workyard'},
    chickenCoop:{name:'Chicken Coop',orderable:true,requires:'riceMill',icon:'house',art:'chickenCoop',purpose:'Shelters the household flock.',product:'Eggs',site:'Stock meadow'},
    chicken:{name:'Chicken',orderable:true,requires:'chickenCoop',icon:'egg',art:'chicken',purpose:'Lay eggs after feeding.',product:'Eggs',site:'Chicken coop'},
    oilPress:{name:'Bean and Oil Machine',orderable:true,icon:'mill',art:'oilPress',purpose:'Grinds beans and presses peanuts or sesame.',product:'Flour, oil and press cakes',site:'Farm workyard'},
    storageUpgrade:{name:'Storage Upgrade',icon:'chest',upgradeCenter:true},
    riceGrinder:{name:'Rice Flour Grinder',orderable:true,requires:'riceMill',icon:'mill',art:'riceGrinder',purpose:'Grinds rice into flour.',product:'Rice flour',site:'Farm workyard'},
    noodlePress:{name:'Noodle Press',orderable:true,requires:'riceGrinder',icon:'mill',art:'noodlePress',purpose:'Presses rice flour into noodles.',product:'Rice noodles',site:'Farm workyard'},
    flourMill:{name:'Flour Mill',retired:true},
    bakeryOven:{name:'Bakery Oven',retired:true},
  };

  const workshop=['riceMill','oilPress','riceGrinder','noodlePress','chickenCoop','chicken'];
  const atWorkshop=id=>workshop.includes(id);

  const clock=minute=>GameTime.format(minute).replace(':00 ',' ');
  const marketHours=()=>`${clock(config.opens)} to ${clock(config.closes)}`;
  const marketEvents=[
    ['merchantOpen',config.opens,'Merchant arrives','Uncle Ben has arrived! Fresh groceries and supplies are available.'],
    ['merchantWarning',config.warns,'Merchant leaving soon',`Uncle Ben is leaving soon. Finish your shopping before ${clock(config.closes)}.`],
    ['merchantClose',config.closes,'Merchant leaves',`That’s everything for today. I’ll see you tomorrow at ${clock(config.opens)}!`],
  ];
  const marketNotices=Object.fromEntries(marketEvents.map(([id,,,message])=>[id,message]));
  const buy={
    ...Object.fromEntries(Object.entries(Farm.crops).map(([id,crop])=>[`seed-${id}`,{price:crop.seedPrice,stock:10}])),
    ...Object.fromEntries(Object.entries(Farm.special).map(([id,crop])=>[`seed-${id}`,{price:crop.seedPrice,stock:10,requires:crop.requires}])),
    tomato:{price:20,stock:5},potato:{price:14,stock:5},carrot:{price:16,stock:5},
    cucumber:{price:16,stock:4},chili:{price:11,stock:4},common:{price:28,stock:3},
    'market-meat':{price:30,stock:3},rice:{price:10,stock:6},'chickpea-flour':{price:18,stock:5},oil:{price:15,stock:4},seasoning:{price:5,stock:6},
    'meal-market':{price:20,stock:6},'laundry-soap':{price:10,stock:4},'dish-soap':{price:10,stock:4},
    wood:{price:Repair.supplyPrices.wood,stock:10},nails:{price:Repair.supplyPrices.nails,stock:16},
    hammer:{price:Repair.supplyPrices.hammer,stock:1},stone:{price:8,stock:6},'dog-food':{price:10,stock:4,lucky:true},
  };
  const sell={
    ...Object.fromEntries(Object.entries({...Farm.crops,...Farm.special}).map(([id,crop])=>[id,{price:crop.price,units:1}])),
    ...Object.fromEntries(Object.entries(Fishing.fish).map(([id,fish])=>[id,{price:fish.price,units:1,individual:true}])),
    'chicken-feed':{price:8,units:1},egg:{price:25,units:1},'broken-rice':{price:9,units:1},
    rice:{price:8,units:1},'rice-flour':{price:32,units:1},'rice-noodles':{price:32,units:1},
    'chickpea-flour':{price:16,units:1},'peanut-oil':{price:45,units:1},'sesame-oil':{price:45,units:1},
    'meal-soup':{price:40,units:2},'meal-stew':{price:50,units:2},'meal-grilled':{price:45,units:2},
    'meal-spicy':{price:65,units:2},'meal-salad':{price:45,units:2},'meal-rice':{price:10,units:2},
  };
  const villageConfig={ordersPerDay:3,orderHistoryLimit:30,cityTarget:50000,shopPhases:['morning','afternoon','evening']};
  const produce=['tomato','potato','carrot','cucumber','chili','cabbage','onion','mung-bean'];
  const shelves=(ids,stock)=>Object.fromEntries(ids.map(id=>[id,{...buy[id],stock}]));
  const meals=(rows)=>Object.fromEntries(rows.map(([id,price,stock])=>[id,{price,stock}]));
  const villageShops={
    'east-mohinga':{npc:'ma_myat',name:'Mohinga Shop',my:'မုန့်ဟင်းခါးဆိုင်',
      buy:meals([['meal-mohinga',70,5]]),sell:['rice','rice-noodles','chickpea-flour','peanut-oil','sesame-oil',...Object.keys(Fishing.fish)]},
    'tea-shop':{npc:'ko_ye',name:'Tea Shop',my:'လက်ဖက်ရည်ဆိုင်',
      buy:Object.fromEntries(Object.entries(Kitchen.tea.prices).map(([id,price])=>[id,{price,stock:10}])),sell:['mung-bean','chickpea']},
    'east-grocery':{npc:'gyi_gyi_moe',name:'Grocery Shop',my:'ကုန်စုံဆိုင်',
      buy:{...shelves(Object.keys({...Farm.crops,...Farm.special}).map(id=>'seed-'+id),8),
        ...shelves(['rice','chickpea-flour','oil','seasoning','laundry-soap','dish-soap','wood','nails','stone','dog-food'],5)},sell:[]},
    'village-market':{npc:'daw_khin',name:'Vegetable Market',my:'ဟင်းသီးဟင်းရွက်ဈေး',
      buy:shelves(['tomato','potato','carrot','cucumber','chili'],5),sell:produce},
    'east-restaurant':{npc:'ma_nwe',name:'Rice and Curry Restaurant',my:'ထမင်းဆိုင်',
      buy:meals([['meal-steamed',12,5],['meal-potatoCurry',23,4],['meal-tomatoCurry',28,4],['meal-stirFry',28,4]]),
      sell:[...produce,'rice','egg','peanut-oil','sesame-oil']},
    'east-snacks':{npc:'ma_cho',name:'Myanmar Snack Shop',my:'မုန့်ဆိုင်',
      buy:{...meals([['meal-chickpeaFritter',24,4],['meal-ricePancake',38,3],['meal-montLinMayar',42,3]]),
        'tea-snack':{price:Kitchen.tea.prices['tea-snack'],stock:6}},
      sell:['chickpea','chickpea-flour','rice-flour','egg','peanut-oil','sesame-oil']},
    'field-trade':{npc:'u_myint',name:'Field Trade',my:'လယ်ထွက်ကုန်',
      buy:shelves(['seed-cabbage','seed-mung-bean','seed-onion','seed-paddy','seed-peanut','seed-chickpea','seed-sesame'],6),
      sell:['cabbage','mung-bean','onion','paddy','peanut','chickpea','sesame','broken-rice','peanut-cake']},
    'fish-trade':{npc:'u_boe_aung',name:'Fisherman’s Trade',my:'ငါးအရောင်းအဝယ်',buy:{},sell:Object.keys(Fishing.fish)},
  };
  const villageServices={
    ...Object.fromEntries(Object.entries(villageShops).map(([id,shop])=>[shop.npc,id])),
    ko_phone:'carpenter-workshop',ko_naing:'construction',
  };
  const villageSale={
    ...Object.fromEntries(Object.keys(Farm.crops).map(id=>[id,{price:Farm.crops[id].price,units:1}])),
    ...sell,'peanut-cake':{price:6,units:1},
  };
  const order=(shop,needs,reward,requires=null,gate=false)=>({shop,needs,reward,requires,gate});
  const villageOrderCatalog={
    'mohinga-rice':order('east-mohinga',{rice:2},18),
    'market-basket':order('village-market',{tomato:2,carrot:1},48,null,true),
    'tea-beans':order('tea-shop',{'mung-bean':3},38,null,true),
    'restaurant-roots':order('east-restaurant',{potato:3},36,null,true),
    'field-greens':order('field-trade',{cabbage:3},35,null,true),
    'snack-flour':order('east-snacks',{'chickpea-flour':2},35,null,true),
    'grocery-onions':order('east-grocery',{onion:3},38),
    'dock-fish':order('fish-trade',{fish:1},25,'rod',true),
    'mohinga-fish':order('east-mohinga',{fish:1,rice:1},35,'rod'),
    'field-paddy':order('field-trade',{paddy:3},36,'riceMill'),
    'restaurant-eggs':order('east-restaurant',{egg:2},58,'flock',true),
    'snack-rice-flour':order('east-snacks',{'rice-flour':2},72,'riceGrinder'),
    'snack-oil':order('east-snacks',{'peanut-oil':1},51,'oilPress'),
    'mohinga-noodles':order('east-mohinga',{'rice-noodles':2},74,'noodlePress',true),
    'restaurant-oil':order('east-restaurant',{'sesame-oil':1,carrot:1},64,'oilPress'),
  };
  const shopForNpc=id=>Object.hasOwn(villageServices,id)?villageServices[id]:null;
  const villageStock=()=>Object.fromEntries(Object.entries(villageShops).map(([id,shop])=>[id,
    Object.fromEntries(Object.entries(shop.buy).map(([item,details])=>[item,details.stock]))]));
  const resetVillage=day=>({day,revision:0,stock:villageStock(),orders:[],gate:null,history:[],prepared:false});
  const orderSpec=id=>Object.hasOwn(villageOrderCatalog,id)?villageOrderCatalog[id]:null;
  const orderLabel=id=>{
    const spec=orderSpec(id);
    return spec?Object.entries(spec.needs).map(([item,count])=>`${count} × ${Kitchen.items[item].name}`).join(' · '):'Village order';
  };

  function restoreVillage(raw,day) {
    const state=resetVillage(day);
    if(Array.isArray(raw?.history)) state.history=raw.history.filter(entry=>orderSpec(entry?.id)&&
      Number.isSafeInteger(entry.day)&&entry.day>0&&entry.day<=day&&['shop','gate'].includes(entry.source)).slice(-villageConfig.orderHistoryLimit)
      .map(({id,day,source})=>({id,day,source}));
    if(raw?.day!==day) return state;
    state.revision=integer(raw.revision,Number.MAX_SAFE_INTEGER-1);
    for(const [id,items] of Object.entries(state.stock)) for(const [item,limit] of Object.entries(items)) {
      if(Object.hasOwn(raw.stock?.[id]??{},item)) items[item]=integer(raw.stock[id][item],limit);
    }
    const validStatus=(entry,gate)=>entry&&orderSpec(entry.id)&&
      (gate?['open','accepted','complete','declined']:['open','complete']).includes(entry.status);
    const seen=new Set();
    if(Array.isArray(raw.orders)) for(const entry of raw.orders) {
      if(state.orders.length>=villageConfig.ordersPerDay||!validStatus(entry,false)||seen.has(orderSpec(entry.id).shop)) continue;
      seen.add(orderSpec(entry.id).shop);
      state.orders.push({id:entry.id,status:entry.status});
    }
    if(validStatus(raw.gate,true)&&orderSpec(raw.gate.id).gate) state.gate={id:raw.gate.id,status:raw.gate.status};
    state.prepared=raw.prepared===true;
    return state;
  }

  function eligibleOrder(spec,economy,fishing) {
    if(spec.requires==='rod') return !!fishing?.rod;
    if(spec.requires==='flock') return hens(economy).length>0;
    return !spec.requires||installed(economy,spec.requires);
  }

  function prepareVillage(economy,day,{fishing}={}) {
    if(economy.village.day!==day||economy.village.prepared) return;
    const state=economy.village;
    const eligible=Object.entries(villageOrderCatalog).filter(([,spec])=>eligibleOrder(spec,economy,fishing));
    const gatePool=eligible.filter(([,spec])=>spec.gate);
    const selected=gatePool[(day-1)%gatePool.length];
    state.gate=selected?{id:selected[0],status:'open'}:null;
    const visited=new Set(selected?[selected[1].shop]:[]);
    for(let i=0;i<eligible.length&&state.orders.length<villageConfig.ordersPerDay;i++) {
      const [id,{shop}]=eligible[((day-1)*villageConfig.ordersPerDay+i)%eligible.length];
      if(visited.has(shop)) continue;
      visited.add(shop);
      state.orders.push({id,status:'open'});
    }
    state.prepared=true;
  }

  function morningCustomer(economy,phase) {
    const gate=economy.village.gate;
    return phase==='morning'&&gate&&['open','accepted'].includes(gate.status)?villageShops[orderSpec(gate.id).shop].npc:null;
  }

  function villageShopIssue(economy,id,day,phase) {
    const shop=Object.hasOwn(villageShops,id)?villageShops[id]:null;
    if(!shop||day!==economy.village.day) return 'That shop is unavailable.';
    if(!villageConfig.shopPhases.includes(phase)) return 'The shop opens again in the morning.';
    if(morningCustomer(economy,phase)===shop.npc) return 'The shopkeeper is visiting your farm gate this morning.';
    return '';
  }

  function villageTables(economy,id) {
    const shop=villageShops[id];
    return {buy:shop.buy,sell:Object.fromEntries(shop.sell.map(item=>[item,villageSale[item]])),stock:economy.village.stock[id]};
  }

  function villageOffers({economy,kitchen,context,story},id,kind) {
    const offersForShop=offers(economy,kitchen,context,story.luckyAdopted,kind,villageTables(economy,id));
    return offersForShop.map(offer=>({...offer,ownedCount:offer.specimen?1:tradePlaces(context)
      .reduce((sum,place)=>sum+Kitchen.amount(kitchen,context,place,offer.id),offer.place==='hands'?offer.available:0)}));
  }

  const villageQuote=economy=>`${economy.village.day}/${economy.village.revision}`;

  function villageTrade(state,id,command,revision) {
    const issue=villageShopIssue(state.economy,id,state.day,state.phase);
    const village=state.economy.village;
    if(issue) return failure(issue);
    if(revision!==villageQuote(state.economy)) return failure('That quote has changed. Select the item again.');
    const result=trade(state,command,villageTables(state.economy,id));
    if(result.ok) village.revision++;
    return result;
  }

  function orderDetails({economy,kitchen,context},entry) {
    const spec=orderSpec(entry.id);
    const fish=tradePlaces(context).flatMap(place=>Fishing.at(context.fishing,place)).sort((a,b)=>a.value-b.value);
    const available=(place,id)=>Kitchen.amount(kitchen,context,place,id);
    const plan=Production.allocate(Object.fromEntries(Object.entries(spec.needs).filter(([id])=>id!=='fish')),
      ()=>tradePlaces(context),available);
    const specimens=fish.slice(0,spec.needs.fish??0);
    return {...entry,...spec,npc:villageShops[spec.shop].npc,plan,specimens,
      ready:!!plan&&specimens.length===(spec.needs.fish??0),
      items:Object.entries(spec.needs).map(([id,count])=>({id,count,owned:id==='fish'?fish.length:
        tradePlaces(context).reduce((sum,place)=>sum+available(place,id),0)}))};
  }

  function changeVillageOrder(state,source,id,action,revision) {
    const {economy,kitchen,context,farm,day,phase}=state;
    const village=economy.village;
    if(revision!==villageQuote(state.economy)||day!==village.day) return failure('This request has changed. Open today’s orders again.');
    if(!['gate','shop'].includes(source)) return failure('This request is unavailable.');
    const gate=source==='gate';
    const entry=gate?village.gate:village.orders.find(entry=>entry.id===id);
    if(!entry||entry.id!==id||['complete','declined'].includes(entry.status)) return failure('This request is already closed.');
    const spec=orderSpec(id);
    const issue=gate?(phase==='morning'?'':'This customer visits in the morning.'):villageShopIssue(economy,spec.shop,day,phase);
    if(issue) return failure(issue);
    if(gate&&(action==='decline'||entry.status==='open'&&action==='accept')) {
      entry.status=action==='accept'?'accepted':'declined';
      village.revision++;
      return {ok:true,message:action==='accept'?'Request accepted for this morning.':'Maybe another morning.'};
    }
    if(action!=='complete'||gate&&entry.status!=='accepted') return failure('Choose an available request first.');
    const order=orderDetails(state,entry);
    if(!order.ready) return failure('Some requested items are missing.');
    if(!Number.isSafeInteger(spec.reward)||spec.reward<1||farm.money+spec.reward>config.walletLimit) return failure('The wallet cannot receive this payment.');
    for(const {place,id:item,count} of order.plan) {
      if(!Kitchen.withdraw(kitchen,context,place,item,count)) return failure('The requested stock has changed.');
    }
    for(const fish of order.specimens) {
      if(!Fishing.move(context.fishing,fish.id,fish.place,'sold')) return failure('The requested fish are no longer available.');
    }
    entry.status='complete';
    village.revision++;
    village.history.push({id,day,source});
    if(village.history.length>villageConfig.orderHistoryLimit) village.history.shift();
    farm.money+=spec.reward;
    record(economy,{kind:'order',id,day,count:1,total:spec.reward,place:null});
    return {ok:true,total:spec.reward,message:`Order filled. +${spec.reward} coins.`};
  }

  function noteCityMilestone(economy,balance) {
    if(balance>=villageConfig.cityTarget) economy.cityReached=true;
  }

  const citySavings=(economy,balance)=>({target:villageConfig.cityTarget,balance,reached:economy.cityReached,
    fraction:Math.min(1,balance/villageConfig.cityTarget)});

  const speakers=MerchantNPC.intro;

  const stock=()=>Object.fromEntries(Object.entries(buy).map(([id,item])=>[id,item.stock]));
  const initial=day=>({stockDay:day,stock:stock(),history:[],totals:{day,income:0,expenses:0},introStep:0,lifetimeIncome:0,greeted:[],rentReminded:false,goal:null,equipment:{},flock:[],henSerial:0,village:resetVillage(day),cityReached:false});
  const integer=(value,max)=>Number.isSafeInteger(value)?Math.max(0,Math.min(max,value)):0;

  function restore(raw,day,legacyIntro=false,awaitPlacement=false) {
    const state=initial(day);
    if(!raw) return state;
    state.village=restoreVillage(raw.village,day);
    state.cityReached=raw.cityReached===true;
    if(raw.stockDay===day) for(const [id,item] of Object.entries(buy)) {
      if(Object.hasOwn(raw.stock??{},id)) state.stock[id]=integer(raw.stock[id],item.stock);
    }
    if(raw.stockDay===day&&Array.isArray(raw.greeted)) state.greeted=['juju','thithi'].filter(id=>raw.greeted.includes(id));
    if(raw.totals?.day===day) {
      state.totals.income=integer(raw.totals.income,config.walletLimit);
      state.totals.expenses=integer(raw.totals.expenses,config.walletLimit);
    }
    if(Array.isArray(raw.history)) for(const entry of raw.history.slice(-config.historyLimit)) {
      if(!entry||!['buy','sell','rent','equipment','upgrade','order'].includes(entry.kind)||entry.day<1||entry.day>day||
        !Number.isSafeInteger(entry.day)||!Number.isSafeInteger(entry.total)||entry.total<1||
        entry.total>config.walletLimit||!Number.isSafeInteger(entry.count)||entry.count<1) continue;
      const id=entry.id;
      if(entry.kind==='buy'&&!Object.hasOwn(buy,id)&&id!=='chicken-feed'&&!Object.values(villageShops).some(shop=>Object.hasOwn(shop.buy,id))||
        entry.kind==='sell'&&!Object.hasOwn(villageSale,id)||entry.kind==='order'&&!orderSpec(id)||
        entry.kind==='equipment'&&!Object.hasOwn(equipment,id)||entry.kind==='upgrade'&&!Object.hasOwn(Upgrades.catalog,id)) continue;
      state.history.push({kind:entry.kind,day:entry.day,id:entry.kind==='rent'?'rent':id,
        count:Math.min(9999,entry.count),total:entry.total,place:Object.hasOwn(Kitchen.locations,entry.place)||entry.place==='hands'?entry.place:null});
    }
    state.lifetimeIncome=Number.isSafeInteger(raw.lifetimeIncome)&&raw.lifetimeIncome>=0?raw.lifetimeIncome:
      state.history.filter(entry=>income(entry)).reduce((sum,entry)=>sum+entry.total,0);
    state.introStep=legacyIntro&&raw.introStep===4?speakers.length:integer(raw.introStep,speakers.length);
    state.rentReminded=raw.rentReminded===true;
    function paidOrder(order) {
      if(!Number.isSafeInteger(order?.orderedDay)||order.orderedDay<1||order.orderedDay>day) return null;
      const dueDay=Number.isSafeInteger(order.dueDay)&&order.dueDay>order.orderedDay?order.dueDay:order.orderedDay+1;
      const installedDay=Number.isSafeInteger(order.installedDay)&&order.installedDay>=order.orderedDay&&order.installedDay<=day?
        order.installedDay:null;
      return {orderedDay:order.orderedDay,dueDay,installedDay,
        paid:integer(order.paid,config.walletLimit),noticePending:order.noticePending===true,
        placementPending:installedDay===null&&order.placementPending===true&&day>=dueDay};
    }
    for(const id of Object.keys(equipment)) {
      if(id==='chicken') continue;
      const order=paidOrder(raw.equipment?.[id]);
      if(order) state.equipment[id]=order;
    }
    const legacyHen=paidOrder(raw.equipment?.chicken);
    const savedHens=Array.isArray(raw.flock)?raw.flock:legacyHen?[{id:'hen-1',...legacyHen}]:[];
    for(const hen of savedHens) {
      const order=paidOrder(hen);
      if(!order||!/^hen-[1-9]\d{0,8}$/.test(hen.id)||state.flock.some(item=>item.id===hen.id)) continue;
      state.flock.push({id:hen.id,...order});
      state.henSerial=Math.max(state.henSerial,Number(hen.id.slice(4)));
    }
    if(Object.hasOwn(equipment,raw.goal)&&!equipment[raw.goal].retired) state.goal=raw.goal;
    deliver(state,day,awaitPlacement);
    return state;
  }

  function advanceDay(state,day,awaitPlacement=false) {
    deliver(state,day,awaitPlacement);
    if(day<=state.stockDay) return;
    state.stockDay=day;
    state.stock=stock();
    state.village={...resetVillage(day),history:state.village.history};
    state.greeted=[];
    state.totals={day,income:0,expenses:0};
  }

  function market(day,minutes,phase=null) {
    if(phase) return config.daytimeTrading.includes(phase)?{phase:'open',progress:1}:null;
    const elapsed=minutes-(day-1)*GameTime.config.minutesPerDay;
    if(day<config.firstMarketDay&&elapsed<GameTime.config.minutesPerDay) return null;
    const time=GameTime.minuteOfDay(minutes);
    const {opens,closes,travel}=config;
    if(time>=opens-travel&&time<opens) return {phase:'arriving',progress:(time-opens+travel)/travel};
    if(time>=opens&&time<closes) return {phase:'open',progress:1};
    if(time>=closes&&time<closes+travel) return {phase:'leaving',progress:(time-closes)/travel};
    return null;
  }

  const tradePlaces=Kitchen.connectedSources;

  function offers(state,kitchen,context,lucky,kind,tables={buy,sell,stock:state.stock}) {
    const {buy:purchase,sell:sale,stock}=tables;
    if(kind==='buy') return Object.entries(purchase).filter(([,item])=>(!item.lucky||lucky)&&(!item.requires||installed(state,item.requires)))
      .map(([id,item])=>{
        const owned=id==='hammer'&&context.hasHammer?.();
        return {id,place:Kitchen.destination(context),price:item.price,available:owned?0:stock[id],units:1,owned};
      });
    const individual=context.fishing.items.filter(item=>Object.hasOwn(sale,item.species)&&(tradePlaces(context).includes(item.place)||
      item.place==='hands'&&item.owner===context.owner&&!Kitchen.reservedGift(kitchen,item.id))).map(item=>({
      id:item.species,place:item.place,price:item.value,available:1,units:1,specimen:item,
    }));
    const hand=context.owner&&context.carriedItems?CarryItems.held(context.carriedItems,context.owner):[];
    const portable=hand.filter(item=>item.kind==='harvest'&&!Kitchen.reservedGift(kitchen,item.id)).flatMap(item=>
      Object.entries(item.crops).filter(([id])=>Object.hasOwn(sale,id)).map(([id,count])=>({
        id,place:'hands',price:sale[id].price,available:count,units:1,
      })));
    return [...individual,...portable,...Object.entries(sale).filter(([,item])=>!item.individual).flatMap(([id,item])=>tradePlaces(context).map(place=>({
      id,place,price:item.price,units:item.units,available:Math.floor(Kitchen.amount(kitchen,context,place,id)/item.units),
    })).filter(offer=>offer.available>0))];
  }

  function saleRisksMeal(kitchen,context,routine,offer,count) {
    const needed=Object.keys(routine.meals).filter(id=>routine.meals[id].status!=='completed'&&routine.meals[id].portions<Kitchen.config.portions&&kitchen.job?.meal!==id).length;
    if(!needed) return false;
    const ingredient=offer.specimen?'fish':context.connected&&['peanut-oil','sesame-oil'].includes(offer.id)?'oil':offer.id;
    if(offer.place&&!Kitchen.ingredientSource(offer.place,ingredient,context)) return false;
    const before=Kitchen.mealsFromStock(kitchen,context,needed);
    return before>0&&Kitchen.mealsFromStock(kitchen,context,needed,{id:ingredient,count:count*offer.units})<before;
  }

  const income=entry=>['sell','order'].includes(entry.kind);

  function record(state,entry) {
    const field=income(entry)?'income':'expenses';
    state.totals[field]+=entry.total;
    if(income(entry)) state.lifetimeIncome+=entry.total;
    state.history.push(entry);
    if(state.history.length>config.historyLimit) state.history.shift();
  }
  const recordUpgrade=(state,id,total,day)=>record(state,{kind:'upgrade',id,total,day,count:1,place:null});
  const failure=message=>({ok:false,message});

  const price=id=>config.equipmentPrices[id];
  const installed=(state,id)=>state?.equipment?.[id]?.installedDay!=null;
  const hens=state=>(state?.flock??[]).filter(item=>item.installedDay!=null);
  const coopCapacity=upgrades=>Upgrades.value(upgrades,'coop-size');
  function availability(state,id,upgrades) {
    const item=Object.hasOwn(equipment,id)?equipment[id]:null;
    if(item?.upgradeCenter) return 'Open the Upgrade Center';
    if(!item?.orderable) return 'Coming soon';
    if(id==='chicken'&&state.flock.length>=coopCapacity(upgrades)) return 'The coop is full';
    if(id!=='chicken'&&state.equipment[id]) return placementPending(state,id)?'Ready to place on the farm':'Already ordered';
    if(item.requires&&!installed(state,item.requires)) return `Requires an installed ${equipment[item.requires].name}`;
    return '';
  }
  const equipmentStock=(state,upgrades)=>Object.entries(equipment).filter(([id,item])=>item.orderable||state.equipment[id]&&!item.retired).map(([id,item])=>({
    id,...item,price:price(id),order:id==='chicken'?null:state.equipment[id]??null,
    owned:id==='chicken'?hens(state).length:Number(installed(state,id)),
    pending:id==='chicken'?state.flock.length-hens(state).length:Number(!!state.equipment[id]&&!installed(state,id)),
    reason:availability(state,id,upgrades),
  }));

  function selectGoal(state,id) {
    if(id!==null&&(!Object.hasOwn(equipment,id)||equipment[id].retired)) return failure('Choose equipment from the catalog.');
    state.goal=id;
    return {ok:true};
  }

  function savings(state,balance,upgrades) {
    const id=state.goal;
    if(!Object.hasOwn(equipment,id)||equipment[id].retired) return null;
    const order=id==='chicken'?null:state.equipment[id]??null;
    const target=order?.paid||price(id);
    const remaining=order?0:Math.max(0,target-balance);
    return {id,...equipment[id],balance,target,remaining,order,reason:availability(state,id,upgrades),
      fraction:order?1:Math.min(1,balance/target)};
  }

  function orderEquipment({economy,farm,day,upgrades},id) {
    if(!Object.hasOwn(equipment,id)) return failure('That equipment is unavailable.');
    const reason=availability(economy,id,upgrades);
    if(reason) return failure(reason);
    const total=price(id);
    if(!Number.isSafeInteger(total)||total<=0||total>config.walletLimit) return failure('The shop can’t quote this item right now.');
    if(farm.money<total) return failure(`You still need ${(total-farm.money).toLocaleString('en-US')} coins.`);
    const order={orderedDay:day,dueDay:day+1,installedDay:null,paid:total,noticePending:false};
    farm.money-=total;
    if(id==='chicken') economy.flock.push({id:`hen-${++economy.henSerial}`,...order});
    else economy.equipment[id]=order;
    record(economy,{kind:'equipment',id,count:1,total,day,place:null});
    return {ok:true,total,message:`Thanks! I’ll deliver your ${equipment[id].name} tomorrow morning.`};
  }

  const placementPending=(state,id)=>state.equipment[id]?.placementPending===true&&state.equipment[id].installedDay===null;
  function installEquipment(state,id,day) {
    if(!placementPending(state,id)) return false;
    Object.assign(state.equipment[id],{installedDay:day,placementPending:false,noticePending:false});
    return true;
  }

  function deliver(state,day,awaitPlacement) {
    for(const [id,order] of Object.entries(state.equipment)) {
      if(!awaitPlacement||!equipment[id].orderable||order.installedDay!==null||day<order.dueDay||order.placementPending) continue;
      Object.assign(order,{placementPending:true,noticePending:true});
    }
    for(const order of [...Object.values(state.equipment),...state.flock]) {
      if(order.installedDay!==null||order.placementPending||day<order.dueDay) continue;
      order.installedDay=day;
      order.noticePending=true;
    }
  }

  function takeDeliveryNotice(state) {
    const poultry=state.flock.filter(hen=>hen.noticePending);
    if(poultry.length) {
      for(const hen of poultry) hen.noticePending=false;
      return poultry.length===1?'Your chicken arrived at the coop.':`Your ${poultry.length} chickens arrived at the coop.`;
    }
    const item=equipmentStock(state).find(entry=>entry.order?.noticePending);
    if(!item) return null;
    item.order.noticePending=false;
    return item.order.placementPending?`Your ${item.name} has arrived. Choose a spot in Edit Farm.`:
      `Your ${item.name} was delivered to the ${item.site.toLowerCase()}.`;
  }

  function trade({economy,farm,kitchen,context,story,day,minutes,phase},{kind,id,place,count,specimenId},tables=null) {
    if(!tables&&(market(day,minutes,phase)?.phase!=='open'||economy.stockDay!==day)) return failure('The cart is closed for today.');
    if(!Number.isSafeInteger(count)||count<1||count>9999) return failure('Choose a whole quantity of at least one.');
    if(kind!=='buy'&&kind!=='sell') return failure('Choose an item from the cart.');
    const counter=tables??{buy,sell,stock:economy.stock};
    const table=counter[kind];
    if(!Object.hasOwn(table,id)) return failure('That item is unavailable for this trade.');
    const product=table[id];
    const specimen=kind==='sell'&&product.individual?Fishing.find(context.fishing,specimenId):null;
    if(kind==='sell'&&product.individual&&(!specimen||specimen.species!==id||specimen.place!==place||count!==1||
      !(tradePlaces(context).includes(place)||place==='hands'&&specimen.owner===context.owner&&!Kitchen.reservedGift(kitchen,specimen.id)))) return failure('That fish is no longer available at that location.');
    if(kind==='sell'&&place!=='hands'&&!tradePlaces(context).includes(place)) return failure('That item is unavailable at this location.');
    const total=specimen?.value??product.price*count;
    if(!Number.isSafeInteger(total)||total<1||total>config.walletLimit) return failure('There is no valid price for that quantity.');
    if(kind==='buy') {
      if(place!==Kitchen.destination(context)||product.lucky&&!story.luckyAdopted||product.requires&&!installed(economy,product.requires)) return failure('That item isn’t available to the household.');
      if(id==='hammer'&&context.hasHammer?.()) return failure('The household already has a hammer.');
      if(!Number.isSafeInteger(counter.stock[id])||counter.stock[id]<count) return failure('I don’t have that many left today.');
      if(farm.money<total) return failure('You don’t have enough coins for that quantity.');
      if(!Kitchen.deposit(kitchen,context,place,id,count)) return failure(BagInventory.full);
      counter.stock[id]-=count;
      farm.money-=total;
    } else {
      if(farm.money+total>config.walletLimit) return failure('The household wallet is full.');
      const inHand=place==='hands'&&context.carriedItems&&context.owner&&!specimen?
        CarryItems.held(context.carriedItems,context.owner).find(item=>item.crops?.[id]&&!Kitchen.reservedGift(kitchen,item.id)):null;
      const moved=specimen?Fishing.move(context.fishing,specimen.id,place,'sold'):inHand?
        CarryItems.consumeHarvest(context.carriedItems,inHand,{[id]:count*product.units}):
        Kitchen.withdraw(kitchen,context,place,id,count*product.units);
      if(!moved) return failure('That quantity is no longer available at that location.');
      farm.money+=total;
    }
    record(economy,{kind,id,place,count,total,day});
    return {ok:true,total,message:kind==='buy'?`Thank you! Your purchase is in your bag. Paid ${total} coins.`:
      `Thank you! I’ve added ${total} coins to your household wallet.`};
  }

  function payRent({economy,farm,story,day}) {
    if(story.rentPaid) return failure('This month’s rent is already paid.');
    if(day<config.rentDay) return failure('The rent envelope opens on Day 7.');
    if(farm.money<config.rent) return failure(`You still need ${config.rent-farm.money} coins for rent.`);
    farm.money-=config.rent;
    story.rentPaid=true;
    record(economy,{kind:'rent',id:'rent',count:1,total:config.rent,day,place:null});
    return {ok:true,message:'Rent paid. The house is yours to enjoy for another month.'};
  }

  return {config,buy,sell,income,villageConfig,villageShops,villageSale,villageOrderCatalog,shopForNpc,orderLabel,prepareVillage,
    morningCustomer,villageShopIssue,villageOffers,villageQuote,villageTrade,orderDetails,changeVillageOrder,noteCityMilestone,citySavings,recordUpgrade,equipment,atWorkshop,installed,hens,coopCapacity,availability,equipmentStock,selectGoal,savings,orderEquipment,placementPending,installEquipment,takeDeliveryNotice,speakers,marketHours,marketEvents,marketNotices,initial,restore,advanceDay,market,offers,saleRisksMeal,trade,payRent};
})();
