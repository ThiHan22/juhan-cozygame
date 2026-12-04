'use strict';

const Relationships = (() => {
  const people=['juju','thithi'];
  const limit=60;
  const rewards=Object.freeze({
    'padauk-flower':{happiness:15,points:10,lines:['These flowers are beautiful!','The padauk smells lovely. Thank you!']},
    'hibiscus-flower':{happiness:10,points:8,lines:['These flowers are beautiful!','This hibiscus will brighten our home.']},
    mango:{happiness:8,points:5,lines:['Let’s share this mango together.']},
    banana:{happiness:5,points:3,lines:['I’ll save this banana for our afternoon break.']},
    coconut:{happiness:5,points:3,lines:['A coconut from our own garden! Thank you.']},
  });
  const thanks=['You picked this for me? Thank you!','You always make my day better.',
    'I’m happy we’re building this home together.'];
  const receivedToday=(state,recipient,day)=>state.history.some(gift=>gift.recipient===recipient&&gift.day===day);

  function restore(raw,day) {
    const points=Number.isSafeInteger(raw?.points)&&raw.points>=0?raw.points:0;
    const history=[];
    for(const gift of (Array.isArray(raw?.history)?raw.history.slice(-limit):[])) {
      if(!Number.isSafeInteger(gift?.day)||gift.day<1||gift.day>day||!Object.hasOwn(rewards,gift.id)||
        !people.includes(gift.giver)||!people.includes(gift.recipient)||gift.giver===gift.recipient||
        receivedToday({history},gift.recipient,gift.day)) continue;
      const {id,giver,recipient,day:received}=gift;
      history.push({id,giver,recipient,day:received});
    }
    return {points,history};
  }

  function offerings(giver,kitchen,context,places) {
    const held=CarryItems.held(context.carriedItems,giver).filter(item=>item.kind==='goods'&&
      Number.isSafeInteger(item.count)&&item.count>0&&Object.hasOwn(rewards,item.stockId)&&!Kitchen.reservedGift(kitchen,item.id));
    const inHand=held.map(item=>({id:item.stockId,place:'hand',itemId:item.id,count:item.count}));
    const stock=places.filter(place=>Object.hasOwn(Kitchen.locations,place)).flatMap(place=>Object.keys(rewards).flatMap(id=>{
      const count=Kitchen.amount(kitchen,context,place,id);
      return count>0?[{id,place,count}]:[];
    }));
    return [...inHand,...stock];
  }

  function give(state,{giver,recipient,day,gift,needs,kitchen,context,places}) {
    const {id,place,itemId}=gift??{};
    if(!people.includes(giver)||!people.includes(recipient)||giver===recipient||
       !Number.isSafeInteger(day)||day<1||!Object.hasOwn(rewards,id)) return {ok:false,message:'Choose an eligible gift.'};
    if(receivedToday(state,recipient,day)) return {ok:false,message:'They already received a gift today.'};
    const source=offerings(giver,kitchen,context,places)
      .find(offer=>offer.id===id&&offer.place===place&&offer.itemId===itemId);
    const used=source&&(place==='hand'
      ?CarryItems.spendGoods(context.carriedItems,CarryItems.get(context.carriedItems,itemId),1)
      :Kitchen.withdraw(kitchen,context,place,id,1));
    if(!used) return {ok:false,message:'That gift is out of reach or no longer available.'};
    const reward=rewards[id];
    const happiness=PersonalNeeds.rewardHappiness(needs,reward.happiness);
    const points=Math.min(reward.points,Number.MAX_SAFE_INTEGER-state.points);
    state.points+=points;
    state.history.push({id,giver,recipient,day});
    if(state.history.length>limit) state.history.shift();
    return {ok:true,happiness,points};
  }

  function reaction(id,random=Math.random) {
    const lines=[...rewards[id].lines,...thanks];
    return lines[Math.floor(random()*lines.length)];
  }

  return {rewards,restore,receivedToday,offerings,give,reaction};
})();
