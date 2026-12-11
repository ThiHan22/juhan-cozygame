'use strict';

const InventoryUI = (() => {
  const {node,button}=HouseholdUI;
  const categories=['All','Seeds','Crops','Fish','Animal products','Ingredients','Cooked food','Materials'];
  const symbols={'market-meat':'pot',wood:'branch',stone:'stone',grass:'grass',nails:'hammer',oil:'water',seasoning:'soap','dog-food':'paw'};
  function picture(id,icon) {
    const crop=id.startsWith('seed-')?id.slice(5):id;
    const recipe=id.startsWith('meal-')?id.slice(5):id;
    if(ProductionArt.has(recipe)) return ProductionArt.picture(recipe,'inventory-item-art');
    const resource=Object.hasOwn(PlantResources.items,id);
    const specimen=Object.hasOwn(Fishing.fish,id);
    if(resource||specimen||Object.hasOwn(Farm.catalog,crop)) {
      const art=node('canvas','','inventory-item-art');
      art.width=64;
      art.height=52;
      art.setAttribute('aria-hidden','true');
      if(resource) PlantResourceArt.icon(art,id);
      else if(specimen) HouseArt.fishIcon(art,id);
      else HouseArt.cropIcon(art,crop);
      return art;
    }
    const art=node('span','','inventory-item-art');
    art.innerHTML=icon(id.startsWith('seed-')?'seed':symbols[id]??'chest');
    art.setAttribute('aria-hidden','true');
    return art;
  }

  function slots(kitchen,context,place,accept) {
    const cards=Object.keys(kitchen.stock[place]).filter(id=>Kitchen.portableStock(id)&&accept(id)).flatMap(id=>{
      const quantity=Kitchen.amount(kitchen,context,place,id);
      return quantity?[{id,quantity,specimens:[]}]:[];
    });
    const fish=new Map();
    for(const item of Fishing.at(context.fishing,place)) {
      if(!accept(item.species)) continue;
      if(!fish.has(item.species)) fish.set(item.species,[]);
      fish.get(item.species).push(item);
    }
    for(const [id,specimens] of fish) cards.push({id,quantity:specimens.length,specimens});
    return cards.sort((a,b)=>Kitchen.items[a.id].name.localeCompare(Kitchen.items[b.id].name));
  }

  function meter(kind,level,label,used,limit,portrait) {
    const card=node('section','','inventory-meter');
    const art=InventoryArt.picture(kind,level);
    art.className='inventory-container-art';
    const text=node('div');
    const progress=node('progress');
    progress.max=limit;
    progress.value=Math.min(limit,used);
    progress.setAttribute('aria-label',`${label} capacity`);
    text.append(node('strong',label),node('small',`${used} / ${limit} items${used>=limit?' · Full':''}`),progress);
    if(portrait) card.append(portrait);
    card.append(art,text);
    return card;
  }

  function show(household,{person,kitchen,context,mode,view,filter,transfer,depositAll,pending,claim,held,hold,icon,redraw,notice}) {
    const root=node('div','','inventory-panel');
    const main='pantry';
    const capacity=place=>BagInventory.capacity(place,context.upgrades);
    const used=place=>BagInventory.total(kitchen,context,place);
    const portrait=node('img','','inventory-portrait');
    portrait.src=`assets/characters/${person.id==='juju'?'juju':'thihan'}/emotions/neutral.png`;
    portrait.alt=person.name;
    const meters=node('div','','inventory-meters');
    meters.append(meter('bag',Upgrades.level(context.upgrades,`${person.id}-bag`),'Shoulder bag',used(person.id),capacity(person.id),portrait),
      meter('storage',Upgrades.level(context.upgrades,'storage'),'Main Storage',used(main),capacity(main)));
    root.append(meters);
    if(pending) {
      const row=node('div','','inventory-waiting');
      row.append(picture(pending.species,icon),node('span',`${Fishing.describe(pending)} is waiting for space.`),
        button('Collect fish',claim,{primary:true}));
      root.append(row);
    }

    const tabs=node('div','','inventory-tabs');
    tabs.setAttribute('role','group');
    tabs.setAttribute('aria-label','Inventory locations');
    for(const [id,label] of [[person.id,'My bag'],[main,mode==='fridge'?'Refrigerator':'Main Storage']]) {
      const tab=button(label,()=>redraw({place:id,selected:null}));
      tab.dataset.inventoryTab=id;
      tab.setAttribute('aria-pressed',String(view.place===id));
      tabs.append(tab);
    }
    const filters=node('div','','inventory-tabs');
    filters.setAttribute('role','group');
    filters.setAttribute('aria-label','Item categories');
    for(const name of categories) {
      const tab=button(name,()=>redraw({category:name,selected:null}));
      tab.dataset.inventoryCategory=name;
      tab.setAttribute('aria-pressed',String(view.category===name));
      filters.append(tab);
    }
    root.append(tabs,filters);
    const status=node('p',notice,'inventory-status');
    status.setAttribute('role','status');
    root.append(status);

    const canTransfer=mode!=='bag';
    const bagView=view.place===person.id;
    const rows=slots(kitchen,context,view.place,filter).filter(card=>view.category==='All'||BagInventory.category(card.id)===view.category);
    const selected=rows.find(card=>card.id===view.selected);
    const grid=node('div','','inventory-slots');
    if(!rows.length) grid.append(node('p',view.category==='All'?'This space is empty.':'No items in this category.'));
    for(const item of rows) {
      const card=button('',()=>redraw({selected:item.id}));
      card.classList.add('inventory-slot');
      card.dataset.inventoryItem=item.id;
      card.setAttribute('aria-pressed',String(item===selected));
      card.append(picture(item.id,icon),node('strong',Kitchen.items[item.id].name),node('small',`×${item.quantity}`));
      grid.append(card);
    }
    root.append(grid);

    const actions=node('div','','inventory-actions');
    if(selected&&(canTransfer||selected.specimens.length||bagView&&Object.hasOwn(Farm.catalog,selected.id))) {
      const value=node(selected.specimens.length?'select':'input');
      const label=node('label',selected.specimens.length?'Fish weight':'Quantity');
      value.setAttribute('aria-label',label.textContent);
      const target=bagView?main:person.id;
      if(selected.specimens.length) {
        for(const fish of selected.specimens) {
          const option=node('option',`${(fish.weight/100).toFixed(2)} kg`);
          option.value=fish.id;
          value.append(option);
        }
      } else {
        value.type='number';
        value.min=1;
        value.max=selected.quantity;
        value.value=1;
      }
      label.append(value);
      if(canTransfer||selected.specimens.length) actions.append(label);
      if(canTransfer) actions.append(button(bagView?'Deposit Selected':'Withdraw Selected',()=>{
        transfer(view.place,target,selected.id,selected.specimens.length?1:Number(value.value),selected.specimens.length?value.value:null);
      },{primary:true}));
      if(bagView&&(selected.specimens.length||Object.hasOwn(Farm.catalog,selected.id))) {
        actions.append(button('Hold one to give or place',()=>hold(selected.id,selected.specimens.length?value.value:null)));
      }
    }
    if(canTransfer) actions.append(button('Deposit All',depositAll,{primary:!selected}));
    else actions.append(node('small','Visit a storage box, storage shed or the refrigerator to transfer items.'));
    root.append(actions);
    for(const {text,actions:choices} of held) {
      const row=node('div','','inventory-waiting');
      row.append(node('strong',text));
      for(const [label,run] of choices) row.append(button(label,run));
      root.append(row);
    }
    household.render('inventory','Inventory',mode==='fridge'?'Refrigerator · Food from Main Storage':person.name,root,person);
  }

  return {show};
})();
