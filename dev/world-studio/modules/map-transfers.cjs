'use strict';

const {model,scenes}=require('../validation.cjs');

function contents(document) {
  const scene=scenes.createRoad(model.compile(document,{master:true}),{defer:true});
  const movable=id=>!model.protectedIds.has(id)&&!document.objects[id]?.locked&&
    !document.added.find(entry=>entry.id===id)?.patch.locked;
  return [
    ...scene.road.furniture.filter(item=>item.asset&&movable(item.id)&&!item.npcDynamic&&
      !['resident','animal'].includes(item.art)).map(item=>({id:item.id,label:item.name??item.id,kind:'object',item})),
    ...scene.residents.filter(({npc})=>!npc.locked).map(({npc})=>
      ({id:npc.id,label:npc.name,kind:'residents',item:npc})),
    ...scene.animals.filter(site=>!site.metadata?.locked).map(site=>
      ({id:site.id,label:site.pet?.name??site.id,kind:'animals',item:site})),
  ];
}

function plan(documents,transfers) {
  const overlays=Object.fromEntries(Object.keys(documents).map(id=>[id,{
    remove:[],placed:[],added:[],residents:{},animals:{},
  }]));
  const errors=[],ids=new Set(),inventory=new Map();
  for(const move of transfers) {
    const {id,from,to,at}=move??{};
    if(typeof id!=='string'||ids.has(id)||!overlays[from]||!overlays[to]||from===to||
      !Array.isArray(at)||at.length!==2||!at.every(Number.isFinite)) {
      errors.push('Each move needs a unique object, two outdoor maps and a destination position.');continue;
    }
    ids.add(id);
    if(!inventory.has(from)) inventory.set(from,contents(documents[from]));
    const record=inventory.get(from).find(record=>record.id===id);
    if(!record) {errors.push(id+' is missing or protected.');continue;}
    const item=record.item,atArt=model.project({x:at[0],y:at[1]});
    overlays[from].remove.push(id);
    if(record.kind==='object') {
      const original=documents[from].added.find(entry=>entry.id===id);
      const edit={...original?.patch??documents[from].objects[id],at:atArt};
      if(edit.deck) {
        const dx=atArt[0]-item.at[0],dy=atArt[1]-item.at[1];
        edit.deck={...edit.deck,near:[edit.deck.near[0]+dx,edit.deck.near[1]+dy],far:[edit.deck.far[0]+dx,edit.deck.far[1]+dy]};
      }
      if(original) {
        if(documents[to].added.some(entry=>entry.id===id)) {errors.push(id+' already exists in the destination.');continue;}
        overlays[to].added.push({...original,patch:edit});
      } else if(model.base.furniture.some(original=>original.id===id)&&to!=='road') {
        overlays[to].placed.push({id,patch:edit});
      } else errors.push(id+' cannot move to the selected map.');
      continue;
    }
    if(from!=='road'||to==='road') {errors.push('Move an original actor from Old Village or edit its existing transfer.');continue;}
    const patch={...documents[from][record.kind][id],at:atArt},dx=atArt[0]-item.at[0],dy=atArt[1]-item.at[1];
    const translate=([x,y,...rest])=>[x+dx,y+dy,...rest];
    if(record.kind==='residents') {
      for(const key of ['home','interaction','spawn','area']) if(item[key]) patch[key]=translate(item[key]);
      if(item.waypoints) patch.waypoints=item.waypoints.map(translate);
      if(item.motion) patch.motion={...item.motion,...(item.motion.work&&{work:translate(item.motion.work)}),
        ...(item.motion.bounds&&{bounds:translate(item.motion.bounds)})};
      patch.building=null;
    } else {
      if(item.metadata?.interaction) patch.interaction=translate(item.metadata.interaction);
      if(item.roam) {
        const origin=model.base.point(item.at),shift=([x,y,...rest])=>[x+at[0]-origin.x,y+at[1]-origin.y,...rest];
        patch.roam={continuous:item.roam.continuous,speed:item.roam.speed,radius:item.roam.radius,
          ...(item.roam.rest!==undefined&&{rest:item.roam.rest}),...(item.roam.destinations&&{destinations:item.roam.destinations.map(shift)}),
          ...(item.roam.territory&&{territory:shift(item.roam.territory)})};
      }
    }
    overlays[to][record.kind][id]=patch;
  }
  return {overlays,errors};
}

module.exports={contents,plan};
