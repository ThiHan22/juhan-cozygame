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
  const speakers=MerchantNPC.intro;

  const stock=()=>Object.fromEntries(Object.entries(buy).map(([id,item])=>[id,item.stock]));
  const initial=day=>({stockDay:day,stock:stock(),history:[],totals:{day,income:0,expenses:0},introStep:0,lifetimeIncome:0,greeted:[],rentReminded:false,goal:null,equipment:{},flock:[],henSerial:0});
  const integer=(value,max)=>Number.isSafeInteger(value)?Math.max(0,Math.min(max,value)):0;

  function restore(raw,day,legacyIntro=false,awaitPlacement=false) {
    const state=initial(day);
    if(!raw) return state;
    if(raw.stockDay===day) for(const [id,item] of Object.entries(buy)) {
      if(Object.hasOwn(raw.stock??{},id)) state.stock[id]=integer(raw.stock[id],item.stock);
    }
    if(raw.stockDay===day&&Array.isArray(raw.greeted)) state.greeted=['juju','thithi'].filter(id=>raw.greeted.includes(id));
    if(raw.totals?.day===day) {
      state.totals.income=integer(raw.totals.income,config.walletLimit);
      state.totals.expenses=integer(raw.totals.expenses,config.walletLimit);
    }
    if(Array.isArray(raw.history)) for(const entry of raw.history.slice(-config.historyLimit)) {
      if(!entry||!['buy','sell','rent','equipment','upgrade'].includes(entry.kind)||entry.day<1||entry.day>day||
        !Number.isSafeInteger(entry.day)||!Number.isSafeInteger(entry.total)||entry.total<1||
        entry.total>config.walletLimit||!Number.isSafeInteger(entry.count)||entry.count<1) continue;
      const id=entry.id;
      if(entry.kind==='buy'&&!Object.hasOwn(buy,id)&&id!=='chicken-feed'||entry.kind==='sell'&&!Object.hasOwn(sell,id)||
        entry.kind==='equipment'&&!Object.hasOwn(equipment,id)||entry.kind==='upgrade'&&!Object.hasOwn(Upgrades.catalog,id)) continue;
      state.history.push({kind:entry.kind,day:entry.day,id:entry.kind==='rent'?'rent':id,
        count:Math.min(9999,entry.count),total:entry.total,place:Object.hasOwn(Kitchen.locations,entry.place)||entry.place==='hands'?entry.place:null});
    }
    state.lifetimeIncome=Number.isSafeInteger(raw.lifetimeIncome)&&raw.lifetimeIncome>=0?raw.lifetimeIncome:
      state.history.filter(entry=>entry.kind==='sell').reduce((sum,entry)=>sum+entry.total,0);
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

  function offers(state,kitchen,context,lucky,kind) {
    if(kind==='buy') return Object.entries(buy).filter(([,item])=>(!item.lucky||lucky)&&(!item.requires||installed(state,item.requires)))
      .map(([id,item])=>{
        const owned=id==='hammer'&&context.hasHammer?.();
        return {id,place:Kitchen.destination(context),price:item.price,available:owned?0:state.stock[id],units:1,owned};
      });
    const individual=context.fishing.items.filter(item=>tradePlaces(context).includes(item.place)||
      item.place==='hands'&&item.owner===context.owner&&!Kitchen.reservedGift(kitchen,item.id)).map(item=>({
      id:item.species,place:item.place,price:item.value,available:1,units:1,specimen:item,
    }));
    const hand=context.owner&&context.carriedItems?CarryItems.held(context.carriedItems,context.owner):[];
    const portable=hand.filter(item=>item.kind==='harvest'&&!Kitchen.reservedGift(kitchen,item.id)).flatMap(item=>
      Object.entries(item.crops).filter(([id])=>Object.hasOwn(sell,id)).map(([id,count])=>({
        id,place:'hands',price:sell[id].price,available:count,units:1,
      })));
    return [...individual,...portable,...Object.entries(sell).filter(([,item])=>!item.individual).flatMap(([id,item])=>tradePlaces(context).map(place=>({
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

  function record(state,entry) {
    const field=entry.kind==='sell'?'income':'expenses';
    state.totals[field]+=entry.total;
    if(entry.kind==='sell') state.lifetimeIncome+=entry.total;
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

  function trade({economy,farm,kitchen,context,story,day,minutes,phase},{kind,id,place,count,specimenId}) {
    if(market(day,minutes,phase)?.phase!=='open'||economy.stockDay!==day) return failure('The cart is closed for today.');
    if(!Number.isSafeInteger(count)||count<1||count>9999) return failure('Choose a whole quantity of at least one.');
    if(kind!=='buy'&&kind!=='sell') return failure('Choose an item from the cart.');
    const table=kind==='buy'?buy:sell;
    if(!Object.hasOwn(table,id)) return failure('That item is unavailable for this trade.');
    const product=table[id];
    const specimen=kind==='sell'&&product.individual?Fishing.find(context.fishing,specimenId):null;
    if(kind==='sell'&&product.individual&&(!specimen||specimen.species!==id||specimen.place!==place||count!==1||
      !(tradePlaces(context).includes(place)||place==='hands'&&specimen.owner===context.owner&&!Kitchen.reservedGift(kitchen,specimen.id)))) return failure('That fish is no longer available at that location.');
    if(kind==='sell'&&place!=='hands'&&!tradePlaces(context).includes(place)) return failure('That item is unavailable at this location.');
    const total=specimen?.value??product.price*count;
    if(kind==='buy') {
      if(place!==Kitchen.destination(context)||product.lucky&&!story.luckyAdopted||product.requires&&!installed(economy,product.requires)) return failure('That item isn’t available to the household.');
      if(id==='hammer'&&context.hasHammer?.()) return failure('The household already has a hammer.');
      if(economy.stock[id]<count) return failure('I don’t have that many left today.');
      if(farm.money<total) return failure('You don’t have enough coins for that quantity.');
      if(!Kitchen.deposit(kitchen,context,place,id,count)) return failure(BagInventory.full);
      economy.stock[id]-=count;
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

  return {config,buy,sell,recordUpgrade,equipment,atWorkshop,installed,hens,coopCapacity,availability,equipmentStock,selectGoal,savings,orderEquipment,placementPending,installEquipment,takeDeliveryNotice,speakers,marketHours,marketEvents,marketNotices,initial,restore,advanceDay,market,offers,saleRisksMeal,trade,payRent};
})();
