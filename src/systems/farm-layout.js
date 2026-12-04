'use strict';

const FarmLayout = (() => {
  const grid=.5;
  const margin=.32;
  const world=WorldScenes.maps.garden;
  const {movable,originalPositions}=WorldScenes;
  const snap=(x,y,item)=>({
    x:Math.round((x-item.w/2)/grid)*grid,
    y:Math.round((y-item.d/2)/grid)*grid,
  });
  const overlap=(a,b,padding=0)=>a.x<b.x+b.w+padding&&a.x+a.w+padding>b.x&&
    a.y<b.y+b.d+padding&&a.y+a.d+padding>b.y;
  const around=(x,y,r)=>({x:x-r,y:y-r,w:r*2,d:r*2});
  const footprint=(item,point)=>({...item,...point,d:item.d+(item.equipment==='chickenCoop'?1.85:0),
    w:item.w+(item.equipment==='chickenCoop'?.95:0)});
  const at=(id,positions)=>({...movable[id],...originalPositions[id],...positions[id]});
  const meaningful=type=>!['flowers','steps','landscape-plant'].includes(type);
  const entries=economy=>world.furniture.filter(item=>item.type!=='plot'&&(!item.equipment||Economy.installed(economy,item.equipment)));
  const protectedTargets=world.objects.filter(item=>['portal','pond','supplies','storage','clothesline','merchant'].includes(item.kind));
  const protection=[
    ...Object.values(WorldScenes.arrivals.garden).flatMap(({points})=>points.map(([x,y])=>around(x,y,.63))),
    {x:5.8,y:14.25,w:3.04,d:2.08},
    {x:18.69,y:17.89,w:2.55,d:.85},
    {x:4.45,y:19.75,w:2.29,d:1.56},
    {x:14.15,y:23.1,w:4.2,d:2.72},
  ];
  const corridors=[...WorldScenes.layout.garden.paths,...WorldScenes.farmLanes].flatMap(([points,width])=>
    points.slice(1).map(([x,y],index)=>({x,y,from:points[index],radius:width/60+.19})));

  function touchesPath(box,{x,y,from:[ax,ay],radius}) {
    let lower=0,upper=1;
    for(const [start,end,min,max] of [[ax,x,box.x-radius,box.x+box.w+radius],[ay,y,box.y-radius,box.y+box.d+radius]]) {
      const delta=end-start;
      if(!delta) { if(start<min||start>max) return false;continue; }
      const a=(min-start)/delta,b=(max-start)/delta;
      lower=Math.max(lower,Math.min(a,b));
      upper=Math.min(upper,Math.max(a,b));
      if(upper<lower) return false;
    }
    return true;
  }

  function owns(item,economy) { return !!item&&(!item.equipment||Economy.installed(economy,item.equipment)); }
  const isPending=(item,economy)=>!!item?.equipment&&Economy.placementPending(economy,item.equipment);

  function validate(id,point,{positions={},farm,economy,people=[],loose=[],busy=false,install=false,routes=true}) {
    const item=Object.hasOwn(movable,id)?movable[id]:null;
    if(!(install?isPending(item,economy):owns(item,economy))) return 'This object is fixed.';
    if(busy) return 'Wait for the current interaction to finish.';
    if(!Number.isFinite(point?.x)||!Number.isFinite(point?.y)) return 'Choose a spot on the farm.';
    const proposal=footprint(item,point);
    if(point.x<margin||point.y<margin||point.x+proposal.w>world.width-margin||point.y+proposal.d>world.depth-margin)
      return 'Stay inside the farm boundary.';
    if(people.some(person=>overlap(proposal,around(person.x,person.y,.23)))) return 'Give the character room to move.';
    if(loose.some(entry=>overlap(proposal,around(entry.x,entry.y,.25)))) return 'Pick up the item on the ground first.';
    if(overlap(proposal,WorldScenes.layout.garden.barn)) return 'Leave space for a future livestock building.';
    if(Object.values(WorldScenes.stations).some(station=>station.id!==id&&!Economy.installed(economy,station.equipment)&&
      overlap(proposal,footprint(station,originalPositions[station.id])))) return 'Keep the reserved equipment site clear.';
    if(protection.some(box=>overlap(proposal,box))||corridors.some(segment=>touchesPath(proposal,segment))) return 'Keep the path or entrance clear.';
    for(const cell of Object.values(FarmTerrain.cells)) {
      if(!overlap(proposal,cell)) continue;
      if(FarmTerrain.record(farm.terrain,cell.id)?.plot) return 'Cannot place on cultivated soil.';
      if(!FarmTerrain.open(farm.terrain,cell.id)) return 'Clear this area first.';
    }
    const items=[...entries(economy),...WorldScenes.debris.filter(entry=>entry.count&&!(Array.isArray(farm.cleared)&&farm.cleared.includes(entry.id)))
      .map(entry=>({...entry,w:.48,d:.43}))];
    if(items.some(other=>other.id!==id&&overlap(proposal,footprint(other,movable[other.id]?at(other.id,positions):other),
      meaningful(other.type)?.16:.05))) return 'Not enough space here.';
    if(people.some(person=>person.zone==='garden'&&overlap(proposal,around(person.x,person.y,.27)))) return 'Someone is standing there.';
    if(loose.some(object=>overlap(proposal,around(object.x,object.y,.24)))) return 'Pick up the item on the ground first.';
    if(!routes) return '';

    const draft={...positions,[id]:{x:point.x,y:point.y}};
    const nav=WorldScenes.farmNavigation(draft,economy,farm.terrain,install?id:null);
    const start=WorldScenes.arrivals.garden.porch.points.map(([x,y])=>({x,y})).find(p=>nav.canStand(p.x,p.y));
    const targets=[...protectedTargets,...world.objects.filter(target=>target.kind==='production'&&
      (Economy.installed(economy,target.equipment)||target.target===id&&install))];
    if(item.type==='tropical') {
      const target=WorldScenes.resourceSites.garden[id]?.ready;
      const fallen=target&&PlantResources.fallenSpot(nav,target);
      if(target&&!fallen) return 'Leave space to collect fallen resources.';
      if(target) targets.push(target,{...fallen,reach:.53});
    } else if(!item.equipment) targets.push({target:id});
    if(!start||targets.some(target=>!nav.findPath(start,nav.center(target),null,target))) return 'This would block an interaction.';
    for(const point of [WorldScenes.doghouseFoot(at('doghouse',draft)),
      ...(Economy.installed(economy,'chickenCoop')||item.equipment==='chickenCoop'?[WorldScenes.henFoot(at('chicken-coop',draft))]:[])]) {
      if(!nav.canStand(point.x,point.y)||!nav.findPath(start,point,null)) return 'Leave space for the animals.';
    }
    return '';
  }

  function restore(raw,farm,economy) {
    const positions={};
    for(const id of Object.keys(movable)) {
      const saved=raw?.positions?.[id];
      if(owns(movable[id],economy)&&Number.isFinite(saved?.x)&&Number.isFinite(saved?.y))
        positions[id]={x:saved.x,y:saved.y};
    }
    // Revalidate against the whole saved layout so one tree can occupy a spot another has vacated.
    for(const [id,point] of Object.entries(positions)) {
      if(validate(id,point,{positions,farm,economy})) delete positions[id];
    }
    return {positions};
  }

  function coversCell(cell,positions,economy) {
    return Object.values(movable).some(item=>owns(item,economy)&&overlap(cell,footprint(item,at(item.id,positions))));
  }

  function closest(nav,point,peer=null) {
    if(nav.canStand(point.x,point.y,peer)) return point;
    for(let radius=.25;radius<=4;radius+=.25) {
      for(let i=0;i<16;i++) {
        const angle=Math.PI*i/8;
        const x=point.x+radius*Math.cos(angle),y=point.y+radius*Math.sin(angle);
        if(nav.canStand(x,y,peer)) return {x,y};
      }
    }
    return null;
  }

  return {grid,snap,footprint,validate,restore,owns,isPending,coversCell,closest};
})();
