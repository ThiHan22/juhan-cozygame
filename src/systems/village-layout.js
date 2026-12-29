'use strict';

let VillageLayout = (() => {
  const width=104,depth=94,minX=-35;
  const view={x:2090,y:100,width:3400,height:2020,
    frame:{x:1700,y:1000,width:1710,height:984},
    overview:{x:1700,y:1000,width:3200,height:1850},bounds:{x:1700,y:1000,width:3140,height:1720}};
  const {tileX,tileY}=House.view;
  const point=([x,y])=>({x:((x-view.x)/tileX+(y-view.y)/tileY)/2,y:((y-view.y)/tileY-(x-view.x)/tileX)/2});
  const asset=(category,name)=>`village-final/${category}/${name}`;
  const open=()=>false;

  // Sample a Catmull–Rom spline once. The renderer and collision builder use the same bank vertices.
  function curve(nodes,closed=true) {
    const last=nodes.length-1;
    const at=i=>nodes[closed?(i+nodes.length)%nodes.length:Math.max(0,Math.min(last,i))];
    const samples=[];
    for(let i=0;i<(closed?nodes.length:last);i++) {
      const a=at(i-1),b=at(i),c=at(i+1),d=at(i+2);
      const count=Math.max(3,Math.ceil(Math.hypot(c[0]-b[0],c[1]-b[1])/13));
      for(let j=0;j<count;j++) {
        const t=j/count;
        samples.push(b.map((value,k)=>.5*(2*value+(-a[k]+c[k])*t+
          (2*a[k]-5*value+4*c[k]-d[k])*t*t+(-a[k]+3*value-3*c[k]+d[k])*t*t*t)));
      }
    }
    if(!closed) samples.push(nodes[last]);
    return samples;
  }

  const landNodes=[[373,724],[650,560],[1120,514],[1550,489],[2000,469],[2430,484],
    [2780,528],[3012,665],[3135,920],[3140,1230],[3020,1510],[2915,1640],
    [2475,1682],[2025,1670],[1630,1638],[1125,1610],[695,1560],[440,1440],[326,1160],[336,905]];
  const land=curve(landNodes);
  const pondNodes=[[716,1028],[754,923],[918,864],[1070,861],[1228,908],[1290,987],
    [1256,1081],[1126,1145],[951,1157],[787,1117]];
  const pond=curve(pondNodes);
  const riverNodes=[[-940,1510],[-390,1515],[60,1518],[456,1514],[695,1545],[999,1560],[1345,1602],[1644,1610],
    [1856,1644],[1920,1615],[1985,1536],[2045,1550],[2140,1617],[2415,1638],[2630,1670],[2950,1655],[3280,1620],[3720,1612],[4400,1610],
    [4400,3200],[-940,3200]];
  const river=curve(riverNodes);
  const streamNodes=[[2020,425],[2060,507],[2120,610],[2152,705],[2197,776],[2280,836],
    [2330,914],[2320,989],[2395,1060],[2470,1130],[2485,1210],[2475,1298],[2520,1400],
    [2540,1502],[2515,1608],[2515,1760],[2660,1760],[2645,1610],[2665,1510],[2655,1400],
    [2615,1318],[2585,1230],[2595,1154],[2550,1070],[2460,1005],[2425,953],[2436,878],
    [2385,797],[2290,729],[2240,673],[2230,589],[2160,511],[2090,437],[2050,393]];
  const stream=curve(streamNodes);
  const waters=[pond,river,stream];

  function item(id,type,category,name,at,size,w=1,d=1,details={}) {
    const anchor=point(at);
    return {id,type,x:anchor.x-w*.55,y:anchor.y-d*.89,w,d,asset:asset(category,name),art:name,at,size,...details};
  }
  const building=(id,name,at,size,w,d,details)=>item(id,'village-building','buildings',name,at,size,w,d,details);
  const home=(id,name,at,size,w=3.6,d=2.6,label)=>item(id,'village-house','buildings',name,at,size,w,d,{name:label});
  const decor=(id,category,name,at,size,solid=false)=>item(id,'village-decor',category,name,at,size,.58,.58,solid?{}:{blocks:open});
  const homes=[
    home('village-house-a','house_teal_garden',[1450,1039],158,3.65,2.7,'U Htun’s home'),
    home('village-house-b','house_red_garden',[1740,963],174,4,2.83,'U Aung’s home'),
    home('village-house-c','house_grey',[709,1307],157,3.55,2.6,'West garden home'),
    home('village-house-d','house_red_banana',[1463,897],162,3.55,2.7,'Daw Mya’s home'),
    home('distant-homestead','house_grey_lean_to',[1190,1313],162,3.55,2.7,'Lower lane home'),
    home('orchard-homestead','house_stilt',[1820,1119],166,3.45,2.8,'Banana garden home'),
    home('village-house-e','house_grey_lean_to',[1850,809],161,3.6,2.6,'North orchard home'),
    home('village-house-f','house_teal_garden',[2848,1050],162,3.6,2.6,'East gate home'),
    home('ben-house','house_grey',[1024,1257],160,3.6,2.6,'Uncle Ben’s home'),
    home('village-house-h','house_teal_flowers',[1534,1218],170,3.75,2.7,'Ma Thida’s home'),
    home('village-house-i','house_red_garden',[2985,1211],173,3.8,2.65,'South garden home'),
    home('village-house-j','house_teal_garden',[1409,1450],168,3.7,2.6,'Meadow home'),
  ];
  const outerHomes=[
    home('west-tamarind-home','house_teal_flowers',[1000,731],157),
    home('west-courtyard-home','house_red_banana',[462,1190],150),
    home('west-garden-home','house_grey_lean_to',[928,1381],170),
    home('west-shade-home','house_stilt',[1183,1437],156),
    home('west-lane-home','house_red_garden',[1690,1173],169),
    home('west-lower-home','house_teal_flowers',[1307,1343],156),
    home('west-orchard-home','house_grey',[584,1364],152),
    home('east-lane-home','house_stilt',[2739,1208],160),
    home('east-field-home','house_red_garden',[2746,908],159),
  ];
  const shop=(id,art,name,file,at,size,w,d,symbol,description)=>
    building(id,file,at,size,w,d,{art,name,symbol,description});
  const stops=[
    shop('carpenter-workshop','workshop','Carpenter Workshop','carpenter_workshop',[514,921],164,3.8,2.6,'hammer',
      'Ko Phone takes orders for farm machines and delivers them the next morning.'),
    shop('tea-shop','tea','Ko Ye’s Tea Shop','tea_shop',[613,1068],160,3.6,2.6,'pot',
      'Ko Ye pours tea while neighbors catch up on the lane.'),
    shop('village-market','market','Village Market','vegetable_market',[452,1009],169,3.8,2.75,'basket',
      'Baskets of fruit and greens brighten the village stall. Uncle Ben trades from his cart at your farm during Afternoon.'),
  ];
  const landmarks=[
    shop('west-school','school','Village School','school_large',[665,734],490,10.5,6.1,'house',
      'The school opens onto a shaded courtyard.'),
    shop('west-monastery','monastery','Monastery','monastery_large',[2830,742],425,9.2,5.5,'house',
      'The monastery courtyard is open for a quiet walk.'),
    shop('east-mohinga','mohinga','Mohinga Shop','mohinga_shop',[665,834],150,3.35,2.45,'pot',
      'Bowls and cooking pots wait beneath the awning.'),
    shop('east-restaurant','restaurant','Rice and Curry Restaurant','rice_restaurant',[421,823],170,3.9,2.55,'pot',
      'The open dining room looks out over the market lane.'),
    shop('east-grocery','grocery','Village Grocery','grocery',[775,794],144,3.45,2.4,'basket',
      'Baskets and jars line the grocery shelves.'),
    shop('east-snacks','snacks','Traditional Snack Stall','snack_shop',[738,1178],142,3.25,2.4,'pot',
      'The little thatched stall has a bench for neighbors to rest.'),
  ];
  const fieldHouses=[
    building('field-house-west','field_house',[1665,1512],176,3.8,2.75),
    building('field-house-east','field_house',[2175,1369],174,3.8,2.7),
  ];

  function crossing(id,file,near,size,halfWidth,contacts,rail=null,deckSurface=null) {
    const texture=SweetHomePackData.assets[asset('bridges-docks',file)];
    const scale=size/(texture.bounds[2]-texture.bounds[0]);
    const [from,to]=contacts.map(contact=>texture.contacts[contact]);
    const offset=target=>target.map((value,i)=>near[i]+(value-from[i])*scale);
    const far=offset(to),at=offset(texture.anchor);
    const object=decor(id,'bridges-docks',file,at,size);
    if(rail) object.rail=rail;
    // Deck center samples were traced on 640 px-wide proofs of the approved sprites.
    // Store lift as a fraction of source width so a Studio scale edit scales elevation too.
    const elevation=deckSurface&&[[0,0],...deckSurface.map(([x,y])=>{
      const progress=(x*texture.size[0]/640-from[0])/(to[0]-from[0]);
      const flatY=from[1]+(to[1]-from[1])*progress;
      return [progress,(flatY-y*texture.size[0]/640)/(texture.bounds[2]-texture.bounds[0])];
    }),[1,0]];
    return {id,near,far,halfWidth,object,elevation};
  }
  const mouths=['Near deck mouth','Far deck mouth'];
  const bridges=[
    crossing('upper-bridge','small_wooden_bridge',[2111,786],306,29,mouths,
      [[.28,.63],[.41,.50],[.55,.36],[.74,.24],[.84,.13],[.90,.33]],
      [[136,303],[165,266],[208,231],[256,203],[305,177],[355,153],[405,133],[453,119],[493,115],[520,120]]),
    crossing('lower-bridge','large_wooden_bridge',[2406,1455],351,29,mouths,
      [[.19,.78],[.26,.65],[.38,.50],[.54,.40],[.68,.30],[.80,.21],[.89,.29],[.98,.40]],
      [[117,262],[145,226],[187,190],[240,156],[296,129],[350,107],[409,88],[467,77],[515,77],[554,91],[578,102]]),
  ];
  const dock=crossing('village-dock','boat_dock',[1873,1611],192,28,['Shore stair foot','Outer deck']);
  dock.endBuffer=27;
  const stairs=crossing('river-stairs','riverside_stairs',[2087,1571],148,28,['Upper landing','Lower landing']);
  stairs.endBuffer=27;
  const crossings=[...bridges,dock,stairs];

  const road=([size,...stops])=>({size,nodes:stops,points:curve(stops,false)});
  const paths=[
    [45,[520,779],[602,790],[803,827],[1098,801],[1390,758],[1574,719],[1835,743],[2051,805],bridges[0].near],
    [37,bridges[0].far,[2418,745],[2589,789],[2735,789],[2885,810],[3005,922],[3023,1090],[2960,1198],[2805,1320],[2710,1336],bridges[1].far],
    [37,[602,790],[498,858],[499,961],[518,1069],[541,1171],[683,1235],[855,1216],[1143,1196],[1315,1131],[1552,1089],[1719,1063],[1925,1085],[2100,1197],[2322,1342],bridges[1].near],
    [31,[1098,801],[1321,835],[1376,968],[1315,1131]],
    [29,[1574,719],[1594,653],[1680,605]],
    [33,[1835,743],[1883,871],[1988,984],[1925,1085],[1871,1245],[1785,1370],[1702,1439],[1793,1531],dock.near],
    [30,[683,1235],[713,1373],[861,1451],[1080,1461],[1262,1492],[1450,1508],[1702,1439]],
    [28,[1143,1196],[1190,1314],[1262,1492]],
    [31,[2100,1197],[2102,1348],[2182,1453],[2129,1525],stairs.near],
    [27,[1785,1370],[1945,1394],[2102,1348]],
    [27,[773,1198],[698,1130],[676,1007],[721,909],[833,829]],
    [27,[2735,789],[2700,903],[2724,1016],[2781,1079],[2840,1180],[2805,1320]],
    [22,[3023,1090],[3080,1118],[3109,1191]],
    [24,[602,790],[581,786],[562,775],[602,766]],
    [25,[499,961],[560,940],[608,908],[665,870],[703,841],[803,827]],
    [19,[541,1171],[577,1150],[642,1156],[683,1172],[698,1130]],
    [16,[1376,968],[1414,952],[1437,916]],
    [17,[1719,1063],[1679,1031],[1702,976]],
    [18,[1143,1196],[1098,1212],[1037,1256]],
    [18,[861,1451],[887,1423],[900,1388]],
    [16,[2781,1079],[2805,1074],[2826,1053]],
    [18,[2735,789],[2759,780],[2785,766]],
    [17,[2098,1360],[2064,1380],[2028,1432],[1940,1476],[1793,1531]],
    [16,[1702,1439],[1658,1463],[1639,1518]],
    [15,[1870,1568],[1856,1582],[1836,1602]],
  ].map(road);

  const fields=[
    {at:[596,1475],w:6.1,d:4.2,ripe:true},{at:[1055,1520],w:5.1,d:3.6,ripe:false},
    {at:[1749,1566],w:4.3,d:3.4,ripe:false},{at:[2218,1524],w:6.3,d:4.4,ripe:true},
    {at:[2304,1569],w:4.2,d:3.5,ripe:true},{at:[2860,1479],w:5,d:3.7,ripe:false},
    {at:[1519,955],w:1.8,d:1.25,garden:true},{at:[1706,1185],w:1.8,d:1.3,garden:true},
    {at:[985,1367],w:2.1,d:1.3,garden:true},{at:[1213,1331],w:1.8,d:1.15,garden:true},
    {at:[2905,1057],w:1.9,d:1.25,garden:true},{at:[2969,1242],w:1.65,d:1.2,garden:true},
    {at:[1571,1531],w:2.8,d:1.7,garden:true},{at:[2196,1416],w:2.5,d:1.6,garden:true},
  ].map(({at,w,d,ripe,garden})=>({...point(at),w,d,ripe,garden})).map(field=>({...field,x:field.x-field.w/2,y:field.y-field.d/2}));
  const marketGate=building('village-market-gate','market_gate',[520,1129],142,2.2,1.5,{blocks:open});
  const homeGate=decor('road-gate','village-props','wooden_gate',[1680,593],147);
  const canopy=[
    [439,757,'mango',144],[483,701,'coconut',136],[568,658,'rain_tree',168],[800,634,'bamboo',148],
    [915,726,'mango',156],[1061,654,'coconut',144],[1135,762,'banana',114],[1250,699,'rain_tree',194],
    [1424,623,'mango',160],[1520,558,'coconut',139],[1784,617,'bamboo',145],[1897,573,'coconut',141],
    [1976,569,'rain_tree',168],[2050,471,'bamboo',172],[2190,522,'coconut',152],[2319,618,'rain_tree',182],[2492,646,'coconut',146],[2610,688,'mango',145],
    [2793,583,'rain_tree',172],[3013,737,'bamboo',142],[3065,874,'rain_tree',155],
    [366,1102,'banana',114],[451,1281,'rain_tree',149],[569,1260,'mango',125],[480,1445,'bamboo',158],
    [735,1472,'coconut',155],[839,1269,'banana',121],[1091,1382,'mango',145],[1296,1425,'bamboo',117],
    [1365,1549,'mango',142],[1514,1400,'coconut',147],[1569,1295,'bamboo',144],[1646,1231,'rain_tree',154],
    [1783,1298,'banana',110],[1974,1231,'coconut',150],[2024,1393,'rain_tree',150],[2093,1278,'mango',162],
    [2305,1212,'bamboo',126],[2324,1099,'coconut',150],[2246,972,'rain_tree',155],
    [2642,937,'banana',114],[2963,996,'mango',146],[3093,1272,'coconut',148],[3054,1433,'rain_tree',172],
    [2760,1516,'bamboo',143],[2738,1397,'mango',132],[2895,1332,'banana',114],[2418,1537,'mango',146],
    [718,985,'coconut',136],[1196,865,'coconut',143],[1294,1035,'banana',114],[851,1133,'bamboo',111],
  ];
  // Ground offsets are measured from the approved sprite anchors. The canopy
  // remains at its original position, while only the trunk occupies the ground.
  const trunks={padauk_bloom:[0,0,.68,.58],mango_depleted_candidate:[0,0,.57,.52],
    banana_depleted_candidate:[0,0,.62,.54],coconut_depleted_candidate:[0,0,.39,.36],mango:[-.015,-.045,.57,.52],coconut:[-.086,-.056,.39,.36],
    bamboo:[.027,-.047,.79,.62],banana:[.015,-.048,.62,.54],rain_tree:[.026,-.017,.73,.63]};
  function tree(id,file,at,size) {
    const [u,v,w,d]=trunks[file];
    const root=point([at[0]+u*size,at[1]+v*size]);
    return item(id,'village-decor','nature',file,at,size,w,d,{
      x:root.x-w/2,y:root.y-d/2,canopyWidth:size*.71/tileX,
    });
  }
  const treeProps=canopy.map(([x,y,file,size],i)=>tree(`village-canopy-${i}`,file,[x,y],size));
  const resourceTrees=[
    ['tamarind',[766,877],'mango'],['shade',[1487,748],'banana'],['roadside-tree',[1288,1154],'padauk'],
    ['lane-palm',[2065,864],'palm'],['southeast-bamboo',[2732,1320],'bamboo'],
    ['near-palm',[542,1425],'palm'],['road-banana',[1624,995],'banana'],
    ['road-flowers',[1400,1235],'hibiscus'],['north-flowers',[1760,698],'hibiscus'],
  ].map(([id,at,species])=>({...point(at),id,type:'tropical',w:.7,d:.66,species,scale:1}));
  const villageProps=[
    ['market-bench','wooden_bench',[609,955],72],['school-bench','wooden_bench',[834,766],74],
    ['monastery-bench','wooden_bench',[2677,773],73],['courtyard-fence','bamboo_fence',[920,770],121],
    ['village-fence','bamboo_fence',[1545,1154],110],['field-fence','bamboo_fence',[2055,1459],93],
    ['orchard-fence','bamboo_fence',[799,1364],103],['lane-bench','wooden_bench',[1555,1104],72],
    ['home-well','water_well',[1595,685],55],['garden-line','clothesline',[1114,1291],95],
    ['pond-bench','wooden_bench',[900,1195],73],['tea-seating','tea_seating',[669,1094],69],
    ['river-bench','wooden_bench',[1797,1525],65],['east-bench','wooden_bench',[2871,1165],67],
  ].map(([id,file,at,size])=>decor(id,'village-props',file,at,size,true));
  const shore=[
    [758,1019,'reeds',57],[784,1073,'reeds',55],[1196,1110,'reeds',63],[1095,1148,'mossy_rock',46],
    [835,952,'water_lily',55],[911,1005,'lotus',71],[1071,1034,'water_lily',58],[1162,953,'lotus',66],
    [953,1091,'water_lily',53],[1249,1017,'reeds',61],[689,1533,'reeds',65],[516,1526,'mossy_rock',55],
    [1134,1577,'reeds',70],[1303,1592,'mossy_rock',57],[1413,1606,'reeds',66],[1697,1622,'reeds',74],
    [2134,1619,'mossy_rock',54],[2350,1644,'reeds',65],[2479,1628,'mossy_rock',59],
    [2680,1657,'reeds',69],[2817,1660,'mossy_rock',60],[3004,1644,'reeds',73],
    [2312,850,'mossy_rock',47],[2332,935,'reeds',54],[2454,1026,'reeds',56],[2483,1200,'mossy_rock',48],
    [2590,1160,'reeds',50],[2497,1489,'reeds',57],[2142,647,'reeds',51],[2594,1274,'mossy_rock',49],
    [2065,488,'reeds',76],[2078,464,'mossy_rock',84],[2124,524,'reeds',71],[2189,609,'mossy_rock',51],
    [2482,1538,'mossy_rock',51],[2573,1573,'reeds',62],[2639,1595,'mossy_rock',52],
    [1337,1597,'reeds',45],[1471,1608,'mossy_rock',50],[1573,1610,'reeds',55],
  ].map(([x,y,file,size],i)=>decor(`village-bank-${i}`,'nature',file,[x,y],size));
  const placeGroups={
    market:[
      ['vegetable_stall',550,1001,50],['clay_pots',584,1105,32],['wooden_bench',557,1064,52],
      ['lantern',558,1126,27],['clay_pots',494,988,27],['drying_rack',492,898,34],
      ['firewood_storage',548,928,36],['wooden_bench',688,885,56],['clay_pots',706,833,27],
      ['vegetable_stall',433,954,41],['lantern',452,1127,24],['clay_pots',761,1130,28],
    ],
    school:[['wooden_bench',516,742,55],['clay_pots',717,767,29],['bamboo_fence',784,714,61]],
    home:[['bamboo_fence',1611,604,74],['bamboo_fence',1742,594,66],['wooden_bench',1637,658,55],
      ['clay_pots',1729,614,30],['lantern',1715,643,24]],
    central:[['clay_pots',1457,917,29],['bamboo_fence',1535,966,55],['firewood_storage',1744,991,40],
      ['wooden_bench',1776,1042,58],['clothesline',1809,1164,58],['clay_pots',1478,1037,31],
      ['bamboo_fence',1691,1204,64],['wooden_bench',1900,884,52],['clay_pots',1859,819,27]],
    southwest:[['clay_pots',736,1311,30],['bamboo_fence',967,1386,61],['firewood_storage',1182,1329,38],
      ['clothesline',1342,1354,59],['wooden_bench',1340,1470,52],['clay_pots',1010,1284,27],
      ['bamboo_fence',1192,1453,59],['clay_pots',604,1362,26],['wooden_bench',1342,1531,49]],
    east:[['clay_pots',2752,935,29],['bamboo_fence',2928,1064,67],['firewood_storage',3024,1221,39],
      ['clothesline',2718,1238,60],['wooden_bench',2978,1128,54],['clay_pots',2715,1204,28],
      ['bamboo_fence',2954,1259,64],['water_well',2995,1295,43]],
    monastery:[['clay_pots',2772,750,27],['wooden_bench',2877,778,56],['clay_pots',2949,770,27]],
    fields:[['bamboo_fence',1570,1514,66],['drying_rack',1639,1538,52],['clay_pots',1686,1520,27],
      ['firewood_storage',2219,1371,38],['bullock_cart',2106,1469,74],['bamboo_fence',2236,1450,69],
      ['drying_rack',2322,1498,48]],
    dock:[['clay_pots',1847,1570,27],['wooden_bench',1772,1573,55],['lantern',1851,1585,27],
      ['firewood_storage',2063,1551,40]],
  };
  const propFootprints={bamboo_fence:[1.35,.36],wooden_bench:[.94,.54],bullock_cart:[1.3,.74],
    water_well:[.72,.64],firewood_storage:[.65,.56],drying_rack:[.65,.38],vegetable_stall:[.8,.55],
    clothesline:[.85,.27],lantern:[.32,.32]};
  const dressed=Object.entries(placeGroups).flatMap(([group,list])=>list.map(([file,x,y,size],i)=>{
    const footprint=propFootprints[file];
    return footprint?item(`detail-${group}-${i}`,'village-decor','village-props',file,[x,y],size,...footprint):
      decor(`detail-${group}-${i}`,'village-props',file,[x,y],size);
  }));

  const edges=[
    [472,729],[764,701],[847,737],[925,698],[1323,708],[1383,647],[1575,613],[1655,581],[1759,648],
    [1362,867],[1500,936],[1552,980],[1640,934],[1792,992],[1881,1137],[1602,1182],[1441,1280],
    [684,1289],[787,1392],[905,1401],[1000,1421],[1132,1348],[1265,1301],[1304,1471],[1468,1505],
    [2610,751],[2720,719],[2867,755],[2979,774],[2775,965],[2906,1019],[3029,1162],[2759,1259],
    [2119,1185],[2306,1306],[2268,1418],[2475,1463],[2710,1375],[3026,1482],[1476,1545],[2097,1538],
  ];
  const edgePlanting=edges.flatMap(([x,y],i)=>{
    const plants=['pink_flower_bush','fern','green_bush','yellow_flower_bush','tall_grass'];
    const side=i%2?-1:1;
    return [
      decor(`detail-plant-${i}`,'nature',plants[i%plants.length],[x,y],33+(i*11)%24),
      decor(`detail-verge-${i}`,'nature',i%4?'wild_grass':'pebbles',[x+side*(18+i%5*5),y+5+i%7],21+(i*7)%14),
    ];
  });
  const grove=[
    ['rain_tree',1098,592,128],['coconut',1276,611,122],['banana',1381,721,88],['rain_tree',1945,784,136],
    ['coconut',2071,982,135],['banana',1830,1203,93],['rain_tree',2367,1232,130],['coconut',2881,902,128],
    ['banana',2995,1349,85],['rain_tree',2710,1513,122],['banana',1525,1377,81],
    ['fallen_log',1137,725,62],['fallen_log',2389,1182,62],['fallen_log',2843,1489,58],
  ].map(([file,x,y,size],i)=>{
    const id=`detail-grove-${i}`;
    return trunks[file]?tree(id,file,[x,y],size):decor(id,'nature',file,[x,y],size,true);
  });
  const bankClusters=[
    [747,987],[801,923],[887,881],[1052,881],[1186,898],[1270,950],[1247,1076],[1121,1136],[833,1112],
    [2170,618],[2213,679],[2280,798],[2392,886],[2371,1007],[2469,1089],[2512,1180],
    [2533,1325],[2584,1471],[2544,1535],[2651,1636],[2731,1638],[2891,1650],[3063,1629],
    [601,1528],[758,1549],[905,1559],[1178,1582],[1544,1613],[1738,1628],[2165,1622],[2320,1631],
  ].flatMap(([x,y],i)=>[
    decor(`detail-bank-${i}`,'nature',i%3?'reeds':'mossy_rock',[x,y],32+(i*13)%28),
    decor(`detail-bank-edge-${i}`,'nature',i%3?'pebbles':'tall_grass',[x+(i%2?19:-19),y+3+i%5],23+(i*5)%16),
  ]);
  const earthPatches=[
    [598,768,104,29],[551,950,100,36],[609,1059,92,28],[572,1135,70,26],[1677,618,76,29],
    [1446,940,65,22],[1513,1085,57,25],[1739,1005,73,22],[1792,1152,65,22],
    [920,1414,77,27],[1265,1375,75,23],[1463,1463,74,24],[2784,1083,89,27],[2916,1233,86,27],
    [2792,778,109,30],[1637,1521,90,27],[2129,1438,93,28],[1854,1584,59,25],[2076,1558,68,22],
  ];
  const furniture=[...homes,...outerHomes,...stops,...landmarks,...fieldHouses,marketGate,homeGate,
    ...crossings.map(entry=>entry.object),decor('river-boat','bridges-docks','myanmar_boat',[1810,1695],117),
    ...resourceTrees,...treeProps,...villageProps,...shore,...dressed,...edgePlanting,...grove,...bankClusters];
  const door=entry=>entry.id==='west-school'?{...point([613,762]),reach:.52}:
    entry.id==='west-monastery'?{...point([2785,766]),reach:.52}:
    {x:entry.x+entry.w*.46,y:entry.y+entry.d+.64,reach:.50};

  const places={
    farmGate:[[1695,629],[1730,647],[1658,645]],
    school:[[598,782],[566,790],[618,804]],
    market:[[545,1135],[565,1147],[575,1120]],
    village1:[[1580,1032],[1610,1022],[1552,1049]],
    village2:[[1243,1374],[1263,1388],[1220,1394]],
    village3:[[2795,1102],[2830,1104],[2820,1130]],
    monastery:[[2785,796],[2818,804],[2755,798]],
    dock:[[1892,1573],[1914,1552],[1873,1550]],
  };
  const arrivals=Object.fromEntries(Object.entries(places).map(([id,points])=>[id,{
    facing:'sw',points:points.map(pair=>{const {x,y}=point(pair);return [x,y];}),
  }]));
  const portalPlaces=[
    ['school','School Courtyard','house',[555,812]],['market','ရွာဈေး · Market Entrance','basket',[506,1128]],
    ['village1','Village 1','house',[1517,1079]],['village2','Village 2','house',[1260,1475]],
    ['village3','Village 3','house',[2850,1118]],['monastery','Monastery Courtyard','house',[2737,842]],
    ['dock','River Dock','rod',[1835,1543]],
  ];
  const portals=portalPlaces.map(([key,label,symbol,entrance])=>({
    ...point(entrance),id:`village-portal-${key}`,arrival:key,label,symbol,kind:'portal',to:'road',bubble:31,
  }));
  const homePortal={...point([1681,612]),id:'farm-gate',label:'My Home',kind:'portal',to:'garden',
    arrival:'roadGate',symbol:'seed',bubble:39,touch:[{...item('gate-touch','village-decor','village-props','wooden_gate',[1680,593],147,2.55,1.45),z:84}]};
  const notes=[
    {id:'town-entrance',x:42.75,y:7.94,label:'Beyond the village',symbol:'gate',text:'The city road is still closed.'},
    {...point([3100,1180]),id:'east-city-limit',label:'City road closed',symbol:'gate',text:'Village Road ends here for now.'},
    {...point([995,1176]),id:'east-pond-bank',label:'Village Pond',symbol:'rod',text:'Take a walk around the pond or cast a line from the river dock.'},
    {...point(dock.far),id:'river-fishing',label:'Cast a line',symbol:'rod',kind:'pond',pondAction:'fish'},
  ].map(note=>({kind:'road-note',bubble:28,...note}));
  const gatheringSpots={
    schoolForecourt:[566,778],schoolGarden:[668,776],marketCourtyard:[560,957],marketGate:[571,1150],
    centralLane:[1519,1101],southwestLane:[1260,1475],eastLane:[2823,1124],
    monasteryForecourt:[2804,797],fieldWorkyard:[2148,1438],dockApproach:[1847,1598],
  };
  const fishingWater=point([2036,1590]);

  function contains(polygon,x,y) {
    let inside=false;
    for(let i=0,j=polygon.length-1;i<polygon.length;j=i++) {
      const [ax,ay]=polygon[i],[bx,by]=polygon[j];
      if((ay>y)!==(by>y)&&x<(bx-ax)*(y-ay)/(by-ay)+ax) inside=!inside;
    }
    return inside;
  }
  function blocksGroundTap(art) {
    if(this.containsArea&&!this.containsArea(point([art.x,art.y]))) return true;
    return this.waters.some(body=>contains(body,art.x,art.y))&&
      !(this.region?this.bridges:[...this.bridges,this.dock,this.stairs]).some(deck=>onDeck(deck,art.x,art.y));
  }

  function onDeck({near,far,halfWidth,endBuffer=12},x,y) {
    const dx=far[0]-near[0],dy=far[1]-near[1],length=Math.hypot(dx,dy);
    const along=((x-near[0])*dx+(y-near[1])*dy)/length;
    return along>=-14&&along<=length+endBuffer&&Math.abs((x-near[0])*dy-(y-near[1])*dx)/length<halfWidth;
  }

  // Navigation includes room for the collision radius. The visible planks
  // are narrower, so map lateral offsets into their width through the span.
  const bridgeWidthAt=t=>1-.55*Math.max(0,Math.min(1,t*10,(1-t)*10));

  function bridgeFoot(deck,point) {
    const {near,far,elevation,object}=deck;
    if(!elevation) return point;
    const dx=far[0]-near[0],dy=far[1]-near[1],length2=dx*dx+dy*dy;
    const x=point.x-near[0],y=point.y-near[1];
    const t=Math.abs(dx)>1?x/dx:(x*dx+y*dy)/length2;
    if(t<=0||t>=1) return point;
    const index=elevation.findIndex(([at])=>at>=t);
    const [start,low]=elevation[index-1],[end,high]=elevation[index];
    const lift=low+(high-low)*(t-start)/(end-start);
    // A character can step off the side near either bank. Blend the last part
    // of the corridor to ground level without moving its collision coordinates.
    const offset=Math.abs(x*dy-y*dx)/Math.sqrt(length2);
    const edge=Math.max(0,Math.min(1,(1-offset/deck.halfWidth)*4));
    const lateral=Math.abs(dx)>1?(y-dy*t)*(1-bridgeWidthAt(t)):0;
    return {x:point.x,y:point.y-(Math.max(0,lift)*object.size+lateral)*edge};
  }

  function bridgeGround(point) {
    for(const deck of this.bridges) {
      const {near,far}=deck,dx=far[0]-near[0];
      if(Math.abs(dx)<1) continue;
      const t=(point.x-near[0])/dx;
      if(t<0||t>1) continue;
      const center={x:point.x,y:near[1]+(far[1]-near[1])*t};
      const surface=bridgeFoot(deck,center);
      if(Math.abs(point.y-surface.y)<=deck.halfWidth*.55) {
        const ground={x:point.x,y:center.y+(point.y-surface.y)/bridgeWidthAt(t)};
        if(onDeck(deck,ground.x,ground.y)) return ground;
      }
    }
    return point;
  }

  // Rasterize the irregular boundary into row runs. Existing navigation inflates
  // these rectangles by the player radius, including for continuous path segments.
  function collision() {
    const step=.5,rectangles=[];
    const {width,depth,minX,minY=0,land,landAreas=[],waters,bridges,dock,stairs}=this;
    const ground=[land,...landAreas].map(polygon=>polygon.map(point));
    const polygons=[...ground,...waters.map(polygon=>polygon.map(point))];
    const crossings=this.region?bridges:[...bridges,dock,stairs];
    for(let y=minY;y<minY+depth;y+=step) {
      const v=y+step/2;
      const rows=polygons.map(polygon=>{
        const intersections=[];
        for(let i=0,j=polygon.length-1;i<polygon.length;j=i++) {
          const a=polygon[i],b=polygon[j];
          if((a.y>v)!==(b.y>v)) intersections.push(a.x+(v-a.y)*(b.x-a.x)/(b.y-a.y));
        }
        return intersections.sort((a,b)=>a-b);
      });
      const landRows=rows.slice(0,ground.length),waterRows=rows.slice(ground.length);
      const inside=(row,u)=>row.some((edge,i)=>i%2===0&&u>=edge&&u<row[i+1]);
      let start=null;
      for(let x=minX;x<=minX+width;x+=step) {
        const u=x+step/2;
        const inArea=!(this.domain||this.holes?.length)||this.containsArea({x:u,y:v})&&
          (u===minX+step/2||this.containsArea({x:u-.245,y:v}))&&this.containsArea({x:u+.245,y:v})&&
          this.containsArea({x:u,y:v-.245})&&this.containsArea({x:u,y:v+.245});
        const passable=x<minX+width&&inArea&&(
          landRows.some(row=>inside(row,u))&&!waterRows.some(row=>inside(row,u))||
          crossings.some(deck=>onDeck(deck,view.x+(u-v)*tileX,view.y+(u+v)*tileY)));

        if(!passable&&start===null) start=x;
        if((passable||x===minX+width)&&start!==null) {
          if(x>start) rectangles.push({id:`village-boundary-${rectangles.length}`,x:start,y,w:x-start,d:step});
          start=null;
        }
      }
    }
    return rectangles;
  }
  return {width,depth,minX,minY:0,view,point,land,pond,river,stream,waters,paths,fields,bridges,dock,stairs,
    controls:{land:landNodes,pond:pondNodes,river:riverNodes,stream:streamNodes},curve,trunks,
    furniture,earthPatches,homes,stops,landmarks,door,arrivals,homeGate,homePortal,portals,notes,gatheringSpots,fishingWater,
    contains,blocksGroundTap,onDeck,bridgeFoot,bridgeGround,collision};
})();
