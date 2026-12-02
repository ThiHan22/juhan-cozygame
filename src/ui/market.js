'use strict';

const MarketUI = (() => {
  const {node,button}=HouseholdUI;
  const kyat=amount=>`${amount.toLocaleString('en-US')} kyat`;
  const name=(id,kind)=>kind==='sell'&&Economy.sell[id]?.units===2?
    `${Kitchen.recipes[id.slice(5)].name} (2 portions)`:Kitchen.items[id]?.name??'Rent';
  function illustration(id) {
    const image=node('canvas','','market-product-art');
    image.width=image.height=56;
    image.setAttribute('aria-hidden','true');
    MerchantArt.product(image,id);
    return image;
  }
  function greeting(text) {
    const header=node('div','','market-greeting');
    const picture=node('canvas');
    picture.width=picture.height=96;
    picture.setAttribute('aria-hidden','true');
    MerchantArt.portrait(picture);
    const wording=node('div');
    wording.append(node('strong',MerchantNPC.name),node('p',text));
    header.append(picture,wording);
    return header;
  }

  function stall(activity) {
    const picture=node('canvas','','market-stall');
    picture.width=440;
    picture.height=360;
    picture.setAttribute('aria-hidden','true');
    MerchantArt.stall(picture,activity);
    return picture;
  }

  function encounter(household,model,line=model.greeting) {
    const content=node('div','','market-meeting');
    const note=node('div','','market-content');
    const actions=node('div','','market-actions');
    actions.append(button('Buy',()=>shop(household,model,'buy'),{primary:true}),
      button('Sell',()=>shop(household,model,'sell')),
      button('Talk',()=>{const quote=note.querySelector('p');quote.textContent=model.talk();}),
      button('Leave',household.close));
    const saying=greeting(line);
    saying.querySelector('p').setAttribute('role','status');
    note.append(saying,actions);
    content.append(stall('greet'),note);
    household.render('market-meeting','Talk to Uncle Ben','Merchant road',content);
  }

  function introduction(household,{step,next,shop}) {
    if(step>=Economy.speakers.length) { shop();return; }
    const [speaker,line]=Economy.speakers[step];
    const content=node('div','','market-content');
    const quote=node('blockquote',line,'market-quote');
    quote.prepend(node('strong',speaker));
    const status=node('p','','market-message');
    status.setAttribute('role','status');
    const final=step===Economy.speakers.length-1;
    content.append(greeting('Good to meet you both.'),quote,button(final?'Meet Uncle Ben':'Continue',()=>{
      const result=next();
      if(result.ok) introduction(household,{step:step+1,next,shop});
      else status.textContent=result.message;
    },{primary:true}),status);
    household.render('market-intro','The merchant cart','Merchant road',content);
  }

  function shop(household,model,initialKind) {
    let kind=initialKind;
    let selectedKey=null;
    let count=1;
    const key=offer=>`${offer.id}/${offer.place}`;

    function render(message='',focus=null,scrollTop=0) {
      const balance=model.balance();
      const options=model.offers(kind);
      const selected=options.find(option=>key(option)===selectedKey)??options.find(option=>option.available>0)??options[0];
      selectedKey=selected?key(selected):null;
      const content=node('div','','market-content');
      const tabs=node('div','','market-tabs');
      tabs.setAttribute('role','group');
      tabs.setAttribute('aria-label','Trade type');
      for(const side of ['buy','sell']) {
        const control=button(side==='buy'?'Buy':'Sell',()=>{
          if(kind===side) return;
          kind=side;
          selectedKey=null;
          count=1;
          render('',side);
        });
        control.dataset.tradeTab=side;
        control.setAttribute('aria-pressed',String(side===kind));
        tabs.append(control);
      }
      tabs.append(node('span',kyat(balance),'market-till'));
      const wares=node('div','','market-wares');
      wares.setAttribute('role','group');
      wares.setAttribute('aria-label',kind==='buy'?'Items for sale':'Products you can sell');
      const catalog=options.map(offer=>{
        const label=name(offer.id,kind);
        const row=button('',()=>{
          selectedKey=key(offer);
          count=1;
          render('',selectedKey,wares.scrollTop);
        });
        row.className='market-product';
        row.dataset.product=key(offer);
        row.setAttribute('aria-pressed',String(key(offer)===selectedKey));
        const detail=node('span','','market-product-detail');
        detail.append(node('strong',label),
          node('small',kind==='buy'?(offer.owned?'Already owned':offer.available?`${offer.available} in stock`:'Sold out today'):
            `${Kitchen.locations[offer.place]} · ${offer.available} ${offer.units===2?(offer.available===1?'batch':'batches'):'available'}`));
        row.append(illustration(offer.id),detail,node('span',kyat(offer.price),'market-price'));
        return row;
      });
      wares.append(...catalog);
      if(!catalog.length) wares.append(node('p','Bring a harvest, a fish, or two matching homemade portions to sell.','market-empty'));
      const status=node('p',message,'market-message');
      status.setAttribute('role','status');

      const scene=node('div','','market-layout');
      const counter=node('div','','market-counter');
      counter.append(stall(kind==='buy'?'trade':'talk'),greeting(kind==='buy'?'Fresh supplies today!':'Let’s see what you’ve brought from home.'));
      const goods=node('div','','market-goods');
      goods.append(tabs,wares);
      let confirm;
      if(selected) {
        const checkout=node('form','','market-checkout');
        const input=node('input');
        Object.assign(input,{type:'number',min:1,max:Math.max(1,selected.available),step:1,value:count});
        input.setAttribute('aria-label','Quantity');
        const quantity=node('div','','market-quantity');
        const decrement=button('−',()=>step(-1));
        const increment=button('+',()=>step(1));
        decrement.setAttribute('aria-label','Decrease quantity');
        increment.setAttribute('aria-label','Increase quantity');
        quantity.append(decrement,input,increment);
        const total=node('output');
        total.setAttribute('aria-label','Total transaction price');
        confirm=node('button',kind==='buy'?'Confirm purchase':'Confirm sale','action-button');
        confirm.type='submit';
        const guidance=node('p','','market-guidance');
        guidance.id='market-guidance';
        confirm.setAttribute('aria-describedby',guidance.id);
        const description=node('div','','market-order');
        description.append(node('strong',name(selected.id,kind)),
          node('small',kind==='buy'?(selected.id==='hammer'?'To shared outdoor gear':'To household basket'):`From ${Kitchen.locations[selected.place]}`));

        function quote() {
          count=Number(input.value);
          const valid=Number.isSafeInteger(count)&&count>=1;
          const cost=valid?selected.price*count:0;
          let reason='';
          if(!valid) reason='Choose a whole quantity.';
          else if(count>selected.available) reason=selected.owned?'The household already has a hammer.':
            kind==='buy'?'That quantity is out of stock.':'That quantity isn’t available at this location.';
          else if(kind==='buy'&&cost>balance) reason='Your wallet is a little short.';
          const shortOnFood=!reason&&kind==='sell'&&model.saleRisksMeal(selected,count);
          confirm.disabled=!!reason;
          confirm.textContent=shortOnFood?'Sell anyway':kind==='buy'?'Confirm purchase':'Confirm sale';
          decrement.disabled=!valid||count<=1;
          increment.disabled=valid&&count>=selected.available;
          total.textContent=`Total ${kyat(cost)}`;
          guidance.textContent=reason||(shortOnFood?'We may be short of ingredients for a meal together. You can keep some or sell anyway.':'');
          guidance.hidden=!guidance.textContent;
        }
        function step(delta) {
          input.value=Math.max(1,Math.min(selected.available,(Number(input.value)||0)+delta));
          quote();
        }
        input.addEventListener('input',quote);
        checkout.addEventListener('submit',event=>{
          event.preventDefault();
          if(confirm.disabled) return;
          const result=model.trade({kind,id:selected.id,place:selected.place,count});
          if(result.ok) {
            count=1;
            render(result.message,selectedKey,wares.scrollTop);
          } else status.textContent=result.message;
        });
        checkout.append(description,quantity,total,confirm,guidance);
        goods.append(checkout);
        quote();
      }
      goods.append(status,button('Back to Uncle Ben',()=>encounter(household,model)));
      scene.append(counter,goods);
      content.append(scene);
      household.render('market','Uncle Ben’s market','Merchant road · Time paused',content);
      wares.scrollTop=scrollTop;
      if(focus) {
        const control=[...catalog,...tabs.querySelectorAll('button')].find(element=>
          element.dataset.product===focus||element.dataset.tradeTab===focus);
        if(control) control.focus({preventScroll:true});
        else tabs.querySelector('[aria-pressed=true]').focus({preventScroll:true});
      }
    }
    render();
  }

  function finances(household,model,message='') {
    const {economy,farm,story,day}=model.data();
    const {rentDay,rent}=Economy.config;
    const content=node('div','','finance-content');
    const totals=node('dl','','finance-totals');
    for(const [label,value] of [['Household wallet',farm.money],['Today’s income',economy.totals.income],['Today’s expenses',economy.totals.expenses]]) {
      const group=node('div');
      group.append(node('dt',label),node('dd',kyat(value)));
      totals.append(group);
    }
    const envelope=node('section','','rent-envelope');
    envelope.append(node('h3','Rent envelope'));
    const remaining=story.rentPaid?0:Math.max(0,rent-farm.money);
    const deadline=story.rentPaid?'Paid for this month.':day<rentDay?
      `${rentDay-day} in-game ${rentDay-day===1?'day':'days'} until Day ${rentDay}.`:
      day===rentDay?'Rent is due today.':'Rent is overdue. You can still pay whenever you have enough.';
    envelope.append(node('p',`${kyat(rent)} due on Day ${rentDay}. ${deadline}`));
    if(!story.rentPaid) {
      const progress=node('progress');
      Object.assign(progress,{max:rent,value:rent-remaining});
      progress.setAttribute('aria-label','Rent savings');
      envelope.append(progress,node('p',`${kyat(remaining)} still needed.`));
      if(day>=rentDay) {
        if(remaining) envelope.append(node('p','Keep growing, fishing or cooking. Sell at the market and return to the envelope when you’re ready.'));
        envelope.append(button(`Pay ${kyat(rent)} rent`,()=>{
          const result=model.pay();
          if(result.ok) finances(household,model,result.message);
          else status.textContent=result.message;
        },{primary:true,disabled:remaining>0}));
      }
    }
    const ledger=node('ol','','finance-ledger');
    for(const entry of economy.history.slice(-8).reverse()) {
      const row=node('li');
      const what=entry.kind==='rent'?'Rent payment':`${entry.kind==='buy'?'Bought':'Sold'} ${entry.count} × ${name(entry.id,entry.kind)}`;
      row.append(node('span',what),node('small',`Day ${entry.day}`),
        node('strong',`${entry.kind==='sell'?'+':'−'}${kyat(entry.total)}`,entry.kind==='sell'?'finance-credit':''));
      ledger.append(row);
    }
    const status=node('p',message,'market-message');
    status.setAttribute('role','status');
    content.append(totals,envelope,node('h3','Recent transactions'),economy.history.length?ledger:node('p','Your ledger is empty.'),status);
    household.render('finances','Household finances','Shared household · Time paused',content);
  }

  return {introduction,encounter,finances};
})();
