'use strict';

const Economy = (() => {
  const config={
    startingMoney:500,walletLimit:1_000_000,
    firstMarketDay:2,opens:660,warns:990,closes:1020,travel:9,
    rentDay:7,rent:700,historyLimit:40,
    daytimeTrading:['afternoon'],luckyBalance:1000,
    equipmentPrices:{riceMill:1200,chickenCoop:300,chicken:150,oilPress:2500,storageUpgrade:1500,flourMill:4000,bakeryOven:6000},
  };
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
    tomato:{price:20,stock:5},potato:{price:14,stock:5},carrot:{price:16,stock:5},
    cucumber:{price:16,stock:4},chili:{price:11,stock:4},common:{price:28,stock:3},
    rice:{price:10,stock:6},oil:{price:15,stock:4},seasoning:{price:5,stock:6},
    'meal-market':{price:20,stock:6},'laundry-soap':{price:10,stock:4},'dish-soap':{price:10,stock:4},
    wood:{price:Repair.supplyPrices.wood,stock:10},nails:{price:Repair.supplyPrices.nails,stock:16},
    hammer:{price:Repair.supplyPrices.hammer,stock:1},stone:{price:8,stock:6},'dog-food':{price:10,stock:4,lucky:true},
  };
  const sell={
    ...Object.fromEntries(Object.entries(Farm.crops).map(([id,crop])=>[id,{price:crop.price,units:1}])),
    ...Object.fromEntries(Object.entries(Fishing.fish).map(([id,fish])=>[id,{price:fish.price,units:1,individual:true}])),
    'meal-soup':{price:40,units:2},'meal-stew':{price:50,units:2},'meal-grilled':{price:45,units:2},
    'meal-spicy':{price:65,units:2},'meal-salad':{price:45,units:2},'meal-rice':{price:10,units:2},
  };
  const speakers=MerchantNPC.intro;

  const stock=()=>Object.fromEntries(Object.entries(buy).map(([id,item])=>[id,item.stock]));
  const initial=day=>({stockDay:day,stock:stock(),history:[],totals:{day,income:0,expenses:0},introStep:0,lifetimeIncome:0,greeted:[],rentReminded:false});
  const integer=(value,max)=>Number.isSafeInteger(value)?Math.max(0,Math.min(max,value)):0;

  function restore(raw,day,legacyIntro=false) {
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
      if(!entry||!['buy','sell','rent'].includes(entry.kind)||entry.day<1||entry.day>day||
        !Number.isSafeInteger(entry.day)||!Number.isSafeInteger(entry.total)||entry.total<1||
        entry.total>config.walletLimit||!Number.isSafeInteger(entry.count)||entry.count<1) continue;
      const id=entry.id;
      if(entry.kind==='buy'&&!Object.hasOwn(buy,id)||entry.kind==='sell'&&!Object.hasOwn(sell,id)) continue;
      state.history.push({kind:entry.kind,day:entry.day,id:entry.kind==='rent'?'rent':id,
        count:Math.min(9999,entry.count),total:entry.total,place:Object.hasOwn(Kitchen.locations,entry.place)||entry.place==='hands'?entry.place:null});
    }
    state.lifetimeIncome=Number.isSafeInteger(raw.lifetimeIncome)&&raw.lifetimeIncome>=0?raw.lifetimeIncome:
      state.history.filter(entry=>entry.kind==='sell').reduce((sum,entry)=>sum+entry.total,0);
    state.introStep=legacyIntro&&raw.introStep===4?speakers.length:integer(raw.introStep,speakers.length);
    state.rentReminded=raw.rentReminded===true;
    return state;
  }

  function advanceDay(state,day) {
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

  function offers(state,kitchen,context,lucky,kind) {
    if(kind==='buy') return Object.entries(buy).filter(([,item])=>!item.lucky||lucky)
      .map(([id,item])=>{
        const owned=id==='hammer'&&context.hasHammer?.();
        return {id,place:'basket',price:item.price,available:owned?0:state.stock[id],units:1,owned};
      });
    const individual=context.fishing.items.filter(item=>Object.hasOwn(Kitchen.locations,item.place)||
      item.place==='hands'&&item.owner===context.owner&&!Kitchen.reservedGift(kitchen,item.id)).map(item=>({
      id:item.species,place:item.place,price:item.value,available:1,units:1,specimen:item,
    }));
    const hand=context.owner&&context.carriedItems?CarryItems.held(context.carriedItems,context.owner):[];
    const portable=hand.filter(item=>item.kind==='harvest'&&!Kitchen.reservedGift(kitchen,item.id)).flatMap(item=>
      Object.entries(item.crops).filter(([id])=>Object.hasOwn(sell,id)).map(([id,count])=>({
        id,place:'hands',price:sell[id].price,available:count,units:1,
      })));
    return [...individual,...portable,...Object.entries(sell).filter(([,item])=>!item.individual).flatMap(([id,item])=>Object.keys(Kitchen.locations).map(place=>({
      id,place,price:item.price,units:item.units,available:Math.floor(Kitchen.amount(kitchen,context,place,id)/item.units),
    })).filter(offer=>offer.available>0))];
  }

  function saleRisksMeal(kitchen,context,routine,offer,count) {
    const needed=Object.keys(routine.meals).filter(id=>routine.meals[id].status!=='completed'&&routine.meals[id].portions<Kitchen.config.portions&&kitchen.job?.meal!==id).length;
    if(!needed) return false;
    const ingredient=offer.specimen?'fish':offer.id;
    if(offer.place&&!Kitchen.ingredientSource(offer.place,ingredient)) return false;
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
  const failure=message=>({ok:false,message});

  function trade({economy,farm,kitchen,context,story,day,minutes,phase},{kind,id,place,count,specimenId}) {
    if(market(day,minutes,phase)?.phase!=='open'||economy.stockDay!==day) return failure('The cart is closed for today.');
    if(!Number.isSafeInteger(count)||count<1||count>9999) return failure('Choose a whole quantity of at least one.');
    if(kind!=='buy'&&kind!=='sell') return failure('Choose an item from the cart.');
    const table=kind==='buy'?buy:sell;
    if(!Object.hasOwn(table,id)) return failure('That item is unavailable for this trade.');
    const product=table[id];
    const specimen=kind==='sell'&&product.individual?Fishing.find(context.fishing,specimenId):null;
    if(kind==='sell'&&product.individual&&(!specimen||specimen.species!==id||specimen.place!==place||count!==1||
      !(Object.hasOwn(Kitchen.locations,place)||place==='hands'&&specimen.owner===context.owner&&!Kitchen.reservedGift(kitchen,specimen.id)))) return failure('That fish is no longer available at that location.');
    const total=specimen?.value??product.price*count;
    if(kind==='buy') {
      if(place!=='basket'||product.lucky&&!story.luckyAdopted) return failure('That item isn’t available to the household.');
      if(id==='hammer'&&context.hasHammer?.()) return failure('The household already has a hammer.');
      if(economy.stock[id]<count) return failure('I don’t have that many left today.');
      if(farm.money<total) return failure('You don’t have enough coins for that quantity.');
      if(!Kitchen.deposit(kitchen,context,place,id,count)) return failure('There isn’t enough room in your basket.');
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
    return {ok:true,message:kind==='buy'?`Thank you! Your purchase is in the basket. Paid ${total} coins.`:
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

  return {config,buy,sell,speakers,marketHours,marketEvents,marketNotices,initial,restore,advanceDay,market,offers,saleRisksMeal,trade,payRent};
})();
