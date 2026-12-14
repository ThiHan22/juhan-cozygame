'use strict';

// A document stores changes against the approved Village Road. It contains no save-slot state.
const VillageDocument = (() => {
  const base=VillageLayout;
  const version=1,baseId='village-road-5.6.9a';
  const empty=()=>({version,base:baseId,edges:{north:0,south:0,east:0,west:0},objects:{},added:[],
    residents:{},animals:{},roads:{},banks:{},ground:[],blocked:[],visuals:undefined,background:undefined,water:undefined,movement:undefined});
  const sourceAssets=SweetHomePackData.assets;
  const objects=new Map(base.furniture.map(item=>[item.id,item]));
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
  const registry=id=>typeof id==='string'&&Object.hasOwn(sourceAssets,id)&&sourceAssets[id].kind==='sprite'&&/^village-final\/(?!lighting\/)/.test(id);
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
      const patch=next.added.find(entry=>entry.id===item.id)?.patch??(next.objects[item.id]??={});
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

  const canFlip=(item,asset=item?.asset)=>!!item&&!bridges.has(item.id)&&!stops.has(item.id)&&
    item.id!==base.homeGate.id&&AreaLayout.mirrorable(item,asset);
  const scaleRange={min:.25,max:3};
  const scalable=item=>!!(item&&(item.asset||item.type==='tropical')&&
    item.id!==base.homeGate.id&&!bridges.has(item.id)&&!['resident','animal'].includes(item.art));
  function setScales(doc,updates) {
    const next=JSON.parse(JSON.stringify(doc));
    for(const [item,scale] of updates) {
      if(!scalable(item)||!finite(scale,scaleRange.min,scaleRange.max)) {
        throw Error('Select compatible objects and use a scale from 0.25× to 3×.');
      }
      const patch=next.added.find(entry=>entry.id===item.id)?.patch??(next.objects[item.id]??={});
      if(patch.locked||patch.deleted) throw Error('Locked or removed objects cannot be resized.');
      if(scale===1) delete patch.scale;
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
      optional(patch.at,position)&&optional(patch.scale,scale=>finite(scale,.15,6))&&optional(patch.anchor,position)&&
      optional(patch.footprint,box)&&['entrance','interaction','standing'].every(key=>optional(patch[key],position))&&
      optional(patch.depth,depth=>finite(depth,-10,10))&&['solid','locked','deleted'].every(key=>optional(patch[key],value=>typeof value==='boolean'))&&
      optional(patch.light,light)&&optional(patch.deck,deck=>properties(deck,['near','far','halfWidth'])&&
        position(deck.near)&&position(deck.far)&&Math.hypot(deck.near[0]-deck.far[0],deck.near[1]-deck.far[1])>=12&&finite(deck.halfWidth,6,140));
  }
  function placement(value,buildingIds,resident,roaming) {
    return properties(value,['at','home','interaction','spawn','waypoints','area','building','locked',...(resident?['motion']:[]),...(roaming?['roam']:[])])&&
      optional(value.roam,VillageLife.validRoam)&&
      optional(value.motion,ResidentMotion.valid)&&
      ['at','home','interaction','spawn'].every(key=>optional(value[key],position))&&
      optional(value.waypoints,nodes=>points(nodes,0,32))&&optional(value.area,box)&&
      optional(value.building,id=>id===null||buildingIds.has(id))&&optional(value.locked,locked=>typeof locked==='boolean');
  }
  function schema(doc) {
    if(!properties(doc,Object.keys(empty()))||doc.version!==version||doc.base!==baseId) return ['Unsupported Village Road document version or foundation.'];
    const issues=[];
    if(doc.movement!==undefined&&!MovementSettings.valid(doc.movement)) issues.push('Invalid movement settings.');
    if(doc.water!==undefined&&!WaterSettings.valid(doc.water,'road')) issues.push('Invalid water settings.');
    if(doc.background!==undefined&&!EnvironmentPreview.validBackground(doc.background)) issues.push('Invalid background settings.');
    if(doc.visuals!==undefined&&!EnvironmentPreview.valid(doc.visuals)) issues.push('Invalid Visual Environment settings.');
    if(!properties(doc.edges,['north','south','east','west'])||
      !['north','south','east','west'].every(key=>Number.isInteger(doc.edges[key])&&finite(doc.edges[key],-28,120))) issues.push('Map edges must be whole tiles, from −28 to 120.');
    else if(base.width+doc.edges.west+doc.edges.east<16||base.depth+doc.edges.north+doc.edges.south<16) issues.push('Map is too small.');
    const addedIds=new Set();
    const buildingIds=new Set(base.furniture.filter(item=>item.type.startsWith('village-')&&item.type!=='village-decor').map(item=>item.id));
    if(!Array.isArray(doc.added)||doc.added.length>500) issues.push('Provide up to 500 additional objects.');
    else for(const entry of doc.added) {
      if(!properties(entry,['id','asset','patch'])||typeof entry.id!=='string'||!idPattern.test(entry.id)||objects.has(entry.id)||
        addedIds.has(entry.id)||!entry.id.startsWith('studio-')||!placeable(entry.asset)||!objectPatch(entry.patch)||
        !entry.patch.at||entry.patch.deck||entry.patch.flipX&&!canFlip(entry,entry.patch.replacement??entry.asset)||!anchorsFit(entry.patch,entry.patch.replacement??entry.asset)||entry.patch.replacement&&!compatible(entry,entry.patch.replacement)) issues.push('Invalid new object or asset ID.');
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
      if(!/^road-\d{1,3}$/.test(id)||!properties(road,['nodes','size','deleted'])||!points(road.nodes)||
        !finite(road.size,4,140)||!optional(road.deleted,value=>typeof value==='boolean')) issues.push('Invalid road: '+id);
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

  function newObject(entry) {
    const [,,art]=entry.asset.split('/');
    const building=entry.asset.includes('/buildings/');
    const trunk=base.trunks[art];
    const [x,y]=entry.patch.at;
    const foot=base.point([x,y]);
    const [dx,dy,w,d]=trunk??(building?[-1.65,-2.25,3.3,2.55]:[-.29,-.29,.58,.58]);
    return transform({id:entry.id,type:building?'village-building':'village-decor',asset:entry.asset,art,
      at:entry.patch.at,x:foot.x+dx,y:foot.y+dy,w,d,size:building?158:trunk?118:58,
      canopyWidth:trunk?2.4:undefined,blocks:()=>!!(building||trunk)},entry.patch);
  }

  function compile(doc) {
    const problems=schema(doc);
    if(problems.length) throw new Error(problems.join('\n'));
    const {edges}=doc;
    const minX=base.minX-edges.west,minY=base.minY-edges.north;
    const width=base.width+edges.west+edges.east,depth=base.depth+edges.north+edges.south;
    const enlarged=Object.values(edges).some(edge=>edge!==0);
    const edits=Object.entries(doc.objects).filter(([,config])=>Object.keys(config).some(key=>key!=='locked'));
    const changed=new Map(edits.filter(([,config])=>!config.deleted).map(([id,config])=>[id,transform(objects.get(id),config)]));
    const removed=new Set(edits.filter(([,config])=>config.deleted).map(([id])=>id));
    const select=item=>changed.get(item.id)??item;
    const furniture=base.furniture.filter(item=>!removed.has(item.id)).map(select).concat(doc.added.filter(entry=>!entry.patch.deleted).map(newObject));
    function crossing(deck) {
      const object=select(deck.object),patch=doc.objects[deck.id];
      if(!patch) return deck;
      const scale=patch.scale??1;
      const move=([x,y])=>[object.at[0]+(x-deck.object.at[0])*scale,object.at[1]+(y-deck.object.at[1])*scale];
      return {...deck,object,near:move(deck.near),far:move(deck.far),halfWidth:deck.halfWidth*scale,...patch.deck};
    }
    const nextBridges=base.bridges.map(crossing),dock=crossing(base.dock),stairs=crossing(base.stairs);
    const connections=new Map([...base.bridges,base.dock,base.stairs].flatMap((entry,index)=>{
      const next=[...nextBridges,dock,stairs][index];
      return [[entry.near,next.near],[entry.far,next.far]];
    }));
    const paths=Object.keys(doc.roads).length||edits.some(([id])=>bridges.has(id))
      ?[...new Set([...base.paths.map((_,i)=>'road-'+i),...Object.keys(doc.roads)])].flatMap(id=>{
        const road=doc.roads[id]??base.paths[Number(id.slice(5))];
        if(road.deleted) return [];
        const nodes=road.nodes.map(node=>{
          for(const [original,position] of connections) if(node===original||original[0]===node[0]&&original[1]===node[1]) return position;
          return node;
        });
        return [{id,size:road.size,nodes,points:base.curve(nodes,false)}];
      }):base.paths;
    const controls={...base.controls,...doc.banks};
    let land=doc.banks.land?base.curve(controls.land):base.land;
    if(enlarged) {
      const coords=land.map(base.point),middle=base.point([1700,1030]);
      const move=(n,c,low,high)=>n+(n<c?-low:high)*Math.min(1,Math.abs(n-c)/28);
      land=coords.map(({x,y})=>project({x:move(x,middle.x,edges.west,edges.east),y:move(y,middle.y,edges.north,edges.south)}));
    }
    const groundRect=([x,y,w,d])=>[[x,y],[x+w,y],[x+w,y+d],[x,y+d]].map(([x,y])=>project({x,y}));
    const landAreas=doc.ground.map(groundRect);
    const blockedAreas=doc.blocked.map(([x,y,w,d],i)=>({id:'studio-blocked-'+i,x,y,w,d}));
    const water=['pond','river','stream'].map(key=>doc.banks[key]?base.curve(controls[key]):base[key]);
    const [pond,river,stream]=water;
    let view=base.view;
    if(enlarged||doc.ground.length) {
      const corners=[...land,...landAreas.flat()];
      const xs=corners.map(([x])=>x),ys=corners.map(([,y])=>y);
      const t=base.view.bounds;
      const x=Math.min(t.x-t.width/2,...xs)-110,y=Math.min(t.y-t.height/2,...ys)-100;
      const right=Math.max(t.x+t.width/2,...xs)+110,bottom=Math.max(t.y+t.height/2,...ys)+145;
      const area={x,y,width:right-x,height:bottom-y};
      const frame={x:(x+right)/2,y:(y+bottom)/2,width:right-x,height:bottom-y};
      view={...view,terrainBounds:area,bounds:frame,overview:frame};
    }
    const residents={...doc.residents};
    for(const npc of VillageNPCs.roster) {
      const patch=residents[npc.id];
      const id=patch?.building===null?null:patch?.building??npc.service;
      const building=changed.get(id),original=objects.get(id);
      const scale=doc.objects[id]?.scale??1;
      const follow=building&&original?[building.at[0]+(npc.at[0]-original.at[0])*scale*(building.flipX?-1:1),
        building.at[1]+(npc.at[1]-original.at[1])*scale]:npc.at;
      if(patch||building) {
        const orient=point=>point&&building?.flipX?[2*building.at[0]-point[0],point[1]]:point;
        const at=orient(patch?.at??patch?.spawn)??(building?.standing?project(building.standing):follow);
        residents[npc.id]={...patch,at,interaction:orient(patch?.interaction)??at};
      }
    }
    const notes=base.notes.map(note=>note.id==='river-fishing'&&dock!==base.dock?{...note,...base.point(dock.far)}:note);
    const portalAssociations={'village-portal-school':'west-school','village-portal-market':'village-market',
      'village-portal-monastery':'west-monastery','village-portal-dock':'village-dock'};
    const shift=(spot,id)=>{
      if(!changed.has(id)) return spot;
      const before=base.point(objects.get(id).at),after=base.point(changed.get(id).at);
      return {...spot,x:spot.x+after.x-before.x,y:spot.y+after.y-before.y};
    };
    const movedApproaches=Object.fromEntries(edits.filter(([id,patch])=>
      changed.has(id)&&(patch.at||patch.scale!==undefined||patch.flipX)&&!patch.entrance&&!patch.interaction).map(([id])=>[id,true]));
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
    return {...base,width,depth,minX,minY,view,furniture,paths,controls,visuals:doc.visuals,background:doc.background,waterSettings:doc.water,movement:doc.movement,land,landAreas,blockedAreas,pond,river,stream,
      waters:water,bridges:nextBridges,dock,stairs,residents,animalPlacement:doc.animals,notes,portals,arrivals,movedApproaches,
      fishingWater:dock===base.dock?base.fishingWater:shift(base.fishingWater,dock.id),
      homes:base.homes.map(select),stops:base.stops.map(select),landmarks:base.landmarks.map(select),
      door:item=>item.interaction??item.entrance??base.door(item)};
  }

  return {base,empty,compile,schema,registry,placeable,protectedIds,project,appearance,compatible,replace,scaleRange,scalable,setScales,canFlip};
})();

const publishedWorld=globalThis.SweetHomePublishedWorld;
if(publishedWorld&&!Object.hasOwn(globalThis,'SweetHomeVillageData')) globalThis.SweetHomeVillageData=publishedWorld.road;
if(publishedWorld&&!Object.hasOwn(globalThis,'SweetHomeAreaData')) globalThis.SweetHomeAreaData=publishedWorld.areas;
if(globalThis.SweetHomeVillageData) VillageLayout=VillageDocument.compile(globalThis.SweetHomeVillageData);
