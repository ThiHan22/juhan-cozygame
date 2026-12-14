'use strict';

const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');

const root=path.resolve(__dirname,'../..');
const modules=[
  'assets/packs/catalog.js','assets/packs/village-final/catalog.js',
  ...('time laundry options needs bathroom energy environment-preview water-settings movement-settings area-layout world housekeeping fishing farm-terrain farm actions plant-resources production upgrades bag-inventory kitchen repair merchant economy plates routine onboarding village-life village-layout resident-motion village-npcs village-document scenes outdoors carry lucky chapter bedtime companion relationships quick-housekeeping farm-layout save'.split(' ').map(name=>'src/systems/'+name+'.js')),
];
const engine=modules.map(name=>new vm.Script(fs.readFileSync(path.join(root,name),'utf8'),{filename:name}));
const scope=vm.createContext({});
for(const script of engine) script.runInContext(scope);
const model=vm.runInContext('VillageDocument',scope);
const scenes=vm.runInContext('WorldScenes',scope);
const makeNavigation=vm.runInContext('makeNavigation',scope);
const approvedIds=new Set(model.base.furniture.map(item=>item.id));
const original=scenes.maps.road;

function inspect(document,{deep=true}={}) {
  const errors=model.schema(document);
  const warnings=[],issues=[];
  if(errors.length) return {ok:false,errors:[...errors],warnings,checks:[]};
  const layout=model.compile(document);
  const {road,animals,residents}=scenes.createRoad(layout);
  const checks=[];
  const byId=new Map(road.furniture.map(item=>[item.id,item]));
  const describe=(id,fallback)=>byId.get(id)?.name??fallback??id;
  function report(severity,reason,suggestion,id,name,location=id) {
    (severity==='error'?errors:warnings).push(reason);
    issues.push({severity,reason,suggestion,id,name,location});
  }
  const started=performance.now();
  const entry=layout.arrivals.farmGate.points.map(([x,y])=>({x,y})).find(point=>road.canStand(point.x,point.y));
  if(!entry) report('error','No safe Farmyard arrival remains.','Clear the ground around the Farmyard gate and check the land boundary.','farm-gate','Farmyard entrance','portal:farm-gate');
  else checks.push('Farmyard arrival');
  for(const deck of [...layout.bridges,layout.dock,layout.stairs]) {
    const start=layout.point(deck.near),end=layout.point(deck.far);
    if(road.canStand(start.x,start.y)&&road.clearSegment(start,end)&&road.clearSegment(end,start)) checks.push(deck.id+' in both directions');
    else report('error',deck.id+' has no clear continuous deck.','Check the two deck endpoints and clear anything blocking the approaches.',deck.id,describe(deck.id));
  }
  if(deep&&entry) {
    const important=road.objects.filter(site=>site.kind==='portal'||site.kind==='village-stop'||site.id==='river-fishing');
    for(const site of important) {
      const id=site.building??site.approachBuilding??site.id;
      const location=site.building?site.building:site.kind==='portal'?'portal:'+site.id:null;
      const name=describe(id,site.label);
      if(road.findPath(entry,site,null,site)===null) {
        const advice=road.canStand(site.x,site.y)?'Clear or reconnect the route between the Farmyard and this location.':
          'Move the interaction point onto nearby connected ground, or clear its collision or shoreline obstruction.';
        report('error',site.id+' cannot be reached from the Farmyard.',advice,site.id,name,location??site.id);
      } else checks.push(site.id);
      if(site.kind==='portal'&&site.to==='road'&&!road.arrivals[site.arrival].points.some(([x,y])=>road.canStand(x,y))) {
        report('error',site.id+' has no safe arrival.','Clear nearby ground for a safe landing on this side of the portal.',site.id,site.label,location);
      }
    }
  }
  const origin=([x,y])=>layout.point([x,y]);
  const inWater=at=>layout.waters.some(poly=>layout.contains(poly,...at));
  function warnGround(id,pointName,at,name,location) {
    const {x,y}=origin(at);
    if(!road.canStand(x,y)) report('warning',id+' '+pointName+' is on blocked ground or water.',
      'Move the '+pointName+' onto nearby walkable ground.',id,name,location);
  }
  for(const {npc} of residents) {
    warnGround(npc.id,'standing point',npc.at,npc.name,'npc:'+npc.id);
    for(const key of ['home','spawn','interaction']) if(npc[key]) warnGround(npc.id,key,npc[key],npc.name,'npc:'+npc.id);
    for(const at of npc.waypoints??[]) warnGround(npc.id,'waypoint',at,npc.name,'npc:'+npc.id);
  }
  for(const site of animals) {
    if(site.medium==='water') {
      if(!inWater(site.at)) report('warning',site.id+' is outside water.','Move this animal back within its water habitat.',site.id,site.id,'animal:'+site.id);
    } else if(site.medium==='ground') warnGround(site.id,'position',site.at,site.pet?.name??site.id,'animal:'+site.id);
    if(site.target&&site.metadata?.interaction) warnGround(site.id,'interaction',site.metadata.interaction,site.pet?.name??site.id,'animal:'+site.id);
  }
  for(const item of road.furniture) {
    if(item.at&&item.id!=='river-boat'&&(document.objects[item.id]?.at||item.id.startsWith('studio-'))) {
      const point=origin(item.at);
      if(!road.inBounds(point.x,point.y)) report('error',item.id+' is outside the map.','Move it within the map boundaries or expand the map.',item.id,describe(item.id));
      else if(item.type==='village-building'||item.type==='village-house') {
        const isSolid=obstacle=>obstacle.blocks?.()??true;
        const overlaps=other=>item.id!==other.id&&isSolid(other)&&item.x<other.x+other.w-.08&&item.x+item.w>other.x+.08&&
          item.y<other.y+other.d-.08&&item.y+item.d>other.y+.08;
        if(inWater(item.at)||road.furniture.some(overlaps)) report('warning',item.id+' overlaps water or another collision footprint.','Review the footprint and shoreline. Adjust the footprint or separate overlapping objects if needed.',item.id,describe(item.id));
      }
    }
    if(approvedIds.has(item.id)&&original.inBounds(item.x,item.y)&&!road.inBounds(item.x,item.y)) report('error','Map edge would crop '+item.id+'.','Expand this map edge or move the object inward.',item.id,describe(item.id));
  }
  return {ok:!errors.length,errors:[...errors],warnings,checks,issues,routeMs:Math.round(performance.now()-started)};
}

const areas=vm.runInContext('AreaLayout',scope);
const house=vm.runInContext('House',scope);
function inspectArea(doc,documents={}) {
  const errors=[...areas.schema(doc)],warnings=[],checks=[];
  if(errors.length) return {ok:false,errors,warnings,checks};
  const area=doc.area,zone=areas.zone(area);
  const furniture=areas.compile(zone,{...documents,[area]:doc});
  const nav=zone==='garden'?scenes.inspectGarden(furniture):makeNavigation(house.width,house.depth,furniture);
  const original=new Map(areas.compile(zone,{}).map(item=>[item.id,item]));
  const changed=new Set([...Object.keys(doc.objects),...doc.added.map(item=>item.id)]);
  const check=(passes,label)=>passes?checks.push(label):errors.push(label+' is obstructed.');
  const solid=item=>item&&(item.equipment||item.blocks?.()!==false);
  const overlap=(a,b)=>Math.max(0,Math.min(a.x+a.w,b.x+b.w)-Math.max(a.x,b.x))*
    Math.max(0,Math.min(a.y+a.d,b.y+b.d)-Math.max(a.y,b.y));
  for(const item of furniture.filter(item=>changed.has(item.id)&&solid(item))) {
    for(const other of furniture.filter(other=>other!==item&&solid(other))) {
      const beforeA=original.get(item.id),beforeB=original.get(other.id);
      if(overlap(item,other)>(beforeA&&beforeB?overlap(beforeA,beforeB):0)+.035) {
        errors.push(item.id+' overlaps '+other.id+'.');
      }
    }
  }
  const entryPoint=zone==='garden'?scenes.arrival('garden','porch',null,nav):scenes.arrival('house','entry',null,nav);
  check(!!entryPoint,'Home arrival');
  const route=(target,label,interaction=false)=>{
    const destination=target.target?nav.center(target):target;
    const ok=entryPoint&&nav.findPath(entryPoint,destination,null,interaction?target:null)!==null;
    check(ok,label);
  };
  if(zone==='garden') {
    check(!!scenes.arrival('garden','roadGate',null,nav),'Village arrival');
    check(!!scenes.arrival('garden','plots',null,nav),'Farm plots arrival');
    for(const item of scenes.portals.garden) {
      const edit=doc.portals[item.id],target=edit?{...item,x:edit[0],y:edit[1]}:item;
      if(edit) {
        const limit=item.id==='house-door'?1.45:1.2;
        check(Math.hypot(item.x-target.x,item.y-target.y)<=limit,item.label+' near the existing doorway');
      }
      route(target,item.label,true);
    }
    for(const id of ['tool-rack','storage','rice-mill','rice-grinder','noodle-press','oil-press','chicken-coop','doghouse']) {
      route({target:id,reach:1.2},id,true);
    }
    const protectedLand=scenes.layout.garden.fields;
    for(const item of furniture.filter(item=>changed.has(item.id)&&solid(item))) {
      const before=original.get(item.id);
      if(protectedLand.some(field=>overlap(item,field)>(before?overlap(before,field):0)+.025)) {
        errors.push(item.id+' overlaps protected farmland.');
      }
    }
  } else {
    for(const [label,point] of [
      ['Living Room',{x:4.65,y:10}],['Bedroom',{x:5.68,y:5.65}],['Kitchen',{x:9.42,y:4.8}],
      ['Laundry',{x:10.39,y:9.52}],['Bathroom',{x:13.93,y:11.85}],['Cooking position',house.cookStand]
    ]) route(nav.nearbyStanding(point,null,.5)??point,label);
    for(const [name,id] of [['Wardrobe','wardrobe'],['Dishwashing','sink'],['Laundry basin','wash-tub'],
      ['Folding table','fold-table'],['Indoor storage','house-storage']]) route({target:id,reach:.9},name,true);
    const bed=nav.byId.bed,sofa=nav.byId.sofa;
    for(const [name,x,y] of [['Juju’s bed',bed.x+3.39,bed.y+3.19],['Thihan’s bed',bed.x+1.86,bed.y+3.19],
      ['Juju’s sofa seat',sofa.x+1.94,sofa.y+.44],['Thihan’s sofa seat',sofa.x+1.94,sofa.y+2.93]]) route({x,y},name);
  }
  return {ok:!errors.length,errors:[...new Set(errors)],warnings,checks};
}

module.exports={model,scenes,inspect,makeNavigation,areas,house,inspectArea};
