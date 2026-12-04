'use strict';

const Plates = (() => {
  const catalog=Array.from({length:4},(_,i)=>({
    id:`plate-0${i+1}`,name:`Plate 0${i+1}`,shape:'plate',tint:['#e8d2a9','#d4dfc8','#efccad','#e0dcc2'][i],
  }));
  const stages=['dirty','soaped','scrubbed','rinsed','clean'];
  const workStages=stages.slice(0,-1);
  const hand=owner=>`hand:${owner}`;
  const hands=['juju','thithi'].map(hand);
  const emptyMarks=()=>[0,0,0,0];
  const cleanMarks=()=>[1,1,1,1];
  const initial=()=>({items:catalog.map(({id})=>({id,location:'cupboard',stage:'clean',marks:cleanMarks()})),selected:null,washed:0});
  const at=(inventory,location)=>inventory.items.filter(plate=>plate.location===location);
  const clean=plate=>plate.stage==='clean';
  const dirtyAt=(inventory,location)=>at(inventory,location).filter(plate=>!clean(plate));
  const cleanHeld=(inventory,owner)=>at(inventory,hand(owner)).filter(clean);
  const ready=(inventory,count)=>at(inventory,'cupboard').length>=count;
  const setting=(inventory)=>at(inventory,'table').filter(clean);
  const lookup=(item)=>catalog.find(plate=>plate.id===item.id);

  function move(plates,location) {
    for(const plate of plates) plate.location=location;
    return plates.length;
  }

  const canHandle=owner=>ContextActions.allowed(owner,'plates');
  function serve(inventory,count,meal,owner) {
    if(!canHandle(owner)||!Number.isInteger(count)||count<1||setting(inventory).length||!ready(inventory,count)) return false;
    const plates=at(inventory,'cupboard').slice(0,count);
    for(const plate of plates) plate.meal=meal;
    move(plates,'table');
    return true;
  }
  function leaveUsed(inventory,count=catalog.length) {
    for(const plate of setting(inventory).slice(0,count)) {
      plate.stage='dirty';
      plate.marks=emptyMarks();
    }
  }
  function putInCupboard(items) {
    for(const plate of items) delete plate.meal;
    return move(items,'cupboard');
  }
  const returnSetting=inventory=>putInCupboard(setting(inventory));
  const collectUsed=(inventory,owner)=>canHandle(owner)?move(dirtyAt(inventory,'table'),hand(owner)):0;
  const unload=(inventory,owner)=>canHandle(owner)?move(dirtyAt(inventory,hand(owner)),'sink'):0;
  const collectClean=(inventory,owner)=>canHandle(owner)?move(at(inventory,'rack'),hand(owner)):0;
  const store=(inventory,owner)=>canHandle(owner)?putInCupboard(cleanHeld(inventory,owner)):0;

  function wash(inventory,plate,next,owner) {
    return canHandle(owner)&&washStage(inventory,plate,next);
  }
  function washStage(inventory,plate,next) {
    if(!stages.includes(next)||!inventory.items.includes(plate)||plate.location!=='sink'||
      stages[stages.indexOf(plate.stage)+1]!==next) return false;
    if(next==='scrubbed'&&!plate.marks.every(value=>value>=1)) return false;
    plate.stage=next;
    if(next==='clean') {
      plate.location='rack';
      inventory.washed++;
    }
    return true;
  }
  function quickCandidates(inventory,owner) {
    if(!['juju','thithi'].includes(owner)) return [];
    return inventory.items.filter(plate=>!clean(plate)&&
      (['sink','table'].includes(plate.location)||canHandle(owner)&&plate.location===hand(owner)));
  }

  function quickWash(inventory,batch,owner) {
    const eligible=quickCandidates(inventory,owner);
    for(const plate of eligible.filter(entry=>batch.includes(entry))) {
      plate.location='sink';
      plate.marks=cleanMarks();
      for(const stage of stages.slice(stages.indexOf(plate.stage)+1)) washStage(inventory,plate,stage);
    }
    if(inventory.selected&&!at(inventory,'sink').some(plate=>plate.id===inventory.selected)) inventory.selected=null;
  }

  function readMarks(values,stage) {
    if(['scrubbed','rinsed','clean'].includes(stage)) return cleanMarks();
    if(stage!=='soaped') return emptyMarks();
    return emptyMarks().map((_,i)=>Number.isFinite(values?.[i])?Math.max(0,Math.min(1,values[i])):0);
  }
  function restore(raw) {
    const result=initial();
    for(const plate of result.items) {
      const record=Array.isArray(raw?.items)?raw.items.find(item=>item?.id===plate.id):null;
      if(!stages.includes(record?.stage)) continue;
      const locations=record.stage==='clean'?['cupboard','table','rack',...hands]:
        record.stage==='dirty'?['table','sink',...hands]:['sink'];
      if(!locations.includes(record.location)&&record.location!==hand('thithi')) continue;
      Object.assign(plate,{stage:record.stage,location:record.location,marks:readMarks(record.marks,record.stage)});
      if(record.location!=='cupboard'&&['breakfast','lunch','dinner'].includes(record.meal)) plate.meal=record.meal;
    }
    if(result.items.some(plate=>plate.id===raw?.selected&&plate.location==='sink')) result.selected=raw.selected;
    if(Number.isSafeInteger(raw?.washed)&&raw.washed>=0) result.washed=raw.washed;
    return result;
  }

  function migrate(data) {
    const result=initial();
    const original=['soup-plate','rice-bowl','tea-plate','dinner-plate','broth-bowl','tea-cup'];
    const legacyId=id=>original.includes(id)||typeof id==='string'&&/^meal-[1-9]\d{0,5}-(breakfast|lunch|dinner)-(plate|cup)-[12]$/.test(id);
    const candidates=new Map();
    const ids=Array.isArray(data.dishIds)?data.dishIds:original;
    for(const [index,id] of ids.entries()) {
      if(!legacyId(id)||candidates.has(id)) continue;
      const stage=data.dishes?.[index];
      if(!stages.includes(stage)) continue;
      candidates.set(id,{stage,location:stage==='clean'?'cupboard':'sink',marks:readMarks(data.dishScrub?.[index],stage)});
    }
    if(data.version<6&&data.done?.includes('dishes')) {
      for(const id of original) candidates.set(id,{stage:'clean',location:'cupboard',marks:cleanMarks()});
    }
    for(const place of ['table','juju','thithi']) {
      const held=data.usedDishes?.[place];
      if(!Array.isArray(held)) continue;
      for(const id of held) if(legacyId(id)&&!candidates.has(id)) {
        candidates.set(id,{stage:'dirty',location:place==='table'?place:hand(place),marks:emptyMarks()});
      }
    }
    result.washed=[...candidates.values()].filter(clean).length;
    const priority=([id,plate])=>id===data.dishSelection&&plate.location==='sink'?10:workStages.indexOf(plate.stage);
    const unfinished=[...candidates].filter(([,plate])=>!clean(plate)).sort((a,b)=>priority(b)-priority(a));
    for(const [index,[oldId,state]] of unfinished.slice(0,catalog.length).entries()) {
      Object.assign(result.items[index],state);
      if(oldId===data.dishSelection&&state.location==='sink') result.selected=result.items[index].id;
    }
    return result;
  }

  function recover(inventory) {
    const misplaced=at(inventory,hand('thithi'));
    for(const plate of misplaced) plate.location=clean(plate)?'rack':'sink';
    return misplaced.length;
  }

  const dinnerBacklog=inventory=>backlog({items:inventory.items.filter(item=>item.meal==='dinner')});

  function backlog(inventory) {
    const counts={sink:dirtyAt(inventory,'sink').length,table:dirtyAt(inventory,'table').length,
      juju:dirtyAt(inventory,hand('juju')).length,thithi:dirtyAt(inventory,hand('thithi')).length};
    counts.dirty=counts.sink+counts.table+counts.juju+counts.thithi;
    counts.rack=at(inventory,'rack').length;
    counts.cleanJuju=cleanHeld(inventory,'juju').length;
    counts.cleanThithi=cleanHeld(inventory,'thithi').length;
    counts.unstored=counts.rack+counts.cleanJuju+counts.cleanThithi;
    counts.total=counts.dirty+counts.unstored;
    return counts;
  }
  const describe=counts=>[[counts.sink,'at the sink'],[counts.table,'on the table'],
    [counts.juju,'with Juju'],[counts.thithi,'with Thihan']].filter(([count])=>count>0)
    .map(([count,place])=>`${count} ${place}`).join(', ');
  const describeUnstored=counts=>[[counts.rack,'on the rack'],[counts.cleanJuju,'with Juju'],[counts.cleanThithi,'with Thihan']]
    .filter(([count])=>count>0).map(([count,place])=>`${count} ${place}`).join(', ');
  const label=count=>`${count} ${count===1?'plate':'plates'}`;
  return {initial,restore,migrate,recover,canHandle,dinnerBacklog,stages,at,hand,clean,dirtyAt,cleanHeld,ready,setting,lookup,serve,leaveUsed,
    returnSetting,collectUsed,unload,collectClean,store,wash,quickCandidates,quickWash,backlog,describe,describeUnstored,label};
})();
