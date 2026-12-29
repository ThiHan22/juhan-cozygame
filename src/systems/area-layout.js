'use strict';

// Room documents partition the existing house. They never create another scene or save slot.
const AreaLayout = (() => {
  const names={road:'Village Road',garden:'Farmyard',house:'My Home',living:'Living Room',
    bedroom:'Bedroom',kitchen:'Kitchen',laundry:'Laundry',bathroom:'Bathroom'};
  const outdoor=area=>area==='road'||area==='garden';
  const zone=area=>outdoor(area)?area:'house';
  const rooms={};
  function captureRooms(layout,width,depth,partition) {
    for(const {id,x,y,w,d} of layout) rooms[id]=[x,y,w,d];
    rooms.bathroom=[partition.x,partition.y,width-partition.x,depth-partition.y];
  }
  const bounds=area=>rooms[area];
  const contains=([x,y,w,d],a,b)=>a>=x&&a<x+w&&b>=y&&b<y+d;
  const areaOf=(x,y)=>rooms.bathroom&&contains(rooms.bathroom,x,y)?'bathroom':
    Object.keys(rooms).find(id=>id!=='bathroom'&&contains(rooms[id],x,y));
  const office=area=>Object.hasOwn(names,area)&&area!=='road';
  const gardenProtected=new Set(['cottage','pond','pond-deck','porch-steps','broken-rail']);
  const houseProtected=new Set(['bedroom-divider','hall-divider','utility-divider','bathroom-partition',
    'bathroom-entry-left','bathroom-entry-right','bathroom-door','bathroom-toilet','bath-bucket','washstand',
    'dining-table','dining-stool','dining-chair-east','sink','stove']);
  const scaleTypes=new Set(['tropical','landscape-plant','outdoor-pot','fence','flowers','water-jar','road-bench','studio-sprite']);
  const optionalTypes=new Set(['landscape-plant','outdoor-pot','flowers','studio-sprite','plant']);
  const interiorAssets={plant:{type:'plant',w:.54,d:.54,color:'terracotta'},
    table:{type:'table',w:.94,d:1.45},bedside:{type:'bedside',w:1,d:1},
    chest:{type:'chest',w:1.55,d:.94},hamper:{type:'hamper',w:.67,d:.64}};
  const mirrorProps=new Set(['bamboo_fence','wooden_gate','clay_pots','drying_rack','firewood_storage',
    'wooden_bench','water_well','lantern','clothesline','tea_seating']);
  const mirrorTypes=new Set(['tropical','landscape-plant','outdoor-pot','water-jar','flowers','fence','road-bench',
    'plant','table','chest','hamper','storage','shed']);
  function mirrorable(item,asset=item?.asset) {
    if(!item) return false;
    if(asset) {
      const [,group,name]=asset.split('/');
      return group==='nature'||group==='buildings'&&(/^(house_|field_house$)/).test(name)||
        group==='village-props'&&mirrorProps.has(name);
    }
    return mirrorTypes.has(item.type)||item.type==='production'&&
      ['riceMill','riceGrinder','noodlePress','oilPress'].includes(item.equipment);
  }
  // Screen X is proportional to logical x minus y. Reflection exchanges offsets
  // on those axes, including the full rectangular collision footprint.
  const mirrorBox=(box,anchor)=>({...box,x:anchor.x+box.y-anchor.y,y:anchor.y+box.x-anchor.x,w:box.d,d:box.w});
  const mirrorPoint=(point,anchor)=>({...point,x:anchor.x+point.y-anchor.y,y:anchor.y+point.x-anchor.x});
  const center=item=>({x:item.x+item.w/2,y:item.y+item.d/2});
  function mirrorDrawing(ctx,x,draw) {
    ctx.save();
    ctx.translate(2*x,0);
    ctx.scale(-1,1);
    try {draw();} finally {ctx.restore();}
  }
  const geometry=({x,y,w,d,scale,replacement,flipX})=>({x,y,w,d,scale,replacement,flipX});
  const templates={};
  function capture(scene,furniture) {
    templates[scene]??=furniture.map(item=>({...item}));
  }
  const baseFor=area=>(templates[zone(area)]??[]).filter(item=>owns(area,item));
  function owns(area,item) {
    if(area==='garden') return true;
    if(area==='house') return false;
    return areaOf(item.x+item.w/2,item.y+item.d/2)===area;
  }
  function permissions(area,item) {
    const movable=!!item&&owns(area,item)&&(
      area==='garden'?!gardenProtected.has(item.id)&&item.type!=='plot':!houseProtected.has(item.id));
    const supplied=!!item?.id.startsWith('studio-');
    return {movable,flip:movable&&mirrorable(item),scale:movable&&(area==='garden'?scaleTypes.has(item.type):supplied||item.type==='plant'),
      remove:movable&&(supplied||optionalTypes.has(item.type)),critical:movable&&!supplied&&!optionalTypes.has(item.type)&&
        item.type!=='tropical'&&item.type!=='fence'&&item.type!=='studio-sprite'};
  }
  const record=value=>!!value&&typeof value==='object'&&!Array.isArray(value);
  const keys=(value,allowed)=>record(value)&&Object.keys(value).every(key=>allowed.includes(key));
  const number=(value,min,max)=>Number.isFinite(value)&&value>=min&&value<=max;
  const pt=(value,min=-1,max=50)=>Array.isArray(value)&&value.length===2&&value.every(n=>number(n,min,max));
  const empty=area=>({area,version:1,objects:{},added:[],paths:{},portals:{},ground:undefined,visuals:undefined,background:undefined,forest:undefined,showBounds:undefined,water:undefined,movement:undefined,light:undefined});
  function asset(area,id) {
    if(typeof id!=='string') return null;
    if(area!=='garden') return area==='house'||!Object.hasOwn(interiorAssets,id)?null:interiorAssets[id];
    if(typeof SweetHomePackData==='undefined'||!/^village-final\/(?:nature|village-props|buildings)\//.test(id)) return null;
    const art=SweetHomePackData.assets[id];
    if(!art||art.kind!=='sprite') return null;
    const building=id.includes('/buildings/');
    const [w,d]=building?[3.2,2.75]:[.55,.55];
    return {type:'studio-sprite',asset:id,w,d,size:building?154:48,blocks:()=>building};
  }
  const exteriorLibrary=()=>Object.keys(SweetHomePackData.assets).filter(id=>asset('garden',id));
  const interiorLibrary=()=>Object.keys(interiorAssets);
  function artCompatible(area,item,id) {
    if(!asset(area,id)) return false;
    if(item.type==='studio-sprite') return item.asset.split('/')[1]===id.split('/')[1];
    const family={banana:'banana',mango:'mango',palm:'coconut',bamboo:'bamboo',padauk:'padauk_bloom',hibiscus:'hibiscus_bloom'}[item.species];
    return !!family&&(item.type==='tropical'||item.type==='landscape-plant')&&
      id.startsWith('village-final/nature/')&&(id.endsWith('/'+family)||id.split('/').at(-1).startsWith(family+'_')&&!id.includes('depleted'));
  }
  function withPatch(item,patch) {
    if(!patch) return {...item};
    const scale=patch.scale??1;
    const [x,y]=patch.at??[item.x+item.w/2,item.y+item.d/2];
    const object={...item,x:x-item.w*scale/2,y:y-item.d*scale/2,w:item.w*scale,d:item.d*scale};
    if(item.scale||patch.scale) object.scale=(item.scale??1)*scale;
    if(item.size) object.size=item.size*scale;
    if(patch.replacement) {
      if(item.type==='studio-sprite') object.asset=patch.replacement;
      else object.replacement=patch.replacement;
    }
    return patch.flipX?{...mirrorBox(object,{x,y}),flipX:true}:object;
  }
  function add(area,entry) {
    const setup=asset(area,entry.asset);
    return withPatch({...setup,id:entry.id,x:0,y:0},entry.patch);
  }
  function compile(scene,documents) {
    const docs=Object.values(documents??{}).filter(doc=>doc&&office(doc.area)&&zone(doc.area)===scene);
    const extras=docs.flatMap(doc=>doc.added.map(entry=>add(doc.area,entry)));
    const furniture=(templates[scene]??[]).flatMap(item=>{
      const doc=docs.find(doc=>owns(doc.area,item)),patch=doc?.objects[item.id];
      return patch?.deleted?[]:[withPatch(item,patch)];
    });
    return [...furniture,...extras];
  }
  const portalIds=new Set(['house-door','yard-gate']);
  function schema(doc) {
    if(!keys(doc,Object.keys(empty('garden')))||doc.version!==1||!office(doc.area)) return ['Unsupported area document.'];
    const {area}=doc;
    const invalid=[];
    if(doc.movement!==undefined&&!MovementSettings.valid(doc.movement)) invalid.push('Invalid movement settings.');
    if(doc.water!==undefined&&!WaterSettings.valid(doc.water,area)) invalid.push('Invalid water settings.');
    const float=(value,min,max)=>value===undefined||number(value,min,max);
    if(!float(doc.light,0,1.5)||doc.background!==undefined&&(area!=='garden'||!EnvironmentPreview.validBackground(doc.background))||
      doc.visuals!==undefined&&!EnvironmentPreview.valid(doc.visuals)||
      doc.showBounds!==undefined&&(area!=='garden'||typeof doc.showBounds!=='boolean')||
      doc.forest!==undefined&&(area!=='garden'||!EnvironmentPreview.validForest(doc.forest))) invalid.push('Invalid environment settings.');
    function validPatch(item,patch,create=false) {
      const possible=permissions(area,item);
      if(!keys(patch,['at','scale','deleted','replacement','flipX'])||!possible.movable||
        patch.flipX!==undefined&&(typeof patch.flipX!=='boolean'||patch.flipX&&!mirrorable(item,patch.replacement??item.asset))||
        patch.deleted!==undefined&&(typeof patch.deleted!=='boolean'||!possible.remove||create)||
        patch.scale!==undefined&&(!possible.scale||!number(patch.scale,.25,3))||
        patch.replacement!==undefined&&!artCompatible(area,item,patch.replacement)||
        patch.at!==undefined&&!pt(patch.at)||create&&!patch.at) return false;
      const result=withPatch(item,patch);
      const [x,y,w,d]=area==='garden'?[0,0,46,38]:bounds(area);
      return result.x>=x-.001&&result.y>=y-.001&&result.x+result.w<=x+w+.001&&result.y+result.d<=y+d+.001&&
        (area==='garden'||areaOf(result.x+result.w/2,result.y+result.d/2)===area);
    }
    const known=new Map(baseFor(area).map(item=>[item.id,item]));
    if(!record(doc.objects)) invalid.push('Invalid object edits.');
    else for(const [id,patch] of Object.entries(doc.objects)) {
      if(!known.has(id)||!validPatch(known.get(id),patch)) invalid.push('Invalid or protected object: '+id);
    }
    const ids=new Set();
    if(!Array.isArray(doc.added)||doc.added.length>200) invalid.push('Invalid additional objects.');
    else for(const entry of doc.added) {
      const sprite=asset(area,entry?.asset);
      const sample=sprite&&{...sprite,id:entry.id,x:entry.patch?.at?.[0],y:entry.patch?.at?.[1]};
      if(!keys(entry,['id','asset','patch'])||typeof entry.id!=='string'||!/^studio-[a-z0-9-]{1,68}$/.test(entry.id)||
        !sprite||ids.has(entry.id)||!validPatch(sample,entry.patch,true)) invalid.push('Invalid new object.');
      else ids.add(entry.id);
    }
    if(doc.ground!==undefined&&(area!=='garden'||!Array.isArray(doc.ground)||doc.ground.length>80||
      !doc.ground.every(patch=>keys(patch,['surface','at','w','d'])&&['grass','dirt'].includes(patch.surface)&&
        pt(patch.at,0,46)&&number(patch.w,.5,10)&&number(patch.d,.5,10)&&
        patch.at[0]-patch.w/2>=0&&patch.at[0]+patch.w/2<=46&&patch.at[1]-patch.d/2>=0&&patch.at[1]+patch.d/2<=38))) {
      invalid.push('Invalid Farmyard surface patches.');
    }
    if(!record(doc.paths)||!record(doc.portals)) invalid.push('Invalid path and portal edits.');
    else {
      for(const [id,path] of Object.entries(doc.paths)) {
        if(area!=='garden'||!/^([0-9]|1[0-9])$/.test(id)||!keys(path,['nodes','width'])||
          !number(path.width,12,75)||!Array.isArray(path.nodes)||path.nodes.length<2||path.nodes.length>30||
          !path.nodes.every(node=>pt(node,0,46)&&node[1]<=38)) invalid.push('Invalid Farmyard path: '+id);
      }
      for(const [id,at] of Object.entries(doc.portals)) {
        if(area!=='garden'||!portalIds.has(id)||!pt(at,0,46)||at[1]>38) invalid.push('Invalid portal interaction: '+id);
      }
    }
    return invalid;
  }
  const initial=()=>globalThis.SweetHomeAreaData??{};
  return {names,outdoor,zone,bounds,areaOf,office,captureRooms,capture,baseFor,owns,permissions,empty,asset,exteriorLibrary,
    interiorLibrary,artCompatible,compile,schema,initial,geometry,mirrorable,mirrorBox,mirrorPoint,center,mirrorDrawing};
})();
