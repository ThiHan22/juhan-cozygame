'use strict';

// A document stores changes against the approved Village Road. It contains no save-slot state.
const VillageDocument = (() => {
  const base=VillageLayout;
  const version=1,baseId='village-road-5.6.9a';
  const empty=()=>({version,base:baseId,edges:{north:0,south:0,east:0,west:0},objects:{},added:[],
    residents:{},animals:{},roads:{},banks:{},ground:[],blocked:[],visuals:undefined,background:undefined,forest:undefined,showBounds:undefined,water:undefined,movement:undefined,worldScale:undefined,expandedGround:undefined,waterBodies:undefined,connected:undefined,region:undefined,cast:undefined,borderObstacles:undefined});
  const sourceAssets=SweetHomePackData.assets;
  const objects=new Map(base.furniture.map(item=>[item.id,item]));
  const bridgeArt=new Map(base.bridges.map(deck=>[deck.object.asset,deck]));
  const bridges=new Set([...base.bridges,base.dock,base.stairs].map(item=>item.id));
  const stops=new Set([...base.stops,...base.landmarks].map(item=>item.id));
  const protectedIds=new Set([...bridges,...stops,base.homeGate.id,...base.furniture.filter(item=>item.type==='tropical').map(item=>item.id)]);
  const tiles=House.view;
  const project=({x,y})=>[base.view.x+(x-y)*tiles.tileX,base.view.y+(x+y)*tiles.tileY];
  const idPattern=/^[a-z0-9][a-z0-9_-]{0,79}$/;
  const map=value=>value&&typeof value==='object'&&!Array.isArray(value);
  const finite=(value,min=-24000,max=24000)=>typeof value==='number'&&Number.isFinite(value)&&value>=min&&value<=max;
  const tuple=(value,length,valid=finite)=>Array.isArray(value)&&value.length===length&&value.every(entry=>valid(entry));
  const position=value=>tuple(value,2);
  const points=(value,min=2,max=100)=>Array.isArray(value)&&value.length>=min&&value.length<=max&&value.every(position);
  const hex=value=>typeof value==='string'&&/^#[0-9a-f]{6}$/i.test(value);
  const box=value=>Array.isArray(value)&&value.length===4&&finite(value[0])&&finite(value[1])&&value.slice(2).every(number=>finite(number,.05,120));
  const registry=id=>typeof id==='string'&&Object.hasOwn(sourceAssets,id)&&sourceAssets[id].kind==='sprite'&&
    (/^village-final\/(?!lighting\/)/.test(id)||/^farming\/crops\/[a-z_]+_(ripe|young)\.png$/.test(id)||
      id==='farming/crops/tomato_harvested.png'||id==='farming/crops/cabbage_harvested.png');
  const placeable=id=>registry(id)&&!/^village-final\/(npc|animals)\//.test(id);
  const properties=(entry,allowed)=>map(entry)&&Object.keys(entry).every(key=>allowed.includes(key));
  const optional=(value,validate)=>value===undefined||validate(value);

  const familyGroups=[
    'banana banana_cluster banana_depleted_candidate','coconut coconut_small coconut_depleted_candidate','mango mango_young mango_depleted_candidate','bamboo bamboo_large',
    'padauk_bloom','hibiscus_bloom',
    'banyan banyan_large','green_bush pink_flower_bush red_flower_bush yellow_flower_bush',
    'wild_grass tall_grass fern','pebbles mossy_rock boulder','house_grey house_grey_lean_to house_red_banana house_red_garden house_teal_flowers house_teal_garden house_stilt',
  ].map(group=>group.split(' '));
  const speciesFamily={banana:'banana',palm:'coconut',mango:'mango',bamboo:'bamboo',padauk:'padauk_bloom',hibiscus:'hibiscus_bloom'};
  const appearance=item=>item.replacement??item.asset??(item.species?'legacy/'+item.species:null);
  function compatible(item,id) {
    if(!item||!placeable(id)||bridges.has(item.id)||stops.has(item.id)||item.id===base.homeGate.id) return false;
    const group=item.type==='tropical'?'nature':item.asset?.split('/')[1];
    if(id.split('/')[1]!==group) return false;
    const source=item.type==='tropical'?speciesFamily[item.species]:item.asset?.split('/').at(-1);
    const target=id.split('/').at(-1);
    return familyGroups.some(group=>group.includes(source)&&group.includes(target));
  }
  function replace(doc,items,id) {
    if(!items.length||!items.every(item=>compatible(item,id))) throw Error('Choose compatible artwork for the entire selection.');
    const next=JSON.parse(JSON.stringify(doc));
    for(const item of items) {
      const placed=next.added.find(entry=>entry.id===item.id);
      if(!placed&&independent(doc.region?.id)) throw Error('Resize a placement owned by this map.');
      const patch=placed?.patch??(next.objects[item.id]??={});
      if(patch.locked) throw Error('The selection includes a locked object.');
      patch.replacement=id;
      delete patch.anchor;
      if(patch.light) {
        // Apertures are source pixels. Keep intensity and schedule with the new template.
        for(const key of ['windows','door','landing']) delete patch.light[key];
      }
    }
    return next;
  }

  const canFlip=(item,asset=item?.asset)=>!!item&&!bridges.has(item.id)&&!bridgeArt.has(asset)&&
    item.id!==base.homeGate.id&&AreaLayout.mirrorable(item,asset);
  const scaleRange={min:.25,max:8};
  const scalable=item=>!!(item&&(item.asset||item.type==='tropical')&&
    item.id!==base.homeGate.id&&!bridges.has(item.id)&&!bridgeArt.has(item.asset)&&!['resident','animal'].includes(item.art));
  const scaleGroups={juju:'Juju',thithi:'Thihan',adults:'Adult NPCs',children:'Child NPCs',animals:'Animals',
    homes:'Residential buildings',shops:'Shops',landmarks:'School and monastery',vegetation:'Vegetation',props:'Props'};
  const children=new Set(['la_pyae','u_pyaw','yadana']);
  const factor=(scale,category,override)=>override??scale?.[category]??1;
  const validScale=scale=>finite(scale,scaleRange.min,scaleRange.max);
  function objectGroup(item) {
    if(!scalable(item)) return null;
    if(['west-school','west-monastery'].includes(item.id)||/^(school|monastery)/.test(item.art??'')) return 'landmarks';
    if(stops.has(item.id)||item.type==='village-building'&&item.id.startsWith('studio-')&&!/^(house_|field_house)/.test(item.art??'')) return 'shops';
    if(item.type==='village-house'||item.type==='village-building') return 'homes';
    return item.type==='tropical'||item.asset?.includes('/nature/')?'vegetation':'props';
  }
  const residentGroup=id=>children.has(id)?'children':'adults';
  const maxEdge={north:base.depth*2,south:base.depth*2,east:base.width*2,west:base.width*2};
  const dimensions=edges=>({width:base.width+edges.west+edges.east,depth:base.depth+edges.north+edges.south});
  function validEdges(edges) {
    if(!properties(edges,Object.keys(maxEdge))||!Object.keys(maxEdge).every(key=>
      Number.isInteger(edges[key])&&finite(edges[key],-28,maxEdge[key]))) return false;
    const {width,depth}=dimensions(edges);
    return width>=16&&depth>=16&&width<=base.width*3&&depth<=base.depth*3;
  }
  const shrinks=(next,previous=empty().edges)=>Object.keys(maxEdge).some(key=>next[key]<previous[key]);
  const waterTypes=['pond','stream','river'];
  function validWater(body) {
    return properties(body,['kind','nodes','width','reverse','deleted'])&&waterTypes.includes(body.kind)&&
      optional(body.deleted,on=>typeof on==='boolean')&&optional(body.reverse,on=>typeof on==='boolean')&&
      optional(body.width,width=>body.kind!=='pond'&&finite(width,12,600))&&
      points(body.nodes,body.width?2:3)&&body.nodes.every((point,i)=>!i||Math.hypot(
        point[0]-body.nodes[i-1][0],point[1]-body.nodes[i-1][1])>=2);
  }
  function waterPolygon(body) {
    if(!body.width) return base.curve(body.nodes);
    const center=body.sampled?body.nodes:base.curve(body.nodes,false);
    const rim=sign=>center.map(([x,y],i)=>{
      const a=center[Math.max(i-1,0)],b=center[Math.min(i+1,center.length-1)];
      const length=Math.hypot(b[0]-a[0],b[1]-a[1])||1;
      return [x-(b[1]-a[1])*sign*body.width/(2*length),y+(b[0]-a[0])*sign*body.width/(2*length)];
    });
    return [...rim(1),...rim(-1).reverse()];
  }
  const maxScale=()=>scaleRange.max;
  function setScales(doc,updates) {
    const next=JSON.parse(JSON.stringify(doc));
    for(const [item,scale] of updates) {
      if(!scalable(item)||!finite(scale,scaleRange.min,maxScale(item))) {
        throw Error('Select compatible objects and use a scale from 0.25× to '+maxScale(item)+'×.');
      }
      const placed=next.added.find(entry=>entry.id===item.id);
      if(!placed&&independent(doc.region?.id)) throw Error('Resize a placement owned by this map.');
      const patch=placed?.patch??(next.objects[item.id]??={});
      if(patch.locked||patch.deleted) throw Error('Locked or removed objects cannot be resized.');
      if(scale===1&&factor(doc.worldScale,objectGroup(item))===1) delete patch.scale;
      else patch.scale=scale;
    }
    return next;
  }

  function light(value) {
    return properties(value,['windows','door','landing','radius','intensity','color','start','end'])&&
      optional(value.windows,windows=>Array.isArray(windows)&&windows.length<=16&&windows.every(pane))&&
      optional(value.door,item=>item===null||pane(item))&&optional(value.landing,position)&&
      optional(value.radius,radius=>finite(radius,5,250))&&optional(value.intensity,intensity=>finite(intensity,0,1))&&
      optional(value.color,hex)&&optional(value.start,minute=>finite(minute,0,1439))&&optional(value.end,minute=>finite(minute,0,1439));
  }
  function pane(value) {
    return tuple(value,5)&&finite(value[2],1,3000)&&finite(value[3],1,3000);
  }
  function anchorsFit(patch,assetId) {
    const art=sourceAssets[assetId];
    if(!art) return !patch.anchor&&!patch.light;
    const [width,height]=art.size;
    const local=([x,y])=>x>=0&&x<=width&&y>=0&&y<=height;
    const opening=([x,y,w,h,d])=>local([x,y+Math.min(0,d)])&&local([x+w,y+h+Math.max(0,d)]);
    return optional(patch.anchor,local)&&optional(patch.light?.landing,local)&&
      (!patch.light?.windows||patch.light.windows.every(opening))&&(!patch.light?.door||opening(patch.light.door));
  }
  function objectPatch(patch) {
    return properties(patch,['at','scale','anchor','footprint','entrance','interaction','standing','depth','solid','locked','deleted','light','deck','replacement','flipX'])&&optional(patch.flipX,value=>typeof value==='boolean')&&optional(patch.replacement,placeable)&&
      optional(patch.at,position)&&optional(patch.scale,scale=>finite(scale,.15,scaleRange.max))&&optional(patch.anchor,position)&&
      optional(patch.footprint,box)&&['entrance','interaction','standing'].every(key=>optional(patch[key],position))&&
      optional(patch.depth,depth=>finite(depth,-10,10))&&['solid','locked','deleted'].every(key=>optional(patch[key],value=>typeof value==='boolean'))&&
      optional(patch.light,light)&&optional(patch.deck,deck=>properties(deck,['near','far','halfWidth'])&&
        position(deck.near)&&position(deck.far)&&Math.hypot(deck.near[0]-deck.far[0],deck.near[1]-deck.far[1])>=12&&finite(deck.halfWidth,6,140));
  }
  function placement(value,buildingIds,resident,roaming) {
    return properties(value,['at','home','interaction','spawn','waypoints','area','building','locked','scale',...(resident?['motion']:[]),...(roaming?['roam']:[])])&&
      optional(value.scale,validScale)&&optional(value.roam,VillageLife.validRoam)&&
      optional(value.motion,ResidentMotion.valid)&&
      ['at','home','interaction','spawn'].every(key=>optional(value[key],position))&&
      optional(value.waypoints,nodes=>points(nodes,0,32))&&optional(value.area,box)&&
      optional(value.building,id=>id===null||buildingIds.has(id))&&optional(value.locked,locked=>typeof locked==='boolean');
  }
  const connected=()=>({areas:{},pairs:[],assignments:{}});
  const regionBox=value=>tuple(value,4)&&value.every(Number.isInteger)&&value.slice(2).every(n=>n>=8&&n<=120)&&
    value.slice(0,2).every(n=>Math.abs(n)<=320);
  const villageBox=edges=>[base.minX-edges.west,base.minY-edges.north,
    base.width+edges.west+edges.east,base.depth+edges.north+edges.south];
  const containsTile=([x,y,w,h],p,margin=0)=>p.x>=x+margin&&p.x<=x+w-margin&&p.y>=y+margin&&p.y<=y+h-margin;
  const rectangle=([x,y,w,h])=>[[x,y],[x+w,y],[x+w,y+h],[x,y+h]];
  const areaPolygon=area=>area.polygon??rectangle(area.bounds);
  function polygonBounds(vertices) {
    const xs=vertices.map(p=>p[0]),ys=vertices.map(p=>p[1]);
    const x=Math.floor(Math.min(...xs)),y=Math.floor(Math.min(...ys));
    return [x,y,Math.ceil(Math.max(...xs))-x,Math.ceil(Math.max(...ys))-y];
  }
  const cross=(a,b,p)=>(b[0]-a[0])*(p[1]-a[1])-(b[1]-a[1])*(p[0]-a[0]);
  const near=(a,b)=>Math.abs(a-b)<1e-7;
  const onSegment=(a,b,p)=>near(cross(a,b,p),0)&&[0,1].every(i=>p[i]>=Math.min(a[i],b[i])-1e-7&&p[i]<=Math.max(a[i],b[i])+1e-7);
  function edgesMeet(a,b,c,d,touch=true) {
    const [ac,ad,ca,cb]=[cross(a,b,c),cross(a,b,d),cross(c,d,a),cross(c,d,b)];
    return ac*ad<0&&ca*cb<0&&!near(ac*ad,0)&&!near(ca*cb,0)||
      touch&&(onSegment(a,b,c)||onSegment(a,b,d)||onSegment(c,d,a)||onSegment(c,d,b));
  }
  const eachEdge=(polygon,fn)=>polygon.some((p,i)=>fn(p,polygon[(i+1)%polygon.length],i));
  function insidePolygon(polygon,{x,y},edge=false) {
    const point=[x,y];
    if(eachEdge(polygon,(a,b)=>onSegment(a,b,point))) return edge;
    let inside=false;
    eachEdge(polygon,([a,b],[c,d])=>{
      if((b>y)!==(d>y)&&x<(c-a)*(y-b)/(d-b)+a) inside=!inside;
      return false;
    });
    return inside;
  }
  const inPoly=(poly,[x,y],edge=false)=>insidePolygon(poly,{x,y},edge);
  const crosses=(a,b,touch=true)=>eachEdge(a,(p,q)=>eachEdge(b,(u,v)=>edgesMeet(p,q,u,v,touch)));
  const insideStrict=(inner,outer)=>inner.every(point=>inPoly(outer,point))&&!crosses(inner,outer);
  const signedArea=vertices=>vertices.reduce((sum,[x,y],i)=>{
    const [u,v]=vertices[(i+1)%vertices.length];
    return sum+x*v-y*u;
  },0);
  function edgeSamples(a,b,polygon) {
    const [dx,dy]=[b[0]-a[0],b[1]-a[1]],length=dx*dx+dy*dy;
    if(!length) return [];
    const stops=[0,1];
    eachEdge(polygon,(c,d)=>{
      const [ux,uy]=[d[0]-c[0],d[1]-c[1]],det=dx*uy-dy*ux;
      if(det) {
        const t=((c[0]-a[0])*uy-(c[1]-a[1])*ux)/det;
        const u=((c[0]-a[0])*dy-(c[1]-a[1])*dx)/det;
        if(t>0&&t<1&&u>=0&&u<=1) stops.push(t);
      } else for(const p of [c,d]) if(onSegment(a,b,p)) {
        stops.push(Math.max(0,Math.min(1,((p[0]-a[0])*dx+(p[1]-a[1])*dy)/length)));
      }
      return false;
    });
    stops.sort((a,b)=>a-b);
    return stops.slice(1).flatMap((end,i)=>{
      if(near(end,stops[i])) return [];
      const t=(end+stops[i])/2;
      return [[a[0]+dx*t,a[1]+dy*t]];
    });
  }
  function overlappingEdge(a,b,orientation,other,otherOrientation) {
    return edgeSamples(a,b,other).some(point=>inPoly(other,point)||
      eachEdge(other,(c,d)=>onSegment(c,d,point)&&near(cross(a,b,c),0)&&near(cross(a,b,d),0)&&
        ((b[0]-a[0])*(d[0]-c[0])+(b[1]-a[1])*(d[1]-c[1]))*orientation*otherOrientation>0));
  }
  function overlap(a,b) {
    const [x,y,w,h]=polygonBounds(a),[u,v,m,n]=polygonBounds(b);
    if(x+w<=u||u+m<=x||y+h<=v||v+n<=y) return false;
    const orientation=Math.sign(signedArea(a)),other=Math.sign(signedArea(b));
    return eachEdge(a,(p,q)=>overlappingEdge(p,q,orientation,b,other))||
      eachEdge(b,(p,q)=>overlappingEdge(p,q,other,a,orientation));
  }
  function selfIssue(vertices,a,b,i,closed) {
    return Math.hypot(b[0]-a[0],b[1]-a[1])<.1||eachEdge(vertices,(c,d,j)=>{
      if(j===i||!closed&&j===vertices.length-1) return false;
      if(Math.abs(i-j)===1||closed&&Math.abs(i-j)===vertices.length-1) {
        const common=a===d?a:b,first=common===a?b:a,second=common===c?d:c;
        return onSegment(common,first,second)||onSegment(common,second,first);
      }
      return edgesMeet(a,b,c,d);
    });
  }
  function validPolygon(vertices) {
    return points(vertices,3,64)&&vertices.every(point=>point.every(value=>finite(value,-500,500)))&&
      regionBox(polygonBounds(vertices))&&Math.abs(signedArea(vertices))>=16&&
      !eachEdge(vertices,(a,b,i)=>selfIssue(vertices,a,b,i,true));
  }
  function boundaryIssues(doc,{id,parent,vertices,closed=true}={}) {
    const world=doc.connected,roadShape=rectangle(villageBox(doc.edges));
    const source=parent==='road'?roadShape:world?.areas[parent]&&areaPolygon(world.areas[parent]);
    const others=Object.entries(world?.areas??{}).filter(([key,area])=>key!==id&&area.parent===parent)
      .map(([,area])=>areaPolygon(area));
    if(!parent) others.push(roadShape);
    const orientation=closed?Math.sign(signedArea(vertices)):0;
    const othersOriented=others.map(poly=>[poly,Math.sign(signedArea(poly))]);
    const invalidVertices=[],invalidEdges=[];
    vertices.forEach((point,i)=>{
      if(source&&!inPoly(source,point,true)||others.some(poly=>inPoly(poly,point))) invalidVertices.push(i);
      if(!closed&&i===vertices.length-1) return;
      const next=vertices[(i+1)%vertices.length];
      if(selfIssue(vertices,point,next,i,closed)||
        source&&(!inPoly(source,point,true)||!inPoly(source,next,true)||
          edgeSamples(point,next,source).some(p=>!inPoly(source,p,true)))||
        othersOriented.some(([poly,winding])=>overlappingEdge(point,next,orientation,poly,winding))) invalidEdges.push(i);
    });
    if(closed&&orientation) for(const [poly,winding] of othersOriented) {
      if(invalidEdges.length||invalidVertices.length) break;
      if(eachEdge(poly,(a,b)=>overlappingEdge(a,b,winding,vertices,orientation))) {
        for(let i=0;i<vertices.length;i++) invalidEdges.push(i);
      }
    }
    return {vertices:invalidVertices,edges:invalidEdges};
  }
  const childrenOf=(world,id)=>Object.entries(world?.areas??{}).filter(([,area])=>area?.parent===id);
  function regionAtTile(world,point) {
    const zones=Object.entries(world?.areas??{});
    let id=zones.find(([,area])=>!area.independent&&!area.parent&&insidePolygon(areaPolygon(area),point,true))?.[0]??'road';
    for(let i=0;i<zones.length;i++) {
      const next=childrenOf(world,id).find(([,area])=>insidePolygon(areaPolygon(area),point,true));
      if(!next) break;
      id=next[0];
    }
    return id;
  }
  const regionAt=(doc,at)=>regionAtTile(doc.connected,base.point(at));
  function foundation(world,id) {
    for(let i=0;i<Object.keys(world?.areas??{}).length;i++) {
      const parent=world.areas[id]?.parent;
      if(!parent) break;
      id=parent;
    }
    return id;
  }
  const ownership=(doc,id,at)=>{
    const current=doc.connected?.assignments[id]??'road',location=regionAt(doc,at);
    if(!doc.connected?.areas[location]?.parent) return current;
    for(let next=location;next;next=doc.connected.areas[next]?.parent) if(current===next) return location;
    return current;
  };
  const validAreaId=id=>typeof id==='string'&&/^area-[a-z0-9-]{1,40}$/.test(id);
  const label=value=>typeof value==='string'&&value.trim().length>0&&value.length<=72;
  const actorIds={
    residents:new Set(VillageNPCs.roster.map(actor=>actor.id)),
    animals:new Set(VillageLife.place(base.point).map(actor=>actor.id)),
  };
  const actorKind=id=>Object.keys(actorIds).find(key=>actorIds[key].has(id));
  function actorAnchor(doc,id) {
    const kind=actorKind(id);
    if(!kind) return undefined;
    const patch=doc[kind]?.[id];
    return patch?.at??patch?.spawn??(kind==='residents'?VillageNPCs.byId[id]?.at:
      VillageLife.place(base.point).find(site=>site.id===id)?.at);
  }
  function connectedErrors(doc) {
    const world=doc.connected;
    if(world===undefined) return [];
    if(!properties(world,['areas','pairs','assignments'])||!map(world.areas)||!map(world.assignments)||!Array.isArray(world.pairs)) return ['Invalid connected world.'];
    const problems=[],accepted=new Map();
    const locations=new Set(['road','garden','house',...Object.keys(world.areas)]);
    for(const [id,area] of Object.entries(world.areas)) {
      if(!validAreaId(id)||!properties(area,['name','bounds','polygon','parent'])||!label(area.name)||!regionBox(area.bounds)||
        !optional(area.polygon,vertices=>validPolygon(vertices)&&polygonBounds(vertices).every((value,i)=>value===area.bounds[i]))||
        !optional(area.parent,parent=>parent!==id&&(parent==='road'||Object.hasOwn(world.areas,parent)))) {
        problems.push('Invalid boundary for '+(area?.name??id)+'. Draw a simple shape with 3–64 vertices.');continue;
      }
      accepted.set(id,area);
    }
    if(!validEdges(doc.edges)) return problems;
    const roadShape=rectangle(villageBox(doc.edges));
    for(const [id,area] of accepted) {
      const polygon=areaPolygon(area),parent=accepted.get(area.parent);
      if(area.parent) {
        const source=area.parent==='road'?roadShape:parent?areaPolygon(parent):[];
        if(polygon.some(point=>!inPoly(source,point,true))||eachEdge(polygon,(a,b)=>
          edgeSamples(a,b,source).some(point=>!inPoly(source,point,true)))) {
          problems.push(area.name+' extends outside its source area. Shared outer edges are allowed.');
        } else if(near(Math.abs(signedArea(polygon)),Math.abs(signedArea(source)))) {
          problems.push(area.name+' would consume its entire source area.');
        }
      } else if(overlap(polygon,roadShape)) problems.push('Area '+area.name+' overlaps Village Road. Use Split Area to transfer this territory.');
      for(const [otherId,other] of accepted) {
        if(otherId===id) break;
        if(area.parent===other.parent&&overlap(polygon,areaPolygon(other))) problems.push(area.name+' overlaps '+other.name+'.');
      }
    }
    const pairs=new Set();
    const endpoint=value=>properties(value,['area','at','arrival','label','reach','facing'])&&locations.has(value.area)&&label(value.label)&&
      position(value.at)&&position(value.arrival)&&finite(value.reach,.45,3)&&['ne','nw','se','sw'].includes(value.facing);
    for(const pair of world.pairs) {
      if(!properties(pair,['id','a','b'])||typeof pair.id!=='string'||!idPattern.test(pair.id)||pairs.has(pair.id)||
        !endpoint(pair.a)||!endpoint(pair.b)||pair.a.area===pair.b.area) {problems.push('Invalid portal pair.');continue;}
      pairs.add(pair.id);
    }
    for(const [id,area] of Object.entries(world.assignments)) {
      const item=objects.get(id),added=Array.isArray(doc.added)&&doc.added.find(entry=>entry.id===id);
      if(!locations.has(area)||area==='house'||area==='garden'||protectedIds.has(id)||(!item&&!added&&!actorKind(id))) problems.push('Invalid or protected assignment '+id+'.');
    }
    return problems;
  }
  const entranceArt=id=>({wooden_gate:'village-final/village-props/wooden_gate',
    market_gate:'village-final/buildings/market_gate'})[id];
  function links(world,id) {
    return (world?.pairs??[]).flatMap(pair=>{
      const {a,b}=pair,aSide=a.area===id,bSide=b.area===id;
      if(!aSide&&!bSide) return [];
      const [here,there]=aSide?[a,b]:[b,a];
      const portalArt=entranceArt(here.art);
      return [{id:'connection-'+pair.id+(aSide?'-a':'-b'),kind:'portal',label:here.label,bubble:38,symbol:'gate',
        x:here.at[0],y:here.at[1],reach:here.reach,to:there.area,portalArt,arrival:'connection-'+pair.id+(aSide?'-b':'-a'),
        landing:{x:there.arrival[0],y:there.arrival[1],facing:there.facing}}];
    });
  }
  const objectAnchor=item=>item.at??project({x:item.x+item.w/2,y:item.y+item.d/2});
  const belongs=(doc,id,at)=>objects.has(id)?ownership(doc,id,at):
    ownership(doc,id,at)==='road'?doc.connected?.assignments[id]??regionAt(doc,at):ownership(doc,id,at);
  function featuresFor(doc,id) {
    const root=foundation(doc.connected,id),shares=childrenOf(doc.connected,root).length>0;
    const featureRoot=(nodes)=>foundation(doc.connected,regionAt(doc,nodes[0]));
    const roadKeys=Object.entries(doc.roads).filter(([key,record])=>Number(key.slice(5))<base.paths.length?root==='road':
      featureRoot(record.nodes)===root);
    const waterKeys=Object.entries(doc.waterBodies??{}).filter(([key,record])=>waterTypes.includes(key)?root==='road':
      featureRoot(record.nodes)===root);
    const boxFor=([x,y])=>foundation(doc.connected,regionAt(doc,project({x,y})))===root;
    return {roads:Object.fromEntries(roadKeys),waterBodies:Object.fromEntries(waterKeys),
      added:doc.added.filter(item=>belongs(doc,item.id,item.patch.at)===id),ground:doc.ground.filter(boxFor),blocked:doc.blocked.filter(boxFor),
      ...(shares&&root==='road'?{banks:doc.banks}:{})};
  }
  function areaCast(doc,id) {
    return Object.fromEntries(Object.entries(actorIds).map(([key,ids])=>[key,
      [...ids].filter(actor=>ownership(doc,actor,actorAnchor(doc,actor))===id)]));
  }
  function boundaryObstacles(doc,id) {
    const world=doc.connected,area=world.areas[id],cuts=childrenOf(world,id);
    if(!area?.parent&&!cuts.length) return undefined;
    const outer=area?areaPolygon(area):rectangle(villageBox(doc.edges));
    return compile(doc,{master:true}).furniture.flatMap(item=>{
      if(item.w<=0||item.d<=0||item.blocks?.()===false||belongs(doc,item.id,objectAnchor(item))===id) return [];
      const footprint=[item.x,item.y,item.w,item.d],polygon=rectangle(footprint);
      if(!overlap(outer,polygon)||cuts.some(([,child])=>insideStrict(polygon,areaPolygon(child)))) return [];
      return [footprint];
    });
  }
  function partition(doc,id) {
    if(!doc.connected) return doc;
    const features=featuresFor(doc,id),cast=areaCast(doc,id),borderObstacles=boundaryObstacles(doc,id);
    const placements=Object.fromEntries(Object.entries(cast).map(([key,ids])=>[key,
      Object.fromEntries(Object.entries(doc[key]).filter(([actor])=>ids.includes(actor)))]));
    if(id==='road') return {...doc,...features,...placements,cast,borderObstacles,connected:{areas:{...doc.connected.areas},pairs:[],
      assignments:Object.fromEntries(Object.entries(doc.connected.assignments).filter(([id])=>objects.has(id)||actorKind(id)||features.added.some(item=>item.id===id)))}};
    const area=doc.connected.areas[id];
    if(!area) return null;
    const root=foundation(doc.connected,id);
    const placed=base.furniture.filter(item=>belongs(doc,item.id,doc.objects[item.id]?.at??objectAnchor(item))===id)
      .map(item=>({id:item.id,patch:doc.objects[item.id]??{}}));
    return {...empty(),...features,...placements,borderObstacles,
      objects:Object.fromEntries([...placed.map(item=>[item.id,item.patch]),...(root==='road'?Object.entries(doc.objects).filter(([key])=>bridges.has(key)):[])]),edges:root==='road'?doc.edges:empty().edges,expandedGround:doc.expandedGround,
      worldScale:doc.worldScale,visuals:doc.visuals,background:doc.background,forest:doc.forest,water:doc.water,movement:doc.movement,
      region:{id,bounds:area.bounds,polygon:areaPolygon(area),holes:childrenOf(doc.connected,id).map(([,child])=>areaPolygon(child)),
        ...(root==='road'?{fromVillage:true}:{land:areaPolygon(doc.connected.areas[root])}),placed,cast}};
  }
  const independentMaps={
    'area-home-grove':{name:'New Village'},'area-bamboo-yard':{name:'Map 03'},
    'area-orchard-lane':{name:'Map 04'},'area-palm-court':{name:'Map 05'},
    'area-garden-retreat':{name:'Map 06'},'area-riverside':{name:'Riverside'},
  };
  const independent=id=>Object.hasOwn(independentMaps,id);
  const standaloneBox=bounds=>tuple(bounds,4)&&bounds.every(Number.isInteger)&&bounds.slice(0,2).every(n=>Math.abs(n)<=320)&&
    bounds[2]>=8&&bounds[2]<=base.width*3&&bounds[3]>=8&&bounds[3]<=base.depth*3;
  function independentDraft(id,oldVillage=empty()) {
    const size=Object.values(dimensions(oldVillage.edges)).map(size=>Math.round(size*Math.sqrt(2/3)));
    const doc={...empty(),region:{id,bounds:[0,0,...size],placed:[],cast:{residents:[],animals:[]}}};
    if(id!=='area-riverside') return doc;
    const [w,h]=size,shore=w*2/3;
    const points=[[shore,0],[shore+1.9,h*.24],[shore-2.4,h*.51],[shore+.5,h*.77],
      [shore,h],[w,h],[w,0]].map(([x,y])=>project({x,y}));
    doc.waterBodies={'water-riverside':{kind:'river',nodes:points}};
    doc.added=[.31,.64].map((ratio,index)=>({
      id:'studio-riverside-boat-'+index,asset:'village-final/bridges-docks/myanmar_boat',
      patch:{at:project({x:shore+5+index*2,y:h*ratio}),solid:false,scale:1.8},
    }));
    return doc;
  }
  function moveResident(edit,person,at) {
    const dx=at[0]-person.at[0],dy=at[1]-person.at[1];
    const shift=([x,y,...rest])=>[x+dx,y+dy,...rest];
    for(const key of ['home','interaction','area']) if(person[key]) edit[key]=shift(person[key]);
    edit.at=at;
    edit.spawn=person.spawn?shift(person.spawn):at;
    if(person.waypoints) edit.waypoints=person.waypoints.map(shift);
    if(person.motion?.work||person.motion?.bounds) {
      edit.motion={...person.motion};
      if(person.motion.work) edit.motion.work=shift(person.motion.work);
      if(person.motion.bounds) edit.motion.bounds=shift(person.motion.bounds);
    }
    edit.building=null;
  }
  function withTransfers(doc,overlay) {
    if(!overlay) return doc;
    const remove=new Set(overlay.remove);
    const cast=doc.region?.cast??doc.cast??areaCast(doc,'road');
    const actorCast=Object.fromEntries(Object.entries(cast).map(([key,ids])=>
      [key,[...new Set([...ids.filter(id=>!remove.has(id)),...Object.keys(overlay[key])])]]));
    const placed=overlay.placed;
    return {...doc,added:[...doc.added.filter(entry=>!remove.has(entry.id)),...overlay.added],
      objects:{...doc.objects,...Object.fromEntries([...remove].filter(id=>objects.has(id)).map(id=>[id,{...doc.objects[id],deleted:true}]))},
      // The transfer owns membership. A local edit only overrides this map's placement.
      residents:{...overlay.residents,...doc.residents},animals:{...doc.animals,...overlay.animals},
      ...(doc.region?{region:{...doc.region,placed:[...doc.region.placed,...placed],cast:actorCast}}:{cast:actorCast})};
  }
  function independentSchema(doc,id) {
    if(!independent(id)||doc?.region?.id!==id||
      doc.region.polygon||doc.region.holes||doc.region.land||doc.region.fromVillage||doc.connected||
      doc.region.placed?.length||Object.keys(doc.objects??{}).length||
      Object.values(doc.region.cast??{}).some(list=>list.length)) return ['This draft belongs to a different standalone map.'];
    return schema(doc);
  }
  function schema(doc) {
    if(!properties(doc,Object.keys(empty()))||doc.version!==version||doc.base!==baseId) return ['Unsupported Village Road document version or foundation.'];
    const issues=connectedErrors(doc);
    const castValid=cast=>properties(cast,Object.keys(actorIds))&&Object.entries(actorIds).every(([key,ids])=>
      Array.isArray(cast[key])&&cast[key].every(id=>ids.has(id)));
    if(!optional(doc.borderObstacles,values=>Array.isArray(values)&&values.length<=1000&&values.every(box))) issues.push('Invalid area boundary collision.');
    if(!optional(doc.cast,castValid)) issues.push('Invalid Village Road residents or animals.');
    if(doc.region!==undefined&&(!properties(doc.region,['id','bounds','polygon','holes','land','fromVillage','placed','cast'])||!validAreaId(doc.region.id)||!(independent(doc.region.id)?standaloneBox(doc.region.bounds):regionBox(doc.region.bounds))||
      !optional(doc.region.polygon,poly=>points(poly,3,64))||
      !optional(doc.region.holes,holes=>Array.isArray(holes)&&holes.every(poly=>points(poly,3,64)))||
      !optional(doc.region.land,poly=>points(poly,3,64))||
      !optional(doc.region.fromVillage,value=>value===true)||
      !optional(doc.region.cast,castValid)||!Array.isArray(doc.region.placed)||!doc.region.placed.every(entry=>objects.has(entry.id)&&(doc.region.fromVillage||!protectedIds.has(entry.id))&&objectPatch(entry.patch)))) {
      issues.push('Invalid playable area geometry.');
    }
    if(doc.movement!==undefined&&!MovementSettings.valid(doc.movement)) issues.push('Invalid movement settings.');
    if(doc.water!==undefined&&!WaterSettings.valid(doc.water,'road')) issues.push('Invalid water settings.');
    if(doc.showBounds!==undefined&&typeof doc.showBounds!=='boolean') issues.push('Invalid bounds visibility.');
    if(doc.forest!==undefined&&!EnvironmentPreview.validForest(doc.forest)) issues.push('Invalid decorative forest settings.');
    if(doc.background!==undefined&&!EnvironmentPreview.validBackground(doc.background)) issues.push('Invalid background settings.');
    if(doc.visuals!==undefined&&!EnvironmentPreview.valid(doc.visuals)) issues.push('Invalid Visual Environment settings.');
    if(!validEdges(doc.edges)) issues.push('Map bounds must use whole tiles and stay within three times the original width and depth.');
    if(!optional(doc.expandedGround,on=>typeof on==='boolean')) issues.push('Invalid map expansion setting.');
    if(!optional(doc.worldScale,value=>properties(value,Object.keys(scaleGroups))&&Object.values(value).every(validScale))) issues.push('Invalid world scale.');
    if(!optional(doc.waterBodies,value=>map(value)&&Object.keys(value).length<=32&&Object.entries(value).every(([id,body])=>
      (/^water-[a-z0-9_-]{1,40}$/.test(id)||waterTypes.includes(id)&&body?.kind===id)&&validWater(body)))) issues.push('Invalid water body geometry.');
    const addedIds=new Set();
    const buildingIds=new Set(base.furniture.filter(item=>item.type.startsWith('village-')&&item.type!=='village-decor').map(item=>item.id));
    if(!Array.isArray(doc.added)||doc.added.length>500) issues.push('Provide up to 500 additional objects.');
    else for(const entry of doc.added) {
      if(!properties(entry,['id','asset','patch'])||typeof entry.id!=='string'||!idPattern.test(entry.id)||objects.has(entry.id)||
        addedIds.has(entry.id)||!entry.id.startsWith('studio-')||!placeable(entry.asset)||!objectPatch(entry.patch)||
        !entry.patch.at||entry.patch.deck&&!bridgeArt.has(entry.asset)||entry.patch.flipX&&!canFlip(entry,entry.patch.replacement??entry.asset)||!anchorsFit(entry.patch,entry.patch.replacement??entry.asset)||entry.patch.replacement&&!compatible(entry,entry.patch.replacement)) issues.push('Invalid new object or asset ID.');
      else {
        addedIds.add(entry.id);
        if(entry.asset.includes('/buildings/')) buildingIds.add(entry.id);
      }
    }
    if(!map(doc.objects)||Object.keys(doc.objects).length>objects.size) issues.push('Invalid object overrides.');
    else for(const [id,patch] of Object.entries(doc.objects)) {
      const object=objects.get(id);
      if(!object||!objectPatch(patch)||patch.flipX&&!canFlip(object,patch.replacement??object.asset)||!anchorsFit(patch,patch.replacement??object.asset)||patch.replacement&&!compatible(object,patch.replacement)||patch.deck&&!bridges.has(id)||
        patch.deleted&&protectedIds.has(id)||id===base.homeGate.id&&(patch.at||patch.scale||patch.anchor||patch.footprint||patch.solid!==undefined)) issues.push('Invalid or protected object: '+id);
    }
    for(const [name,people] of [['residents',VillageNPCs.roster],['animals',VillageLife.place(base.point)]]) {
      const ids=new Set(people.map(item=>item.id));
      if(!map(doc[name])||Object.keys(doc[name]).length>ids.size) issues.push('Invalid '+name+' placement.');
      else for(const [id,value] of Object.entries(doc[name])) {
        if(!ids.has(id)||!placement(value,buildingIds,name==='residents',name==='animals'&&VillageLife.pilotFor(id))) issues.push('Invalid placement: '+id);
      }
    }
    if(!map(doc.roads)||Object.keys(doc.roads).length>80) issues.push('Invalid roads.');
    else for(const [id,road] of Object.entries(doc.roads)) {
      if(!/^road-\d{1,3}$/.test(id)||!properties(road,['nodes','size','deleted','straight'])||!points(road.nodes)||
        !finite(road.size,4,140)||!optional(road.straight,on=>typeof on==='boolean')||!optional(road.deleted,value=>typeof value==='boolean')) issues.push('Invalid road: '+id);
    }
    if(!properties(doc.banks,['land','pond','river','stream'])||!Object.values(doc.banks).every(value=>points(value,3))) issues.push('Invalid ground or shoreline geometry.');
    for(const key of ['ground','blocked']) if(!Array.isArray(doc[key])||doc[key].length>100||!doc[key].every(box)) issues.push('Invalid '+key+' areas.');
    return issues;
  }

  function transform(item,patch={}) {
    const initial=item.at??project({x:item.x+item.w/2,y:item.y+item.d/2});
    const at=patch.at??initial;
    const before=base.point(initial),after=base.point(at),s=patch.scale??1;
    const [x,y,w,d]=patch.footprint??[item.x-before.x,item.y-before.y,item.w,item.d];
    const orient=point=>patch.flipX?AreaLayout.mirrorPoint(point,after):point;
    const local=([x,y])=>orient({x:after.x+x*s,y:after.y+y*s});
    const move=spot=>({...spot,...local([spot.x-before.x,spot.y-before.y])});
    const placed={...item,x:after.x+x*s,y:after.y+y*s,w:w*s,d:d*s};
    const result=patch.flipX?{...AreaLayout.mirrorBox(placed,after),flipX:true}:placed;
    if(item.at) Object.assign(result,{at,size:item.size*s});
    else if(item.scale) Object.assign(result,{scale:item.scale*s,visualAt:at});
    if(item.canopyWidth) result.canopyWidth=item.canopyWidth*s;
    if(patch.replacement) {
      result.replacement=patch.replacement;
      if(item.asset) {
        result.asset=patch.replacement;
        result.art=patch.replacement.split('/').at(-1);
        result.anchor=sourceAssets[patch.replacement].anchor;
      }
    }
    if(patch.anchor) result.anchor=patch.anchor;
    if(patch.depth!==undefined) result.depthBias=patch.depth;
    if(patch.solid!==undefined) result.blocks=()=>patch.solid;
    if(patch.light) result.light=patch.light;
    const entrance=base.door(item);
    if(patch.entrance) result.entrance={...local(patch.entrance),reach:entrance.reach};
    else result.entrance=move(entrance);
    if(patch.interaction) result.interaction={...local(patch.interaction),reach:entrance.reach};
    if(patch.standing) result.standing=local(patch.standing);
    return result;
  }

  function newObject(entry,scale,editing) {
    const [,,art]=entry.asset.split('/');
    const original=[...base.stops,...base.landmarks].find(site=>site.asset===entry.asset);
    if(original) {
      // Placed copies use the library's building width as their 1x coordinate system.
      // The service ID is needed at play time only. A draft must address the placed copy.
      const template=transform(original,{scale:158/original.size});
      const site=editing?{...template,id:entry.id,serviceId:original.id}:template;
      return transform(site,{...entry.patch,scale:factor(scale,entry.patch.locked?null:objectGroup(site),entry.patch.scale)});
    }
    const building=entry.asset.includes('/buildings/');
    const bridge=bridgeArt.get(entry.asset);
    if(bridge) return transform({...bridge.object,id:entry.id},{...entry.patch});
    const trunk=base.trunks[art];
    const [x,y]=entry.patch.at;
    const foot=base.point([x,y]);
    const [dx,dy,w,d]=trunk??(building?[-1.65,-2.25,3.3,2.55]:[-.29,-.29,.58,.58]);
    return transform({id:entry.id,type:building?'village-building':'village-decor',asset:entry.asset,art,
      at:entry.patch.at,x:foot.x+dx,y:foot.y+dy,w,d,size:building?158:trunk?118:58,
      canopyWidth:trunk?2.4:undefined,blocks:()=>!!(building||trunk)},{...entry.patch,scale:factor(scale,entry.patch.locked?null:building?(art.startsWith('school')||art.startsWith('monastery')?'landmarks':art.startsWith('house_')||art==='field_house'?'homes':'shops'):
        entry.asset.includes('/nature/')?'vegetation':'props',entry.patch.scale)});
  }

  function outsideArea(polygon,[x,y,w,h]) {
    const clip=(points,key,edge,sign)=>{
      const result=[];
      for(let i=0;i<points.length;i++) {
        const a=points[i],b=points[(i+1)%points.length],da=(a[key]-edge)*sign,db=(b[key]-edge)*sign;
        if(da>=0) result.push(a);
        if((da<0)!==(db<0)) result.push({x:a.x+(b.x-a.x)*da/(da-db),y:a.y+(b.y-a.y)*da/(da-db)});
      }
      return result;
    };
    const center=clip(clip(polygon,'x',x,1),'x',x+w,-1);
    return [clip(polygon,'x',x,-1),clip(polygon,'x',x+w,1),clip(center,'y',y,-1),clip(center,'y',y+h,1)]
      .filter(points=>points.length>=3);
  }

  function compile(doc,{master=false,editing=false}={}) {
    const problems=schema(doc);
    if(problems.length) throw new Error(problems.join('\n'));
    const {edges}=doc,region=doc.region;
    const bounds=region?.bounds??villageBox(edges);
    const [minX,minY,width,depth]=bounds;
    const enlarged=Object.values(edges).some(edge=>edge!==0);
    const edits=base.furniture.flatMap(item=>{
      const patch=doc.objects[item.id];
      const scale=factor(doc.worldScale,patch?.locked?null:objectGroup(item),patch?.scale);
      if(patch&&Object.keys(patch).some(key=>key!=='locked')||scale!==1) return [[item.id,{...patch,scale}]];
      return [];
    });
    const villageFoundation=!region||region.fromVillage;
    const changed=new Map(edits.filter(([,config])=>!config.deleted).map(([id,config])=>[id,transform(objects.get(id),config)]));
    const removed=new Set(edits.filter(([,config])=>config.deleted).map(([id])=>id));
    const select=item=>changed.get(item.id)??item;
    const present=item=>master||!doc.connected||belongs(doc,item.id,doc.objects[item.id]?.at??objectAnchor(item))==='road';
    const staticItems=region?region.placed.filter(entry=>!entry.patch.deleted).map(entry=>{
      const item=objects.get(entry.id);
      return transform(item,{...entry.patch,scale:factor(doc.worldScale,objectGroup(item),entry.patch.scale)});
    }):base.furniture.filter(item=>!removed.has(item.id)&&present(item)).map(select);
    const furniture=staticItems.concat(doc.added.filter(entry=>!entry.patch.deleted&&(master||!doc.connected||
      belongs(doc,entry.id,entry.patch.at)==='road')).map(entry=>newObject(entry,doc.worldScale,editing)));
    function crossing(deck,object=select(deck.object),patch=doc.objects[deck.id]) {
      if(!patch) return deck;
      const scale=patch.scale??1;
      const move=([x,y])=>[object.at[0]+(x-deck.object.at[0])*scale,object.at[1]+(y-deck.object.at[1])*scale];
      return {...deck,object,near:move(deck.near),far:move(deck.far),halfWidth:deck.halfWidth*scale,...patch.deck};
    }
    const newBridges=doc.added.filter(entry=>!entry.patch.deleted&&bridgeArt.has(entry.asset)).map(entry=>
      crossing({...bridgeArt.get(entry.asset),id:entry.id},furniture.find(item=>item.id===entry.id),entry.patch));
    const currentBridges=region?[]:base.bridges.map(deck=>crossing(deck));
    const nextBridges=[...currentBridges,...newBridges],dock=crossing(base.dock),stairs=crossing(base.stairs);
    const connections=new Map((villageFoundation?[...base.bridges,base.dock,base.stairs]:[]).flatMap((entry,index)=>{
      const next=region?crossing(entry):[...currentBridges,dock,stairs][index];
      return [[entry.near,next.near],[entry.far,next.far]];
    }));
    const paths=region||Object.keys(doc.roads).length||edits.some(([id])=>bridges.has(id))
      ?[...new Set([...(!villageFoundation?[]:base.paths.map((_,i)=>'road-'+i)),...Object.keys(doc.roads)])].flatMap(id=>{
        const road=doc.roads[id]??base.paths[Number(id.slice(5))];
        if(road.deleted) return [];
        const nodes=road.nodes.map(node=>{
          for(const [original,position] of connections) if(node===original||original[0]===node[0]&&original[1]===node[1]) return position;
          return node;
        });
        return [{id,size:road.size,nodes,points:road.straight?nodes:base.curve(nodes,false)}];
      }):base.paths;
    const controls={...base.controls,...(region&&independent(region.id)&&{land:rectangle(bounds).map(([x,y])=>project({x,y}))}),...doc.banks};
    let land=doc.banks.land?base.curve(controls.land):base.land;
    let extension;
    if(enlarged) {
      const coords=land.map(base.point),middle=base.point([1700,1030]);
      const move=(n,c,low,high)=>n+(n<c?-low:high)*Math.min(1,Math.abs(n-c)/28);
      const extended=coords.map(({x,y})=>project({x:move(x,middle.x,edges.west,edges.east),y:move(y,middle.y,edges.north,edges.south)}));
      if(doc.expandedGround) extension=extended;
      else land=extended;
    }
    const groundRect=([x,y,w,d])=>[[x,y],[x+w,y],[x+w,y+d],[x,y+d]].map(([x,y])=>project({x,y}));
    if(region&&!region.fromVillage&&!doc.banks.land) land=(region.land??rectangle(bounds)).map(([x,y])=>project({x,y}));
    const landAreas=[...(master?Object.values(doc.connected?.areas??{}).filter(area=>!area.parent).map(area=>areaPolygon(area).map(([x,y])=>project({x,y}))):[]),...doc.ground.map(groundRect),...(extension?[extension]:[])];
    for(const [id,road] of Object.entries(doc.roads)) {
      if(Number(id.slice(5))<base.paths.length||road.deleted) continue;
      landAreas.push(waterPolygon({nodes:road.straight?road.nodes:base.curve(road.nodes,false),width:road.size,sampled:true}));
    }
    const blockedAreas=[...doc.blocked,...doc.borderObstacles??[]].map(([x,y,w,d],i)=>({id:'studio-blocked-'+i,x,y,w,d}));
    const waterFeatures=[...new Set([...(!villageFoundation?[]:waterTypes),...Object.keys(doc.waterBodies??{})])].flatMap(id=>{
      const edit=doc.waterBodies?.[id];
      if(edit?.deleted) return [];
      const polygon=edit?waterPolygon(edit):doc.banks[id]?base.curve(controls[id]):base[id];
      const reverse=edit?.reverse??false;
      let axis,upstream=false;
      if(edit?.width) {
        const first=edit.nodes[0],last=edit.nodes.at(-1);
        axis=Math.abs(last[0]-first[0])>=Math.abs(last[1]-first[1])?0:1;
        upstream=last[axis]<first[axis];
      }
      const definition={id,kind:edit?.kind??id,polygon,axis,reverse,upstream};
      if(!master||!waterTypes.includes(id)||!Object.keys(doc.connected?.areas??{}).length) return [definition];
      const shapes=Object.values(doc.connected.areas).filter(area=>!area.parent&&!area.polygon).reduce((parts,area)=>parts.flatMap(part=>outsideArea(part,area.bounds)),
        [polygon.map(base.point)]);
      return shapes.map((points,index)=>({...definition,id:index?id+'-'+index:id,polygon:points.map(project)}));
    });
    const water=waterFeatures.map(feature=>feature.polygon);
    const [pond,river,stream]=['pond','river','stream'].map(id=>waterFeatures.find(body=>body.id===id)?.polygon??[]);
    let view=base.view;
    if(enlarged||doc.ground.length||region||master&&doc.connected) {
      const corners=region?(region.polygon??rectangle(bounds)).map(([x,y])=>project({x,y})):[...land,...landAreas.flat(),...(doc.expandedGround?groundRect(bounds):[])];
      const xs=corners.map(([x])=>x),ys=corners.map(([,y])=>y);
      const t=base.view.bounds;
      const x=(region?Math.min(...xs):Math.min(t.x-t.width/2,...xs))-110,y=(region?Math.min(...ys):Math.min(t.y-t.height/2,...ys))-100;
      const right=(region?Math.max(...xs):Math.max(t.x+t.width/2,...xs))+110,bottom=(region?Math.max(...ys):Math.max(t.y+t.height/2,...ys))+145;
      const area={x,y,width:right-x,height:bottom-y};
      const frame={x:(x+right)/2,y:(y+bottom)/2,width:right-x,height:bottom-y};
      view={...view,...(region?{frame}:{}),terrainBounds:area,bounds:frame,overview:frame};
    }
    const residents={...doc.residents};
    for(const npc of VillageNPCs.roster) {
      const patch=residents[npc.id];
      const id=patch?.building===null?null:patch?.building??npc.service;
      const building=region?null:changed.get(id),original=objects.get(id);
      const scale=building?.size&&original?.size?building.size/original.size:1;
      const follow=building&&original?[building.at[0]+(npc.at[0]-original.at[0])*scale*(building.flipX?-1:1),
        building.at[1]+(npc.at[1]-original.at[1])*scale]:npc.at;
      if(patch||building) {
        const orient=point=>point&&building?.flipX?[2*building.at[0]-point[0],point[1]]:point;
        const at=orient(patch?.at??patch?.spawn)??(building?.standing?project(building.standing):follow);
        residents[npc.id]={...patch,at,interaction:orient(patch?.interaction)??at};
      }
    }
    // Each original dock uses the same fishing action. Its walk-up point is on the bank.
    const landings=region?furniture.filter(o=>o.asset===base.dock.object.asset).map(o=>base.point(o.at)):[];
    const fishingPier=landings[0];
    const notes=base.notes.map(note=>note.id==='river-fishing'&&dock!==base.dock?{...note,...base.point(dock.far)}:note);
    const portalAssociations={'village-portal-school':'west-school','village-portal-market':'village-market',
      'village-portal-monastery':'west-monastery','village-portal-dock':'village-dock'};
    const shift=(spot,id)=>{
      if(!changed.has(id)) return spot;
      const before=base.point(objects.get(id).at),after=base.point(changed.get(id).at);
      return {...spot,x:spot.x+after.x-before.x,y:spot.y+after.y-before.y};
    };
    const movedApproaches=Object.fromEntries(edits.filter(([id,patch])=>
      changed.has(id)&&(patch.at||patch.scale!==1||patch.flipX)&&!patch.entrance&&!patch.interaction).map(([id])=>[id,true]));
    const portals=base.portals.map(portal=>{
      const id=portalAssociations[portal.id],moved=shift(portal,id);
      return movedApproaches[id]?{...moved,approachBuilding:id}:moved;
    });
    const arrivals={...base.arrivals};
    for(const portal of portals) {
      const id=portalAssociations[portal.id];
      if(!changed.has(id)) continue;
      const entry=arrivals[portal.arrival];
      arrivals[portal.arrival]={...entry,points:entry.points.map(([x,y])=>{
        const at=shift({x,y},id);
        return [at.x,at.y];
      })};
    }
    const cast=master&&!(region&&independent(region.id))?null:region?region.cast??{residents:[],animals:[]}:doc.cast??(doc.connected?areaCast(doc,'road'):null);
    const holes=master?[]:region?region.holes??[]:childrenOf(doc.connected,'road').map(([,area])=>areaPolygon(area));
    const domain=region&&independent(region.id)?rectangle(bounds):master?null:region?.polygon??(holes.length?rectangle(bounds):null);
    const containsArea=point=>(!domain||insidePolygon(domain,point,true))&&!holes.some(poly=>insidePolygon(poly,point,true));
    const inArea=(point)=>containsArea(point)&&(region||master||regionAtTile(doc.connected,point)==='road');
    const where=site=>inArea({x:site.x,y:site.y});
    const localArrivals=Object.fromEntries(Object.entries(arrivals).map(([id,entry])=>[id,{...entry,
      points:entry.points.filter(([x,y])=>where({x,y}))}]));
    const localPortals=villageFoundation?portals.filter(site=>where(site)&&localArrivals[site.arrival]?.points.length):[];
    const localItems=items=>items.map(item=>furniture.find(placed=>(placed.serviceId??placed.id)===item.id)).filter(Boolean);
    return {...base,region:region?.id,cast,domain,holes,containsArea,fields:villageFoundation?base.fields:[],earthPatches:villageFoundation?base.earthPatches:[],
      homePortal:region?null:base.homePortal,width,depth,minX,minY,view,furniture,paths,controls,visuals:doc.visuals,background:doc.background,forest:doc.forest,waterSettings:doc.water,movement:doc.movement,land,landAreas,blockedAreas,pond,river,stream,
      waters:water,waterFeatures,worldScale:doc.worldScale,bridges:nextBridges,dock,stairs,residents,animalPlacement:doc.animals,notes:villageFoundation?notes.filter(where):landings.map((water,index)=>({
        ...base.notes.find(note=>note.id==='river-fishing'),id:index?'river-fishing-'+index:'river-fishing',
        x:water.x-2,y:water.y,reach:1.5,water,
      })),
      portals:localPortals,arrivals:villageFoundation?localArrivals:{},movedApproaches,
      fishingWater:fishingPier??(dock===base.dock?base.fishingWater:shift(base.fishingWater,dock.id)),
      homes:localItems(base.homes),stops:localItems(base.stops),landmarks:localItems(base.landmarks),
      door:item=>item.interaction??item.entrance??base.door(item)};
  }

  return {base,empty,compile,schema,registry,placeable,protectedIds,project,appearance,compatible,replace,scaleRange,maxScale,scalable,setScales,canFlip,scaleGroups,factor,objectGroup,residentGroup,maxEdge,dimensions,validEdges,shrinks,waterTypes,validWater,waterPolygon,connected,validAreaId,containsTile,areaPolygon,polygonBounds,insidePolygon,validPolygon,boundaryIssues,independentMaps,independent,independentDraft,independentSchema,withTransfers,moveResident,regionAtTile,regionAt,foundation,childrenOf,villageBox,links,entranceArt,partition,actorKind,actorAnchor};
})();

const publishedWorld=globalThis.SweetHomePublishedWorld;
if(publishedWorld&&!Object.hasOwn(globalThis,'SweetHomeVillageData')) {
  if(publishedWorld.network) {
    globalThis.SweetHomeConnections=publishedWorld.network;
    globalThis.SweetHomeDistrictSource='assets/world/areas/'+publishedWorld.network.revision+'/';
  }
  globalThis.SweetHomeVillageData=publishedWorld.network?.enabled.road===false?
    {...VillageDocument.empty(),region:{id:'area-inactive-road',bounds:[0,0,8,8],placed:[],cast:{residents:[],animals:[]}}}:publishedWorld.road;
  if(!publishedWorld.network&&publishedWorld.districtRevision) globalThis.SweetHomeDistrictSource='assets/world/areas/'+publishedWorld.districtRevision+'/';
}
if(publishedWorld&&!Object.hasOwn(globalThis,'SweetHomeAreaData')) globalThis.SweetHomeAreaData=publishedWorld.areas;
if(globalThis.SweetHomeVillageData) {
  VillageLayout=VillageDocument.compile(VillageDocument.partition(globalThis.SweetHomeVillageData,'road'));
}
