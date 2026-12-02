'use strict';

const WorldScenes = (() => {
  const names={house:'House',garden:'Farmyard',road:'Merchant road'};
  function exteriorMap({width,depth,view,furniture,objects,tools,obstacles=[]}) {
    const project=(x,y,z=0)=>({x:view.x+(x-y)*House.view.tileX,y:view.y+(x+y)*House.view.tileY-z});
    const unproject=(x,y)=>({
      x:((x-view.x)/House.view.tileX+(y-view.y)/House.view.tileY)/2,
      y:((y-view.y)/House.view.tileY-(x-view.x)/House.view.tileX)/2,
    });
    return {width,depth,view,furniture,objects,tools,project,unproject,...makeNavigation(width,depth,[...furniture,...obstacles])};
  }

  const cottage={id:'cottage',type:'cottage',x:1.35,y:1.45,w:14,d:12,doorX:7.35};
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
  const tree=(id,x,y)=>({id,type:'tree',x,y,w:.85,d:.80});
  const sign=(id,x,y,text)=>({id,type:'sign',x,y,w:.42,d:.36,text});

  const debris=[
    {id:'porch-weeds',type:'weeds',x:6.15,y:15.54,count:0,label:'Pull the porch weeds'},
    {id:'plot-weeds',type:'weeds',x:16.45,y:12.69,count:0,label:'Pull the plot weeds'},
    {id:'pond-branches',type:'branch',x:7.68,y:18.15,material:'wood',count:2,label:'Collect fallen branches'},
    {id:'shed-branches',type:'branch',x:23.56,y:18.38,material:'wood',count:2,label:'Collect shed branches'},
    {id:'pond-stones',type:'stones',x:6.68,y:20.44,material:'stone',count:2,label:'Collect smooth stones'},
    {id:'fence-stones',type:'stones',x:20.70,y:19.73,material:'stone',count:1,label:'Collect fence stones'},
  ];
  const gardenFurniture=[
    cottage,pond,...Farm.beds,
    {id:'yard-clothesline',type:'clothesline',x:14.8,y:16.8,w:2.9,d:.18},
    {id:'porch-steps',type:'steps',x:6.24,y:13.44,w:2.22,d:.96},
    {id:'left-pot',type:'outdoor-pot',x:5.82,y:14.07,w:.42,d:.38,color:'terracotta'},
    {id:'right-pot',type:'outdoor-pot',x:8.58,y:14.02,w:.42,d:.38,color:'cream'},
    {id:'tool-rack',type:'shed',x:21.95,y:15.15,w:2.76,d:1.92},
    {id:'doghouse',type:'doghouse',x:9.73,y:14.86,w:1.72,d:1.60},
    {id:'storage',type:'storage',x:19.52,y:16.75,w:1.25,d:1.28},
    tree('orchard-tree',23.6,4.28),tree('path-tree',24.1,13.25),tree('shady-tree',11.40,18.86),
    tree('pond-tree',.78,18.92),
    {id:'porch-flowers',type:'flowers',x:3.44,y:14.09,w:1.76,d:1.43},
    {id:'gate-flowers',type:'flowers',x:15.01,y:20.48,w:1.76,d:1.43},
    fence('left-rail',.64,21.77,gate.x-.64,.18),
    fence('near-rail',gate.x+gate.w,21.77,3.8,.18),
    fence('broken-rail',18.37,21.77,2.37,.18,'broken-fence'),
    fence('right-rail',20.74,21.77,4.36,.18),
    fence('orchard-rail',24.99,.67,.18,21.28),
    fence('back-rail',15.60,.67,9.39,.18),
  ];
  const roadFurniture=[
    fence('road-west-rail',.57,2.03,roadGate.x-.57,.18),
    fence('road-east-rail',roadGate.x+roadGate.w,2.03,8.65,.18),
    fence('town-barrier',15.02,4.27,.18,4.44,'town-barrier'),
    tree('tamarind',2.42,10.43),tree('shade',10.02,3.01),tree('roadside-tree',12.06,10.15),
    sign('town-sign',13.25,4.16,'TOWN →'),
    sign('merchant-sign',8.78,8.65,'CART BAY'),
    {id:'merchant-bench',type:'road-bench',x:10.15,y:9.14,w:1.76,d:.69},
  ];
  const portals={
    house:[
      {id:'garden-door',x:5.57,y:House.depth-.44,label:'Go to the farmyard',bubble:21,kind:'portal',to:'garden',arrival:'porch',symbol:'seed',touch:[{x:4.30,y:House.depth-.62,w:2.32,d:1.64,z:1,base:-24}]},
    ],
    garden:[
      {id:'house-door',x:7.35,y:14.72,label:'Go inside the house',bubble:46,kind:'portal',to:'house',arrival:'entry',symbol:'house',touch:[{x:6.42,y:13.43,w:1.86,d:.16,z:76,base:8},{x:6.24,y:13.44,w:2.22,d:.96,z:10}]},
      {id:gate.id,x:13.30,y:21.42,label:'Go to the merchant road',bubble:39,kind:'portal',to:'road',arrival:'farmGate',symbol:'gate',touch:[{...gate,y:gate.y-.40,d:.74,z:71}]},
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
  const cartRoute={
    bay:{x:7.7,y:9.35},
    arrival:[{x:16,y:6.13},{x:13.02,y:6.38},{x:10.19,y:6.47},{x:9.6,y:8.30}],
    departure:[{x:9.6,y:8.30},{x:10.19,y:6.47},{x:13.02,y:6.38},{x:16,y:6.13}],
  };
  const garden=exteriorMap({
    width:26,depth:23,
    view:{x:676,y:102,width:1436,height:814,frame:{x:710,y:389,width:1355,height:770}},
    furniture:gardenFurniture,tools:Farm.tools,obstacles:gateWings(gateOpening),
    objects:[...Farm.plots,...portals.garden,
      pondInteraction,
      {id:'yard-laundry',target:'yard-clothesline',label:'Use the clothesline',bubble:57,kind:'clothesline',symbol:'cloth'},
      {id:'seed-discovery',x:16.11,y:13.38,label:'Search the seed pouch',bubble:19,kind:'seed-discovery',symbol:'seed'},
      {id:'supplies',target:'tool-rack',label:'Open the seed shed',bubble:63,kind:'supplies'},
      {id:'basket-storage',target:'storage',label:'Open the harvest basket',bubble:48,kind:'storage'},
      ...debris.map(item=>({...item,bubble:24,kind:'debris'})),
      ...Repair.tasks,
    ],
  });
  const road=exteriorMap({
    width:15.38,depth:13,
    view:{x:420,y:111,width:900,height:554,frame:{x:459,y:278,width:821,height:460}},
    furniture:roadFurniture,tools:House.tools.slice(0,1),obstacles:gateWings(roadGate),
    objects:[...portals.road,
      {id:'merchant-bay',x:cartRoute.bay.x-.32,y:cartRoute.bay.y+.68,label:'Visit the merchant stop',bubble:62,kind:'merchant',symbol:'cart'},
      {id:'town-entrance',x:14.59,y:6.17,label:'Town road',bubble:28,kind:'road-note',symbol:'lock'},
    ],
  });
  const maps={house:House,garden,road};
  const nextPortal=(from,to)=>portals[from].find(item=>item.to===to)??portals[from][0];

  function arrival(zone,key,peer=null) {
    const {points,facing}=arrivals[zone][key];
    const point=points.find(([x,y])=>maps[zone].canStand(x,y,peer));
    return point?{x:point[0],y:point[1],facing}:null;
  }
  function restorePoint(zone,point,legacy=false,peer=null) {
    if(Number.isFinite(point?.x)&&Number.isFinite(point?.y)) {
      const x=legacy&&zone==='garden'?point.x+11.08:point.x;
      const y=legacy&&zone==='garden'?point.y-.37:point.y;
      if(maps[zone].canStand(x,y,peer)) return {x,y};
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
    return arrival(zone,zone==='garden'?'plots':'farmGate',peer);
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
  return {maps,names,portals,nextPortal,arrival,restorePoint,cottage,pond,pondInteraction,isPondPoint,gateOpening,roadGate,cartRoute,debris};
})();
