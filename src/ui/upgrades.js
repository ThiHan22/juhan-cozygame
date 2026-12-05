'use strict';

const UpgradeUI = (() => {
  const {node,button}=HouseholdUI;
  const coins=amount=>`${amount.toLocaleString('en-US')} coins`;
  const labels={juju:'juju',thithi:'thihan'};
  const format=(amount,unit='')=>`${Number(amount.toFixed(1))}${unit}`;
  let category='Characters';

  function artwork(spec,icon,level=1) {
    if(spec.inventoryArt) return InventoryArt.picture(spec.inventoryArt,level);
    if(spec.owner) {
      const portrait=node('img');
      portrait.src=`assets/characters/${labels[spec.owner]}/emotions/neutral.png`;
      portrait.alt='';
      return portrait;
    }
    if(spec.art) return ProductionArt.picture(spec.art);
    const image=node('span','','upgrade-art-symbol');
    image.innerHTML=icon(spec.icon);
    image.setAttribute('aria-hidden','true');
    return image;
  }

  function show(household,{context,buy,icon},message='') {
    const data=context();
    const state=data.upgrades;
    const root=node('div','','upgrade-center');
    const active=node('section','','upgrade-active');
    const jobs=Object.entries(state.jobs);
    active.append(node('h3',`Active Upgrades · ${jobs.length}/${Upgrades.config.limit}`));
    if(!jobs.length) active.append(node('p','No upgrades in progress.'));
    for(const [id,job] of jobs) {
      const spec=Upgrades.catalog[id];
      const row=node('article','','upgrade-job');
      const info=node('div');
      const timer=node('small');
      timer.dataset.upgradeTime=id;
      const bar=node('progress');
      bar.dataset.upgradeProgress=id;
      bar.max=job.total;
      bar.setAttribute('aria-label',`${spec.name} progress`);
      info.append(node('strong',spec.name),node('p',`Level ${job.target-1} → ${job.target}`),bar,timer);
      row.append(artwork(spec,icon,job.target),info);
      active.append(row);
    }
    const tabs=node('div','','upgrade-tabs');
    tabs.setAttribute('role','group');
    tabs.setAttribute('aria-label','Upgrade categories');
    for(const name of Upgrades.categories) {
      const tab=button(name,()=>{
        category=name;
        show(household,{context,buy,icon});
        household.dialog.querySelector('[aria-pressed=true]')?.focus({preventScroll:true});
      });
      tab.setAttribute('aria-pressed',String(name===category));
      tabs.append(tab);
    }
    const cards=node('div','','upgrade-cards');
    if(category==='Livestock'&&!Economy.installed(data.economy,'chickenCoop')) {
      cards.append(node('p','Install a Chicken Coop to unlock capacity and egg upgrades.'));
    } else for(const offer of Upgrades.offers(state,data).filter(item=>item.category===category)) {
      const card=node('article','','upgrade-card');
      card.dataset.upgrade=offer.id;
      const header=node('div','','upgrade-card-heading');
      header.append(artwork(offer,icon,offer.current),node('h3',offer.name));
      card.append(header);
      if(!offer.future) {
        const next=offer.values[offer.next-1];
        card.append(node('p',next===undefined?`Level ${offer.current}`:`Level ${offer.current} → ${offer.next}`,'upgrade-level'));
        const stat=node('p',`${offer.stat} · ${format(offer.values[offer.current-1],offer.unit)}`,'upgrade-stat');
        if(next!==undefined) stat.append(node('strong',` → ${format(next,offer.unit)}`));
        card.append(stat);
        if(offer.inventoryArt) {
          const tiers=node('div','','upgrade-artwork-tiers');
          for(const [index,value] of offer.values.entries()) {
            const tier=node('span');
            tier.append(InventoryArt.picture(offer.inventoryArt,index+1),node('small',`L${index+1} · ${value}`));
            tiers.append(tier);
          }
          card.append(tiers);
        }
        if(offer.cost) card.append(node('p',`${coins(offer.cost)} · ${offer.seconds}s`,'upgrade-cost'));
      }
      const status=node('p',offer.reason?`${offer.status} · ${offer.reason}`:offer.status,'upgrade-card-status');
      status.dataset.availability=offer.status;
      card.append(status);
      if(offer.cost) {
        const start=button('Upgrade',()=>{
          const result=buy(offer.id,offer.current);
          show(household,{context,buy,icon},result.ok?`${offer.name} upgrade started.`:result.message);
        },{primary:true,disabled:offer.status!=='Available'});
        start.setAttribute('aria-label',`Upgrade ${offer.name}`);
        card.append(start);
      }
      cards.append(card);
    }
    const status=node('p',message,'upgrade-message');
    status.setAttribute('role','status');
    root.append(active,node('p',`Household wallet · ${coins(data.farm.money)}`,'upgrade-wallet'),tabs,status,cards);
    household.render('upgrades','Upgrade Center',category,root);
    update(household,state);
  }

  function update(household,state) {
    if(!household.dialog.open||household.dialog.dataset.mode!=='upgrades') return;
    for(const bar of household.dialog.querySelectorAll('[data-upgrade-progress]')) {
      const job=state.jobs[bar.dataset.upgradeProgress];
      if(!job) continue;
      const elapsed=job.total-job.remaining;
      if(bar.value!==elapsed) bar.value=elapsed;
      const time=household.dialog.querySelector(`[data-upgrade-time="${bar.dataset.upgradeProgress}"]`);
      const text=`${Math.ceil(job.remaining)}s left · ${Math.floor(elapsed/job.total*100)}%`;
      if(time.textContent!==text) time.textContent=text;
    }
  }

  return {show,update};
})();
