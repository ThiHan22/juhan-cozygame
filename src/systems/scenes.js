'use strict';

const WorldScenes = (() => {
  const names={house:'House',garden:'Farmyard',road:'Village Road'};
  function exteriorMap({width,depth,minX=0,view,furniture,objects,tools,obstacles=[]}) {
    const project=(x,y,z=0)=>({x:view.x+(x-y)*House.view.tileX,y:view.y+(x+y)*House.view.tileY-z});
    const unproject=(x,y)=>({
      x:((x-view.x)/House.view.tileX+(y-view.y)/House.view.tileY)/2,
      y:((y-view.y)/House.view.tileY-(x-view.x)/House.view.tileX)/2,
    });
    return {width,depth,minX,view,furniture,objects,tools,project,unproject,...makeNavigation(width,depth,[...furniture,...obstacles],minX)};
  }

  const cottage={id:'cottage',type:'cottage',x:1.35,y:1.45,w:14,d:12,doorX:7.35,veranda:1.55};
  const pond={id:'pond',type:'pond',x:1.9,y:16.15,w:4.65,d:3.65,outline:[
    [-125,0],[-118,-20],[-78,-36],[-42,-35],[-5,-49],[35,-43],[65,-27],[102,-19],[114,1],
    [98,27],[60,37],[20,35],[-14,47],[-52,41],[-74,24],[-106,21],
  ]};
  const pondInteraction={id:'refill',target:pond.id,label:'Pond',bubble:60,kind:'pond',symbol:'rod'};
  const gate={id:'yard-gate',type:'gate',x:12.02,y:21.77,w:2.55,d:.18};
  const gateOpening={id:'yard-gate-opening',type:'gate-arch',x:gate.x,y:gate.y,w:gate.w,d:gate.d};
  const roadGate={id:'road-gate',type:'gate-arch',x:3.00,y:2.03,w:2.55,d:.18};
  const gateWings=opening=>[opening.x,opening.x+opening.w-.20].map((x,index)=>({
    id:`${opening.id}-wing-${index}`,x,y:opening.y-.87,w:.20,d:1.07,
  }));
  const fence=(id,x,y,w,d,type='fence')=>({id,type,x,y,w,d});
  const plant=(id,x,y,species,scale=1)=>({id,type:'tropical',x,y,w:.70,d:.66,species,scale});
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
    village:{id:'village-meadow-reserve',x:.9,y:22.4,w:4.3,d:6},
    villageEast:{id:'village-east-reserve',x:41.3,y:22,w:2.45,d:4.3},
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
  const villageHomes=[
    ['village-house-a',13.6,1.1,5,3.05,'home1','U Htun’s home'],
    ['village-house-b',20.2,9.6,5.85,4.1,'home2','U Aung’s home'],
    ['village-house-c',6.05,13.65,5.45,3.75,'home3','West garden home'],
    ['village-house-d',22.1,1.13,4.3,2.77,'home4','Daw Mya’s home'],
    ['distant-homestead',11.9,17.7,4.2,3.1,'home5','Lower lane home'],
    ['orchard-homestead',24.3,18.2,4,2.43,'home6','Banana garden home'],
    ['village-house-e',30.8,1.65,4.65,3.2,'home3','North orchard home'],
    ['village-house-f',37.8,2.4,4.55,3.05,'home4','East gate home'],
    ['ben-house',36.35,10.6,4.55,3.3,'home5','Uncle Ben’s home'],
    ['village-house-h',29.9,17.5,4.8,3.6,'home2','Ma Thida’s home'],
    ['village-house-i',35.4,23.8,4.8,3.65,'home1','South garden home'],
    ['village-house-j',17.5,24.3,4.5,3.15,'home6','Meadow home'],
  ].map(([id,x,y,w,d,art,name])=>({...prop(id,'village-house',x,y,w,d),art,name}));
  const villageStops=[
    {...prop('carpenter-workshop','village-building',6.85,2.46,3.68,2.53),art:'workshop',name:'U Htun’s Workshop',symbol:'hammer',
      description:'U Htun takes orders for farm machines and delivers them the next morning.'},
    {...prop('tea-shop','village-building',13.65,8.25,2.68,1.85),art:'tea',name:'Ma Thida’s Tea Shop',symbol:'pot',
      description:'A kettle steams over the counter. Ma Thida pours tea while the neighbors catch up on the lane.'},
    {...prop('village-market','village-building',22.95,6.9,2.85,1.75),art:'market',name:'Village Market',symbol:'basket',
      description:'Baskets of fruit and greens brighten the village stall. Uncle Ben trades from his cart at your farm during Afternoon.'},
  ];
  const villageDoor=item=>({x:item.x+item.w*.46,y:item.y+item.d+.62,reach:.48});
  const sceneDecor=(id,art,x,y,w,d,size,solid=false)=>({
    ...prop(id,'village-decor',x,y,w,d),art,size,blocks:()=>solid,
  });
  const roadFurniture=[
    fence('road-west-rail',.57,2.03,roadGate.x-.57,.18),
    fence('road-east-rail',roadGate.x+roadGate.w,2.03,8.65,.18),
    ...villageHomes,...villageStops,
    ...[['riceMill',10.72,4.81,43],['oilPress',11.28,4.48,36]].map(([art,x,y,size])=>({
      ...sceneDecor(`workshop-display-${art}`,art,x,y,.34,.28,size),type:'village-display',
    })),
    plant('tamarind',2.42,10.43,'mango',1.08),plant('shade',11.2,2.86,'banana',1),
    plant('roadside-tree',12.06,10.15,'padauk',.97),plant('lane-palm',19.94,3.88,'palm',1.26),
    plant('southeast-bamboo',26.30,16.22,'bamboo',1.08),plant('near-palm',1.73,15.26,'palm',1),
    plant('road-banana',18.1,11.2,'banana',1.08),plant('road-flowers',16.4,14.98,'hibiscus',1.13),
    plant('north-flowers',27.74,4.0,'hibiscus',.94),
    prop('village-bicycle','bicycle',19.64,8.14,1.16,.49),prop('village-jar','water-jar',17.70,4.91,.55,.51),
    sign('town-sign',40.35,8.64,'VILLAGE →'),
    ...villageHomes.flatMap((home,index)=>{
      const n=index%2?1:-1;
      const x=home.x+(n===1?home.w+.29:-1.05),y=home.y+home.d-.72;
      return [
        sceneDecor(`lane-pot-${index}`,'jar',home.x+.12,home.y+home.d+.14,.48,.42,30),
        sceneDecor(`lane-garden-${index}`,index%3===0?'jasmine':'hibiscus',x,y,.95,.59,42),
        index%3===0?sceneDecor(`lane-linen-${index}`,'clothesline',x,y-.97,1.12,.45,48):
          sceneDecor(`lane-fence-${index}`,'fence',x-.1,y+.59,1.26,.25,45),
      ];
    }),
    ...[
      ['mango',4.25,8.3,116],['palm',8.93,10.4,122],['bamboo',2.91,18.3,107],
      ['banana',5.3,21.0,114],['palm',10.3,24.7,139],['mango',13.3,26.5,138],
      ['jasmine',15.0,12.2,48],['mango',21.5,20.95,129],['palm',27.6,10.65,132],
      ['stone',27.2,25.5,55],['mango',33.6,10.8,137],['bamboo',33.7,27.9,106],
      ['banana',39.4,19.9,126],['bamboo',42.9,16.4,118],['palm',42,26.6,139],
      ['mango',39.8,28.6,128],['palm',36.6,1.35,119],['banana',29.15,2.45,112],
      ['bench',12.25,8.8,53],['bench',17.65,16.25,51],['bench',32.0,14.39,56],
      ['lantern',11.24,7.72,54],['lantern',16.65,8.58,55],['lantern',25.68,10.43,57],
      ['lantern',31.14,15.62,57],['lantern',35.73,21.65,58],['lantern',42.19,7.55,53],
    ].map(([art,x,y,size],index)=>sceneDecor(`lane-decor-${index}`,art,x,y,.58,.52,size)),
  ];
  const districts={
    west:{name:'West District',minX:-44,maxX:0},
    central:{name:'Central District',minX:0,maxX:44},
    east:{name:'East District',minX:44,maxX:88},
  };
  const landmark=(id,art,name,x,y,w,d,description)=>({
    ...prop(id,'village-building',x,y,w,d),art,name,description,symbol:'house',
  });
  const districtLandmarks=[
    landmark('west-monastery','monastery','Monastery',-34.3,2.9,8.7,6.1,
      'The monastery courtyard is open for a quiet walk.'),
    landmark('west-school','school','Village School',-20.5,12.2,7.5,4.4,
      'The school looks out over the shaded playground.'),
    landmark('east-mohinga','mohinga','Mohinga Shop',47.8,4.45,4,3.25,
      'Bowls and cooking pots wait beneath the awning.'),
    landmark('east-restaurant','restaurant','Rice and Curry Restaurant',61.3,10.7,6.25,4,
      'The open dining room looks toward the rice fields.'),
    landmark('east-grocery','grocery','Village Grocery',58.1,4.4,4.2,3.2,
      'Baskets and jars line the grocery shelves.'),
    landmark('east-snacks','snacks','Traditional Snack Stall',70.2,8.5,3.4,2.5,
      'The little thatched stall has a bench for neighbors to rest.'),
  ];
  const districtHomes=[
    ['west-tamarind-home',-12.2,2.05,5.05,3.3,'home5'],
    ['west-courtyard-home',-40.1,12,5.5,3.65,'home1'],
    ['west-garden-home',-31.55,18.2,5.05,3.95,'home4'],
    ['west-shade-home',-12,19.8,5.7,4.15,'stilt'],
    ['west-lane-home',-7.55,12.45,4.4,3.2,'home2'],
    ['west-lower-home',-24.25,24.75,5.25,3.5,'home6'],
    ['west-orchard-home',-39.4,23.2,4.35,3.75,'home3'],
    ['east-lane-home',53.15,16.8,5.4,3.7,'stilt'],
    ['east-field-home',75.9,6.3,5.6,3.2,'home2'],
  ].map(([id,x,y,w,d,art])=>({...prop(id,'village-house',x,y,w,d),art}));
  const riceFields=[
    {x:60.25,y:20.6,w:8.6,d:6.5,stage:'ripe'},
    {x:71.1,y:20.05,w:7.35,d:6.5,stage:'young'},
    {x:78.25,y:13.55,w:6.4,d:3.85,stage:'ripe'},
  ];
  const pondBanks=[
    {x:80.05,y:22.05,w:6.65,d:2.55},
    {x:80.05,y:26.05,w:6.65,d:2.6},
  ];
  const districtPond={x:79.9,y:22,w:6.95,d:6.7};
  const bridge={x:79.27,y:24.48,w:8.05,d:1.70};
  const landscapeBeds=[
    {id:'monastery-grove',x:-42.5,y:1.1,w:6.8,d:7.1},
    {id:'school-bamboo',x:-8.9,y:25,w:7,d:3.7},
    {id:'west-orchard',x:-34.85,y:25.3,w:8.7,d:3.3},
    {id:'west-bamboo-bank',x:-25.4,y:1.55,w:9.5,d:3.52},
    {id:'east-roadside-grove',x:45.8,y:22.05,w:9.4,d:6.1},
  ];
  const extraFences=[
    [-35.5,11.4,7.5,.21],[-23.9,17.65,4.1,.19],[-15.8,18.35,4.0,.18],
    [-32,22.4,6,.19],[-13,24.35,7.5,.19],[-42.4,17.55,7.1,.18],
    [55,21.25,4.2,.18],[71.6,17.75,4.0,.19],[68.4,15.85,3.6,.18],
  ].map(([x,y,w,d],i)=>fence(`district-fence-${i}`,x,y,w,d));
  const newDistrictFurniture=[
    ...districtLandmarks,...districtHomes,...extraFences,
    ...districtHomes.flatMap((home,i)=>[
      sceneDecor(`district-home-flowers-${i}`,i%2?'jasmine':'hibiscus',home.x-.7,home.y+home.d-.4,.6,.5,43),
      sceneDecor(`district-home-pot-${i}`,'jar',home.x+home.w-.48,home.y+home.d+.28,.45,.45,30),
      sceneDecor(`district-home-linen-${i}`,i%3?'clothesline':'fence',home.x+home.w+.45,home.y+home.d-.62,1.35,.4,48),
    ]),
    ...[
      ['bench',-36,9.45,63],['bench',-30.5,12.9,63],['bench',-20.0,20.6,55],
      ['bench',-16.2,19.45,59],['bench',-5.15,8.96,60],['bench',74.8,15.21,54],
      ['bench',77.6,24.2,54],['lantern',-35.65,10.85,61],['lantern',-27.2,9.75,59],
      ['lantern',-14.15,17.55,54],['lantern',54.2,9.15,56],['lantern',61.0,16.65,62],
      ['lantern',68.75,11.25,57],['lantern',75,13.8,51],['lantern',86.9,24.3,59],
      ['mango',-37.1,10.55,138],['palm',-24.65,11.3,135],['mango',-18.8,19.1,130],
      ['palm',-11.9,10.15,128],['banana',-4.8,4.8,120],['mango',-3.4,21.75,142],
      ['palm',-7.15,27,136],['banana',-36.3,21.9,118],['bamboo',-15.6,5.45,116],
      ['banana',45.9,11.95,126],['mango',51.4,13.2,136],['palm',53.2,4.9,137],
      ['banana',57.9,22.8,114],['palm',64.9,4.9,142],['mango',71.8,4.35,134],
      ['mango',73.95,16.9,133],['palm',77.3,20.6,149],['bamboo',86.55,19.15,118],
      ['bamboo',85.3,28.25,124],['palm',81.75,9.4,143],['mango',84.85,5.9,126],
    ].map(([art,x,y,size],i)=>sceneDecor(`district-decor-${i}`,art,x,y,.67,.52,size)),
    ...landscapeBeds.flatMap(({id,x,y,w,d},index)=>Array.from({length:12},(_,i)=>{
      const art=['bamboo','mango','banana','hibiscus','bamboo','palm'][((i+index)%6)];
      return sceneDecor(`${id}-plant-${i}`,art,x+w*((i%4+.26)/4),y+d*((Math.floor(i/4)+.12+(i%2)*.27)/3),
        .42,.42,art==='hibiscus'?52:96+(i%4)*13,art==='mango'||art==='palm');
    })),
    fence('east-city-barrier',87.25,10.25,.2,3.3,'town-barrier'),
    sign('city-gate-sign',86.0,11.2,'CITY CLOSED'),
  ];
  const districtObstacles=[
    ...riceFields,...pondBanks,
  ].map((box,i)=>({...box,id:`district-ground-${i}`}));
  const districtPaths=[
    [[[-43.65,13.6],[-39,11.15],[-34.7,11.35],[-29,10.65],[-24,8.3],[-18.5,8.95],[-12.1,7.7],[-6.1,6.5],[.45,6.5]],70],
    [[[-35.2,11.35],[-33.5,9.55],[-30.4,9.65],[-28.1,11.75]],34],
    [[[-26,9.4],[-24.1,12.25],[-24.2,15.75],[-22.05,18.3],[-18.1,18.28],[-14.05,18.75],[-11.4,17.45],[-6,17.05],[.5,17.15],[4.6,17.2]],35],
    [[[-22.05,18.3],[-23.1,21.5],[-27.5,23.95],[-31.8,23.55],[-35.5,21.98],[-40.1,21.8],[-41.25,17.9],[-38.3,16.1]],30],
    [[[-24.1,24.35],[-24.35,28.8],[-20.35,28.5],[-16.1,26.65],[-10.3,25.45]],26],
    [[[-10.7,7.45],[-10.5,6.3],[-9.7,5.7]],26],
    [[[-18.2,18.3],[-17.55,16.85]],35],
    [[[43.6,7.77],[48.1,8.65],[52.85,9.1],[57.1,8.55],[62.4,8.08],[66.7,8.45],[70.3,7.05],[75.35,9.55],[81.45,10.52],[86.25,11.65]],68],
    [[[48.8,8.8],[47.75,12.65],[49.85,15.75],[54.9,15.3],[58.85,17.85],[64.35,17.75],[69.69,17.78],[74.35,18.0],[76.5,20.4],[78.4,25.2],[87.4,25.2]],34],
    [[[56.8,8.6],[60.4,11.0],[59.65,14.38],[62.25,15.52],[65.05,15.7]],34],
    [[[71.8,7.8],[73.65,11.4],[71.72,13.2],[70.2,12.45]],30],
    [[[54.9,15.3],[51.5,18.9],[47.8,19.25],[42.08,19.3]],27],
    [[[59.1,17.7],[59.25,21.7],[59.1,26.7],[60.1,28.7],[66.0,28.6],[73.4,28.35],[77.2,27.75],[78.4,25.2]],28],
    [[[74.35,18.0],[75.4,14.4],[77.25,11.4],[78.5,10.1]],23],
  ];
  const villageTargets=[...villageStops,...districtLandmarks].map(item=>({
    ...villageDoor(item),id:`visit-${item.id}`,building:item.id,kind:'village-stop',label:item.name,bubble:42,symbol:item.symbol,
    touch:[{...item,z:item.art==='workshop'?96:item.id.startsWith('west-')||item.id.startsWith('east-')?Math.min(154,(item.w+item.d)*13):60}],
  }));
  const portals={
    house:[
      {id:'garden-door',x:5.57,y:House.depth-.44,label:'Go to the farmyard',bubble:21,kind:'portal',to:'garden',arrival:'porch',symbol:'seed',touch:[{x:4.30,y:House.depth-.62,w:2.32,d:1.64,z:1,base:-24}]},
    ],
    garden:[
      {id:'house-door',x:7.35,y:14.72,label:'Go inside the house',bubble:46,kind:'portal',to:'house',arrival:'entry',symbol:'house',touch:[{x:6.42,y:11.88,w:1.86,d:1.72,z:104,base:8},{x:6.24,y:13.44,w:2.22,d:1.24,z:32}]},
      {id:gate.id,x:13.30,y:21.42,label:'Road to Village',bubble:39,kind:'portal',to:'road',arrival:'farmGate',symbol:'gate',touch:[{...gate,y:gate.y-.40,d:.74,z:71}]},
    ],
    road:[
      {id:'farm-gate',x:4.28,y:2.6,label:'Return to the farmyard',bubble:43,kind:'portal',to:'garden',arrival:'roadGate',symbol:'seed',touch:[{...roadGate,y:roadGate.y-.40,d:.74,z:71}]},
    ],
  };
  const arrivals={
    house:{entry:{facing:'ne',points:[[5.58,House.depth-1.09],[6.22,House.depth-.82],[5.39,House.depth-1.66]]}},
    garden:{
      porch:{facing:'sw',points:[[7.38,15.02],[8.25,15.43],[7.20,15.71]]},
      roadGate:{facing:'ne',points:[[13.27,20.95],[12.48,20.32],[14.14,20.55]]},
      plots:{facing:'ne',points:[[16.61,10.36],[16.35,11.16],[15.98,10.30]]},
    },
    road:{farmGate:{facing:'sw',points:[[4.27,3.23],[5.17,3.68],[3.44,3.72]]}},
  };
  const farmCart={x:15.25,y:24.35};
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
    road:{reserves:[reserves.village,reserves.villageEast],districts,riceFields,districtPond,bridge,landscapeBeds,paths:[
      ...districtPaths,
      [[[-.2,6.52],[4.3,6.40],[8.1,6.14],[11.56,6.55],[16.39,6.12],[20.4,6.27],[24.84,5.72],[30.2,6.10],[35.3,7.15],[40.5,7.25],[44.2,7.85]],76],
      [[[4.28,1.75],[4.26,3.79],[5.38,5.12],[6.3,6.17]],38],
      [[[6.1,6.34],[6.67,7.80],[7.7,9.35],[9.6,8.30],[10.17,6.45]],32],
      [[[10.9,7.15],[12.37,10.12],[12.0,13.06],[10.42,16.34],[13.81,18.42],[20.03,15.44],[24.52,15.63]],29],
      [[[16.85,6.26],[16.66,4.18]],25],
      [[[20.06,6.22],[19.73,8.14],[19.91,10.32],[20.02,14.81]],28],
      [[[25.65,6.02],[25.02,4.47],[24.62,3.39]],25],
      [[[30.5,6.1],[32.7,5.61],[34,5.54]],21],
      [[[38,7.1],[40.25,6.23]],22],
      [[[41.6,7.4],[42,10.4],[41.89,13.8],[38.2,15.83],[33.1,15.3],[29.04,14.7],[24.52,15.63]],33],
      [[[12.05,13.25],[8.4,12.1],[4.65,12.58],[4.6,17.2],[5.35,19.16],[10.78,22.03],[15.6,22.9],[19.5,22.58],[25.46,23]],27],
      [[[24.52,15.63],[27.03,16.28],[28.76,18.41],[29.48,22.35],[32.2,23.65],[33.75,27.6],[37.2,28.88],[40.9,28.51]],28],
      [[[32.15,15.21],[33.65,17.2],[35.16,20.45],[39.15,21.18],[42.08,19.3],[41.89,13.8]],24],
      [[[19.2,22.65],[20,23.68],[20,28.8]],19],
      [[[25.46,23],[28.0,22.92],[29.48,22.35]],23],
      [[[33.52,23.7],[36.5,22.35],[39.15,21.18]],22],
    ]},
  };
  const gardenView={x:1070,y:211,width:2420,height:1436,frame:{x:1170,y:587,width:1690,height:902},
    bounds:{x:1187,y:743,width:2340,height:1290}};
  // Keep the original field lattice so old cultivated IDs remain valid.
  const terrainObstacles=FarmTerrain.configure(layout.garden.fields,gardenFurniture.filter(item=>item.type!=='plot'),
    layout.garden.paths,(x,y)=>({x:gardenView.x+(x-y)*House.view.tileX,y:gardenView.y+(x+y)*House.view.tileY}));
  const gardenObstacles=[...gateWings(gateOpening),...terrainObstacles];
  const garden=exteriorMap({
    width:46,depth:38,view:gardenView,
    furniture:gardenFurniture,tools:[...Farm.tools,{id:'sickle',label:'Sickle',key:'7'},{id:'hammer',label:'Hammer',key:'8'},
      {id:'axe',label:'Axe',key:'9'}],obstacles:gardenObstacles,
    objects:[...Farm.plots,...portals.garden,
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
  const road=exteriorMap({
    width:132,depth:30,minX:-44,
    view:{x:2061.8,y:754,width:4554,height:2408,frame:{x:2219.8,y:1169,width:1710,height:984},
      bounds:{x:2261.8,y:1234,width:4494,height:2308},
      groundBounds:{minX:-50,maxX:94,minY:-9,maxY:39,tileX:House.view.tileX,tileY:House.view.tileY}},
    furniture:[...roadFurniture,...newDistrictFurniture],tools:House.tools.slice(0,1),
    obstacles:[...gateWings(roadGate),...districtObstacles],
    objects:[...portals.road,...villageTargets,
      {id:'town-entrance',x:42.75,y:7.94,label:'Beyond the village',bubble:28,kind:'road-note',symbol:'gate',
        text:'This lane continues through the eastern village. The city beyond it is still closed.'},
      {id:'east-city-limit',x:86.4,y:11.9,label:'City road closed',bubble:28,kind:'road-note',symbol:'gate',
        text:'The city road is closed. This is the end of Village Road for now.'},
      {id:'east-pond-bank',x:79.64,y:25.22,label:'Ricefield Pond',bubble:30,kind:'road-note',symbol:'rod',
        text:'A quiet spot for fishing someday. The farm pond is open for fishing now.'},
    ],
  });
  const maps={house:House,garden,road};
  const resourceSites={garden:PlantResources.sitesFor(garden),road:PlantResources.sitesFor(road)};
  const plants={...resourceSites.garden,...resourceSites.road};
  for(const [zone,sites] of Object.entries(resourceSites)) for(const site of Object.values(sites)) {
    maps[zone].objects.push(site.ready);
    if(site.fallen) maps[zone].objects.push(site.fallen);
  }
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
  const nextPortal=(from,to)=>portals[from].find(item=>item.to===to)??portals[from][0];

  function arrival(zone,key,peer=null,navigation=maps[zone]) {
    const {points,facing}=arrivals[zone][key];
    const point=points.find(([x,y])=>navigation.canStand(x,y,peer));
    return point?{x:point[0],y:point[1],facing}:null;
  }
  function restorePoint(zone,point,legacy=false,peer=null,navigation=maps[zone]) {
    if(Number.isFinite(point?.x)&&Number.isFinite(point?.y)) {
      const x=legacy&&zone==='garden'?point.x+11.08:point.x;
      const y=legacy&&zone==='garden'?point.y-.37:point.y;
      if(navigation.canStand(x,y,peer)) return {x,y};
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
  return {maps,names,resourceSites,plants,portals,layout,nextPortal,arrival,restorePoint,cottage,pond,pondInteraction,isPondPoint,gateOpening,roadGate,cartRoute,farmCart,farmLanes,arrivals,debris,stations,riceMill,setEquipment,movable,originalPositions,setFarmLayout,farmNavigation,doghouseFoot,henFoot,villageHomes,villageStops,villageDoor};
})();
