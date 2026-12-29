'use strict';

const WorldScenes = (() => {
  const names={house:'House',garden:'Farmyard',road:'Village Road'};
  function exteriorMap({width,depth,minX=0,minY=0,view,furniture,objects,tools,obstacles=[],terrainCollision}) {
    const project=(x,y,z=0)=>({x:view.x+(x-y)*House.view.tileX,y:view.y+(x+y)*House.view.tileY-z});
    const unproject=(x,y)=>({
      x:((x-view.x)/House.view.tileX+(y-view.y)/House.view.tileY)/2,
      y:((y-view.y)/House.view.tileY-(x-view.x)/House.view.tileX)/2,
    });
    const area={width,depth,minX,minY,view,furniture,objects,tools,project,unproject};
    const navigation=()=>makeNavigation(width,depth,[...furniture,...obstacles,...(terrainCollision?.()??[])],minX,minY);
    if(!terrainCollision) return Object.assign(area,navigation());
    // Keep the map metadata available to saves and portals. Build the area's
    // navigation only when a stand, route or interaction query needs it.
    let nav;
    const ready=()=>nav??=navigation();
    area.byId=Object.fromEntries(furniture.map(item=>[item.id,item]));
    area.inBounds=(x,y,margin=0)=>x>=minX+margin&&y>=minY+margin&&
      x<=minX+width-margin&&y<=minY+depth-margin;
    for(const key of ['center','distance','reach','canStand','nearbyStanding','canInteract','clearSegment','findPath','reindexCollision']) {
      area[key]=(...args)=>ready()[key](...args);
    }
    return area;
  }

  const cottage={id:'cottage',type:'cottage',x:1.35,y:1.45,w:14,d:12,doorX:7.35,veranda:1.55};
  const pond={id:'pond',type:'pond',x:1.9,y:16.15,w:4.65,d:3.65,outline:[
    [-125,0],[-118,-20],[-78,-36],[-42,-35],[-5,-49],[35,-43],[65,-27],[102,-19],[114,1],
    [98,27],[60,37],[20,35],[-14,47],[-52,41],[-74,24],[-106,21],
  ]};
  const pondInteraction={id:'refill',target:pond.id,label:'Pond',bubble:60,kind:'pond',symbol:'rod'};
  const gate={id:'yard-gate',type:'gate',x:12.02,y:21.77,w:2.55,d:.18};
  const gateOpening={id:'yard-gate-opening',type:'gate-arch',x:gate.x,y:gate.y,w:gate.w,d:gate.d};
  const gateWings=opening=>[opening.x,opening.x+opening.w-.20].map((x,index)=>({
    id:`${opening.id}-wing-${index}`,x,y:opening.y-.87,w:.20,d:1.07,
  }));
  const fence=(id,x,y,w,d,type='fence')=>({id,type,x,y,w,d});
  const plant=(id,x,y,species,scale=1)=>({id,type:'tropical',x,y,w:.70,d:.66,species,scale,paintedGarden:true});
  const house=(id,x,y,w,d,roof)=>({id,type:'village-house',x,y,w,d,roof,doorX:x+w*.44,veranda:d*.20});
  const prop=(id,type,x,y,w,d)=>({id,type,x,y,w,d});
  const reserves={
    crops:{id:'home-field',x:17.4,y:2.75,w:15.7,d:10.25},
    eastField:{id:'east-field',x:36.7,y:2.30,w:8.33,d:12.05},
    southField:{id:'south-field',x:34.2,y:28.5,w:10.9,d:8.1},
    production:{id:'production',x:37.1,y:15.8,w:7.7,d:6.4},
    livestock:{id:'livestock',x:37.9,y:22.4,w:7.2,d:5.55},
    warehousing:{id:'warehousing',x:24.2,y:31.0,w:8.5,d:5.5},
    barn:{id:'future-barn',x:20.35,y:28.25,w:2.25,d:2.9},
    flowers:{x:23.8,y:21.7,w:8.1,d:5.0},
    shed:{x:30.8,y:10.5,w:4.8,d:7.0},
    orchard:{x:29.4,y:2.8,w:5.6,d:4.5},
  };
  const sign=(id,x,y,text)=>({id,type:'sign',x,y,w:.42,d:.36,text});

  const debris=[
    {id:'porch-weeds',type:'weeds',x:6.15,y:15.54,count:0,label:'Pull the porch weeds'},
    {id:'plot-weeds',type:'weeds',x:16.45,y:12.69,count:0,label:'Pull the plot weeds'},
    {id:'pond-branches',type:'branch',x:7.68,y:18.15,material:'wood',count:2,label:'Collect fallen branches'},
    {id:'shed-branches',type:'branch',x:23.56,y:18.38,material:'wood',count:2,label:'Collect shed branches'},
    {id:'pond-stones',type:'stones',x:6.68,y:20.44,material:'stone',count:2,label:'Collect smooth stones'},
    {id:'fence-stones',type:'stones',x:20.70,y:19.73,material:'stone',count:1,label:'Collect fence stones'},
  ];
  let equipmentState=null;
  const setEquipment=state=>{equipmentState=state;};
  function station(equipment,id,x,y,w,d) {
    return {...prop(id,'production',x,y,w,d),equipment,blocks:()=>Economy.installed(equipmentState,equipment)};
  }
  const areaEditor=typeof AreaLayout==='undefined'?null:AreaLayout;
  const areaDocs=areaEditor?.initial();
  const stations={
    riceMill:station('riceMill','rice-mill',39.4,17.25,1.75,1.25),
    riceGrinder:station('riceGrinder','rice-grinder',42.1,16.5,1.45,1.25),
    noodlePress:station('noodlePress','noodle-press',42.9,19.3,1.4,1.3),
    oilPress:station('oilPress','oil-press',38.2,19.75,1.65,1.4),
    chickenCoop:station('chickenCoop','chicken-coop',39.45,23.0,2.2,1.8),
  };
  const riceMill=stations.riceMill;
  const gardenFurniture=[
    cottage,pond,...Object.values(stations),...Farm.beds,
    {...prop('pond-deck','fishing-deck',6.09,17.40,1.12,.71),blocks:()=>false},
    prop('porch-water-jar','water-jar',4.94,14.09,.56,.53),
    prop('yard-wash-jar','water-jar',17.97,16.33,.58,.55),
    prop('yard-seat','road-bench',10.83,14.65,1.48,.55),
    {id:'yard-clothesline',type:'clothesline',x:14.8,y:16.8,w:2.9,d:.18},
    {id:'porch-steps',type:'steps',x:6.24,y:13.44,w:2.22,d:.96},
    {id:'left-pot',type:'outdoor-pot',x:5.82,y:14.07,w:.42,d:.38,color:'terracotta'},
    {id:'right-pot',type:'outdoor-pot',x:8.58,y:14.02,w:.42,d:.38,color:'cream'},
    {id:'tool-rack',type:'shed',x:21.95,y:15.15,w:2.76,d:1.92},
    {id:'doghouse',type:'doghouse',x:8.65,y:19.0,w:1.72,d:1.60},
    {id:'storage',type:'storage',x:19.52,y:16.75,w:1.25,d:1.28},
    plant('porch-banana',.87,11.79,'banana',1.11),plant('pond-tree',.78,18.92,'mango',.95),
    plant('old-palm',12.52,.81,'palm',1.32),plant('orchard-tree',32.37,3.93,'mango',1.13),
    plant('orchard-palm',34.1,6.53,'palm',1.12),plant('path-tree',24.1,13.25,'padauk',.86),
    plant('shady-tree',11.40,18.86,'padauk',.88),plant('back-bamboo',17.01,.85,'bamboo',1.14),
    plant('east-bamboo',35.02,14,'bamboo',1.22),plant('stream-palm',2.6,25.55,'palm',.96),
    plant('yard-hedge',18.2,24.7,'hibiscus',1.08),plant('flower-edge',32.18,23.78,'hibiscus',1.14),
    plant('south-padauk',28.93,29.92,'padauk',1.04),
    {id:'porch-flowers',type:'flowers',x:3.44,y:14.09,w:1.76,d:1.43},
    {id:'gate-flowers',type:'flowers',x:15.01,y:20.48,w:1.76,d:1.43},
    fence('left-rail',.64,21.77,gate.x-.64,.18),
    fence('near-rail',gate.x+gate.w,21.77,3.8,.18),
    fence('broken-rail',18.37,21.77,2.37,.18,'broken-fence'),
    fence('right-rail',20.74,21.77,4.36,.18),
    fence('orchard-rail',35.9,.78,.18,9.45),
    fence('south-orchard-rail',35.9,14.9,.18,10.75),
    fence('east-field-rail',45.32,1.8,.18,12.55),
    fence('stock-meadow-rail',45.38,20.7,.18,7.3),
    fence('lower-meadow-rail',37.6,36.74,6.95,.18),
    ...[[37.2,1.0,'palm',.92],[42.7,.80,'mango',.93],[45.7,7.1,'padauk',.98],[44.9,14.6,'banana',.91],
      [45.5,19.7,'bamboo',1.0],[36.5,22.1,'padauk',1.02],[45.8,28.2,'palm',.96],[45.1,36.9,'mango',1.09],
      [32.8,36.7,'bamboo',.96],[20.5,34.1,'mango',1.13],[18,31.2,'padauk',1.0],[8,29.6,'palm',.95],
      [3.8,30.8,'banana',1.09]].map(([x,y,kind,size],i)=>({...plant(`meadow-tree-${i}`,x,y,kind,size),type:'landscape-plant'})),
    ...[[36.7,14.8,2.0,.55],[40.5,1.3,1.5,.55],[45.0,23.9,.8,1.7],[36.4,27.2,1.4,.62],
      [44.2,36.0,1.05,.7],[29.8,36.8,2.2,.62],[8.29,21.17,2.1,.41]].map(([x,y,w,d],i)=>
        ({id:`meadow-flowers-${i}`,type:'flowers',x,y,w,d,blocks:()=>false})),
    sign('village-road-sign',15.2,22.65,'VILLAGE →'),
    sign('east-field-sign',36.84,10.55,'EAST FIELD'),
    sign('workyard-sign',37.5,15.15,'WORKYARD'),
    sign('meadow-sign',37.0,26.8,'MEADOW'),
    fence('back-rail',15.60,.67,10.8,.18),
    fence('east-yard-rail',28.25,20.88,6.6,.18),
  ];
  areaEditor?.capture('garden',gardenFurniture);
  const originalGarden=new Map(gardenFurniture.map(item=>[item.id,item]));
  function configureGarden(documents) {
    if(!areaEditor) return;
    const furniture=areaEditor.compile('garden',documents).map(item=>{
      const original=originalGarden.get(item.id);
      return original?Object.assign(original,areaEditor.geometry(item)):item;
    });
    gardenFurniture.splice(0,gardenFurniture.length,...furniture);
  }
  const {homes:villageHomes,stops:villageStops,door:villageDoor}=VillageLayout;
  const targetsFor=layout=>[...layout.stops,...layout.landmarks].map(item=>({
    ...layout.door(item),id:`visit-${item.id}`,building:item.id,kind:'village-stop',label:Economy.villageShops[item.id]?.my??(item.id==='carpenter-workshop'?'လက်သမားဆိုင်':item.name),bubble:40,symbol:item.symbol,
    touch:[{...item,z:item.size*.63}],
  }));
  const portals={
    house:[
      {id:'garden-door',x:5.57,y:House.depth-.44,label:'Go to the farmyard',bubble:21,kind:'portal',to:'garden',arrival:'porch',symbol:'seed',touch:[{x:4.30,y:House.depth-.62,w:2.32,d:1.64,z:1,base:-24}]},
    ],
    garden:[
      {id:'house-door',x:7.35,y:14.72,label:'Go inside the house',bubble:46,kind:'portal',to:'house',arrival:'entry',symbol:'house',touch:[{x:6.42,y:11.88,w:1.86,d:1.72,z:104,base:8},{x:6.24,y:13.44,w:2.22,d:1.24,z:32}]},
      {id:gate.id,x:13.30,y:21.42,label:'Road to Village',bubble:39,kind:'portal',to:'road',arrival:'farmGate',symbol:'gate',touch:[{...gate,y:gate.y-.40,d:.74,z:71}]},
    ],
    road:[VillageLayout.homePortal,...VillageLayout.portals.filter(portal=>portal.to!=='road')],
  };
  const arrivals={
    house:{entry:{facing:'ne',points:[[5.58,House.depth-1.09],[6.22,House.depth-.82],[5.39,House.depth-1.66]]}},
    garden:{
      porch:{facing:'sw',points:[[7.38,15.02],[8.25,15.43],[7.20,15.71]]},
      roadGate:{facing:'ne',points:[[13.27,20.95],[12.48,20.32],[14.14,20.55]]},
      plots:{facing:'ne',points:[[16.61,10.36],[16.35,11.16],[15.98,10.30]]},
    },
    road:VillageLayout.arrivals,
  };
  const farmCart={x:15.25,y:24.35};
  const farmCustomer={id:'farm-gate-customer',kind:'village-customer',label:'Talk to the morning customer',
    x:14.42,y:20.29,reach:1.15,bubble:69,symbol:'speech'};
  const approach=[{x:13.3,y:37.45},{x:13.3,y:29},{x:13.3,y:24.1}];
  const cartRoute={bay:farmCart,arrival:approach,departure:[...approach].reverse()};
  const farmLanes=[
    [[[13.3,23.5],[13.3,29],[13.3,37.9]],34],
    [[[13.3,24.1],[16.05,24.9]],42],
    [[[29.5,17.15],[33.6,18.9],[36.3,22.56],[38.3,23.6]],27],
  ];
  const layout={
    garden:{barn:reserves.barn,reserves:[reserves.crops,reserves.flowers,reserves.shed,reserves.orchard,reserves.production,reserves.livestock,reserves.warehousing],
      fields:[reserves.crops,reserves.eastField,reserves.southField],paths:[
      [[[7.35,14.14],[7.42,15.65],[9.5,16.82],[11.8,18.1],[13.28,20.08],[13.30,23.7]],40],
      [[[10.95,18.02],[14.88,16.22],[16.72,13.81],[16.25,8.10],[17.17,3.89]],30],
      [[[16.34,5.99],[18.35,5.87],[22.0,5.82],[28.56,5.93],[30.5,6.26],[33.6,8.59]],20],
      [[[13.8,18.59],[18.08,18.44],[21.05,18.32],[24.18,17.61],[27.18,15.8],[33.46,15.85]],31],
      [[[7.4,15.91],[6.91,16.7],[7.14,18.3],[6.94,20.2],[4.91,21.12]],25],
      [[[16.52,13.43],[21.20,13.02],[25.94,12.3],[29.7,12.65]],20],
      [[[13.2,23.7],[17.8,26.18],[23.7,26.99],[30.05,26.39],[34.28,23.61]],27],
      [[[30,12.65],[33.4,11.9],[36.6,12.66],[39.08,14.7],[41.2,15.15],[45.12,15.58]],24],
      [[[33.46,15.85],[34.65,16.83],[34.66,20.51],[34.28,23.61],[36.1,26.55],[38.4,27.91],[44.97,28.24]],25],
      [[[23.7,26.99],[23.1,29.46],[25.1,30.48],[30.5,30.05],[33.8,29.8]],24],
    ]},
    road:VillageLayout,
  };
  const approvedPaths=layout.garden.paths;
  const portalLocations=Object.fromEntries(portals.garden.map(item=>[item.id,[item.x,item.y]]));
  function configureGardenEnvironment(documents) {
    const doc=documents?.garden;
    layout.garden.ground=doc?.ground??[];
    layout.garden.paths=approvedPaths.map((path,index)=>doc?.paths?.[index]?[doc.paths[index].nodes,doc.paths[index].width]:path);
    for(const portal of portals.garden) if(!portal.landing) [portal.x,portal.y]=doc?.portals?.[portal.id]??portalLocations[portal.id];
  }
  const gardenView={x:1070,y:211,width:2420,height:1436,frame:{x:1170,y:587,width:1690,height:902},
    bounds:{x:1187,y:743,width:2340,height:1290}};
  // Keep the original field lattice so old cultivated IDs remain valid.
  const terrainObstacles=FarmTerrain.configure(layout.garden.fields,gardenFurniture.filter(item=>item.type!=='plot'),
    layout.garden.paths,(x,y)=>({x:gardenView.x+(x-y)*House.view.tileX,y:gardenView.y+(x+y)*House.view.tileY}));
  const gardenObstacles=[...gateWings(gateOpening),...terrainObstacles];
  configureGarden(areaDocs);
  configureGardenEnvironment(areaDocs);
  const garden=exteriorMap({
    width:46,depth:38,view:gardenView,
    furniture:gardenFurniture,tools:[...Farm.tools,{id:'sickle',label:'Sickle',key:'7'},{id:'hammer',label:'Hammer',key:'8'},
      {id:'axe',label:'Axe',key:'9'}],obstacles:gardenObstacles,
    objects:[...Farm.plots,...portals.garden,farmCustomer,
      pondInteraction,
      {id:'yard-laundry',target:'yard-clothesline',label:'Use the clothesline',bubble:57,kind:'clothesline',symbol:'cloth'},
      {id:'seed-discovery',x:16.11,y:13.38,label:'Search the seed pouch',bubble:19,kind:'seed-discovery',symbol:'seed'},
      {id:'supplies',target:'tool-rack',label:'Open the seed shed',bubble:63,kind:'supplies'},
      {id:'farm-storage',target:'storage',label:'Open Main Storage',bubble:48,kind:'storage'},
      ...debris.map(item=>({...item,bubble:24,kind:'debris'})),
      ...Object.values(stations).map(({id,equipment})=>({id:`installed-${id}`,kind:'production',
        label:`Use ${Economy.equipment[equipment].name}`,target:id,equipment,bubble:68,symbol:equipment==='chickenCoop'?'egg':'mill'})),
      {id:'farm-market',x:farmCart.x+.75,y:farmCart.y+.54,label:'Trade with Uncle Ben',bubble:58,kind:'merchant',symbol:'cart'},
      ...Repair.tasks,
    ],
  });
  function createRoad(layout,{defer=false}={}) {
    const residents=VillageNPCs.place(layout.point,layout.residents,layout.worldScale,layout.cast?.residents);
    const animals=VillageLife.place(layout.point,layout.animalPlacement,layout.worldScale,layout.cast?.animals);
    const road=exteriorMap({
      ...layout,tools:[{id:'hands',label:'Hands',key:'1'},{id:'rod',label:'Fishing rod',key:'2'}],
      furniture:[...layout.furniture,...residents.map(entry=>entry.artItem),...animals.filter(VillageLife.staticGround).map(site=>site.artItem)],
      obstacles:layout.blockedAreas??[],terrainCollision:()=>layout.collision(),
      objects:[...(layout.homePortal?[layout.homePortal]:[]),...targetsFor(layout),...layout.portals.map(portal=>({...portal})),...layout.notes,...residents.map(entry=>entry.item),...animals.flatMap(site=>site.target?[site.target]:[])],
    });
    let resolved;
    road.region=layout.region;
    road.fishingWater=layout.fishingWater;
    road.prepare=()=>resolved??=resolveRoadApproaches(layout,road);
    Object.defineProperty(road,'arrivals',{enumerable:true,get:road.prepare});
    if(!defer) road.prepare();
    road.onRoamingLand=point=>{
      const {x,y}=road.project(point.x,point.y);
      return !layout.waters.some(body=>layout.contains(body,x,y));
    };
    return {road,residents,animals};
  }
  function resolveRoadApproaches(layout,road) {
    const arrivals={...layout.arrivals},reserved=[];
    // A generated door may end up behind a resized fence or outside the land.
    // Keep recovery on nearby ground outside the original collision footprint.
    const step=.32,limit=2.5;
    for(const site of road.objects) {
      const id=site.approachBuilding??(site.kind==='village-stop'&&site.building);
      if(!id||!Object.hasOwn(layout.movedApproaches??{},id)) continue;
      const building=road.byId[id];
      if(!building) continue;
      const {x,y,w,d}=building;
      const arrival=site.approachBuilding?arrivals[site.arrival]:null;
      const isOpen=point=>road.canStand(point.x,point.y);
      if(!isOpen(site)) {
        let best=null,bestDistance=Infinity;
        for(let ix=Math.ceil((x-limit)/step);ix*step<=x+w+limit;ix++) {
          for(let iy=Math.ceil((y-limit)/step);iy*step<=y+d+limit;iy++) {
            const point={x:ix*step,y:iy*step};
            const distance=(point.x-site.x)**2+(point.y-site.y)**2;
            const gap=Math.hypot(Math.max(x-point.x,0,point.x-x-w),Math.max(y-point.y,0,point.y-y-d));
            if(distance>=bestDistance||gap>limit||reserved.some(other=>Math.hypot(other.x-point.x,other.y-point.y)<.85)||
              layout.blocksGroundTap(road.project(point.x,point.y))||!isOpen(point)) continue;
            best=point;
            bestDistance=distance;
          }
        }
        if(best) {
          Object.assign(site,best);
          reserved.push(best);
        }
      }
      if(arrival&&!arrival.points.some(([x,y])=>isOpen({x,y}))&&isOpen(site)) {
        const points=[[site.x,site.y]];
        for(const [dx,dy] of [[.65,0],[-.65,0],[0,.65],[0,-.65]]) {
          const candidate={x:site.x+dx,y:site.y+dy};
          if(road.clearSegment(site,candidate)&&!layout.blocksGroundTap(road.project(candidate.x,candidate.y))) {
            points.push([candidate.x,candidate.y]);
          }
        }
        arrivals[site.arrival]={...arrival,points};
      }
    }
    return arrivals;
  }
  const {road,animals,residents}=createRoad(VillageLayout,{defer:true});
  const maps={house:House,garden,road};
  const master=globalThis.SweetHomeConnections??globalThis.SweetHomeVillageData?.connected;
  const originalRoad=VillageLayout;
  let activeArea='road',activeRoad={road,animals,residents};
  const linksFor=id=>master?VillageDocument.links(master,id):[];
  if(master) {
    for(const id of ['house','road']) if(master.names?.[id]) names[id]=master.names[id];
    for(const id of ['house','garden','road']) {
      const authored=linksFor(id);
      if(id!=='house') maps[id].objects.push(...authored);
      portals[id].push(...authored);
    }
    for(const [id,area] of Object.entries(master.areas)) {
      names[id]=area.name;
      portals[id]=linksFor(id);
    }
  }
  const mapEnabled=id=>!master?.enabled||master.enabled[id==='garden'?'house':id]===true;
  const portalEnabled=item=>item?.kind!=='portal'||mapEnabled(item.to);
  for(const [id,items] of Object.entries(portals)) {
    portals[id]=items.filter(portalEnabled);
    if(master?.enabled&&maps[id]?.objects) maps[id].objects=maps[id].objects.filter(portalEnabled);
  }
  function recoverLocation(record,index=0) {
    const spawn=master?.spawn?.[index];
    if(!spawn) return record;
    if(!record||!mapEnabled(record.district??record.zone)) {
      return {...record,zone:spawn.zone,district:spawn.district,x:spawn.x,y:spawn.y,facing:spawn.facing,
        sleeping:false,rest:null,action:null};
    }
    return record;
  }
  const worldArea=id=>Object.hasOwn(master?.areas??{},id);
  function savedDistrict(record) {
    if(record?.zone!=='road'||!Number.isFinite(record.x)||!Number.isFinite(record.y)) return undefined;
    const current=worldArea(record.district)?record.district:'road';
    if(!master) return current==='road'?undefined:current;
    const located=VillageDocument.regionAtTile(master,record);
    for(let id=located;id;id=master?.areas?.[id]?.parent) if(id===current) return located==='road'?undefined:located;
    return current==='road'?undefined:current;
  }
  const labelFor=id=>names[id]??id;
  async function prepareArea(id,landing) {
    if(id==='garden'||id==='road'||worldArea(id)) await VillageTerrain.preloadGround();
    if(!mapEnabled(id)) throw Error('This map is disabled.');
    if(!worldArea(id)) {
      const destination=id==='road'?road:maps[id];
      if(landing&&destination) {
        const nearby=destination.furniture.filter(item=>item.asset&&Math.hypot(item.x-landing.x,item.y-landing.y)<13);
        const gates=(portals[id]??[]).map(item=>item.portalArt).filter(Boolean);
        await VisualPacks.preload([...new Set([...nearby.map(item=>item.asset),...gates])].map(VisualPacks.get).filter(Boolean));
      }
      return null;
    }
    const source=globalThis.SweetHomeDistrictSource;
    const document=source?await fetch(source+encodeURIComponent(id)+'.json',{signal:AbortSignal.timeout(15000)}).then(response=>{
      if(!response.ok) throw Error('Area data is unavailable.');
      return response.json();
    }):VillageDocument.partition(globalThis.SweetHomeVillageData,id);
    const layout=VillageDocument.compile(document),data=createRoad(layout);
    data.road.objects.push(...linksFor(id));
    data.road.objects=data.road.objects.filter(portalEnabled);
    // Only block on the entrance view. Animation frames and distant props
    // use the normal on-demand renderer and shared sprite cache.
    const near=item=>!landing||Math.hypot(item.x-landing.x,item.y-landing.y)<13;
    const assets=new Set([...data.road.furniture.filter(near).map(item=>item.asset),
      ...data.road.objects.filter(near).map(item=>item.portalArt)]);
    await VisualPacks.preload([...assets].filter(Boolean).map(VisualPacks.get).filter(Boolean));
    return {layout,...data};
  }
  function activateArea(id,prepared) {
    const next=worldArea(id)?id:'road';
    if(next===activeArea) return false;
    if(next==='road') {
      VillageLayout=originalRoad;
      activeRoad={road,animals,residents};
    } else {
      if(!prepared) return false;
      VillageLayout=prepared.layout;
      activeRoad=prepared;
    }
    activeArea=next;
    maps.road=activeRoad.road;
    resourceSites.road=next==='road'?originalRoadResources:attachResources(activeRoad.road);
    Object.assign(plants,resourceSites.road);
    return true;
  }
  const areaId=()=>activeArea;
  const baseRoad=()=>road;

  function attachResources(map) {
    const sites=PlantResources.sitesFor(map);
    for(const site of Object.values(sites)) {
      map.objects.push(site.ready);
      if(site.fallen) map.objects.push(site.fallen);
    }
    return sites;
  }
  const originalRoadResources=attachResources(road);
  const resourceSites={garden:attachResources(garden),road:originalRoadResources};
  const knownPlants=Object.fromEntries((typeof VillageDocument==='undefined'?originalRoad:VillageDocument.base).furniture.filter(item=>
    item.type==='tropical'&&Object.hasOwn(PlantResources.species,item.species)).map(item=>[item.id,item]));
  const plants={...resourceSites.garden,...resourceSites.road};
  for(const [id,site] of Object.entries(knownPlants)) plants[id]??=site;
  const movableTypes=new Set(['doghouse','tropical','landscape-plant','outdoor-pot','production']);
  const movable=Object.fromEntries(gardenFurniture.filter(item=>movableTypes.has(item.type)).map(item=>[item.id,item]));
  const originalPositions=Object.fromEntries(Object.values(movable).map(({id,x,y})=>[id,{x,y}]));
  const doghouseFoot=item=>({x:item.x+item.w*.51,y:item.y+item.d+.44});
  const henFoot=item=>({x:item.x+item.w*.5,y:item.y+item.d+.48});

  function setFarmLayout(positions) {
    for(const [id,item] of Object.entries(movable)) Object.assign(item,positions[id]??originalPositions[id]);
    garden.reindexCollision();
    Object.assign(Lucky.spots.doghouse,doghouseFoot(movable.doghouse));
    for(const site of Object.values(resourceSites.garden)) PlantResources.moveFallen(site,garden);
  }

  function farmNavigation(positions,economy,terrain,delivery=null) {
    const furniture=gardenFurniture.flatMap(item=>{
      if(item.type==='plot'||item.equipment&&item.id!==delivery&&!Economy.installed(economy,item.equipment)) return [];
      return [{...item,...(positions[item.id]??originalPositions[item.id]),blocks:item.equipment?undefined:item.blocks}];
    });
    const obstacles=gardenObstacles.filter(item=>!item.id.startsWith('ground-cover-')||!terrain?.[item.id.slice(13)]?.cleared)
      .map(item=>({...item,blocks:undefined}));
    return makeNavigation(garden.width,garden.depth,[...furniture,...obstacles]);
  }
  function applyStudioGarden(documents) {
    configureGarden(documents);
    configureGardenEnvironment(documents);
    Object.assign(garden,makeNavigation(garden.width,garden.depth,[...gardenFurniture,...gardenObstacles]));
    for(const site of Object.values(resourceSites.garden)) PlantResources.moveFallen(site,garden);
  }
  function inspectGarden(furniture) {
    return makeNavigation(garden.width,garden.depth,[...furniture.filter(item=>item.type!=='plot')
      .map(item=>({...item,blocks:item.equipment?undefined:item.blocks})),...gardenObstacles]);
  }
  // Area links are keyed by actual portal and arrival IDs. Intra-area shortcuts
  // remain playable but do not count as edges for inter-area routing.
  function routePortal(links,from,to,rank=()=>0) {
    if(from===to) return null;
    const known=new Set([from]),queue=[{area:from,first:null}];
    const sorted=[...(links[from]??[])].map(portal=>({portal,cost:portal.to===from?Infinity:rank(portal)}))
      .filter(entry=>Number.isFinite(entry.cost)).sort((a,b)=>a.cost-b.cost);
    for(const entry of queue) {
      const exits=entry.first?(links[entry.area]??[]):sorted.map(({portal})=>portal);
      for(const exit of exits) {
        if(known.has(exit.to)) continue;
        const first=entry.first??exit;
        if(exit.to===to) return first;
        known.add(exit.to);
        queue.push({area:exit.to,first});
      }
    }
    return null;
  }
  function nextPortal(from,to,person) {
    if(!person) return routePortal(portals,from,to);
    const nav=maps[from];
    nav.prepare?.();
    const candidates=portals[from].filter(portal=>portal.to!==from);
    if(candidates.length<2) return routePortal(portals,from,to);
    const peer=null;
    return routePortal(portals,from,to,portal=>{
      const path=nav.findPath(person,portal,peer,portal);
      if(path===null) return Infinity;
      let length=0,previous=person;
      for(const point of path) {length+=Math.hypot(point.x-previous.x,point.y-previous.y);previous=point;}
      return length;
    });
  }

  function arrival(zone,key,peer=null,navigation=maps[zone]) {
    const landing=(navigation?.arrivals??arrivals[zone])?.[key];
    if(!landing) return null;
    const {points,facing}=landing;
    const point=points.find(([x,y])=>navigation.canStand(x,y,peer));
    return point?{x:point[0],y:point[1],facing}:null;
  }
  function restorePoint(zone,point,legacy=false,peer=null,navigation=maps[zone]) {
    if(Number.isFinite(point?.x)&&Number.isFinite(point?.y)) {
      const x=legacy&&zone==='garden'?point.x+11.08:point.x;
      const y=legacy&&zone==='garden'?point.y-.37:point.y;
      if(navigation.canStand(x,y,peer)) return {x,y};
      if(zone==='road') {
        const nearby=navigation.nearbyStanding({x,y},peer,2);
        if(nearby) return nearby;
      }
      if(zone==='garden') {
        const nearby=FarmLayout.closest(navigation,{x,y},peer);
        if(nearby) return nearby;
      }
    }
    if(zone==='house') {
      if(!Number.isFinite(point?.x)||!Number.isFinite(point?.y)) return null;
      for(const radius of [.32,.64,.96,1.28,1.60,1.92]) {
        for(let step=0;step<16;step++) {
          const angle=step*Math.PI/8;
          const x=point.x+Math.cos(angle)*radius,y=point.y+Math.sin(angle)*radius;
          if(House.canStand(x,y,peer)) return {x,y};
        }
      }
      return null;
    }
    return arrival(zone,zone==='garden'?'plots':'farmGate',peer,navigation);
  }

  function isPondPoint(point) {
    const center=garden.project(pond.x+pond.w/2,pond.y+pond.d/2);
    const x=point.x-center.x, y=point.y-center.y;
    let inside=false;
    for(const [index,[ax,ay]] of pond.outline.entries()) {
      const [bx,by]=pond.outline[(index+1)%pond.outline.length];
      if((ay>y)!==(by>y)&&x<ax+(bx-ax)*(y-ay)/(by-ay)) inside=!inside;
    }
    return inside;
  }
  return {maps,get animals(){return activeRoad.animals;},get residents(){return activeRoad.residents;},
    worldArea,savedDistrict,mapEnabled,portalEnabled,recoverLocation,labelFor,prepareArea,activateArea,areaId,baseRoad,createRoad,applyStudioGarden,inspectGarden,names,resourceSites,plants,portals,layout,nextPortal,routePortal,arrival,restorePoint,cottage,pond,pondInteraction,isPondPoint,gateOpening,cartRoute,farmCart,farmCustomer,farmLanes,arrivals,debris,stations,riceMill,setEquipment,movable,originalPositions,setFarmLayout,farmNavigation,doghouseFoot,henFoot,villageHomes,villageStops,villageDoor};
})();
