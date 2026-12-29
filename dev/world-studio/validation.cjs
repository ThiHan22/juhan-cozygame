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
const VillageLife=vm.runInContext('VillageLife',scope);
const ResidentMotion=vm.runInContext('ResidentMotion',scope);
const approvedIds=new Set(model.base.furniture.map(item=>item.id));
const original=scenes.maps.road;

function inspect(document,{deep=true,previousEdges,areas:areaDocs}={}) {
  const errors=model.schema(document);
  const warnings=[],issues=[];
  if(errors.length) return {ok:false,errors:[...errors],warnings,checks:[]};
  const layout=model.compile(model.partition(document,'road'));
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
  const previousBounds=previousEdges&&model.validEdges(previousEdges)?previousEdges:model.empty().edges;
  const shrinking=Object.keys(previousBounds).some(key=>document.edges[key]<previousBounds[key]);
  if(shrinking) {
    const prior=model.dimensions(previousBounds);
    const left=model.base.minX-previousBounds.west,top=model.base.minY-previousBounds.north;
    const fitsBefore=({x,y})=>x>=left&&x<=left+prior.width&&y>=top&&y<=top+prior.depth;
    const lost=points=>points.some(at=>{const p=origin(at);return fitsBefore(p)&&!road.inBounds(p.x,p.y);});
    const checkContent=(features,label)=>features.forEach(({id,nodes})=>{
      if(lost(nodes)) report('error',label+' '+id+' would be cropped.','Move the feature inward or keep the previous edge.',id,id,null);
    });
    checkContent(layout.paths.map((path,i)=>({id:path.id??'road-'+i,nodes:path.points})),'Road');
    checkContent((layout.waterFeatures??[]).filter(body=>body.id.startsWith('water-')||document.waterBodies?.[body.id]?.width)
      .map(body=>({id:body.id,nodes:body.polygon})),'Water body');
    checkContent(document.ground.concat(document.blocked).map(([x,y,w,d],i)=>({id:'terrain-'+i,nodes:
      [[x,y],[x+w,y],[x+w,y+d],[x,y+d]].map(([x,y])=>model.project({x,y}))})),'Terrain patch');
    checkContent(residents.map(({npc})=>({id:npc.id,nodes:[npc.at,npc.home,npc.spawn,npc.interaction,
      ...(npc.waypoints??[])].filter(Boolean)})),'Resident');
    checkContent(animals.map(site=>({id:site.id,nodes:[site.at,site.metadata?.interaction].filter(Boolean)})),'Animal');
    for(const item of road.furniture) {
      if(!item.at||item.id==='river-boat') continue;
      const corners=[[item.x,item.y],[item.x+item.w,item.y],[item.x+item.w,item.y+item.d],[item.x,item.y+item.d]]
        .map(([x,y])=>model.project({x,y}));
      if(lost(corners)) report('error','Map edge would crop the footprint of '+item.id+'.','Keep the previous edge or move the object farther inward.',item.id,describe(item.id));
    }
  }
  const inWater=at=>layout.waters.some(poly=>layout.contains(poly,...at));
  const land=at=>{const {x,y}=origin(at);return road.inBounds(x,y)&&road.canStand(x,y);};
  for(const path of layout.paths.filter(path=>path.id&&Number(path.id.slice(5))>=model.base.paths.length)) {
    if(!path.nodes.every(at=>{const {x,y}=origin(at);return road.inBounds(x,y);})) {
      report('error',path.id+' has a control point outside the map.','Move the point inward or expand that edge.',path.id,path.id);
    } else if(!path.points.some(land)) {
      report('warning',path.id+' has no usable land segment.','Connect the road to dry land or a bridge approach.',path.id,path.id);
    } else if(deep&&entry&&!path.points.filter(land).filter((_,i,n)=>i%(Math.max(1,Math.floor(n.length/5)))===0).some(at=>road.findPath(entry,origin(at))!==null)) {
      report('warning',path.id+' is disconnected from the Farmyard entrance.','Connect it to the existing road network.',path.id,path.id);
    }
  }
  if(document.waterBodies) {
    if(!inWater(model.project(layout.fishingWater))) report('error','The river fishing spot is outside water.',
      'Restore water at the fishing location or realign the existing dock.','river-fishing','River fishing','village-dock');
    for(const deck of layout.bridges) {
      const waterAt=t=>inWater(deck.near.map((n,i)=>n+(deck.far[i]-n)*t));
      if(waterAt(.08)||waterAt(.92)||![.25,.5,.75].some(waterAt)) {
        report('warning',deck.id+' does not span dry approaches on both banks.',
          'Align the deck across the water, with both ends on dry ground.',deck.id,describe(deck.id));
      }
    }
    for(const site of animals.filter(site=>site.sprite==='duck_white'||site.sprite==='duck_brown'||site.sprite==='duckling')) {
      if(inWater(site.at)) report('warning',site.id+' is on water but has no active swim route.',
        'Keep the current spawn on land. Mark a separate water habitat for future swimming.',site.id,site.id,'animal:'+site.id);
    }
  }
  function warnGround(id,pointName,at,name,location) {
    const {x,y}=origin(at);
    if(!road.canStand(x,y)) report('warning',id+' '+pointName+' is on blocked ground or water.',
      'Move the '+pointName+' onto nearby walkable ground.',id,name,location);
  }
  const worldEdit=Boolean(document.waterBodies||document.expandedGround||document.worldScale||Object.keys(document.roads).length);
  if(worldEdit&&deep) {
    const motion=ResidentMotion.create(residents,road,{bridges:layout.bridges,portals:road.objects.filter(site=>site.kind==='portal')});
    for(const actor of motion.actors) {
      const npc=actor.entry.npc;
      for(const kind of new Set(Object.values({...ResidentMotion.stops,...actor.config.schedule}))) {
        const blocked=[];
        ResidentMotion.route(motion,actor,kind,blocked);
        if(blocked.length) report('warning',npc.id+' cannot complete the '+kind+' route.',
          'Check the route, the destination and the movement boundary.',npc.id,npc.name,'npc:'+npc.id);
      }
    }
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
    if(deep&&worldEdit&&site.roam?.continuous) {
      const home=origin(site.at);
      const candidates=VillageLife.roamingDestinations(road,home,site.roam);
      const required=Math.max(2,site.roam.destinations?.length??0);
      let accessible=0;
      for(const destination of candidates) if(road.findPath(home,destination)!==null&&++accessible===required) break;
      if(accessible<required) report('warning',
        site.pet.name+' has limited reachable roaming destinations.','Review the territory and reconnect the routes on dry ground.',
        site.id,site.pet.name,'animal:'+site.id);
    }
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
  if(document.connected) {
    const connection=inspectConnections(document,road,areaDocs);
    for(const issue of connection.errors) report('error',issue,'Move the endpoint or arrival onto nearby connected dry ground.');
    checks.push(...connection.checks);
    for(const warning of connection.warnings) report('warning',warning,'Review inherited positions and routes in the Inspector.');
  }
  return {ok:!errors.length,errors:[...errors],warnings,checks,issues,routeMs:Math.round(performance.now()-started)};
}

const areas=vm.runInContext('AreaLayout',scope);
function inspectConnections(doc,road,areaDocs={}) {
  const errors=[],checks=[],warnings=[],world=doc.connected;
  if(!world) return {errors,checks,warnings};
  const cuts=Object.entries(world.areas).filter(([,area])=>area.parent);
  const master=cuts.length?model.compile(doc,{master:true}):null;
  const original=master?scenes.createRoad(master,{defer:true}):null;
  const scene={road,garden:scenes.inspectGarden(areas.compile('garden',areaDocs)),
    house:makeNavigation(house.width,house.depth,areas.compile('house',areaDocs))};
  for(const id of Object.keys(world.areas)) {
    const layout=model.compile(model.partition(doc,id));
    const region=scenes.createRoad(layout);
    scene[id]=region.road;
    const localPortals=model.links(world,id);
    const reachable=(at,nav=region.road)=>{
      const {x,y}=layout.point(at);
      return nav.canStand(x,y);
    };
    for(const {npc} of region.residents) {
      const places=[npc.at,npc.home,npc.interaction,npc.motion?.work,...(npc.waypoints??[])].filter(Boolean);
      const message=npc.name+' has a blocked position or routine waypoint in '+world.areas[id].name+'.';
      const blockedPlaces=places.filter(at=>!reachable(at));
      const newTerrain=world.areas[id].parent&&original;
      const inherited=blockedPlaces.length>0&&newTerrain&&blockedPlaces.every(at=>{
        const {x,y}=layout.point(at);
        return model.regionAt(doc,at)===id&&!original.road.canStand(x,y);
      });
      if(blockedPlaces.length) (inherited?warnings:errors).push(message);
      if(!blockedPlaces.length||inherited) {
        const actor=ResidentMotion.create(region.residents,region.road).actors.find(entry=>entry.entry.npc.id===npc.id);
        if(actor) for(const kind of new Set(Object.values({...ResidentMotion.stops,...actor.config.schedule}))) {
          const blocked=[];
          ResidentMotion.route({map:region.road,bridges:layout.bridges,portals:localPortals},actor,kind,blocked);
          if(blocked.length) {
            let previous=[];
            if(newTerrain) {
              const baseline=original.residents.find(entry=>entry.npc.id===npc.id);
              if(baseline) {
                const old=ResidentMotion.create([baseline],original.road,{bridges:master.bridges,portals:master.portals});
                if(old.actors.length) ResidentMotion.route(old,old.actors[0],kind,previous);
              }
            }
            (previous.length?warnings:errors).push(npc.name+' cannot complete the '+kind+' route in '+world.areas[id].name+'.');
          }
        }
      }
    }
    for(const site of region.animals.filter(site=>site.pet||site.medium==='ground')) {
      if(!reachable(site.at)||site.metadata?.interaction&&!reachable(site.metadata.interaction)) {
        errors.push((site.pet?.name??site.id)+' has an unsafe position or care point in '+id+'.');
      } else if(site.roam?.continuous) {
        const origin=layout.point(site.at);
        const wanted=Math.max(2,site.roam.destinations?.length??0);
        let routes=0;
        for(const destination of VillageLife.roamingDestinations(region.road,origin,site.roam)) {
          if(region.road.findPath(origin,destination)!==null&&++routes===wanted) break;
        }
        if(routes<wanted) errors.push(site.pet.name+' needs reachable dry roaming destinations in '+id+'.');
      }
    }
  }
  for(const [id,nav] of Object.entries(scene)) {
    const endpoints=world.pairs.flatMap(pair=>[pair.a,pair.b]).filter(endpoint=>endpoint.area===id);
    const origin=id==='road'?scenes.arrival('road','farmGate',null,road):id==='garden'?scenes.arrival('garden','roadGate',null,nav):
      id==='house'?scenes.arrival('house','entry',null,nav):endpoints[0]&&{x:endpoints[0].arrival[0],y:endpoints[0].arrival[1]};
    for(const endpoint of endpoints) {
      const {at,arrival,reach,label}=endpoint;
      const target={x:at[0],y:at[1],reach};
      const landing={x:arrival[0],y:arrival[1]};
      if(!origin||!nav.canStand(...at)||!nav.canStand(...arrival)||!nav.canInteract(landing,target)||
        nav.findPath(origin,target,null,target)===null) errors.push(label+' in '+id+' has an unsafe or unreachable entrance or arrival.');
      else checks.push(label+' in '+id);
    }
    if(model.validAreaId(id)&&!scenes.routePortal(Object.fromEntries(Object.keys(scene).map(key=>[key,
      [...(scenes.portals[key]??[]),...model.links(world,key)]])),'road',id)) errors.push(world.areas[id].name+' has no connection to Village Road.');
  }
  const points=(nodes,id)=>nodes.every(at=>model.foundation(world,model.regionAt(doc,at))===id);
  for(const [id,patch] of Object.entries(world.assignments)) {
    const at=model.actorAnchor(doc,id)??doc.objects[id]?.at??doc.added.find(entry=>entry.id===id)?.patch.at??model.base.furniture.find(item=>item.id===id)?.at;
    let current=at&&model.regionAt(doc,at);
    while(current&&current!==patch) current=world.areas[current]?.parent;
    if(!current) errors.push(id+' is outside its assigned area.');
  }
  for(const [id,feature] of [...Object.entries(doc.roads).filter(([key])=>Number(key.slice(5))>=model.base.paths.length),
    ...Object.entries(doc.waterBodies??{}).filter(([key])=>key.startsWith('water-'))]) {
    if(!feature.deleted&&!points(feature.nodes,model.foundation(world,model.regionAt(doc,feature.nodes[0])))) errors.push(id+' crosses an area boundary. Continue it with a separate feature on the other side.');
  }
  if(cuts.length) {
    const owner=at=>model.regionAtTile(world,at);
    const scope=point=>model.regionAt(doc,point);
    for(const site of master.portals) {
      if(site.to!=='road') continue;
      if(!master.arrivals[site.arrival]?.points.some(([x,y])=>owner({x,y})===owner(site))) {
        errors.push(site.label+' would lose its existing arrival. Keep the entrance and an arrival on the same side of the cut.');
      }
    }
    for(const deck of [...master.bridges,master.dock,master.stairs]) {
      if([deck.object.at,deck.near,deck.far].some(point=>scope(point)!=='road')&&
        [deck.object.at,deck.near,deck.far].some(point=>world.areas[scope(point)]?.parent)) {
        errors.push('Keep '+deck.id+' and both approaches in Village Road.');
      }
    }
    if(owner(master.homePortal)!=='road'||!master.arrivals.farmGate.points.every(([x,y])=>owner({x,y})==='road')) {
      errors.push('Keep the Farmyard entrance and arrivals in Village Road.');
    }
    for(const parent of new Set(cuts.map(([,area])=>area.parent))) {
      const nav=scene[parent];
      const inParent=point=>{
        let id=owner(point);
        for(let index=0;id&&index<=cuts.length;index++,id=world.areas[id]?.parent) if(id===parent) return true;
        return false;
      };
      if(nav&&breaksConnection(nav,original.road,inParent)) {
        errors.push('This split disconnects walkable ground in '+(world.areas[parent]?.name??'Village Road')+'. Leave a wider path around the new boundary.');
      }
    }
    // Check residents and care points on the remaining side as well.
    const remaining=scenes.createRoad(model.compile(model.partition(doc,'road')),{defer:true});
    for(const {npc} of remaining.residents) {
      for(const at of [npc.at,npc.home,npc.interaction,npc.motion?.work,...(npc.waypoints??[])].filter(Boolean)) {
        if(world.areas[scope(at)]?.parent&&owner(master.point(at))!=='road') {
          errors.push(npc.name+' has a saved activity point across the split. Keep the routine in one area.');break;
        }
      }
    }
    for(const pet of remaining.animals.filter(site=>site.pet)) {
      if(pet.metadata?.interaction&&world.areas[scope(pet.metadata.interaction)]?.parent) {
        errors.push(pet.pet.name+' has a care point across the split.');
      }
    }
  }
  return {errors,checks,warnings};
}

// Compare walkable components with the same grid and collision checks before
// and after a cut. Ignore tiny isolated samples beside existing obstacles.
function breaksConnection(current,original,includes) {
  const pitch=1.25,width=Math.ceil(current.width/pitch),depth=Math.ceil(current.depth/pitch);
  const points=Array.from({length:width*depth},(_,i)=>({
    x:current.minX+(i%width+.5)*pitch,y:current.minY+(Math.floor(i/width)+.5)*pitch,
  }));
  function components(nav,predicate) {
    const labels=new Int32Array(points.length);
    const open=points.map(point=>predicate(point)&&nav.canStand(point.x,point.y));
    let component=0;
    for(let i=0;i<points.length;i++) {
      if(labels[i]||!open[i]) continue;
      labels[i]=++component;
      const queue=[i];
      for(let j=0;j<queue.length;j++) {
        const cell=queue[j],x=cell%width;
        const steps=[cell-width,cell+width,...(x>0?[cell-1]:[]),...(x<width-1?[cell+1]:[])];
        for(const next of steps) if(open[next]&&!labels[next]&&nav.clearSegment(points[cell],points[next])) {
          labels[next]=component;queue.push(next);
        }
      }
    }
    return labels;
  }
  const before=components(original,includes),after=components(current,()=>true),groups=new Map();
  for(let i=0;i<points.length;i++) if(before[i]&&after[i]) {
    const row=groups.get(before[i])??new Map();
    row.set(after[i],(row.get(after[i])??0)+1);
    groups.set(before[i],row);
  }
  return [...groups.values()].some(row=>[...row.values()].filter(size=>size>=6).length>1);
}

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
