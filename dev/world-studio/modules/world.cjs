'use strict';

const {randomUUID}=require('node:crypto');
const {model,inspect,areas,inspectArea,scenes,house,makeNavigation}=require('../validation.cjs');
const transfers=require('./map-transfers.cjs');

// Register only real modules. This boundary keeps transport and access checks shared.
function world({store,areaStores=new Map(),independentStores=new Map(),networkStore=null,playOrigin,token,repository=null,hasNpcFrame=()=>true}) {
  const previews=new Map();
  const areaStore=area=>area==='road'?store:independentStores.get(area)??areaStores.get(area);
  const session=(area='road')=>{
    const selected=areaStore(area);
    if(!selected) return null;
    const {draft,draftRevision,draftSavedAt,current,versions}=selected.read();
    const related=area!=='road'&&area!=='garden'?Object.fromEntries([...areaStores]
      .filter(([id])=>id!==area&&id!=='garden').map(([id,source])=>[id,publishedDocument(source)])):{};
    let git=null;
    if(repository) {
      try {
        const {bundle,revision}=repository.read();
        git={revision,network:networkStore?.read().draft?networkStore.read().draftRevision:null,document:model.independent(area)?null:area==='road'?bundle.road:bundle.areas[area]??null};
      } catch(error) {
        git={error:error.message};
      }
    }
    return {area,token,playUrl:playOrigin+'/',published:model.independent(area)&&current!=='approved'?playOrigin+'/published/'+current+'/':playOrigin+'/',boundsAnchors:boundsAnchors(area),publishedEdges:area==='road'?publishedDocument(selected)?.edges:undefined,draft,draftRevision,draftSavedAt,current,related,git,initial:model.independent(area)?model.independentDraft(area,oldDraft()):undefined,
      maps:independentStores.size?model.independentMaps:undefined,worldNames:networkStore?configuration().names:undefined,
      overlay:networkStore&&configuration().transfers.length?transfers.plan({road:oldDraft(),...mapDrafts()},configuration().transfers).overlays[area]:undefined,
      versions:versions.map(({id,date,previous})=>({id,date,previous}))};
  };
  const publishedDocument=source=>source.read().versions.find(entry=>entry.id===source.read().current).document;
  const bundle=(area,document)=>({
    road:area==='road'?document:publishedDocument(store),
    areas:Object.fromEntries([...areaStores].map(([id,source])=>[id,id===area?document:publishedDocument(source)])),
  });
  const oldDraft=()=>store.read().draft??publishedDocument(store)??model.empty();
  const mapDrafts=(area,document)=>Object.fromEntries([...independentStores].map(([id,source])=>
    [id,id===area&&document?document:source.read().draft??model.independentDraft(id,oldDraft())]));
  const names={house:'Home',road:'Old Village',
    ...Object.fromEntries(Object.entries(model.independentMaps).map(([id,data])=>[id,data.name]))};
  const mainMap=id=>id==='garden'?'house':id;
  const homeSpawn=[5.58,house.depth-1.09];
  const defaultPosition=[[290,0],[290,450],[30,150],[290,150],[550,150],[30,300],[290,300],[550,300]];
  function configuration() {
    const saved=networkStore?.read().draft;
    const catalog=Object.keys(names);
    return {
      pairs:saved?.pairs??[],enabled:Object.fromEntries(catalog.map(id=>[id,saved?.enabled?.[id]??(id==='house'||id==='road')])),
      names:{...names,...saved?.names},positions:Object.fromEntries(catalog.map((id,index)=>[id,saved?.positions?.[id]??defaultPosition[index]])),
      start:saved?.start??'house',spawn:saved?.spawn??homeSpawn,transfers:saved?.transfers??[],
    };
  }
  function boundsAnchors(area) {
    if(!networkStore) return [];
    const {pairs,start,spawn}=configuration();
    return [...(start===area?[{label:'Starting point',points:[spawn]}]:[]),
      ...pairs.flatMap(pair=>[pair.a,pair.b].filter(end=>end.area===area)
        .map(end=>({label:end.label,points:[end.at,end.arrival]})))];
  }
  const authoringHome=()=>Object.fromEntries([...areaStores].map(([id,source])=>[id,source.read().draft??publishedDocument(source)]));
  function networkInfo() {
    const settings=configuration(),docs={road:oldDraft(),...mapDrafts()},home=areas.compile('garden',authoringHome());
    const {overlays}=transfers.plan(docs,settings.transfers);
    const current=id=>model.compile(model.withTransfers(docs[id],overlays[id]),{master:true});
    const road=current('road');
    function summary(layout,point) {
      const points=values=>values.map(at=>point(at));
      return {size:[layout.width,layout.depth],min:[layout.minX??0,layout.minY??0],
        land:layout.land?points(layout.land):[{x:0,y:0},{x:layout.width,y:0},{x:layout.width,y:layout.depth},{x:0,y:layout.depth}],
        roads:(layout.paths??[]).map(path=>points(path.points)),water:(layout.waters??[]).map(points),
        objects:layout.furniture.map(item=>({x:item.x,y:item.y,w:item.w,d:item.d,asset:item.replacement??item.asset,
          size:item.size,kind:item.type,at:item.at&&point(item.at),id:item.id,flipX:item.flipX}))};
    }
    return {...settings,inventory:Object.fromEntries(Object.entries(docs).map(([id,doc])=>[id,transfers.contents(doc).map(({id,label,kind})=>({id,label,kind}))])),revision:networkStore.read().draftRevision,labels:settings.names,
      maps:{house:summary({...scenes.maps.garden,furniture:home},road.point),road:summary(road,road.point),
        ...Object.fromEntries(Object.entries(mapDrafts()).map(([id,doc])=>{
          const layout=current(id);
          return [id,summary(layout,layout.point)];
        }))}};
  }
  function prepareNetwork(area,document,settings=configuration(),{editing=false,pointOnly=false}={}) {
    const {pairs,enabled,start,spawn}=settings;
    const raw=mapDrafts(area,document);
    const roadDraft=(area==='road'&&document)||oldDraft();
    const {overlays,errors:transferErrors}=transfers.plan({road:roadDraft,...raw},settings.transfers);
    const allMaps=Object.fromEntries(Object.entries(raw).map(([id,doc])=>[id,model.withTransfers(doc,overlays[id])]));
    const fullRoad=model.withTransfers({...roadDraft,connected:undefined},overlays.road);
    const maps=Object.fromEntries(Object.entries(allMaps).filter(([id])=>enabled[id]));
    const existing=bundle(area,document);
    existing.road=enabled.road?fullRoad:{...model.empty(),region:{id:'area-inactive-road',bounds:[0,0,8,8],
      placed:[],cast:{residents:[],animals:[]}}};
    existing.areas=enabled.house||pointOnly?{...authoringHome(),...(area!=='road'&&!model.independent(area)&&document&&{[area]:document})}:{};
    const descriptor=Object.fromEntries(Object.entries(maps).map(([id,doc])=>
      [id,{name:settings.names[id],bounds:doc.region.bounds,independent:true}]));
    const habitats=new Map(),navigation=new Map(),errors=[...transferErrors],warnings=[],checks=[];
    function navFor(id) {
      if(!navigation.has(id)) {
        const nav=id==='house'?makeNavigation(house.width,house.depth,areas.compile(id,existing.areas)):
          id==='garden'?scenes.inspectGarden(areas.compile(id,existing.areas)):
          scenes.createRoad(model.compile(id==='road'?model.partition(fullRoad,'road'):allMaps[id]),{defer:true}).road;
        navigation.set(id,nav);
      }
      return navigation.get(id);
    }
    if(pointOnly) return {navFor};
    const endpoint=end=>end&&Object.hasOwn(names,mainMap(end.area))&&
      ['at','arrival'].every(key=>Array.isArray(end[key])&&end[key].length===2&&end[key].every(Number.isFinite))&&
      typeof end.label==='string'&&end.label.trim()&&end.label.length<=72&&
      (end.art===undefined||['wooden_gate','market_gate'].includes(end.art))&&
      Number.isFinite(end.reach)&&end.reach>=.45&&end.reach<=3&&['se','sw','nw','ne'].includes(end.facing);
    if(!Array.isArray(pairs)||pairs.length>100) errors.push('Provide up to 100 portal pairs.');
    else {
      const ids=new Set(),points=new Set(),origins=new Map();
      for(const [id,doc] of Object.entries(editing?allMaps:maps)) {
        const issue=model.schema(doc)[0];
        if(issue) {errors.push(settings.names[id]+': '+issue);continue;}
        const nav=navFor(id);
        for(const item of nav.furniture) if(!nav.inBounds(item.x,item.y)||!nav.inBounds(item.x+item.w,item.y+item.d)) {
          errors.push(settings.names[id]+' has an object outside its dimensions: '+item.id+'.');
        }
        for(const path of Object.values(doc.roads).concat(Object.values(doc.waterBodies??{}))) if(!path.deleted&&path.nodes.some(at=>{
          const {x,y}=model.base.point(at);
          return !nav.inBounds(x,y);
        })) errors.push(settings.names[id]+' has a road or water control outside its dimensions.');
      }
      for(const move of settings.transfers) {
        if(!overlays[move?.to]||!Array.isArray(move.at)||transferErrors.length) continue;
        if(move.to!=='road'&&model.schema(allMaps[move.to]).length) continue;
        const nav=navFor(move.to),type=model.actorKind(move.id);
        if(type==='animals'&&!habitats.has(move.to)) {
          const habitat=scenes.createRoad(model.compile(allMaps[move.to]),{defer:true});
          habitats.set(move.to,new Map(habitat.animals.map(site=>[site.id,site])));
        }
        const animal=habitats.get(move.to)?.get(move.id);
        const valid=animal?.medium==='water'?nav.inBounds(...move.at)&&!nav.onRoamingLand({x:move.at[0],y:move.at[1]}):
          type&&animal?.medium!=='air'?nav.canStand(...move.at):nav.inBounds(...move.at);
        if(!valid) {
          errors.push(move.id+' needs a valid destination position.');
        }
      }
      for(const pair of pairs) {
        if(!pair||typeof pair.id!=='string'||!/^map-[a-z0-9-]{1,64}$/.test(pair.id)||ids.has(pair.id)||
          !endpoint(pair.a)||!endpoint(pair.b)||pair.a.area===pair.b.area) {
          errors.push('Each portal needs two different maps and valid entrance and arrival coordinates.');continue;
        }
        ids.add(pair.id);
        if(!enabled[mainMap(pair.a.area)]||!enabled[mainMap(pair.b.area)]) continue;
        for(const end of [pair.a,pair.b]) {
          const nav=navFor(end.area),target={x:end.at[0],y:end.at[1],reach:end.reach},landing={x:end.arrival[0],y:end.arrival[1]};
          const key=end.area+':'+end.at.join(',');
          let origin=origins.get(end.area);
          if(!origin) {
            const arrival={road:'farmGate',house:'entry',garden:'porch'}[end.area];
            origin=arrival?scenes.arrival(end.area,arrival,null,nav):landing;
            origins.set(end.area,origin);
          }
          if(points.has(key)||!origin||!nav.canStand(...end.at)||!nav.canStand(...end.arrival)||
            !nav.canInteract(landing,target)||nav.findPath(origin,target,null,target)===null) {
            errors.push(end.label+' in '+settings.names[mainMap(end.area)]+' needs a distinct, reachable entrance and safe arrival.');
          } else checks.push(end.label+' in '+settings.names[mainMap(end.area)]);
          points.add(key);
        }
      }
    }
    const editorLocation=area==='garden'||Object.hasOwn(names,area)?area:'house';
    const startId=editing?start:(enabled[mainMap(editorLocation)]?editorLocation:start);
    const spawnZone=startId==='house'?'house':startId==='garden'?'garden':'road';
    const nav=navFor(Object.hasOwn(names,startId)||startId==='garden'?startId:'house');
    const room=area!==editorLocation&&startId==='house'?areas.bounds(area):null;
    const roomPoint=room&&nav.nearbyStanding({x:room[0]+room[2]/2,y:room[1]+room[3]/2},null,2);
    const acceptedSpawn=roomPoint||(startId===start?{x:spawn[0],y:spawn[1]}:
      model.independent(startId)?nav.nearbyStanding({x:nav.minX+Math.min(5,nav.width/2),
        y:nav.minY+Math.min(10,nav.depth/2)},null,4):scenes.arrival(startId,{road:'farmGate',garden:'porch',house:'entry'}[startId],null,nav));
    const first=acceptedSpawn&&nav.canStand(acceptedSpawn.x,acceptedSpawn.y)?acceptedSpawn:null;
    const companion=first&&nav.nearbyStanding(first,first,7);
    if(!first||!companion) errors.push('Choose a clear starting point with room for both characters.');
    const activePairs=pairs.filter(pair=>enabled[mainMap(pair?.a?.area)]&&enabled[mainMap(pair?.b?.area)]);
    return {result:{ok:!errors.length,errors,warnings,checks},payload:{...existing,maps,network:{
      areas:descriptor,pairs:activePairs,enabled,names:settings.names,spawn:companion&&[first,companion].map(point=>({...point,zone:spawnZone,facing:'se',
        ...(model.independent(startId)&&{district:startId})})),
    },start:startId,spawn:companion&&[first,companion].map(point=>({...point,zone:spawnZone,facing:'se',
      ...(model.independent(startId)&&{district:startId})}))}};
  }
  function addPreview(payload) {
    const id=randomUUID();
    previews.set(id,payload);
    while(previews.size>12) previews.delete(previews.keys().next().value);
    return [200,{url:playOrigin+'/draft/'+id+'/'}];
  }
  const savedFor=(source,body)=>source&&typeof body.expectedDraft==='string'&&
    source.draftRevision===body.expectedDraft&&JSON.stringify(source.draft)===JSON.stringify(body.document);
  const saveFirst=[409,{error:'The draft changed since saving. Save the current draft and try publishing again.'}];
  const actions={
    'map-network':()=>networkStore?[200,networkInfo()]:[404,{error:'Map network unavailable.'}],
    'portal-point':body=>{
      const area=body.map;
      if(!networkStore||!Object.hasOwn(names,mainMap(area))||!Array.isArray(body.at)||body.at.length!==2||
        !body.at.every(value=>Number.isFinite(value))) return [422,{error:'Choose a point on a map.'}];
      const {navFor}=prepareNetwork(area,null,configuration(),{pointOnly:true});
      const nav=navFor(area),[x,y]=body.at;
      if(!nav.canStand(x,y)) return [422,{error:'Choose walkable ground. Save map edits first if you just changed its terrain.'}];
      const reach=1.15,target={x,y,reach};
      for(const [dx,dy,facing] of [[.68,0,'se'],[0,.68,'sw'],[-.68,0,'nw'],[0,-.68,'ne'],[0,0,'se']]) {
        const px=Math.round((x+dx)*100)/100,py=Math.round((y+dy)*100)/100;
        if(nav.canStand(px,py)&&nav.canInteract({x:px,y:py},target)) {
          return [200,{area,at:[x,y],arrival:[px,py],reach,facing}];
        }
      }
      return [422,{error:'Leave room near the entrance for a clear arrival.'}];
    },
    'save-map-network':body=>{
      if(!networkStore) return [404,{error:'Map network unavailable.'}];
      const {enabled,names:labels,positions,start,spawn,pairs,transfers:moves}=body;
      const point=value=>Array.isArray(value)&&value.length===2&&value.every(n=>Number.isFinite(n)&&Math.abs(n)<=10000);
      if(!Array.isArray(moves)||moves.length>100||!Array.isArray(pairs)||!Object.keys(names).every(id=>typeof enabled?.[id]==='boolean'&&
        typeof labels?.[id]==='string'&&labels[id].trim().length>0&&labels[id].length<=50&&point(positions?.[id]))||
        !Object.hasOwn(names,start)||!enabled[start]||!point(spawn)) return [422,{error:'Enable a starting map and choose a valid name, card position and spawn point.'}];
      const settings={enabled,names:labels,positions,start,spawn,pairs,transfers:moves};
      const {result}=prepareNetwork(start,null,settings,{editing:true});
      if(!result.ok) return [422,{error:result.errors.join(' ')}];
      if(!networkStore.saveDraft(settings,body.revision)) return [409,{error:'The world changed. Reopen the overview.'}];
      return [200,networkInfo()];
    },
    'preview-map-network':body=>{
      if(!networkStore) return [404,{error:'Map network unavailable.'}];
      const settings=configuration(),start=body.start??settings.start;
      if(!settings.enabled[mainMap(start)]) return [422,{error:'Enable this map before playing it.'}];
      const {result,payload}=prepareNetwork(start);
      return result.ok?addPreview(payload):[422,{error:result.errors.join(' ')}];
    },
    'publish-repository':body=>{
      if(!repository) return [403,{error:'Open Studio with its main project store to write Git files.'}];
      const area=body.area??'road',selected=areaStore(area);
      if(!selected) return [404,{error:'Unknown World Studio area.'}];
      if(!savedFor(selected.read(),body)) return saveFirst;
      let networkPayload;
      if(networkStore?.read().draft) {
        if(body.networkRevision!==networkStore.read().draftRevision) return [409,{error:'Connections changed. Reopen Studio before publishing.'}];
        const settings=configuration();
        const {result,payload}=prepareNetwork(settings.start,null,settings);
        if(!result.ok) return [422,{...result,error:result.errors.join(' ')}];
        networkPayload=payload;
      }
      return repository.publish({...body,area,networkPayload});
    },
  };
  for(const action of ['save','validate','preview','publish','restore']) actions[action]=body=>{
    const area=body.area??'road',selected=areaStore(area);
    if(!selected) return [404,{error:'Unknown World Studio area.'}];
    const state=selected.read();
    const independent=model.independent(area);
    const verify=document=>independent?prepareNetwork(area,document,configuration(),{editing:true}).result:area==='road'?inspect(document,{previousEdges:body.previousEdges??state.draft?.edges,areas:bundle(area,document).areas}):inspectArea(document,bundle(area,document).areas);
    if(action==='restore') {
      if(state.current!==body.expected) return [409,{error:'Published version changed. Reload Studio.'}];
      if(body.confirm!=='RESTORE') return [403,{error:'Confirm restoration explicitly.'}];
      const previous=state.versions.find(entry=>entry.id===body.version);
      if(!previous||previous.id===state.current) return [400,{error:'Choose a different published version.'}];
      const result=previous.document&&verify(previous.document);
      if(result&&!result.ok) return [422,{...result,error:'The restored version conflicts with the current map.'}];
      selected.addVersion(previous.document,'pre-restore');
      return [200,session(area)];
    }
    const document=body.document;
    const errors=independent?model.independentSchema(document,area):area==='road'?model.schema(document):document?.area!==area?['Document belongs to another area.']:areas.schema(document);
    if(errors.length) return [422,{error:errors.join('\n')}];
    if(area==='road'&&action!=='save'&&Object.values(document.residents).some(resident=>
      resident.motion?.mode==='animated'&&Object.values(resident.motion.walk??{}).flat().some(id=>!hasNpcFrame(id)))) {
      return [422,{error:'Reimport the PNGs referenced by this NPC draft before previewing or publishing.'}];
    }
    if(action==='save') {
      try {
        if(!selected.saveDraft(document,body.expectedDraft)) {
          return [409,{error:'The saved draft changed. Export your edits from Versions before loading the latest saved draft.'}];
        }
      } catch(error) {
        if(['EACCES','EPERM','EROFS'].includes(error.code)) {
          return [500,{error:'Studio cannot write to its local draft folder. Check the folder’s write permissions, then try again.'}];
        }
        if(['ENOSPC','EDQUOT'].includes(error.code)) {
          return [507,{error:'Studio ran out of space for the draft. Free disk space, then try again.'}];
        }
        throw error;
      }
      const {draftRevision,draftSavedAt}=selected.read();
      return [200,{saved:true,draftRevision,draftSavedAt}];
    }
    if(action==='validate') {
      if(body.checkBounds&&(independent||area==='road')) {
        const box=document.region?.bounds??model.villageBox(document.edges);
        const blocked=boundsAnchors(area).filter(({points})=>points.some(([x,y])=>!model.containsTile(box,{x,y},.32)));
        if(blocked.length) return [200,{ok:false,errors:blocked.map(({label})=>label+' would be outside the playable frame.'),warnings:[],checks:[]}];
      }
      return [200,verify(document)];
    }
    if(action==='preview') {
      if(networkStore&&(independent||networkStore.read().draft?.enabled)) {
        const settings=configuration();
        if(!settings.enabled[mainMap(model.independent(area)?area:area==='road'?'road':'house')]) {
          return [422,{error:'Enable this map in World Overview before previewing.'}];
        }
        const {result,payload}=prepareNetwork(area,document);
        return result.ok?addPreview(payload):[422,{error:result.errors.join(' ')}];
      }
      const result=area==='road'&&!document.connected?null:verify(document);
      if(result&&!result.ok) return [422,{...result,error:'Fix route and collision checks before playing this draft.'}];
      return addPreview({...bundle(area,document),start:area});
    }
    if(!savedFor(state,body)) return saveFirst;
    if(state.current!==body.expected) return [409,{error:'Published version changed. Reload Studio.'}];
    const priorEdges=area==='road'?publishedDocument(selected)?.edges:undefined;
    if(body.confirm!=='PUBLISH'||area==='road'&&model.shrinks(document.edges,priorEdges)&&body.shrink!==true) {
      return [403,{error:'Confirm publishing and any map shrink explicitly.'}];
    }
    const result=area==='road'?inspect(document,{previousEdges:priorEdges}):verify(document);
    if(!result.ok) return [422,{...result,error:'Fix the routes marked as errors before publishing.'}];
    selected.addVersion(document,'pre-publication');
    return [200,{...session(area),validation:result}];
  };
  return {session,actions,previews,published:()=>store.read().current,
    version:id=>{
      if(previews.has(id)) return previews.get(id);
      const publication=store.read().versions.find(entry=>entry.id===id);
      if(publication) return bundle('road',publication.document);
      for(const [area,source] of independentStores) {
        const version=source.read().versions.find(entry=>entry.id===id&&entry.document);
        if(!version) continue;
        const settings=configuration();
        if(!settings.enabled[area]) return undefined;
        const {result,payload}=prepareNetwork(area,version.document,settings);
        return result.ok?payload:undefined;
      }
    }};
}
module.exports={world};
