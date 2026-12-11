'use strict';

const MarketUI = (() => {
  const {node,button}=HouseholdUI;
  const source=place=>place==='hands'?'hand':Kitchen.locations[place];
  const coins=amount=>`${amount.toLocaleString('en-US')} coins`;
  const name=(id,kind)=>kind==='order'?Economy.orderLabel(id):kind==='upgrade'?Upgrades.catalog[id].name:kind==='equipment'?Economy.equipment[id].name:kind==='sell'&&Economy.sell[id]?.units===2?
    `${Kitchen.recipes[id.slice(5)].name} (2 portions)`:Kitchen.items[id]?.name??'Rent';
  function illustration(id) {
    if(id==='fish'||Object.hasOwn(Fishing.fish,id)) id='fish';
    if(ProductionArt.has(id)) return ProductionArt.picture(id,'market-product-art');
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
    household.render('market-meeting','Talk to Uncle Ben','Farmyard pullout',content);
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
    household.render('market-intro','The merchant cart','Farmyard pullout',content);
  }

  function shop(household,model,initialKind) {
    const village=!!model.portrait;
    const sides=model.sides??['buy','sell'];
    let kind=initialKind;
    let selectedKey=null;
    let waitingForSelection=false;
    let count=1;
    const key=offer=>offer.specimen?.id??`${offer.id}/${offer.place}`;

    function render(message='',focus=null,scrollTop=0,gain=0) {
      const balance=model.balance();
      const revision=model.revision?.();
      const options=model.offers(kind);
      const selected=waitingForSelection?null:options.find(option=>key(option)===selectedKey)??options.find(option=>option.available>0)??options[0];
      selectedKey=selected?key(selected):null;
      const content=node('div','','market-content');
      const tabs=node('div','','market-tabs');
      tabs.setAttribute('role','group');
      tabs.setAttribute('aria-label','Trade type');
      for(const side of sides) {
        const control=button(side==='buy'?'Buy':'Sell',()=>{
          if(kind===side) return;
          kind=side;
          selectedKey=null;
          waitingForSelection=false;
          count=1;
          render('',side);
        });
        control.dataset.tradeTab=side;
        control.setAttribute('aria-pressed',String(side===kind));
        tabs.append(control);
      }
      if(model.orders) tabs.append(button('Orders',model.orders));
      const till=node('span',coins(balance),'market-till');
      if(gain) till.classList.add('market-gain');
      tabs.append(till);
      const wares=node('div','','market-wares');
      wares.setAttribute('role','group');
      wares.setAttribute('aria-label',kind==='buy'?'Items for sale':'Products you can sell');
      const catalog=options.map(offer=>{
        const label=offer.specimen?Fishing.describe(offer.specimen):name(offer.id,kind);
        const row=button('',()=>{
          selectedKey=key(offer);
          waitingForSelection=false;
          count=1;
          render('',selectedKey,wares.scrollTop);
        });
        row.className='market-product';
        row.dataset.product=key(offer);
        row.setAttribute('aria-pressed',String(key(offer)===selectedKey));
        const detail=node('span','','market-product-detail');
        detail.append(node('strong',label),
          node('small',kind==='buy'?(offer.owned?'Already owned':
            `${offer.available?offer.available+' in stock':'Sold out today'}${village?' · You have '+offer.ownedCount:''}`):
            `${source(offer.place)} · ${village?`You have ${offer.ownedCount} · `:''}${offer.available} ${offer.units===2?(offer.available===1?'batch':'batches'):'available'}`));
        row.append(illustration(offer.id),detail,node('span',`${coins(offer.price)}${village&&!offer.specimen?' each':''}`,'market-price'));
        return row;
      });
      wares.append(...catalog);
      if(!catalog.length) wares.append(node('p',model.empty?.(kind)??'Bring a harvest, a fish, or two matching homemade portions to sell.','market-empty'));
      const status=node('p',message,'market-message');
      status.setAttribute('role','status');

      const scene=node('div','','market-layout');
      const counter=node('div','','market-counter');
      if(village) counter.append(villagePortrait(model));
      else counter.append(stall(kind==='buy'?'trade':'talk'),greeting(kind==='buy'?'Fresh supplies today!':'Let’s see what you’ve brought from home.'));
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
        if(!selected.specimen) quantity.append(decrement,input,increment);
        if(kind==='sell'&&!selected.specimen&&selected.available>1) {
          const all=button('Sell All',()=>{input.value=selected.available;quote();});
          all.classList.add('market-sell-all');
          quantity.append(all);
        }
        const total=node('output');
        total.setAttribute('aria-label','Total transaction price');
        confirm=node('button',kind==='buy'?'Confirm purchase':'Confirm sale','action-button');
        confirm.type='submit';
        const guidance=node('p','','market-guidance');
        guidance.id='market-guidance';
        confirm.setAttribute('aria-describedby',guidance.id);
        const description=node('div','','market-order');
        description.append(node('strong',selected.specimen?Fishing.describe(selected.specimen):name(selected.id,kind)),
          node('small',kind==='buy'?(selected.id==='hammer'?'To shared outdoor gear':'To your shoulder bag'):`From ${source(selected.place)}`));

        function quote() {
          count=Number(input.value);
          const valid=Number.isSafeInteger(count)&&count>=1;
          const cost=valid?selected.price*count:0;
          let reason='';
          if(!valid) reason='Choose a whole quantity.';
          else if(count>selected.available) reason=selected.owned?'The household already has a hammer.':
            kind==='buy'?'That quantity is out of stock.':'That quantity isn’t available at this location.';
          else if(kind==='buy'&&cost>balance) reason='Your wallet is a little short.';
          else if(kind==='buy'&&model.canFit&&!model.canFit(selected,count)) reason=BagInventory.full;
          else if(village&&kind==='sell'&&balance+cost>Economy.config.walletLimit) reason='The household wallet is full.';
          const shortOnFood=!reason&&kind==='sell'&&model.saleRisksMeal(selected,count);
          confirm.disabled=!!reason;
          confirm.textContent=shortOnFood?'Sell anyway':kind==='buy'?'Confirm purchase':'Confirm sale';
          decrement.disabled=!valid||count<=1;
          increment.disabled=valid&&count>=selected.available;
          total.textContent=`Total ${coins(cost)}`;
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
          const result=model.trade({kind,id:selected.id,place:selected.place,count,specimenId:selected.specimen?.id},revision);
          if(result.ok) {
            waitingForSelection=village;
            count=1;
            render(result.message,selectedKey,wares.scrollTop,kind==='sell'?result.total:0);
          } else status.textContent=result.message;
        });
        checkout.append(description,quantity,total,confirm,guidance);
        goods.append(checkout);
        quote();
      }
      const goal=model.goal?.();
      if(goal) goods.append(node('p',`${goal.name} · ${goalStatus(goal)}`,'market-goal'));
      if(gain) status.prepend(node('strong',`+${coins(gain)} `,'market-gain'));
      goods.append(status,model.back?button('Back',model.back):button('Back to Uncle Ben',()=>encounter(household,model)));
      scene.append(counter,goods);
      content.append(scene);
      if(village) content.classList.add('village-market-content');
      household.render('market',model.title??'Uncle Ben’s market',model.kicker??'Farmyard pullout',content,model.person);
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

  function villagePortrait(model) {
    const panel=node('div','','village-market-portrait');
    panel.append(model.portrait());
    const caption=node('div');
    const name=node('strong',model.name);
    name.lang='my';
    caption.append(name,node('p',model.role));
    panel.append(caption);
    return panel;
  }

  function villageOrders(household,model,message='') {
    const revision=model.revision();
    const content=node('div','','market-content village-market-content');
    const layout=node('div','','market-layout');
    const goods=node('div','','market-goods');
    const till=node('p',`Household wallet · ${coins(model.balance())}`,'equipment-wallet');
    const status=node('p',message,'market-message');
    status.setAttribute('role','status');
    goods.append(till);
    const order=model.order();
    if(order) {
      const card=node('section','','village-order-card');
      const closed=['complete','declined'].includes(order.status);
      const description=order.status==='complete'?'Completed today':order.status==='declined'?'Declined':
        order.status==='accepted'?'Accepted · Available this morning':`Day ${model.day()} · ${model.gate?'This morning':'Available today'}`;
      card.append(node('h3',description),node('p',`Reward · ${coins(order.reward)}`));
      const list=node('ul','','village-order-items');
      for(const item of order.items) {
        const row=node('li');
        const label=Kitchen.items[item.id].name;
        row.append(illustration(item.id),node('strong',label),node('span',closed?`× ${item.count}`:`${item.owned} / ${item.count}`));
        list.append(row);
      }
      card.append(list);
      if(order.specimens.length&&!closed) {
        card.append(node('p',`Fish selected from your stock · ${order.specimens.map(Fishing.describe).join(', ')}`));
      }
      const act=action=>{
        const result=model.change(order.id,action,revision);
        if(result.ok) villageOrders(household,model,result.message);
        else status.textContent=result.message;
      };
      const controls=node('div','','market-actions');
      if(!closed) {
        if(model.gate&&order.status==='open') controls.append(button('Accept request',()=>act('accept'),{primary:true}));
        else controls.append(button('Fulfill order',()=>act('complete'),{primary:true,disabled:!order.ready}));
        if(model.gate) controls.append(button('Decline',()=>act('decline')));
        if(!order.ready) card.append(node('p','Bring the listed items in your bag or Main Storage.'));
      }
      card.append(controls);
      goods.append(card);
    } else goods.append(node('p','No order from this shop today.','market-empty'));
    goods.append(status,button(model.gate?'Leave':'Back',model.back));
    layout.append(villagePortrait(model),goods);
    content.append(layout);
    household.render('market',model.gate?'Morning farm-gate customer':model.title,model.gate?`Day ${model.day()} · Farmyard`:'Village orders',content,model.person);
  }

  function goalStatus(goal) {
    if(goal.order?.installedDay!=null) return 'Installed';
    if(goal.order) return `Delivery Day ${goal.order.dueDay}`;
    return goal.remaining?`${goal.remaining.toLocaleString('en-US')} to go`:goal.reason||'Ready to order';
  }

  function equipmentIcon(model,item) {
    if(item.art&&ProductionArt.has(item.art)) return ProductionArt.picture(item.art);
    const picture=node('span','','equipment-icon');
    picture.setAttribute('aria-hidden','true');
    picture.innerHTML=model.icon(item.icon);
    return picture;
  }

  function savingsCard(model,goal,remove) {
    const card=node('section','','savings-card');
    const title=node('div','','savings-card-title');
    title.append(equipmentIcon(model,goal),node('strong',goal.name),node('small',goalStatus(goal)));
    const meter=node('progress');
    meter.max=1;
    meter.value=goal.fraction;
    meter.setAttribute('aria-label',`${goal.name} savings progress`);
    const values=node('p',`Wallet ${coins(goal.balance)} · Target ${coins(goal.target)} · ${coins(goal.remaining)} remaining`);
    card.append(title,meter,values);
    if(remove) card.append(button('Remove savings goal',remove));
    return card;
  }

  function equipmentShop(household,model,{atShop=false,selection='riceMill'}={}) {
    let selectedId=selection;
    let livestock=selection==='chicken';
    let confirming=false;
    let message='';
    function render(focus) {
      const {economy,farm,upgrades}=model.data();
      const items=Economy.equipmentStock(economy,upgrades).filter(item=>!model.shop||(item.id==='chicken')===livestock);
      const selected=items.find(item=>item.id===selectedId)??items[0];
      selectedId=selected.id;
      const shell=node('div','','equipment-shop');
      shell.dataset.shop=model.shop??'catalog';
      const list=node('div','','equipment-list');
      list.setAttribute('role','group');
      list.setAttribute('aria-label','Equipment catalog');
      const phase=item=>item.order?.installedDay!=null?'Installed':item.order?.placementPending?'Ready to place':item.order?'Awaiting delivery':
        item.reason||(farm.money<item.price?'Saving up':'Available to order');
      const goal=Economy.savings(economy,farm.money,upgrades);
      for(const item of items) {
        const row=button('',()=>{
          selectedId=item.id;
          confirming=false;
          message='';
          render('details');
        });
        row.className='equipment-option';
        row.dataset.equipment=item.id;
        row.setAttribute('aria-pressed',String(item.id===selectedId));
        const detail=node('span');
        const status=node('small',phase(item));
        if(item.reason.startsWith('Requires')) {
          const lock=node('span','','equipment-coin');
          lock.setAttribute('aria-hidden','true');
          lock.innerHTML=model.icon('lock');
          status.prepend(lock);
        }
        detail.append(node('strong',item.name),status,
          node('small',`Owned ${item.owned}${item.pending?` · Delivery ${item.pending}`:''}`));
        if(model.shop!=='workshop') detail.append(node('small',item.purpose));
        if(goal?.id===item.id) {
          const bar=node('progress');
          bar.max=1;
          bar.value=goal.fraction;
          bar.setAttribute('aria-label',`${goal.name} savings progress`);
          if(goal.remaining||goal.order) detail.append(node('small',goalStatus(goal)));
          detail.append(bar);
        }
        const price=node('span','','market-price');
        const coin=node('span','','equipment-coin');
        coin.setAttribute('aria-hidden','true');
        coin.innerHTML=model.icon('coin');
        price.append(coin,document.createTextNode(coins(item.price)));
        row.append(equipmentIcon(model,item),detail,price);
        list.append(row);
      }
      const details=node('section','','equipment-detail');
      const heading=node('h3',selected.name);
      heading.tabIndex=-1;
      details.append(heading,node('p',selected.purpose),node('p',`${selected.product} · ${selected.site}`));
      const controls=node('div','','market-actions');
      const order=selected.order;
      const remaining=Math.max(0,selected.price-farm.money);
      if(order?.installedDay!=null) {
        details.append(node('p',`Installed on Day ${order.installedDay}. Paid ${coins(order.paid)}.`));
      } else if(order?.placementPending) {
        details.append(node('p','Delivered. Choose an installation spot in Edit Farm.'));
      } else if(order) {
        details.append(node('p',`Paid ${coins(order.paid)}. Delivery on Day ${order.dueDay}.`));
      } else {
        if(selected.pending) details.append(node('p',`${selected.pending} chickens awaiting morning delivery.`));
        if(selected.reason) details.append(node('p',selected.reason,'equipment-confirm'));
        if(selected.orderable) {
          details.append(node('p',`${coins(selected.price)} · Delivered the next morning.`));
          if(remaining) details.append(node('p',`${coins(remaining)} still needed.`));
          if(confirming) {
            details.append(node('p',`Order the ${selected.name} for ${coins(selected.price)}?`,'equipment-confirm'));
            const confirm=button('Confirm order',()=>{
              const result=model.order(selected.id);
              confirming=false;
              message=result.message;
              render('details');
            },{primary:true,disabled:!!remaining||!!selected.reason});
            confirm.dataset.confirmEquipment='true';
            controls.append(confirm,button('Cancel order',()=>{confirming=false;render('details');}));
          } else if(atShop) controls.append(button(`Order ${selected.name}`,()=>{
            confirming=true;
            render('confirm');
          },{primary:true,disabled:!!remaining||!!selected.reason}));
          else controls.append(button('Visit Ko Phone',()=>model.visit(selected.id),{primary:true}));
        }
      }
      if(!confirming) controls.append(economy.goal===selected.id?button('Remove savings goal',()=>changeGoal(null)):
        button('Set savings goal',()=>changeGoal(selected.id)));
      const status=node('p',message,'market-message');
      status.setAttribute('role','status');
      details.append(controls,status);
      shell.append(node('p',`Household wallet · ${coins(farm.money)}`,'equipment-wallet'));
      if(model.shop==='workshop') {
        const tabs=node('div','','market-actions');
        tabs.setAttribute('role','group');
        tabs.setAttribute('aria-label','Workshop sections');
        for(const [label,isLivestock] of [['Equipment',false],['Livestock',true]]) {
          const tab=button(label,()=>{
            livestock=isLivestock;
            selectedId=isLivestock?'chicken':'riceMill';
            confirming=false;
            message='';
            render('details');
            household.dialog.querySelector(`[data-workshop-section="${isLivestock}"]`)?.focus();
          });
          tab.dataset.workshopSection=String(isLivestock);
          tab.setAttribute('aria-pressed',String(livestock===isLivestock));
          tabs.append(tab);
        }
        shell.append(tabs);
      }
      shell.append(list,details);
      if(goal) shell.append(savingsCard(model,goal));
      shell.append(model.back?button(model.backLabel??'Back to the lane',model.back):button('Household finances',()=>finances(household,model)));
      household.render('equipment-shop',model.shop==='workshop'?'Ko Phone’s workshop':'Equipment catalog',
        model.shop==='workshop'?'လက်သမားဆိုင်':'Shared household',shell);
      if(focus==='confirm') details.querySelector('[data-confirm-equipment]').focus();
      else if(focus==='details') heading.focus();
    }
    function changeGoal(id) {
      const result=model.chooseGoal(id);
      message=result.ok?id?'Savings goal set.':'Savings goal removed.':result.message;
      render('details');
    }
    render();
  }

  function finances(household,model,message='') {
    const {economy,farm,upgrades}=model.data();
    const content=node('div','','finance-content');
    const totals=node('dl','','finance-totals');
    for(const [label,value] of [['Household wallet',farm.money],['Today’s income',economy.totals.income],['Today’s expenses',economy.totals.expenses]]) {
      const group=node('div');
      group.append(node('dt',label),node('dd',coins(value)));
      totals.append(group);
    }
    const city=Economy.citySavings(economy,farm.money);
    const milestone=node('section','','savings-card');
    const meter=node('progress');
    meter.max=1;
    meter.value=city.fraction;
    meter.setAttribute('aria-label','City savings milestone');
    milestone.append(node('strong','Future city savings milestone'),meter,
      node('p',`${coins(city.balance)} in the household wallet · Goal ${coins(city.target)}${city.reached?' · Milestone reached':''}`));
    const ledger=node('ol','','finance-ledger');
    for(const entry of economy.history.slice(-8).reverse()) {
      const row=node('li');
      const product=name(entry.id,entry.kind);
      const what=entry.kind==='rent'?'Rent payment':entry.kind==='equipment'?`Ordered ${product}`:entry.kind==='upgrade'?`Upgraded ${product}`:entry.kind==='order'?`Filled order · ${product}`:
        `${entry.kind==='buy'?'Bought':'Sold'} ${entry.count} × ${product}`;
      row.append(node('span',what),node('small',`Day ${entry.day}`),
        node('strong',`${Economy.income(entry)?'+':'−'}${coins(entry.total)}`,Economy.income(entry)?'finance-credit':''));
      ledger.append(row);
    }
    const status=node('p',message,'market-message');
    status.setAttribute('role','status');
    content.append(totals,milestone);
    const goal=Economy.savings(economy,farm.money,upgrades);
    if(goal) content.append(savingsCard(model,goal,()=>{
      const result=model.chooseGoal(null);
      finances(household,model,result.ok?'Savings goal removed.':result.message);
    }));
    content.append(button('Equipment catalog',()=>equipmentShop(household,model)),
      node('h3','Recent transactions'),economy.history.length?ledger:node('p','Your ledger is empty.'),status);
    household.render('finances','Household finances','Shared household',content);
  }

  return {introduction,encounter,shop,villageOrders,finances,equipmentShop,coins,goalStatus};
})();
