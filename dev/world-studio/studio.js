'use strict';

(async () => {
  const el=id=>document.getElementById(id);
  const text=(tag,value,className)=>{
    const node=document.createElement(tag);
    node.textContent=value;
    if(className) node.className=className;
    return node;
  };
  const clone=value=>structuredClone(value);
  const element=(tag,attrs={})=>Object.assign(document.createElement(tag),attrs);
  const title=id=>id.split('/').at(-1).replace(/[_-]/g,' ').replace(/\b\w/g,letter=>letter.toUpperCase());
  const dataName=item=>item.name??title(item.id);
  const round=n=>Math.round(n*100)/100;
  const message=(value,error=false)=>{
    el('message').textContent=value;
    el('message').classList.toggle('error',error);
  };
  function errors(error) { message(error.message,true); }

  async function scriptList() {
    const result=await fetch('/game-entry.html');
    if(!result.ok) throw Error('Start Studio using the local World Studio command.');
    const html=new DOMParser().parseFromString(await result.text(),'text/html');
    const scripts=[...html.querySelectorAll('script[src]')].map(script=>script.getAttribute('src'));
    const scenes=scripts.findIndex(script=>script.startsWith('src/systems/scenes.js'));
    if(scenes<0) throw Error('The shared game entry is missing its scene script.');
    if(!scripts.some(src=>src.startsWith('src/systems/village-document.js'))) throw Error('The shared game entry is missing its world loader.');
    // Deferred dynamic imports are sequential so classic-script bindings match the game.
    for(const url of scripts.filter(path=>/^(src|assets)\//.test(path)&&!/^src\/main\.js/.test(path)&&path!=='assets/world/published-map.js')) {
      await new Promise((resolve,reject)=>{
        const script=element('script',{src:'/'+url,onload:resolve,onerror:()=>reject(Error('Could not load '+url))});
        document.head.append(script);
      });
    }
  }

  let area='road',session,expectedDraft,workflowBusy=null;
  async function api(action,body,retry=true) {
    const path=action==='session'&&area!=='road'?'session/'+area:action;
    let response;
    try {
      response=await fetch('/studio/'+path,body===undefined?undefined:{
        method:'POST',headers:{'Content-Type':'application/json','X-World-Studio':session.token},body:JSON.stringify({...body,area}),
      });
    } catch {
      throw Error('Could not reach the local Studio server. Open the World Studio launcher and try again.');
    }
    const value=await response.json().catch(()=>null);
    if(!value) throw Error('The local Studio server returned an invalid response. Restart it with the launcher and try again.');
    if(body!==undefined&&response.status===403&&retry&&value.error==='Studio authorization required.') {
      // A restart rotates the process token, but the original draft revision still governs writes.
      session.token=(await api('session')).token;
      return api(action,body,false);
    }
    if(!response.ok) {
      if(value.checks) showValidation(value);
      throw Error(value.error??'The local request failed.');
    }
    return value;
  }
  try {
    if(typeof StudioPanels==='undefined') throw Error('World Studio could not load panels.js.');
    if(typeof StudioAreaEditor==='undefined') throw Error('World Studio could not load area-editor.js.');
    [session]=await Promise.all([api('session'),scriptList()]);
    if(session.area!=='road') throw Error('Open the desktop launcher to update the running World Studio server.');
    expectedDraft=session.draftRevision;
  } catch(error) {
    el('map-size').textContent='Studio startup failed';
    errors(error);
    console.error(error);
    return;
  }

  const panels=StudioPanels.attach();
  const base=VillageDocument.base;
  const baseline=WorldScenes.createRoad(base);
  const canvas=el('world'),stage=el('stage'),ctx=canvas.getContext('2d');
  const viewport=GameViewport.attach(stage,canvas,el('markers'),base.view,null,{objectDrag,overviewMinScale:.01});
  const state={outdoors:OutdoorProgress.initial(),farm:Farm.initial(),fishing:{attempt:null},people:[],washing:[],
    done:new Set(Housekeeping.work.map(item=>item.id)),plantResources:PlantResources.restore(null,WorldScenes.plants,1),
    clothing:Laundry.restore(null,1),carriedItems:CarryItems.restore(null,new Set()),kitchen:Kitchen.initial(),
    plates:Plates.initial(),bathroom:Bathroom.restore(null),lucky:Lucky.initial(),production:Production.initial(),upgrades:Upgrades.initial()};
  const original=new Map(base.furniture.map(item=>[item.id,item]));
  const workspaces=new Map();
  const standalone=()=>VillageDocument.independent(area);
  const outdoorEditor=()=>area==='road'||standalone();
  let worldNames=session.worldNames??{};
  const mapName=id=>worldNames[id]??VillageDocument.independentMaps[id]?.name??AreaLayout.names[id];
  const empty=()=>standalone()?VillageDocument.independentDraft(area):outdoorEditor()?VillageDocument.empty():AreaLayout.empty(area);
  const areaEditor=StudioAreaEditor.attach({canvas,viewport,getArea:()=>area,getDocument:()=>doc,getSession:()=>session,
    change,message,point:event=>eventPoint(event),getTool:()=>tool,verify:document=>api('validate',{document})});
  let doc=session.draft??session.git?.document??VillageDocument.empty(),layout=base,road,simulations=[],actorMaps=new Map(),residentPreview,animalPreview,residents,animals,viewingHome=false,homeBackdrop;
  let scalePreview=null,visualPreview=null,waterPreview=null;
  let demonstration=false,walkStarted=null,walkSegments=[],walkLength=0;
  const prefersStill=matchMedia('(prefers-reduced-motion: reduce)');
  let selection=new Set(),entries=new Map(),tool='select',placementAsset=null,ghost=null;
  let terrainType='land',builderPreview=null,sketch=[],cacheKey='',cameraKey='';
  let connectedGardenBackdrop=null,connectedGardenDoc,connectedHouseBackdrop=null;
  const areaNavigation=new Map();
  const connectedEditor=ConnectedStudio.attach({
    root:()=>el('terrain-controls'),getDoc:()=>doc,change,
    hint:value=>{el('canvas-hint').textContent=value;},
    navigation:id=>areaNavigation.get(id)??WorldScenes.maps[id],
    verify:document=>api('validate',{document}),
    snap:()=>el('snap').checked,
    included:vertices=>{
      const includes=point=>VillageDocument.insidePolygon(vertices,base.point(point),true);
      return [...[...entries.values()].filter(entry=>entry.kind!=='portal'&&includes(at(entry)))
        .map(entry=>entry.record.pet?.name??dataName(entry.record)),
        ...layout.paths.flatMap((path,i)=>path.points.some(includes)?['Road '+(i+1)]:[]),
        ...layout.waterFeatures.flatMap(body=>body.polygon.some(includes)||
          vertices.some(([x,y])=>layout.contains(body.polygon,...VillageDocument.project({x,y})))?[title(body.kind)]:[])];
    },
    zoom:Object.assign(frame=>{viewport.setView({...layout.view,overview:frame,bounds:frame});viewport.overview();},{scale:viewport.scale}),
    drawHouse:(context,frame)=>{
      connectedHouseBackdrop??=HouseArt.backdrop('house');
      HouseArt.frameBase(context,'house',frame,connectedHouseBackdrop);
      HouseArt.dynamic(context,state,[],null,[],previous,'house',0,0);
    },
    drawGarden:(context,frame)=>{
      if(!connectedGardenBackdrop) {
        HouseArt.refreshGardenDepth();
        connectedGardenBackdrop=HouseArt.backdrop('garden');
      }
      const look=WorldLighting.sample(visualSettings().previewMinute??660);
      HouseArt.frameBase(context,'garden',frame,connectedGardenBackdrop,connectedGardenDoc?.background,connectedGardenDoc?.forest);
      HouseArt.dynamic(context,{...state,worldFrame:frame,lighting:look,lamps:look.lamps>.37,
        environment:visualSettings(),environmentGlobal:true,waterSettings:connectedGardenDoc?.water},
        [],null,[],previous,'garden',look.lamps,0);
    },report:value=>value instanceof Error?errors(value):message(value),
  });
  const geometryTool=()=>['terrain','water','roads'].includes(tool);
  let undo=[],redo=[],saved=JSON.stringify(session.draft??session.git?.document??VillageDocument.empty()),sampled=null;
  const workflowByArea=new Map();
  const workflowSteps=['save','validate','open-preview','publish-repository'];
  const workflowInstructions={
    save:'Save your changes to the local draft.',
    validate:'Validate the saved draft to check routes and crossings.',
    'open-preview':'Open Play Draft and review the area in the game.',
    'publish-repository':'Review the preview, then confirm publishing to your Git files.',
  };
  const workflowLoading={save:'Saving…',validate:'Validating…','open-preview':'Opening…','publish-repository':'Publishing…'};
  const workflowSuccess={save:'Saved',validate:'Passed','open-preview':'Opened','publish-repository':'Published'};
  function flow() {
    if(!workflowByArea.has(area)) workflowByArea.set(area,{});
    return workflowByArea.get(area);
  }
  const dirty=()=>JSON.stringify(doc)!==saved||!!pendingProperties()?.pending();
  function invalidateWorkflow() {
    const state=flow();
    state.validated=state.previewed=state.published=false;
    state.error=null;
    state.validation=null;
    el('validation-status').textContent='Validation pending';
    renderValidationReport();
  }
  function updateWorkflow() {
    const state=flow(),hasSaved=!!session.draft&&!dirty();
    const recommendation=!hasSaved?'save':!state.validated?'validate':!state.previewed?'open-preview':
      !state.published?'publish-repository':null;
    const complete=[hasSaved,state.validated,state.previewed,state.published];
    for(const [i,step] of workflowSteps.entries()) {
      const button=el(step),active=workflowBusy===step;
      const status=active?'loading':state.error?.step===step?'error':complete[i]?'success':'pending';
      button.dataset.state=status;
      button.disabled=!!workflowBusy||(step==='publish-repository'&&!session.git?.revision);
      button.setAttribute('aria-busy',String(active));
      if(step===(workflowBusy??recommendation)) button.setAttribute('aria-current','step');
      else button.removeAttribute('aria-current');
      button.querySelector('small').textContent=status==='loading'?workflowLoading[step]:status==='error'?'Try again':
        status==='success'?'✓ '+workflowSuccess[step]:step==='publish-repository'&&!session.git?.revision?'Unavailable':'Pending';
    }
    el('workflow-next').classList.toggle('error',!!state.error&&!workflowBusy);
    el('workflow-next').textContent=workflowBusy?(state.detail??workflowLoading[workflowBusy]):state.error?.message??
      (recommendation==='publish-repository'&&!session.git?.revision?'Preview opened. Git publishing requires the main World Studio launcher.':
        recommendation?workflowInstructions[recommendation]:'Git files are ready to review in GitHub Desktop.');
    const lastSave=el('workflow-last-save').querySelector('time');
    if(session.draftSavedAt) {
      lastSave.dateTime=session.draftSavedAt;
      lastSave.textContent=new Date(session.draftSavedAt).toLocaleString([],{
        month:'short',day:'numeric',hour:'numeric',minute:'2-digit',second:'2-digit',
      });
    } else {
      lastSave.removeAttribute('datetime');
      lastSave.textContent=session.draft?'Time unavailable':'—';
    }
  }
  function keepInspector() {
    if(!pendingProperties()?.pending()) return true;
    message('Apply the Inspector properties or save the draft before continuing.',true);
    return false;
  }
  let placementWarnings=new WeakMap();
  const visibility=new Map();
  const metrics={render:[],frame:[]};
  const stageHints={
    select:'Click to select. Shift-click adds to the selection. Drag an object or pan empty ground.',
    hand:'Drag to pan. Use the zoom buttons or Ctrl/⌘ + wheel to zoom.',
    place:'Choose an asset, then click the map. Press Escape to return to Select.',
    terrain:'Drag a control point or click with the selected terrain operation.',
    roads:'Draw a road or drag a control point. Use Pan to move around the map.',
    water:'Draw water or drag a shoreline or channel control point.',
    scale:'Preview category sizes and compare with the current draft.',
    background:'Drag the image or a corner to resize it. Drag the horizon guide to align it.',
    forest:'Paint decorative vegetation outside the playable frame.',
    bounds:'Drag a handle to resize, or drag the center grip to move the frame.',
    connections:'Edit outdoor boundaries and link named entrances.',
    portal:'Click walkable ground to place an entrance.',
  };

  function category(id) {
    const [,group,name]=id.split('/');
    if(name==='lantern') return 'Lighting sources';
    if(name==='wooden_gate'||name==='market_gate') return 'Portals';
    if(group==='buildings') {
      if(name.includes('school')||name.includes('monastery')) return 'School and monastery';
      return name.startsWith('house_')||name==='field_house'?'Residential buildings':'Shops';
    }
    return ({
      nature:'Trees and vegetation','terrain-roads':'Terrain and roads','water-river':'Water and shorelines',
      'bridges-docks':'Bridges and docks','village-props':'Village props',npc:'NPCs',animals:'Animals',
    })[group]??'Village props';
  }
  const categories=['Residential buildings','Shops','School and monastery','Trees and vegetation','Terrain and roads',
    'Water and shorelines','Bridges and docks','Village props','NPCs','Animals','Lighting sources','Portals'];
  const villageLibrary=Object.entries(SweetHomePackData.assets).filter(([id])=>VillageDocument.registry(id))
    .map(([id,art])=>({id,...art,category:category(id),name:title(id)}));
  let library=villageLibrary,libraryLimit=30;
  const areaLibrary=()=>outdoorEditor()?villageLibrary:area==='garden'?villageLibrary.filter(item=>AreaLayout.asset(area,item.id)):
    area==='house'?[]:AreaLayout.interiorLibrary().map(id=>({id,name:title(id),category:'Furniture'}));
  function changeLibrary() {
    library=areaLibrary();
    libraryLimit=30;
    el('search').value='';
    const groups=outdoorEditor()?categories:[...new Set(library.map(item=>item.category))];
    el('category').replaceChildren(new Option('All categories',''),...groups.map(name=>new Option(name)));
    el('category').value=outdoorEditor()?'Residential buildings':'';
    renderLibrary();
  }
  function renderLibrary() {
    const query=el('search').value.trim().toLowerCase(),group=el('category').value;
    const filtered=library.filter(item=>(!group||item.category===group)&&(!query||(item.name+' '+item.id).toLowerCase().includes(query)));
    el('asset-count').value=filtered.length;
    el('assets').replaceChildren(...filtered.slice(0,libraryLimit).map(item=>{
      const card=element('button',{type:'button',className:'asset',draggable:true,title:item.id});
      card.dataset.asset=item.id;
      card.setAttribute('aria-pressed',String(placementAsset===item.id));
      const source=item.groundTreatment?.path??item.path;
      if(source) card.append(element('img',{src:'/'+source,alt:'',loading:'lazy',decoding:'async',width:70,height:49}));
      card.append(text('span',item.name));
      return card;
    }));
    if(!filtered.length) el('assets').append(text('p','No matching assets.','hint'));
    if(filtered.length>libraryLimit) {
      const more=element('button',{type:'button',className:'library-more',textContent:'Load more assets'});
      more.onclick=()=>{libraryLimit+=30;renderLibrary();};
      el('assets').append(more);
    }
  }
  el('category').append(new Option('All categories',''),...categories.map(name=>new Option(name)));
  el('category').value='Residential buildings';
  el('category').onchange=el('search').oninput=()=>{libraryLimit=30;renderLibrary();};

  function setTool(next) {
    if(tool!==next&&!keepInspector()) return;
    if(tool!==next) {
      if(tool==='background') {backgroundPreview=null;syncBackground();}
      if(tool==='connections') connectedEditor.cancel(true);
      sketch=[];
      if(builderPreview) {builderPreview=null;rebuild();}
      if(next==='terrain') terrainType='land';
      if(next==='roads') terrainType='new-road';
      if(next==='water') terrainType=standalone()?'new-pond':'pond';
    }
    if(tool==='bounds'&&next!=='bounds'&&outdoorEditor()) {
      const [, ,width,depth]=currentBox();
      el('map-size').textContent=width+' × '+depth+' tiles · '+width*depth+' tile²';
    }
    tool=next;
    if(next!=='place') {
      placementAsset=null;
      for(const button of el('assets').querySelectorAll('[aria-pressed=true]')) button.setAttribute('aria-pressed','false');
    }
    stage.dataset.tool=tool;
    el('portal-inspector').hidden=next!=='portal';
    el('selection').hidden=['portal','forest','background'].includes(next);
    el('background-edit-actions').hidden=next!=='background';
    if(next==='background') {el('visual-environment').open=true;el('background-panel').open=true;el('background-panel').scrollIntoView({block:'start'});}
    for(const button of document.querySelectorAll('[data-tool]')) button.setAttribute('aria-pressed',String(button.dataset.tool===next));
    el('canvas-hint').textContent=outdoorEditor()?stageHints[tool]:
      tool==='select'?'Click to inspect. Drag a compatible object to move it or empty ground to pan.':
        tool==='terrain'?'Click to paint a surface patch. Configure it under Area settings.':stageHints[tool];
    const mapTool=next==='forest'||outdoorEditor()&&['terrain','water','roads','scale','bounds','connections'].includes(next);
    el('terrain-panel').hidden=!mapTool;
    el('inspector-panel').classList.toggle('map-mode',mapTool);
    el('inspector-title').textContent=mapTool?({connections:'Connected World',scale:'World Scale',bounds:'Map Bounds',forest:'Forest Border'})[next]??title(next):'Properties';
    if(mapTool) {
      el('terrain-panel').open=true;
      renderTerrain();
      el('terrain-panel').scrollIntoView({block:'nearest'});
      if(next==='connections') {
        connectedEditor.updateView();
        const loaded=workspaces.get('garden')?.doc;
        const stored=()=>fetch('/studio/session/garden').then(response=>{
          if(!response.ok) throw Error('Could not load the Farmyard draft.');
          return response.json();
        }).then(value=>value.draft??value.git?.document);
        Promise.resolve(loaded??stored()).then(garden=>{
          if(!outdoorEditor()||tool!=='connections') return;
          connectedGardenDoc=garden;
          WorldScenes.applyStudioGarden({garden});
          connectedGardenBackdrop=null;
        }).catch(errors);
      }
    } else if(next==='terrain') el('local-area-panel').open=true;
    if(next==='forest') {
      const target=area;
      api('session').then(latest=>{if(area===target) session.boundsAnchors=latest.boundsAnchors;}).catch(errors);
    }
    if(next==='portal') {
      if(viewingHome) el('home-reference').click();
      loadPortalNetwork().catch(errors);
    }
  }

  function idEntry(id,kind,record,item) { return {id,kind,record,item}; }
  function rebuild({camera=true,inspector=true,areaChanged=false}={}) {
    if(!outdoorEditor()) {
      areaEditor.rebuild({camera:areaChanged});
      if(!el('layer-browser').hidden) paintLayers();
      updateHistory();
      syncVisualSettings();
      return;
    }
    layout=VillageDocument.compile(VillageDocument.withTransfers(builderPreview??doc,session.overlay),{master:true});
    ({road,animals,residents}=WorldScenes.createRoad(layout));
    WorldScenes.maps.road=road;
    VillageLayout=layout;
    const sourceDocument=builderPreview??doc;
    actorMaps=new Map();
    const ready=frame=>VisualPacks.ready(frame);
    areaNavigation.clear();
    const parts=sourceDocument.connected?['road',...Object.keys(sourceDocument.connected.areas)].map(id=>{
      const section=VillageDocument.compile(VillageDocument.partition(sourceDocument,id));
      const data=WorldScenes.createRoad(section,{defer:true});
      data.road.objects.push(...VillageDocument.links(sourceDocument.connected,id));
      areaNavigation.set(id,data.road);
      return {...data,section};
    }):[{road,animals,residents,section:layout}];
    simulations=parts.map(data=>{
      const zone={map:data.road,bridges:data.section.bridges,portals:data.road.objects.filter(item=>item.kind==='portal')};
      for(const actor of data.residents) actorMaps.set(actor.npc.id,zone);
      for(const actor of data.animals) actorMaps.set(actor.id,zone);
      return {life:VillageLife.create(data.animals,data.road,ready),
        residents:ResidentMotion.create(data.residents,data.road,zone,ready)};
    });
    if(demonstration) buildWalk();
    const source=builderPreview??doc;
    const key=JSON.stringify([source.region?.bounds,source.edges,source.expandedGround,source.roads,source.banks,source.waterBodies,source.ground,source.connected?.areas,
      [...base.bridges,base.dock,base.stairs].map(item=>doc.objects[item.id])]);
    HouseArt.refreshRoad(key!==cacheKey);
    cacheKey=key;
    sampled=null;
    placementWarnings=new WeakMap();
    entries=new Map([
      ...layout.furniture.map(item=>[item.id,idEntry(item.id,'object',item,item)]),
      ...residents.map(entry=>['npc:'+entry.npc.id,idEntry(entry.npc.id,'residents',entry.npc,entry.artItem)]),
      ...animals.map(entry=>['animal:'+entry.id,idEntry(entry.id,'animals',entry,entry.artItem)]),
      ...road.objects.filter(item=>item.kind==='portal').map(item=>['portal:'+item.id,idEntry(item.id,'portal',item,item)]),
    ]);
    selection=new Set([...selection].filter(id=>entries.has(id)));
    const bounds=JSON.stringify(layout.view.bounds);
    if(camera&&(bounds!==cameraKey||areaChanged)&&!viewingHome) {
      cameraKey=bounds;
      viewport.setView(WorldScenery.artView(layout.view,WorldScenery.resolveBackdrop(area,doc.background),HouseArt.borderSite('road')));
      viewport.overview();
    }
    const [width,depth]=standalone()?doc.region.bounds.slice(2):Object.values(VillageDocument.dimensions(doc.edges));
    const previewSize=[layout.width,layout.depth];
    const resizing=previewSize[0]!==width||previewSize[1]!==depth;
    el('map-size').textContent=width+' × '+depth+' tiles · '+width*depth+' tile²'+
      (resizing?' · Preview '+previewSize.join(' × ')+' tiles':'');
    if(inspector) {
      el('find').replaceChildren(new Option('Choose an object',''),...[...entries.entries()].sort(([a],[b])=>a.localeCompare(b)).map(([key,entry])=>
        new Option((entry.kind==='residents'?entry.record.name+' · ':entry.kind==='animals'&&entry.record.pet?entry.record.pet.name+' · ':'')+key,key)));
      showSelection();
      if(!el('layer-browser').hidden) paintLayers();
    }
    updateHistory();
    syncVisualSettings();
  }

  function change(next,label,{visualOnly=false,fromInspector=false}={}) {
    if(!fromInspector&&!visualOnly&&!keepInspector()) return;
    const problems=standalone()?VillageDocument.independentSchema(next,area):outdoorEditor()?VillageDocument.schema(next):AreaLayout.schema(next);
    if(problems.length) throw Error(problems.join(' '));
    if(outdoorEditor()&&!visualOnly) {
      const placements=['objects','residents','animals'].flatMap(key=>Object.entries(next[key]).map(([id,patch])=>[patch,doc[key][id]]));
      const previous=new Map(doc.added.map(({id,patch})=>[id,patch]));
      for(const {id,patch} of next.added) placements.push([patch,previous.get(id)]);
      const box=next.region?.bounds??VillageDocument.villageBox(next.edges);
      if(placements.some(([patch,prior])=>!patch.deleted&&patch.at&&
        (patch.at[0]!==prior?.at?.[0]||patch.at[1]!==prior?.at?.[1])&&
        !VillageDocument.containsTile(box,layout.point(patch.at)))) {
        throw Error('Playable objects must stay inside Map Bounds. Use Forest Border to place outside scenery.');
      }
    }
    if(JSON.stringify(next)===JSON.stringify(doc)) {
      cancelBuilderPreview();
      return;
    }
    const hadPreview=!!builderPreview;
    undo.push({doc,selection:[...selection]});
    if(undo.length>64) undo.shift();
    redo=[];
    builderPreview=null;
    doc=next;
    invalidateWorkflow();
    visualPreview=waterPreview=null;
    if(visualOnly&&!hadPreview) {
      syncVisualSettings();
      updateHistory();
    } else rebuild();
    el('validation-status').textContent='Validation pending';
    message(label);
  }
  function travelHistory(from,to,label) {
    if(!keepInspector()) return;
    const entry=from.pop();
    if(!entry) return;
    boundsProposals.delete(area);
    forestDrafts.delete(area);
    backgroundPreview=null;
    to.push({doc,selection:[...selection]});
    builderPreview=null;
    sketch=[];
    doc=entry.doc;
    invalidateWorkflow();
    visualPreview=null;
    selection=new Set(entry.selection);
    rebuild();
    renderTerrain();
    el('validation-status').textContent='Validation pending';
    message(label);
  }
  function updateHistory() {
    el('undo').disabled=!undo.length;
    el('redo').disabled=!redo.length;
    updateWorkflow();
  }
  const selected=()=>[...selection].map(key=>entries.get(key)).filter(Boolean);
  function patch(next,entry) {
    if(entry.kind==='object') {
      const add=next.added.find(item=>item.id===entry.id);
      if(add) return add.patch;
      return next.objects[entry.id]??={};
    }
    return next[entry.kind][entry.id]??={};
  }
  function readPatch(entry) {
    if(entry.kind==='object') return doc.objects[entry.id]??doc.added.find(item=>item.id===entry.id)?.patch??{};
    return doc[entry.kind]?.[entry.id]??{};
  }
  const fixed=entry=>entry.kind==='portal'||entry.id===base.homeGate.id;
  const locked=entry=>fixed(entry)||readPatch(entry).locked||Boolean(session.overlay&&
    (session.overlay.placed.some(item=>item.id===entry.id)||session.overlay.added.some(item=>item.id===entry.id)||
      session.overlay.residents[entry.id]||session.overlay.animals[entry.id]));
  const at=({item})=>item.at??item.visualAt??VillageDocument.project({x:item.x+(item.w??0)/2,y:item.y+(item.d??0)/2});
  function choose(key,extend=false) {
    if(!keepInspector()) {
      el('find').value=selection.size===1?[...selection][0]:'';
      return false;
    }
    scalePreview=null;
    if(!extend) selection.clear();
    if(key&&extend&&selection.has(key)) selection.delete(key);
    else if(key) selection.add(key);
    showSelection();
    return true;
  }
  el('find').onchange=event=>{
    if(!outdoorEditor()) return areaEditor.choose(event.target.value,true);
    if(!choose(event.target.value)) return;
    const entry=selected()[0];
    if(entry&&!viewingHome) {
      const [x,y]=at(entry);
      viewport.focus({x,y});
    }
  };
  function removeSelected() {
    if(!outdoorEditor()) return areaEditor.remove();
    const allowed=selected().filter(entry=>entry.kind==='object'&&!locked(entry)&&!VillageDocument.protectedIds.has(entry.id));
    if(!allowed.length) return message('Select an unlocked scenery object to remove.',true);
    const next=clone(doc);
    for(const entry of allowed) patch(next,entry).deleted=true;
    change(next,allowed.length+' object'+(allowed.length===1?'':'s')+' removed.');
  }
  function duplicate() {
    if(!outdoorEditor()) return areaEditor.duplicate();
    const list=selected().filter(entry=>entry.kind==='object'&&!locked(entry)&&entry.item.asset&&
      ![...layout.bridges,layout.dock,layout.stairs].some(deck=>deck.id===entry.id));
    if(!list.length) return message('Select an unlocked sprite to duplicate.',true);
    const next=clone(doc);
    const newIds=[];
    for(const entry of list) {
      const id='studio-'+crypto.randomUUID(),[x,y]=at(entry),item=entry.item;
      const foot=base.point([x,y]),{replacement,...source}=readPatch(entry);
      const box=item.flipX?AreaLayout.mirrorBox(item,foot):item;
      const art=entry.item.asset.includes('/buildings/')?158:base.trunks[entry.item.art]?118:58;
      const scale=item.size/art;
      next.added.push({id,asset:item.asset,patch:{...source,at:snap([x+38,y+34]),
        scale,locked:false,deleted:false,footprint:[(box.x-foot.x)/scale,(box.y-foot.y)/scale,box.w/scale,box.d/scale]}});
      newIds.push(id);
    }
    change(next,list.length+' duplicated.');
    selection=new Set(newIds);
    showSelection();
  }

  function replaceAssets() {
    const dialog=el('replace-dialog');
    const active=selected().filter(entry=>entry.kind==='object'&&!locked(entry));
    const group=new Set(active.map(({item})=>VillageDocument.appearance(item)));
    const candidates=library.filter(({id})=>active.length&&active.every(({item})=>VillageDocument.compatible(item,id))&&!group.has(id));
    const target=el('replace-target'),scope=el('replace-scope'),confirm=el('replace-apply');
    target.replaceChildren(...candidates.map(({id,name})=>new Option(name,id)));
    scope.value='selection';
    const items=()=>{
      const entriesInScope=scope.value==='matching'?[...entries.values()].filter(entry=>
        entry.kind==='object'&&!locked(entry)&&group.has(VillageDocument.appearance(entry.item))):active;
      return entriesInScope.map(({item})=>item);
    };
    function card(id,label) {
      const currentNature={'legacy/banana':'banana','legacy/palm':'coconut','legacy/mango':'mango',
        'legacy/padauk':'padauk_bloom','legacy/hibiscus':'hibiscus_bloom'}[id];
      const figure=element('figure'),art=SweetHomePackData.assets[currentNature?'village-final/nature/'+currentNature:id];
      if(art) figure.append(element('img',{src:'/'+(art.groundTreatment?.path??art.path),alt:title(id)}));
      else {
        const legacy=['banana','palm','mango','bamboo','padauk','hibiscus'].indexOf(id?.split('/').at(-1));
        if(legacy>=0) {
          const sample=element('div',{className:'legacy-preview'});
          sample.style.backgroundPosition=(legacy%4)*100/3+'% '+Math.floor(legacy/4)*100/3+'%';
          figure.append(sample);
        }
      }
      figure.append(text('figcaption',label+' · '+title(id)));
      return figure;
    }
    function update() {
      const preview=el('replace-preview');
      preview.replaceChildren(...[...group].filter(Boolean).map(id=>card(id,'Current')));
      if(target.value) preview.append(card(target.value,'Replacement'));
      const count=items().length;
      const possible=count>0&&!!target.value&&items().every(item=>VillageDocument.compatible(item,target.value));
      el('replace-count').textContent=possible?count+' unlocked object'+(count===1?'':'s')+' will change in this draft.':
        'No common approved replacement is available for this selection.';
      confirm.disabled=!possible;
    }
    scope.onchange=target.onchange=update;
    confirm.onclick=()=>{
      try {
        const targets=items();
        change(VillageDocument.replace(doc,targets,target.value),targets.length+' asset replacements applied.');
        dialog.close();
      } catch(error) {errors(error);}
    };
    update();
    dialog.showModal();
  }

  const canScale=entry=>entry.kind==='object'&&!locked(entry)&&VillageDocument.scalable(entry.item);
  const entryGroup=entry=>entry.kind==='residents'?VillageDocument.residentGroup(entry.id):
    entry.kind==='animals'?'animals':VillageDocument.objectGroup(entry.item);
  const currentScale=entry=>VillageDocument.factor(doc.worldScale,entryGroup(entry),readPatch(entry).scale);
  const {min:scaleMin,max:scaleMax}=VillageDocument.scaleRange;

  function proportional(list,factor) {
    const low=Math.max(...list.map(entry=>scaleMin/currentScale(entry)));
    const high=Math.min(...list.map(entry=>scaleMax/currentScale(entry)));
    if(low>high) throw Error('Reset these older scales before resizing them together.');
    const bounded=Math.max(low,Math.min(high,factor));
    return new Map(list.map(entry=>[entry.id,Number((currentScale(entry)*bounded).toFixed(5))]));
  }
  function commitScale(list,values,label) {
    scalePreview=null;
    change(VillageDocument.setScales(doc,list.map(entry=>[entry.item,values.get(entry.id)])),label);
  }
  function scaleControls(list) {
    const root=element('section',{className:'scale-tools'});
    if(list.length&&list.every(entry=>entry.kind==='object'&&!locked(entry)&&VillageDocument.canFlip(entry.item))) {
      root.append(StudioPanels.orientation(list.map(entry=>entry.item),reset=>{
        const next=clone(doc);
        for(const entry of list) {
          const edit=patch(next,entry);
          if(reset||entry.item.flipX) delete edit.flipX;
          else edit.flipX=true;
        }
        try {change(next,reset?'Original orientation restored.':'Horizontal orientation updated.');}
        catch(error) {errors(error);}
      }));
    }
    if(!list.length||!list.every(canScale)) return root;
    const single=list.length===1;
    const label=text('label',single?'Scale preview':'Proportional scale preview','stack');
    const slider=element('input',{type:'range',min:scaleMin,max:scaleMax,step:.01,value:single?currentScale(list[0]):1});
    const result=text('output',slider.value+'×');
    label.append(slider,result);
    root.append(label);
    function preview() {
      const value=Number(slider.value),factor=single?value/currentScale(list[0]):value;
      result.textContent=value.toFixed(2)+'×';
      return proportional(list,factor);
    }
    slider.oninput=()=>{
      try {scalePreview=preview();} catch(error) {errors(error);}
    };
    slider.onchange=()=>{
      try {commitScale(list,preview(),'Scale updated.');} catch(error) {scalePreview=null;errors(error);}
    };
    slider.onkeydown=event=>{if(event.key==='Escape') scalePreview=null;};
    function button(label,run) {
      const control=element('button',{type:'button',className:'small',textContent:label});
      control.onclick=()=>{try {run();} catch(error) {errors(error);}};
      root.append(control);
    }
    button('Reset scale',()=>commitScale(list,new Map(list.map(entry=>[entry.id,1])),'Original scale restored.'));
    if(list.every(({item})=>item.species||item.asset?.startsWith('village-final/nature/'))) {
      const label=text('label','Variation seed','stack');
      const seed=element('input',{type:'text',value:'1',maxLength:64});
      label.append(seed);root.append(label);
      button('Vary scale ±15%',()=>{
        const values=new Map(list.map(entry=>{
          let hash=2166136261;
          for(const char of seed.value+':'+entry.id) hash=Math.imul(hash^char.charCodeAt(0),16777619);
          const ratio=.85+(hash>>>0)/4294967295*.30;
          return [entry.id,Number(Math.max(scaleMin,Math.min(scaleMax,currentScale(entry)*ratio)).toFixed(5))];
        }));
        commitScale(list,values,'Seeded scale variation applied.');
      });
    }
    return root;
  }
  function handles(entry) {
    if(!canScale(entry)||hidden(entry.item)) return [];
    const bounds=VillageArt.paintedBounds(road.project,entry.item);
    if(!bounds) return [];
    const {x,y,width,height}=bounds;
    const pad=44;
    return [[x+pad,y+pad],[x+width-pad,y+pad],[x+width-pad,y+height-pad],[x+pad,y+height-pad]];
  }

  let roadProperties;
  const pendingProperties=()=>outdoorEditor()?roadProperties:areaEditor.properties();
  function buttons(...pairs) {
    const row=element('div',{className:'dialog-actions'});
    for(const [label,click] of pairs) {
      const button=element('button',{type:'button',className:'small',textContent:label});
      button.onclick=async()=>{try {await click();} catch(error) {errors(error);}};
      row.append(button);
    }
    return row;
  }
  function showSelection() {
    roadProperties=null;
    const pane=el('selection'),list=selected();
    const keepResidentOpen=residentPreview?.panel.open&&residentPreview.id===list[0]?.id;
    residentPreview=null;
    animalPreview=null;
    el('find').value=selection.size===1?[...selection][0]:'';
    pane.replaceChildren();
    if(viewingHome) {
      const cottage=WorldScenes.cottage;
      pane.append(text('h3','My Home'),text('p','Farmyard scale reference','asset-id'),
        text('p','Footprint '+cottage.w+' × '+cottage.d+' logical tiles.','hint'),
        text('p','Shown at the approved world scale.','hint'));
      return;
    }
    if(!list.length) {pane.append(text('p','Select an object on the map or in the list.','hint'));return;}
    if(list.length>1) {
      pane.append(scaleControls(list));
      pane.append(text('h3',list.length+' objects selected'),text('p','Drag any selected object to move the unlocked group.','hint'),
        buttons(['Replace Asset',replaceAssets],['Duplicate',duplicate],['Delete',removeSelected],['Lock / unlock',()=>{
          const next=clone(doc),targets=list.filter(entry=>!fixed(entry));
          const lock=targets.some(entry=>!locked(entry));
          for(const entry of targets) patch(next,entry).locked=lock;
          change(next,lock?'Selection locked.':'Selection unlocked.');
        }]));
      return;
    }
    const entry=list[0],item=entry.item,config=readPatch(entry),name=dataName(entry.record.pet??entry.record);
    pane.append(text('h3',name),text('p',item.asset??entry.id,'asset-id'));
    if(item.species==='padauk'||item.asset==='village-final/nature/padauk_bloom') {
      const note=text('p','Rocks and ground cover are part of the Padauk PNG.','hint');
      const link=element('a',{textContent:' Original transparent PNG',target:'_blank',rel:'noopener',
        href:'/assets/packs/village-final/nature-review/padauk_bloom.png'});
      note.append(link);pane.append(note);
    }
    const sprite=item.asset&&SweetHomePackData.assets[item.asset];
    if(fixed(entry)) {
      pane.append(text('p','Stable gameplay portal · '+at(entry).map(round).join(', '),'hint'));
      const destination=entry.record.to;
      if(AreaLayout.names[destination]&&destination!==area) pane.append(buttons(['Open '+AreaLayout.names[destination],()=>{
        el('area').value=destination;
        el('area').dispatchEvent(new Event('change'));
      }]));
      return;
    }
    const form=element('form');
    const inputs={};
    function field(section,label,key,value,type='text') {
      const wrapper=text('label',label,'stack');
      const control=element('input',{type,name:key,value:value??'',disabled:locked(entry)});
      if(type==='number') control.step='any';
      if(key==='x'||key==='y') control.required=true;
      inputs[key]=control;
      wrapper.append(control);
      section.append(wrapper);
    }
    function pair(section,label,key,value) {
      field(section,label,key,value===undefined?'':JSON.stringify(value));
    }
    const [x,y]=at(entry);
    const grid=element('div',{className:'field-grid'});
    form.append(grid);
    const resident=entry.kind==='residents';
    const routinePanel=resident?element('details',{id:'npc-routine-panel',open:!!keepResidentOpen}):null;
    if(routinePanel) {
      routinePanel.append(text('summary','NPC Movement & Routine'),grid);
      form.append(routinePanel);
    }
    let routine,animalMovement;
    field(grid,'Position X (px)','x',round(x),'number');
    field(grid,'Position Y (px)','y',round(y),'number');
    if(entry.kind==='object') {
      if(canScale(entry)) field(grid,'Uniform scale','scale',currentScale(entry),'number');
      field(grid,'Depth offset (tile)','depth',config.depth??0,'number');
      field(grid,'Solid (true / false)','solid',String(item.blocks?.()??true));
      const more=element('details');
      more.append(text('summary','Footprint and anchors'));
      form.append(more);
      const foot=base.point([x,y]),scale=currentScale(entry);
      const local=position=>position&&[(position.x-foot.x)/scale,(position.y-foot.y)/scale].map(round);
      if(sprite) pair(more,'Ground anchor in source PNG','anchor',item.anchor??sprite.anchor);
      pair(more,'Footprint [x, y, width, depth]','footprint',config.footprint??[(item.x-foot.x)/scale,(item.y-foot.y)/scale,item.w/scale,item.d/scale].map(round));
      if(item.type==='village-house'||item.type==='village-building') {
        pair(more,'Entrance [x, y] (local tiles)','entrance',local(item.entrance??layout.door(item)));
        pair(more,'Interaction [x, y] (local tiles)','interaction',local(item.interaction??layout.door(item)));
        pair(more,'NPC standing point [x, y] (local tiles)','standing',local(item.standing));
        more.append(text('p','Changing scale moves related anchors with the building. Source PNG coordinates use unscaled artwork pixels.','hint'));
      }
      const crossing=[...layout.bridges,layout.dock,layout.stairs].find(deck=>deck.id===entry.id);
      if(crossing) {
        pair(more,'Deck near [x, y]','near',crossing.near);
        pair(more,'Deck far [x, y]','far',crossing.far);
        field(more,'Deck half width (px)','halfWidth',crossing.halfWidth,'number');
      }
      if(sprite) {
        const lights={...NightLighting.templates[item.asset.split('/').at(-1)],...config.light};
        const lighting=element('details');
        lighting.append(text('summary','Window, porch and lantern lighting'));
        pair(lighting,'Windows [[x, y, w, h, slope], …]','windows',lights.windows??[]);
        pair(lighting,'Doorway [x, y, w, h, slope]','door',lights.door);
        pair(lighting,'Porch landing [x, y]','landing',lights.landing);
        field(lighting,'Radius (px)','radius',lights.radius??(item.type==='village-house'?39:57),'number');
        field(lighting,'Intensity (0–1)','intensity',lights.intensity??NightLighting.occupancy[entry.id]??.75,'number');
        field(lighting,'Color (#RRGGBB)','color',lights.color??'#ffbc71');
        field(lighting,'Starts (clock minutes)','start',lights.start??992,'number');
        field(lighting,'Ends (clock minutes)','end',lights.end??425,'number');
        form.append(lighting);
      }
    } else {
      field(grid,'Scale override (blank inherits category)','scale',config.scale,'number');
      for(const [label,key] of [['Home [x, y]','home'],['Service position [x, y]','interaction'],['Spawn [x, y]','spawn'],
        ['Waypoints [[x, y], …]','waypoints'],['Allowed area [x, y, w, d]','area']]) {
        pair(routinePanel??form,label,key,config[key]??(key==='interaction'?at(entry):undefined));
      }
      field(routinePanel??form,'Associated building ID','building',config.building??entry.record.service??'');
      if(resident) routine=residentControls(routinePanel,entry,config.motion,field,pair);
      const pilot=entry.kind==='animals'&&VillageLife.pilotFor(entry.id);
      if(pilot) animalMovement=animalControls(form,entry,config.roam,field,pilot);
      const danger=issuesFor(entry);
      if(danger.length) form.append(text('p',danger.join(' '),'hint error'));
    }
    if(!locked(entry)) form.append(element('button',{type:'submit',textContent:'Apply properties',className:'primary'}));
    form.append(buttons([locked(entry)?'Unlock':'Lock',()=>{
      const next=clone(doc);
      patch(next,entry).locked=!locked(entry);
      change(next,locked(entry)?'Object unlocked.':'Object locked.');
    }],['Duplicate',duplicate],['Delete',removeSelected]));
    if(entry.kind==='object'&&!locked(entry)) form.append(buttons(['Replace Asset',replaceAssets]));
    pane.append(form,scaleControls(list));
    const initial=Object.fromEntries(Object.entries(inputs).map(([key,input])=>[key,input.value]));
    const changed=key=>inputs[key]&&inputs[key].value!==initial[key];
    const animalChanged=()=>animalMovement&&(animalMovement.changed()||Object.keys(inputs).some(key=>key.startsWith(animalMovement.prefix)&&changed(key)));
    const routineChanged=()=>routine&&(routine.changed()||Object.keys(inputs).some(key=>key.startsWith('npc-')&&changed(key)));
    const pending=()=>!locked(entry)&&(Object.keys(inputs).some(changed)||animalChanged()||routineChanged()||routine?.uploading());
    const apply=()=>{
      if(routine?.uploading()) throw Error('Wait for the NPC frames to finish uploading, then try again.');
      if(!pending()) return;
      if(!form.reportValidity()) throw Error('Correct the highlighted Inspector field and try again.');
      const next=clone(doc),edit=patch(next,entry);
      const value=key=>inputs[key].value.trim();
      const parse=key=>value(key)===''?undefined:JSON.parse(value(key));
      if(changed('x')||changed('y')) edit.at=snap([Number(value('x')),Number(value('y'))]);
      if(entry.kind==='object') {
        if(changed('scale')&&(parse('scale')<scaleMin||parse('scale')>scaleMax)) throw Error('Use a scale from 0.25× to 3×.');
        for(const key of ['scale','depth','solid','anchor','footprint','entrance','interaction','standing']) if(changed(key)) edit[key]=parse(key);
        if(['near','far','halfWidth'].some(changed)) edit.deck={near:parse('near'),far:parse('far'),halfWidth:parse('halfWidth')};
        for(const key of ['windows','door','landing','radius','intensity','color','start','end']) if(changed(key)) {
          edit.light??={};
          edit.light[key]=key==='color'?value(key):key==='door'&&!value(key)?null:parse(key);
        }
      } else {
        for(const key of ['home','interaction','spawn','waypoints','area','scale']) if(changed(key)) edit[key]=parse(key);
        if(changed('building')) edit.building=value('building')||null;
        if(animalChanged()) edit.roam=animalMovement.read(parse);
        if(routineChanged()) {
          const motion=routine.read(parse);
          if(!ResidentMotion.valid(motion)) throw Error('Check the walking speed, playback rate, bounds and ground anchor.');
          edit.motion=motion;
        }
      }
      change(JSON.parse(JSON.stringify(next)),entry.id+' updated.',{fromInspector:true});
    };
    roadProperties={pending,apply};
    form.onsubmit=event=>{
      event.preventDefault();
      try { apply(); } catch(error) {errors(error);}
    };
  }

  function animalControls(form,entry,roam,field,pilot) {
    const name=entry.record.pet?.name??entry.id;
    const id=suffix=>pilot.key+'-'+suffix;
    const panel=element('details',{id:id('movement'),open:true});
    panel.append(text('summary',name+' movement'));
    const label=text('label','Continuous roaming','toggle');
    const enabled=element('input',{type:'checkbox',id:id('enabled')});
    const cfg=VillageLife.roamingSettings(pilot,roam);
    enabled.checked=cfg.continuous;
    enabled.disabled=locked(entry);
    label.prepend(enabled);
    panel.append(label);
    field(panel,'Walking speed (tiles/s)',id('speed'),cfg.speed,'number');
    field(panel,'Roaming radius (tiles)',id('radius'),cfg.radius,'number');
    field(panel,'Destinations [[x,y], …] in logical tiles',id('destinations'),cfg.destinations?JSON.stringify(cfg.destinations):'');
    field(panel,'Territory [x,y,width,height] in logical tiles',id('territory'),cfg.territory?JSON.stringify(cfg.territory):'');
    panel.append(text('p','Leave destinations blank to choose them automatically. The territory intersects the radius around the home position.','hint'));
    const direction=element('select',{id:id('direction'),'aria-label':'Preview direction'});
    for(const [key] of VillageLife.headings) direction.add(new Option(key.toUpperCase(),key));
    const canvas=element('canvas',{id:id('preview'),width:220,height:120,'aria-label':name+' animation preview'});
    const overlay=element('input',{type:'checkbox',id:id('anchor-overlay')});
    const anchorLabel=text('label','Show ground anchor','check');
    anchorLabel.prepend(overlay);
    const route=element('input',{type:'checkbox',id:id('route-overlay')});
    const routeLabel=text('label','Show roaming route and territory','check');
    routeLabel.prepend(route);
    panel.append(direction,anchorLabel,routeLabel,canvas);
    form.append(panel);
    animalPreview={panel,direction,overlay,route,canvas,entry,pilot};
    return {prefix:pilot.key+'-',changed:()=>enabled.checked!==cfg.continuous,read:parse=>{
      const movement={continuous:enabled.checked,speed:parse(id('speed')),radius:parse(id('radius')),
        destinations:parse(id('destinations')),territory:parse(id('territory'))};
      if(movement.speed===undefined||movement.radius===undefined||!VillageLife.validRoam(movement)) {
        throw Error('Use speed 0.4–2.2, radius 0.65–8, 2–16 distinct coordinate pairs (or blank) and an optional territory rectangle.');
      }
      const navigation=actorMaps.get(entry.id)?.map??road;
      const home= navigation.unproject(...at(entry));
      const [x,y,w,d]=movement.territory??[home.x,home.y,0,0];
      if(home.x<x||home.x>x+w||home.y<y||home.y>y+d) throw Error('The territory must include this animal’s home position.');
      if(movement.destinations?.length&&VillageLife.roamingDestinations(navigation,home,movement).length!==movement.destinations.length) {
        throw Error('Each destination must be on walkable land inside the radius and territory.');
      }
      return movement;
    }};
  }

  function paintAnimalPreview(now) {
    if(!animalPreview?.panel.open) return;
    const {direction,overlay,canvas,pilot}=animalPreview;
    const ctx=canvas.getContext('2d');
    ctx.clearRect(0,0,canvas.width,canvas.height);
    const frame=VillageLife.roamingFrame(pilot,direction.value,prefersStill.matches?0:Math.floor(now*VillageLife.fps/1000)%6);
    const {width,height}=canvas,x=width/2,y=height-22;
    VisualPacks.draw(ctx,frame,x,y,{scale:80/(pilot.poseWidth??244)});
    if(overlay.checked) {
      ctx.strokeStyle='#42664a';
      ctx.beginPath();
      ctx.moveTo(x-48,y+.5);
      ctx.lineTo(x+48,y+.5);
      ctx.moveTo(x+.5,y-6);
      ctx.lineTo(x+.5,y+6);
      ctx.stroke();
      ctx.fillStyle='#263e33';
      ctx.font='10px system-ui';
      ctx.fillText('Ground anchor',x+11,y+14);
    }
  }

  const residentTerrain=()=>({bridges:layout.bridges,portals:road.objects.filter(item=>item.kind==='portal')});
  function residentControls(panel,entry,current,field,pair) {
    const config=current??{};
    const select=(label,choices,value,id)=>{
      const input=element('select',{id});
      input.replaceChildren(...choices.map(([name,label])=>new Option(label,name)));
      input.value=value;
      const wrap=text('label',label,'stack');
      wrap.append(input);panel.append(wrap);
      return input;
    };
    const choices=(values)=>values.map(key=>[key,title(key)]);
    const mode=select('Appearance',[['static','Static'],['animated','Animated when complete']],config.mode??'static','npc-mode');
    const direction=select('Standing direction',choices(ResidentMotion.directions),config.facing??'se','npc-facing');
    mode.disabled=direction.disabled=locked(entry);
    field(panel,'Walking speed (tiles/s)','npc-speed',config.speed??1.65,'number');
    field(panel,'Animation playback (FPS)','npc-fps',config.fps??8,'number');
    pair(panel,'Workplace [x, y]','npc-work',config.work);
    pair(panel,'Movement bounds [x, y, width, height]','npc-bounds',config.bounds);
    pair(panel,'Ground anchor [x, y] in source pixels','npc-anchor',config.anchor??entry.item.anchor);
    const schedule=Object.fromEntries(ResidentMotion.phases.map(key=>{
      const input=select(title(key)+' destination',choices(ResidentMotion.destinations),config.schedule?.[key]??ResidentMotion.stops[key],'npc-phase-'+key);
      input.disabled=locked(entry);
      return [key,input];
    }));
    const previewPhase=select('Preview routine phase',choices(ResidentMotion.phases),'afternoon','npc-preview-phase');
    const clipDirection=select('Preview and import direction',choices(ResidentMotion.directions),direction.value,'npc-clip-direction');
    const canvas=element('canvas',{id:'npc-clip-preview',width:240,height:150});
    canvas.setAttribute('aria-label','NPC animation preview');
    const clipStatus=text('p','','hint');
    const walk=clone(config.walk??{}),gait=clone(config.gait??{});
    const clearCalibration=direction=>{delete gait[direction];};
    const setStatus=()=>{
      const count=Object.keys(walk).filter(key=>ResidentMotion.validClip(walk[key])).length;
      clipStatus.textContent=count+' of 4 walking directions assigned. '+(count===4?'Ready after PNGs load.':'Resident remains stationary in Play Draft.');
    };
    setStatus();
    const overlay=element('input',{type:'checkbox',id:'npc-overlays'});
    const overlayLabel=text('label',' Show ground anchor and navigation','check');
    overlayLabel.prepend(overlay);
    const approve=element('input',{type:'checkbox',disabled:locked(entry)});
    const approval=text('label',' These PNGs are approved for this resident','check');
    approval.prepend(approve);
    const files=element('input',{type:'file',accept:'image/png,.png',multiple:true,id:'npc-frame-files',disabled:true});
    approve.onchange=()=>{files.disabled=!approve.checked;};
    const remove=element('button',{type:'button',textContent:'Clear selected sequence',disabled:locked(entry)});
    const clipChanged=()=>{setStatus();invalidateWorkflow();updateWorkflow();};
    remove.onclick=()=>{delete walk[clipDirection.value];clearCalibration(clipDirection.value);clipChanged();};
    panel.append(canvas,clipStatus,overlayLabel,text('p','Assign six PNGs named with the direction and frame number, such as ko_phone_se_01.png through ko_phone_se_06.png. Apply properties to keep the sequence.','hint'),approval,files,remove);
    let uploading=false;
    files.onchange=async()=>{
      if(uploading||!approve.checked||locked(entry)) return;
      uploading=true;
      files.disabled=true;
      const selectedDirection=clipDirection.value;
      try {
        const ordered=ResidentMotion.orderedFiles([...files.files],selectedDirection);
        if(!ordered||ordered.some(file=>file.size>850000)) {
          throw Error('Choose six numbered PNGs for '+selectedDirection.toUpperCase()+', up to 850 KB each.');
        }
        const ids=[];
        for(const file of ordered) {
          const image=await createImageBitmap(file);
          const fits=image.width===ResidentMotion.width&&image.height===ResidentMotion.height;
          image.close();
          if(!fits) throw Error(file.name+' must be 384 × 512.');
          const encoded=await new Promise((resolve,reject)=>{
            const reader=new FileReader();
            reader.onload=()=>resolve(String(reader.result).split(',')[1]);
            reader.onerror=()=>reject(Error('Could not read '+file.name));
            reader.readAsDataURL(file);
          });
          ids.push((await api('npc-frames/upload',{png:encoded})).id);
        }
        if(!ResidentMotion.validClip(ids)) throw Error('Supply six distinct walking cels.');
        walk[selectedDirection]=ids;
        clearCalibration(selectedDirection);
        clipChanged();
      } catch(error) {errors(error);}
      finally { uploading=false;files.disabled=!approve.checked;files.value='';updateWorkflow(); }
    };
    const read=parse=>({
      mode:mode.value,facing:direction.value,speed:parse('npc-speed'),fps:parse('npc-fps'),
      work:parse('npc-work'),bounds:parse('npc-bounds'),anchor:parse('npc-anchor'),walk,gait:Object.keys(gait).length?gait:undefined,bakedShadow:config.bakedShadow,
      schedule:Object.fromEntries(Object.entries(schedule).map(([key,input])=>[key,input.value])),
    });
    residentPreview={id:entry.id,panel,entry,canvas,walk,overlay,clipDirection,previewPhase,read};
    const values=()=>JSON.stringify([mode.value,direction.value,Object.values(schedule).map(input=>input.value),walk,gait]);
    const initial=values();
    return {read,changed:()=>values()!==initial,uploading:()=>uploading};
  }
  function paintResidentPreview(now) {
    if(!residentPreview?.panel.open) return;
    const {panel,entry,canvas,walk,overlay,clipDirection,previewPhase,read}=residentPreview;
    const parse=key=>{try {return JSON.parse(panel.querySelector('[name='+key+']').value);} catch {return undefined;}};
    const config=read(parse),clip=walk[clipDirection.value];
    const context=canvas.getContext('2d'),foot={x:120,y:123};
    context.clearRect(0,0,240,150);
    const staticArt=VisualPacks.get(entry.item.asset);
    const phase=now*(config.fps??8)/1000;
    const art=clip&&ResidentMotion.validAnchor(config.anchor)?
      ResidentMotion.pose(config,clipDirection.value,ResidentMotion.frameAt(config,clipDirection.value,phase)):null;
    const walking=art&&ResidentMotion.validAnchor(config.anchor)&&VisualPacks.ready(art);
    const scale=90/(staticArt.bounds[3]-staticArt.bounds[1]);
    VisualPacks.draw(context,walking?art:staticArt,foot.x,foot.y,{scale:scale*(walking?art.scale:1),anchor:walking?art.anchor:entry.item.anchor});
    if(!overlay.checked||!ResidentMotion.valid(config)) return;
    context.strokeStyle='#b55735';
    context.beginPath();context.moveTo(110,123);context.lineTo(130,123);
    context.moveTo(120,113);context.lineTo(120,133);context.stroke();
    const point=road.unproject(...entry.item.at);
    const actor={entry:{npc:entry.record},point,config};
    const goal=config.schedule[previewPhase.value];
    const key=JSON.stringify([goal,config.work,config.bounds]);
    if(residentPreview.routeKey!==key) {
      residentPreview.routeKey=key;
      const path=ResidentMotion.route(actorMaps.get(entry.id)??{map:road,...residentTerrain()},actor,goal);
      residentPreview.route=[point,...path].map(p=>Object.values(road.project(p.x,p.y)));
    }
    outline(residentPreview.route,'#ffdb82',null,2);
    mark(entry.item.at,'#fa9859',5);
    if(config.bounds) {
      const [x,y,w,h]=config.bounds;
      outline([[x,y],[x+w,y],[x+w,y+h],[x,y+h],[x,y]],'#ffdb82','#ffdb8219');
    }
  }

  function issuesFor(entry) {
    if(placementWarnings.has(entry)) return placementWarnings.get(entry);
    const [x,y]=at(entry),p=layout.point([x,y]),issues=[];
    const aquatic=entry.record.medium==='water',airborne=['air','daylight','water'].includes(entry.record.medium);
    if(!airborne&&!(actorMaps.get(entry.id)?.map??road).canStand(p.x,p.y)) issues.push('Standing position is blocked.');
    if(aquatic&&!layout.waters.some(water=>layout.contains(water,x,y))) issues.push('Spawn position is outside water.');
    const inFront=layout.furniture.find(item=>{
      if(!item.at||item.at[1]<y+5||!item.asset||(!item.canopyWidth&&item.type==='village-decor')) return false;
      const bounds=VillageArt.paintedBounds(road.project,item);
      if(!bounds) return false;
      return x>bounds.x+48&&x<bounds.x+bounds.width-48&&y-20>bounds.y+44&&y-20<bounds.y+bounds.height-44;
    });
    if(inFront) issues.push('Possible foreground occlusion by '+dataName(inFront)+'.');
    placementWarnings.set(entry,issues);
    return issues;
  }

  const gridPoint=area=>layout.point(area);
  function snap(at) {
    if(!el('snap').checked) return at.map(round);
    const {x,y}=gridPoint(at);
    return VillageDocument.project({x:Math.round(x*2)/2,y:Math.round(y*2)/2}).map(round);
  }

  const waterFeature=()=>VillageDocument.waterTypes.includes(terrainType)||terrainType.startsWith('water-');
  const selectedRoad=()=>doc.roads[terrainType]??base.paths[Number(terrainType.slice(5))]??{nodes:[],size:27};
  const selectedWater=()=>doc.waterBodies?.[terrainType]??{kind:terrainType,nodes:doc.banks[terrainType]??base.controls[terrainType]};
  const terrainPoints=()=>terrainType.startsWith('road-')?selectedRoad().nodes:waterFeature()?selectedWater().nodes:
    terrainType==='land'?layout.controls.land:[];
  function junction(point) {
    if(tool!=='roads') return point;
    const limit=12/viewport.scale();
    let best=point,distance=limit;
    for(const path of layout.paths) {
      if(path.id===terrainType||base.paths[Number(terrainType.slice(5))]===path) continue;
      for(let i=1;i<path.points.length;i++) {
        const a=path.points[i-1],b=path.points[i],dx=b[0]-a[0],dy=b[1]-a[1];
        const t=Math.max(0,Math.min(1,((point[0]-a[0])*dx+(point[1]-a[1])*dy)/(dx*dx+dy*dy||1)));
        const sample=[a[0]+dx*t,a[1]+dy*t],gap=Math.hypot(sample[0]-point[0],sample[1]-point[1]);
        if(gap<distance) {best=sample;distance=gap;}
      }
    }
    return best.map(round);
  }
  function editNode(next,index,position) {
    const nodes=terrainPoints().map(point=>[...point]);
    nodes[index]=position;
    if(terrainType.startsWith('road-')) next.roads[terrainType]={size:selectedRoad().size,straight:selectedRoad().straight,nodes};
    else if(waterFeature()) (next.waterBodies??={})[terrainType]={...selectedWater(),nodes};
    else next.banks[terrainType]=nodes;
  }
  function builderField(root,label,id,value,{type='number',min,max,step='any'}={}) {
    const line=text('label',label,'stack');
    const input=element('input',{id,value:String(value),type});
    if(type==='number') {
      input.step=step;
      if(min!==undefined) input.min=min;
      if(max!==undefined) input.max=max;
      input.required=true;
    }
    line.append(input);
    root.append(line);
    return input;
  }
  function builderSlider(input,onUpdate,step=input.step) {
    const range=element('input',{type:'range',min:input.min,max:input.max,step,value:input.value});
    range.setAttribute('aria-label',input.parentElement.firstChild.textContent+' slider');
    range.oninput=()=>{input.value=range.value;onUpdate?.();};
    input.addEventListener('input',()=>{range.value=input.value;});
    input.parentElement.append(range);
    return range;
  }
  function builderSelect(root,label,id,options) {
    const line=text('label',label,'stack'),select=element('select',{id});
    for(const [value,name] of options) select.append(new Option(name,value));
    line.append(select);
    root.append(line);
    return select;
  }
  function cancelBuilderPreview() {
    if(!builderPreview) return;
    builderPreview=null;
    rebuild({inspector:false});
  }
  function previewBuilder(next) {
    const problems=VillageDocument.schema(next);
    if(problems.length) throw Error(problems.join(' '));
    builderPreview=next;
    rebuild({inspector:false});
    message('Preview only. Apply to keep these settings in the draft.');
  }
  function renderWorldScale(section) {
    section.append(text('h3','World Scale'),text('p','Individual overrides keep their current sizes. Suggested preview: 0.65× players and 1.8× homes.','hint'));
    const form=element('form',{id:'world-scale-form'});
    const mode=builderSelect(form,'Scale operation','world-scale-operation',[['absolute','Absolute category scale'],['relative','Multiply current category scale']]);
    const fields=Object.entries(VillageDocument.scaleGroups).map(([key,label])=>[key,builderField(form,label,'world-scale-'+key,
      doc.worldScale?.[key]??1,{min:.25,max:3,step:.001})]);
    const sizes=text('p','','guided-summary');
    const showSizes=()=>{
      sizes.textContent=fields.filter(([key,input])=>Math.abs(input.valueAsNumber-(mode.value==='relative'?1:(doc.worldScale?.[key]??1)))>.0001)
        .map(([key,input])=>VillageDocument.scaleGroups[key]+' '+(doc.worldScale?.[key]??1)+'× → '+
          Math.round(input.valueAsNumber*(mode.value==='relative'?(doc.worldScale?.[key]??1):1)*1000)/1000+'×').join(' · ')||'Category sizes match the current draft.';
    };
    form.prepend(sizes);
    const slides=fields.map(([,input])=>builderSlider(input,showSizes,.01));
    showSizes();
    function next() {
      const worldScale={};
      for(const [key,input] of fields) {
        const value=input.valueAsNumber*(mode.value==='relative'?(doc.worldScale?.[key]??1):1);
        if(value<.25||value>3||!Number.isFinite(value)) throw Error('Resulting category scales must be between 0.25× and 3×.');
        if(value!==1) worldScale[key]=Math.round(value*1000)/1000;
      }
      return {...doc,worldScale};
    }
    mode.onchange=()=>{
      cancelBuilderPreview();
      for(const [index,[key,input]] of fields.entries()) slides[index].value=input.value=mode.value==='relative'?1:(doc.worldScale?.[key]??1);
      showSizes();
    };
    const preview=()=>{if(form.checkValidity()&&keepInspector()) previewBuilder(next());};
    for(const [,input] of fields) input.oninput=showSizes;
    const controls=buttons(['Preview scale',preview],['Cancel preview',()=>{cancelBuilderPreview();renderTerrain();}],['Reset categories',()=>{
      mode.value='absolute';
      for(const [index,[,field]] of fields.entries()) slides[index].value=field.value=1;
      showSizes();
      preview();
    }]);
    controls.classList.add('tool-actions');
    controls.prepend(element('button',{textContent:'Apply world scale',className:'primary'}));
    sizes.after(controls);
    form.onsubmit=event=>{
      event.preventDefault();
      try {change(next(),'World scale updated.');renderTerrain();}
      catch(error) {errors(error);}
    };
    section.append(form);
  }
  // Frame proposals stay separate from authored terrain, so a road or object can be
  // corrected in its normal tool while the unfinished resize remains available.
  const boundsProposals=new Map();
  let boundsPanel,boundsConflicts=[];
  const currentBox=()=>doc.region?.bounds??VillageDocument.villageBox(doc.edges);
  const proposedBox=()=>boundsProposals.get(area)??currentBox();
  const boxEdges=([x,y,w,d])=>[x,y,x+w,y+d];
  const fromEdges=([x,y,right,bottom])=>[x,y,right-x,bottom-y];
  const frameCorners=box=>VillageDocument.areaPolygon({bounds:box}).map(([x,y])=>VillageDocument.project({x,y}));
  const offsets=([x,y,w,d])=>({north:base.minY-y,south:y+d-base.minY-base.depth,
    east:x+w-base.minX-base.width,west:base.minX-x});
  const differentBox=(a,b)=>a.some((value,index)=>value!==b[index]);
  const validBox=box=>box.every(Number.isInteger)&&(standalone()?
    Math.abs(box[0])<=320&&Math.abs(box[1])<=320&&box[2]>=8&&box[3]>=8&&box[2]<=base.width*3&&box[3]<=base.depth*3:
    VillageDocument.validEdges(offsets(box)));

  function boundaryFeatures() {
    const objects=[...entries].map(([key,entry])=>{
      const {x,y,w,d,entrance,interaction}=entry.item;
      const footprint=entry.kind==='object'&&w&&d?frameCorners([x,y,w,d]):[at(entry)];
      const anchor=point=>Array.isArray(point)?point:VillageDocument.project(point);
      return {label:entry.record.pet?.name??entry.record.name??entry.record.label??title(entry.item.asset??entry.id),tool:'select',key,
        shape:footprint,points:[...footprint,...[entrance,interaction].filter(Boolean).map(anchor)]};
    });
    const roads=layout.paths.map((path,index)=>({label:'Dirt road '+(Number((path.id??'road-'+index).slice(5))+1),
      tool:'roads',key:path.id??'road-'+index,shape:path.points,
      points:[...path.nodes,...VillageDocument.waterPolygon({nodes:path.points,width:path.size,sampled:true})],width:path.size}));
    const water=layout.waterFeatures.map((body,index)=>({label:title(body.kind)+' '+(index+1),tool:'water',key:body.id,
      shape:body.polygon,points:body.polygon,closed:true}));
    const anchors=(session.boundsAnchors??[]).map(({label,points})=>{
      const shape=points.map(([x,y])=>VillageDocument.project({x,y}));
      return {label,shape,points:shape,anchor:true};
    });
    return [...objects,...roads,...water,...anchors].map(feature=>({...feature,tiles:feature.points.map(layout.point)}));
  }

  function reviewBounds(box,{syncFields=true}={}) {
    const baseline=currentBox(),changed=differentBox(box,baseline);
    if(changed) boundsProposals.set(area,box);
    else boundsProposals.delete(area);
    boundsConflicts=changed?boundsPanel.features.filter(feature=>feature.tiles.some(point=>{
      const margin=feature.anchor ? .32 : -.001;
      return VillageDocument.containsTile(baseline,point,margin)&&!VillageDocument.containsTile(box,point,margin);
    })):[];
    boundsPanel.sizes.textContent='Current '+baseline.slice(2).join(' × ')+' · Proposed '+box.slice(2).join(' × ')+' tiles';
    el('map-size').textContent=baseline.slice(2).join(' × ')+' tiles · '+baseline[2]*baseline[3]+' tile²'+
      (changed?' · Preview '+box.slice(2).join(' × ')+' tiles':'');
    if(syncFields) boundsPanel.setFields(box);
    boundsPanel.apply.disabled=!changed||boundsConflicts.length>0;
    boundsPanel.list.replaceChildren();
    if(boundsConflicts.length) {
      boundsPanel.list.append(text('p',boundsConflicts.length+' outside the frame. Move them inward or adjust the frame.','error'));
      for(const issue of boundsConflicts) {
        const row=element('li');
        row.append(text('span',issue.label));
        if(issue.tool) {
          const edit=element('button',{type:'button',className:'small',textContent:'Edit'});
          edit.setAttribute('aria-label','Edit '+issue.label);
          edit.onclick=()=>{
            setTool(issue.tool);
            if(issue.tool==='select') {
              el('find').value=issue.key;
              el('find').onchange({target:el('find')});
            } else {
              terrainType=issue.key;
              renderTerrain();
            }
          };
          row.append(edit);
        }
        boundsPanel.list.append(row);
      }
    }
  }

  function renderBounds(section) {
    const independent=standalone(),form=element('form',{id:'edges-form'});
    const advanced=element('details');
    advanced.append(text('summary','Numeric bounds'));
    const grid=element('div',{className:'field-grid'});
    advanced.append(grid);
    const edges=Object.keys(VillageDocument.maxEdge);
    const labels=independent?['Left (tiles)','Top (tiles)','Width (tiles)','Depth (tiles)']:edges.map(key=>title(key)+' offset (tiles)');
    const fields=labels.map((label,index)=>builderField(grid,label,independent?['standalone-left','standalone-top','standalone-width','standalone-depth'][index]:'map-'+edges[index],0,
      {step:1,min:independent?(index<2?-320:8):-28,max:independent?[320,320,base.width*3,base.depth*3][index]:VillageDocument.maxEdge[edges[index]]}));
    const fromFields=()=>{
      const values=fields.map(input=>input.valueAsNumber);
      return independent?values:VillageDocument.villageBox(Object.fromEntries(edges.map((edge,i)=>[edge,values[i]])));
    };
    const setFields=box=>{
      const values=independent?box:Object.values(offsets(box));
      for(const [i,input] of fields.entries()) input.value=values[i];
    };
    const sizes=text('output','','guided-summary'),list=element('ul',{className:'bounds-issues'});
    list.setAttribute('aria-live','polite');
    const apply=element('button',{type:'submit',className:'primary',textContent:independent?'Apply dimensions':'Apply edges'});
    boundsPanel={apply,sizes,list,setFields,features:boundaryFeatures()};
    const controls=buttons(['Cancel preview',()=>reviewBounds(currentBox())]);
    if(!independent) controls.append(...buttons(['Preview 1.6×',()=>{
      const edges=Object.fromEntries(Object.keys(VillageDocument.maxEdge).map(key=>
        [key,Math.round((key==='east'||key==='west'?base.width:base.depth)*.3)]));
      reviewBounds(VillageDocument.villageBox(edges));
    }]).children);
    controls.prepend(apply);
    boundsVisibility(form);
    form.append(sizes,text('p','Drag a corner or edge to resize. Drag the center grip to move the frame.','hint'),controls,list,advanced);
    for(const field of fields) field.oninput=()=>{
      const box=fromFields();
      if(validBox(box)) reviewBounds(box,{syncFields:false});
      else apply.disabled=true;
    };
    form.onsubmit=async event=>{
      event.preventDefault();
      const box=proposedBox(),snapshot=doc,target=area,needsReview=standalone()||
        VillageDocument.shrinks(offsets(box),doc.edges);
      if(!validBox(box)||boundsConflicts.length||!differentBox(box,currentBox())||!keepInspector()) return;
      apply.disabled=true;
      try {
        const next=independent?{...doc,region:{...doc.region,bounds:box}}:{...doc,edges:offsets(box),expandedGround:true};
        if(needsReview) {
          const result=await api('validate',{document:next,previousEdges:doc.edges,checkBounds:true});
          if(!result.ok) {showValidation(result);throw Error(result.errors.join(' '));}
        }
        if(doc!==snapshot||area!==target||tool!=='bounds'||proposedBox()!==box) throw Error('The frame changed during validation. Review it and apply again.');
        boundsProposals.delete(area);
        change(next,'Applied '+box.slice(2).join(' × ')+' tiles. Save Draft to keep the new bounds.');
        renderTerrain();
      } catch(error) {errors(error);}
      finally {if(apply.isConnected) apply.disabled=boundsConflicts.length>0;}
    };
    section.append(form);
    reviewBounds(proposedBox());
  }

  const frameGrips=([x,y,w,d])=>[
    [x,y,[0,1]],[x+w,y,[2,1]],[x+w,y+d,[2,3]],[x,y+d,[0,3]],
    [x+w/2,y,[1]],[x+w,y+d/2,[2]],[x+w/2,y+d,[3]],[x,y+d/2,[0]],
    [x+w/2,y+d/2,[0,1,2,3]],
  ];
  function boundsGrip(at) {
    return frameGrips(proposedBox()).find(([x,y])=>{
      const [u,v]=VillageDocument.project({x,y});
      return Math.hypot(u-at[0],v-at[1])<13/viewport.scale();
    });
  }
  function boundsDrag(start) {
    if(doc.showBounds===false) return null;
    const grip=boundsGrip(start);
    if(!grip) return null;
    const box=proposedBox(),edges=boxEdges(box),origin=layout.point(start),startArea=area;
    let last=box;
    return {move(event) {
      if(area!==startArea||tool!=='bounds') return;
      const point=layout.point(eventPoint(event));
      const delta=[Math.round(point.x-origin.x),Math.round(point.y-origin.y)];
      const next=fromEdges(edges.map((value,index)=>value+(grip[2].includes(index)?delta[index%2]:0)));
      if(validBox(next)&&differentBox(last,next)) {
        last=next;
        reviewBounds(next);
      }
    },finish(cancelled) {
      if(cancelled&&tool==='bounds'&&area===startArea) reviewBounds(box);
    }};
  }

  function boundsDifference(inside,outside,paint) {
    const trace=points=>{
      ctx.moveTo(...points[0]);
      for(const point of points.slice(1)) ctx.lineTo(...point);
      ctx.closePath();
    };
    ctx.save();
    ctx.beginPath();trace(inside);ctx.clip();
    ctx.beginPath();trace(inside);trace(outside);ctx.clip('evenodd');
    paint();
    ctx.restore();
  }
  function drawBounds(frame) {
    const box=proposedBox(),baseline=currentBox();
    const corners=frameCorners(box),prior=frameCorners(baseline);
    if(differentBox(box,baseline)) {
      boundsDifference(prior,corners,()=>{
        ctx.fillStyle='#382b2c78';
        ctx.fillRect(frame.x,frame.y,frame.width,frame.height);
      });
      outline([...prior,prior[0]],'#fff5c971',null,1);
    }
    outline([...corners,corners[0]],boundsConflicts.length?'#ffad94':'#fff1a3',null,3);
    const pixel=1/viewport.scale();
    for(const [x,y,axes] of frameGrips(box)) {
      const [u,v]=VillageDocument.project({x,y}),radius=(axes.length===1?4:axes.length===2?5:8)*pixel;
      ctx.fillStyle=axes.length===4?'#385b43':'#fff9df';ctx.strokeStyle='#3b5440';ctx.lineWidth=1.6*pixel;
      ctx.fillRect(u-radius,v-radius,2*radius,2*radius);
      ctx.strokeRect(u-radius,v-radius,2*radius,2*radius);
      if(axes.length===4) {
        ctx.strokeStyle='#fff9df';ctx.beginPath();
        ctx.moveTo(u-4*pixel,v);ctx.lineTo(u+4*pixel,v);ctx.moveTo(u,v-4*pixel);ctx.lineTo(u,v+4*pixel);ctx.stroke();
      }
    }
    for(const {shape,closed,width} of boundsConflicts) {
      if(shape.length===1) mark(shape[0],'#fb8d74',6);
      else outline(closed?[...shape,shape[0]]:shape,'#ff9984',closed?'#c5443d42':null,Math.max(2,(width??0)*viewport.scale()));
    }
  }

  const outdoorEnvironment=()=>outdoorEditor()||area==='garden';
  const forestZone=()=>outdoorEditor()?'road':'garden';
  const forestDrafts=new Map();
  const forestSettings=()=>forestDrafts.get(area)??EnvironmentPreview.resolveForest(doc.forest,area);
  const forestAt=at=>WorldScenes.maps[forestZone()].unproject(...at);
  let forestMode='brush',forestAsset='rain_tree';
  function changeForest(next,label) {
    forestDrafts.delete(area);
    change({...doc,forest:next},label,{visualOnly:true});
  }
  function renderForest(section) {
    if(backgroundSettings().image==='hpaan'&&backgroundSettings().visible) {
      section.append(text('p','Hpa-An includes its original forest. Switch backgrounds to edit the separate vegetation layer.','hint'),
        buttons(['Open Background',()=>setTool('background')]));
      return;
    }
    const settings=forestSettings();
    section.append(text('p','The border appears automatically. Adjust it here or paint outside the playable frame.','hint'));
    const preset=builderSelect(section,'Forest preset','forest-preset',[
      ['tropical','Tropical woodland'],['bamboo','Bamboo grove'],['shoreline','Riverside palms'],
    ]);
    preset.value=settings.preset;
    const update=patch=>forestDrafts.set(area,{...forestSettings(),...patch});
    preset.onchange=()=>update({preset:preset.value});
    for(const [key,label] of [['density','Density'],['width','Border width (tiles)'],['scale','Vegetation scale']]) {
      const [min,max]=EnvironmentPreview.forestRanges[key];
      const field=builderField(section,label,'forest-'+key,settings[key],{min,max,step:key==='width'?1:.05});
      const change=()=>{if(field.checkValidity()&&Number.isFinite(field.valueAsNumber)) update({[key]:field.valueAsNumber});};
      field.oninput=change;builderSlider(field,change);
    }
    const brush=builderSelect(section,'Brush artwork','forest-asset',EnvironmentPreview.forestAssets.map(asset=>[asset,title(asset)]));
    brush.value=forestAsset;brush.onchange=()=>{forestAsset=brush.value;};
    const modes=buttons(['Brush',()=>select('brush')],['Eraser',()=>select('eraser')]);
    function select(mode) {
      forestMode=mode;
      for(const button of modes.children) button.setAttribute('aria-pressed',String(button.textContent.toLowerCase()===mode));
      el('canvas-hint').textContent=mode==='brush'?'Click or drag beyond the frame to place decorative artwork.':'Click or drag beyond the frame to erase decorative artwork.';
    }
    select(forestMode);section.append(modes);
    const visibility=element('input',{id:'forest-visible',type:'checkbox',checked:settings.visible!==false});
    const visibilityLabel=text('label','','check');
    visibilityLabel.append(visibility,document.createTextNode('Show forest layer'));
    visibility.onchange=()=>update({visible:visibility.checked});
    section.append(visibilityLabel);
    const actions=buttons(['Fit border',()=>{
      const [,,width,depth]=HouseArt.borderSite(forestZone()).land;
      changeForest({...forestSettings(),width:Math.round(Math.max(8,Math.min(36,Math.min(width,depth)*.31)))},'Forest fitted to the playable frame.');
      renderTerrain();
    }],['Auto Generate',()=>{
      const seed=(forestSettings().seed+1)>>>0;
      changeForest({...forestSettings(),seed,generate:true,visible:true},'Decorative forest generated.');
      renderTerrain();
    }],['Apply forest',()=>{changeForest(forestSettings(),'Forest border applied.');renderTerrain();}],
    ['Cancel preview',()=>{forestDrafts.delete(area);renderTerrain();}],
    ['Save forest',()=>{changeForest(forestSettings(),'Forest border applied.');el('save').click();}],
    ['Clear forest',()=>{
      if(!confirm('Clear this map’s decorative border? You can undo this change.')) return;
      changeForest({...forestSettings(),generate:false,placed:[],erased:[]},'Forest border cleared.');renderTerrain();
    }]);
    actions.children[1].classList.add('primary');section.append(actions);
  }
  function forestBrush(at) {
    const site=HouseArt.borderSite(forestZone(),undefined,session.boundsAnchors),current=forestSettings();
    let next=current,last=null;
    let problem=false;
    function paint(at) {
      const {x,y}=forestAt(at);
      const point=[Math.round(x*10)/10,Math.round(y*10)/10];
      if(last&&Math.hypot(last[0]-x,last[1]-y)<2) return;
      if(!site.allows(...point,current.width)) {problem=true;return;}
      problem=false;last=point;
      if(forestMode==='eraser') {
        if(next.erased.length>=300) return;
        next={...next,erased:[...next.erased,point],placed:next.placed.filter(([a,b])=>Math.hypot(a-x,b-y)>=3.1)};
      } else {
        if(next.placed.length>=300) return;
        next={...next,placed:[...next.placed,[...point,forestAsset,current.scale]]};
      }
      forestDrafts.set(area,next);
    }
    return {move:event=>paint(eventPoint(event)),finish(cancelled){
      if(cancelled) {forestDrafts.set(area,current);return;}
      if(next===current) {
        if(!problem) paint(at);
        if(next===current) {
          if(problem) message('Choose dry decorative ground outside the frame and away from entrances.',true);
          return;
        }
      }
      changeForest(next,forestMode==='eraser'?'Border vegetation erased.':'Decorative vegetation placed.');
    }};
  }

  function boundsVisibility(section) {
    const button=element('button',{type:'button'});
    const refresh=()=>{
      const visible=doc.showBounds!==false;
      button.textContent=visible?'Hide Bounds':'Show Bounds';
      button.setAttribute('aria-pressed',String(visible));
    };
    button.onclick=()=>{change({...doc,showBounds:doc.showBounds===false},'Bounds visibility updated.',{visualOnly:true});refresh();};
    refresh();section.append(button);
  }
  function drawFrameGuide() {
    if(doc.showBounds===false||tool==='bounds'||tool!=='forest'&&!doc.showBounds) return;
    const polygon=HouseArt.borderSite(forestZone()).boundary;
    outline([...polygon,polygon[0]],'#f3ecd3',null,2);
  }
  function renderTerrain() {
    const section=el('terrain-controls');
    if(tool==='forest') {section.replaceChildren();boundsVisibility(section);return renderForest(section);}
    if(!outdoorEditor()) return;
    section.replaceChildren();
    if(tool==='connections') return connectedEditor.render();
    if(tool==='scale') return renderWorldScale(section);
    if(tool==='bounds') return renderBounds(section);
    const roads=tool==='roads',water=tool==='water';
    const roadKeys=[...new Set([...(standalone()?[]:base.paths.map((_,i)=>'road-'+i)),...Object.keys(doc.roads)])];
    const waterKeys=[...new Set([...(standalone()?[]:VillageDocument.waterTypes),...Object.keys(doc.waterBodies??{})])];
    const options=roads?[['new-road','Draw new road'],...roadKeys.filter(id=>!doc.roads[id]?.deleted).map(id=>
      [id,'Dirt road '+(Number(id.slice(5))+1)])]:water?[['new-pond','Draw new pond'],['new-stream','Draw new stream'],['new-river','Draw new river'],
      ...waterKeys.filter(id=>!doc.waterBodies?.[id]?.deleted).map(id=>[id,title(doc.waterBodies?.[id]?.kind??id)+' · '+id])]:
      [['land','Grass boundary'],['ground','Add walkable grass'],['blocked','Add blocked area']];
    const picker=builderSelect(section,roads?'Road':water?'Water body':'Terrain feature','terrain-feature',options);
    if(!options.some(([id])=>id===terrainType)) terrainType=options[0][0];
    picker.value=terrainType;
    picker.onchange=()=>{cancelBuilderPreview();terrainType=picker.value;sketch=[];renderTerrain();};
    const form=element('form',{id:'terrain-form'});
    const creating=terrainType.startsWith('new-');
    if(roads||water) {
      const body=water&&!creating?selectedWater():null;
      const kind=water?(body?.kind??terrainType.slice(4)):null;
      const advanced=element('details');
      advanced.append(text('summary','Advanced Settings'));
      const coords=builderField(advanced,'Control point coordinates','terrain-nodes',
        JSON.stringify(creating?sketch:terrainPoints()),{type:'text'});
      const width=roads||kind!=='pond'&&(creating||body?.width)?builderField(form,roads?'Road width (px)':'Channel width (px)',
        roads?'road-width':'channel-width',roads?(creating?27:selectedRoad().size):(body?.width??85),
        {min:roads?4:12,max:roads?140:600}):null;
      const shape=roads?builderSelect(form,'Road shape','road-shape',[['curved','Curved'],['straight','Straight']]):null;
      if(width) builderSlider(width,undefined,1);
      if(shape&&!creating&&selectedRoad().straight) shape.value='straight';
      const flow=water&&kind!=='pond'?builderSelect(form,'Flow direction','channel-flow',[['forward','Forward'],['reverse','Reverse']]):null;
      if(flow&&body?.reverse) flow.value='reverse';
      coords.oninput=()=>{
        try {
          const points=JSON.parse(coords.value);
          sketch=Array.isArray(points)?points.slice(0,100):[];
        } catch {sketch=[];}
      };
      if(water&&!creating) {
        const outlineScale=builderField(form,'Scale outline around its center','water-outline-scale',1,{min:.25,max:3,step:.01});
        const originalNodes=terrainPoints().map(point=>[...point]);
        const originalWidth=width?.valueAsNumber;
        const resize=()=>{
          if(!outlineScale.reportValidity()) return;
          const nodes=originalNodes;
          if(!Array.isArray(nodes)||nodes.length<2||!nodes.every(p=>Array.isArray(p)&&p.length===2&&p.every(Number.isFinite))) {
            throw Error('Supply valid coordinates before resizing.');
          }
          const center=[0,1].map(i=>nodes.reduce((sum,p)=>sum+p[i],0)/nodes.length);
          const scale=outlineScale.valueAsNumber;
          sketch=nodes.map(point=>point.map((value,i)=>round(center[i]+(value-center[i])*scale)));
          if(width) {width.value=round(Math.min(600,Math.max(12,originalWidth*scale)));width.dispatchEvent(new Event('input'));}
          coords.value=JSON.stringify(sketch);
        };
        builderSlider(outlineScale,resize);
        outlineScale.oninput=()=>{if(outlineScale.checkValidity()) resize();};
      }

      el('canvas-hint').textContent=creating?
        (roads?'Click the map to lay out the road. Finish Road keeps it in the draft.':'Click the map to trace the water. Preview before applying.'):
        (roads?'Click a road to select it. Drag points to reshape it.':'Click water to select it. Drag the shoreline or use the size slider.');
      if(roads) form.prepend(buttons([creating?'Edit Road':'Draw Road',()=>{
        cancelBuilderPreview();terrainType=creating?roadKeys.find(key=>!doc.roads[key]?.deleted)??'new-road':'new-road';sketch=[];renderTerrain();
      }]));
      form.append(advanced);
      if(body&&!body.width&&kind!=='pond') form.append(text('p','This original channel uses two banks. Adjust width by moving either bank.','hint'));
      form.append(buttons([roads?'Preview road':'Preview water',()=>{
        if(!form.reportValidity()) return;
        previewBuilder(candidate().next);
      }],['Cancel',()=>{sketch=[];cancelBuilderPreview();renderTerrain();}]));
      form.append(element('button',{textContent:roads?(creating?'Finish Road':'Apply road'):'Apply water',className:'primary'}));
      if(creating) form.append(buttons(['Clear points',()=>{sketch=[];coords.value='[]';}]));
      else {
        const deletion=buttons(['Delete '+(roads?'road':'water body'),()=>{
        const next=clone(doc);
        if(roads) next.roads[terrainType]={size:selectedRoad().size,nodes:selectedRoad().nodes,deleted:true};
        else (next.waterBodies??={})[terrainType]={...body,deleted:true};
        change(next,roads?'Road removed.':'Water body removed.');
        sketch=[];
        terrainType=roads?'new-road':'new-'+kind;renderTerrain();
        }]);
        deletion.firstElementChild.classList.add('danger');
        form.append(deletion);
      }
      function candidate() {
          const nodes=JSON.parse(coords.value),next=clone(doc);
          let id=terrainType;
          if(roads) {
            if(creating) {
              let i=base.paths.length;
              while(Object.hasOwn(doc.roads,'road-'+i)) i++;
              id='road-'+i;
            }
            next.roads[id]={nodes,size:width.valueAsNumber,straight:shape.value==='straight'};
          } else {
            if(creating) id='water-'+crypto.randomUUID();
            (next.waterBodies??={})[id]={kind,nodes,...(width&&{width:width.valueAsNumber}),...(flow&&{reverse:flow.value==='reverse'})};
          }
          return {next,id};
      }
      form.onsubmit=event=>{
        event.preventDefault();
        try {
          const {next,id}=candidate();
          change(next,roads?'Road updated.':'Water geometry updated.');
          terrainType=id;sketch=[];renderTerrain();
        } catch(error) {errors(error);}
      };
    } else if(terrainType==='land') {
      const nodes=builderField(form,'Control points [[x, y], …]','terrain-nodes',JSON.stringify(terrainPoints()),{type:'text'});
      form.append(element('button',{textContent:'Apply boundary'}));
      form.onsubmit=event=>{
        event.preventDefault();
        try {const next=clone(doc);next.banks.land=JSON.parse(nodes.value);change(next,'Grass boundary updated.');renderTerrain();}
        catch(error) {errors(error);}
      };
    } else {
      builderField(form,'Brush width (tiles)','area-w',3,{min:.05,max:120});
      builderField(form,'Brush depth (tiles)','area-d',3,{min:.05,max:120});
      form.append(buttons(['Remove last area',()=>{const next=clone(doc);next[terrainType].pop();change(next,'Area removed.');}]),
        text('p','Click to place a rectangle centered at the cursor.','hint'));
    }
    section.append(form);
  }

  function canPlace(asset) {
    return VillageDocument.placeable(asset);
  }
  function useAsset(asset,where) {
    if(!canPlace(asset)) {
      const found=[...entries].find(([,entry])=>entry.item.asset===asset&&entry.kind!=='object');
      if(!found) return message('Use World Overview → Move between maps to place an existing resident or animal here.',true);
      choose(found[0]);
      if(where&&!locked(found[1])) {
        const next=clone(doc);
        patch(next,found[1]).at=snap(where);
        change(next,found[1].id+' moved.');
      } else {
        const [x,y]=at(found[1]);viewport.focus({x,y});
      }
      return;
    }
    const next=clone(doc),id='studio-'+crypto.randomUUID();
    next.added.push({id,asset,patch:{at:snap(where)}});
    change(next,title(asset)+' placed.');
    choose(id);
  }

  function hit(where) {
    const [x,y]=where,scale=viewport.scale();
    const handles=[...entries].filter(([,entry])=>!hidden(entry.item)&&entry.kind!=='portal');
    handles.sort(([,a],[,b])=>at(b)[1]-at(a)[1]);
    const close=handles.find(([,entry])=>{
      const [u,v]=at(entry);
      return Math.hypot(u-x,v-y)<10/scale;
    });
    if(close) return close[0];
    for(const [id,entry] of handles) {
      const bounds=VillageArt.paintedBounds(road.project,entry.item);
      if(bounds&&x>=bounds.x+43&&x<=bounds.x+bounds.width-43&&y>=bounds.y+43&&y<=bounds.y+bounds.height-43) return id;
    }
    return null;
  }
  const eventPoint=event=>{
    const {x,y}=viewport.toArt(event.clientX,event.clientY);
    return [x,y];
  };
  function objectDrag(event) {
    if(tool==='portal') return portalDrag(eventPoint(event));
    if(tool==='forest') return forestBrush(eventPoint(event));
    if(tool==='background') return backgroundDrag(eventPoint(event));
    if(!outdoorEditor()) return areaEditor.drag(event);
    if(viewingHome) return null;
    const start=eventPoint(event);
    if(tool==='bounds') return boundsDrag(start);
    if(tool==='connections') {
      const edit=connectedEditor.pointer(start);
      return edit&&{move:event=>edit.move(eventPoint(event)),finish:cancel=>edit.finish(cancel)};
    }
    if(geometryTool()&&(sketch.length||terrainPoints().length)) {
      const points=sketch.length?sketch:terrainPoints();
      const index=points.findIndex(([x,y])=>Math.hypot(x-start[0],y-start[1])<13/viewport.scale());
      if(index<0) return null;
      let target=null;
      return {move(event){target=junction(snap(eventPoint(event)));ghost={terrain:index,target};},
        finish(cancel){
          ghost=null;
          if(cancel||!target) return;
          try {
            if(tool==='roads'||tool==='water') {
              sketch=points.map((point,i)=>index===i?target:point);
              el('terrain-nodes').value=JSON.stringify(sketch);
              return;
            }
            const next=clone(doc);
            editNode(next,index,target);
            change(next,'Terrain control point moved.');
            sketch=[];
            renderTerrain();
          } catch(error) {errors(error);}
        }};
    }
    if(tool!=='select') return null;
    const group=selected();
    const handle=group.length&&group.every(canScale)&&group
      .flatMap(entry=>handles(entry).map(point=>({entry,point})))
      .find(({point})=>Math.hypot(point[0]-start[0],point[1]-start[1])<10/viewport.scale());
    if(handle) {
      const [x,y]=at(handle.entry);
      const distance=Math.hypot(start[0]-x,start[1]-y);
      return {move(event){
        const [nextX,nextY]=eventPoint(event);
        try {scalePreview=proportional(group,Math.hypot(nextX-x,nextY-y)/Math.max(1,distance));}
        catch(error) {errors(error);}
      },finish(cancel){
        const values=scalePreview;
        scalePreview=null;
        if(!cancel&&values) {
          try {commitScale(group,values,'Scale updated.');} catch(error) {errors(error);}
        }
      }};
    }
    const id=hit(start),entry=entries.get(id);
    if(!entry||locked(entry)) return null;
    let moved=false,targets=[];
    return {move(event){
      if(!moved) {
        if(!selection.has(id)&&!choose(id,event.shiftKey)) return;
        targets=selected().filter(entry=>!locked(entry));
      }
      moved=true;
      const [x,y]=eventPoint(event);
      ghost={targets,offset:[x-start[0],y-start[1]]};
    },finish(cancel){
      const drag=ghost;
      ghost=null;
      if(cancel||!moved||!drag) return;
      try {
        const next=clone(doc);
        for(const entry of targets) {
          const [x,y]=at(entry);
          const edit=patch(next,entry);
          const position=snap([x+drag.offset[0],y+drag.offset[1]]);
          if(entry.kind!=='object'&&edit.interaction) edit.interaction=edit.interaction.map((value,i)=>value+position[i]-(i?y:x));
          edit.at=position;
        }
        change(next,targets.length+' object'+(targets.length===1?'':'s')+' moved.');
      } catch(error) {errors(error);}
    }};
  }
  canvas.addEventListener('click',event=>{
    if(viewingHome) return;
    const where=eventPoint(event);
    try {
      if(tool==='forest'||tool==='background') return;
      if(tool==='portal') {clickPortal(where).catch(portalError);return;}
      if(!outdoorEditor()) return areaEditor.click(where,event.shiftKey);
      if(tool==='connections') {connectedEditor.click(where);return;}
      if(tool==='select') choose(hit(where),event.shiftKey);
      if(tool==='place'&&placementAsset) useAsset(placementAsset,where);
      if(!geometryTool()) return;
      if((terrainType.startsWith('new-')||event.shiftKey&&['roads','water'].includes(tool))&&el('terrain-nodes')) {
        if(!Array.isArray(sketch)||!sketch.length) sketch=JSON.parse(el('terrain-nodes').value);
        if(sketch.length>=100) throw Error('Use up to 100 control points.');
        sketch.push(junction(snap(where)));
        el('terrain-nodes').value=JSON.stringify(sketch);
        return;
      }
      if(tool==='roads'&&!terrainType.startsWith('new-')&&!event.shiftKey) {
        const edge=14/viewport.scale();
        const path=layout.paths.find(path=>path.points.some(([x,y],i)=>{
          if(!i) return false;
          const [a,b]=path.points[i-1],dx=x-a,dy=y-b;
          const t=Math.max(0,Math.min(1,((where[0]-a)*dx+(where[1]-b)*dy)/(dx*dx+dy*dy||1)));
          return Math.hypot(where[0]-a-dx*t,where[1]-b-dy*t)<edge;
        }));
        const id=path&&(path.id??'road-'+layout.paths.indexOf(path));
        if(id&&id!==terrainType&&el('terrain-feature').querySelector('option[value="'+CSS.escape(id)+'"]')) {
          cancelBuilderPreview();terrainType=id;sketch=[];renderTerrain();
        }
        return;
      }
      if(tool==='water'&&!terrainType.startsWith('new-')&&!event.shiftKey) {
        const body=[...(layout.waterFeatures??[])].reverse().find(body=>layout.contains(body.polygon,...where));
        if(body&&body.id!==terrainType) {cancelBuilderPreview();terrainType=body.id;sketch=[];renderTerrain();}
        return;
      }
      const next=clone(doc);
      if(terrainType==='ground'||terrainType==='blocked') {
        const {x,y}=gridPoint(snap(where)),w=Number(el('area-w').value),d=Number(el('area-d').value);
        next[terrainType].push([x-w/2,y-d/2,w,d]);
      } else if(event.shiftKey) editNode(next,terrainPoints().length,snap(where));
      else return;
      change(next,'Terrain updated.');
      renderTerrain();
    } catch(error) {errors(error);}
  });
  stage.addEventListener('pointerleave',()=>connectedEditor.move(null));
  stage.addEventListener('pointermove',event=>{
    canvas.style.cursor=(tool==='bounds'&&doc.showBounds!==false&&boundsGrip(eventPoint(event))||
      tool==='background'&&backgroundHit(eventPoint(event)))?'grab':tool==='forest'?'crosshair':'';
    if(outdoorEditor()&&tool==='connections') connectedEditor.move(eventPoint(event));
    const point=outdoorEditor()?layout.point(eventPoint(event)):WorldScenes.maps[AreaLayout.zone(area)].unproject(...eventPoint(event));
    el('cursor').textContent='Cursor '+point.x.toFixed(2)+', '+point.y.toFixed(2)+' tiles';
  });
  el('assets').addEventListener('click',event=>{
    const asset=event.target.closest('[data-asset]')?.dataset.asset;
    if(!asset) return;
    if(!outdoorEditor()) {placementAsset=asset;areaEditor.selectAsset(asset);setTool('place');renderLibrary();return;}
    if(!canPlace(asset)) {useAsset(asset);return;}
    placementAsset=asset;setTool('place');
    renderLibrary();
  });
  el('assets').addEventListener('dragstart',event=>{
    const asset=event.target.closest('[data-asset]')?.dataset.asset;
    if(asset) {
      event.dataTransfer.effectAllowed='copyMove';
      event.dataTransfer.setData('text/x-sweet-home-asset',asset);
    }
  });
  canvas.addEventListener('dragover',event=>{
    if(event.dataTransfer.types.includes('text/x-sweet-home-asset')) event.preventDefault();
  });
  canvas.addEventListener('drop',event=>{
    const asset=event.dataTransfer.getData('text/x-sweet-home-asset');
    if(!outdoorEditor()) {
      if(!AreaLayout.asset(area,asset)) return;
      event.preventDefault();
      try {areaEditor.place(asset,eventPoint(event));setTool('select');} catch(error) {errors(error);}
      return;
    }
    if(viewingHome||!VillageDocument.registry(asset)) return;
    event.preventDefault();
    try {useAsset(asset,eventPoint(event));setTool('select');} catch(error) {errors(error);}
  });

  const groups={buildings:'Buildings',vegetation:'Vegetation',props:'Props',residents:'Residents',animals:'Animals',
    footprints:'Building footprints',collisions:'Tree and prop collision',bridges:'Bridge routes',portals:'Portals',
    interactions:'Interaction points',walkable:'Walkable ground',disconnected:'Disconnected regions',lights:'Light anchors'};
  for(const [key,label] of Object.entries(groups)) {
    const checked=['buildings','vegetation','props','residents','animals'].includes(key);
    const control=element('input',{type:'checkbox',checked});
    control.onchange=()=>visibility.set(key,control.checked);
    const wrapper=element('label',{className:'check'});
    wrapper.append(control,document.createTextNode(label));
    el('layers').append(wrapper);
    visibility.set(key,checked);
  }
  const layerHidden=new Map();
  function hiddenLayers() {
    if(!layerHidden.has(area)) {
      let values=[];
      try {values=JSON.parse(localStorage.getItem('sweet-home-hidden-layers-'+area))??[];} catch { /* In-memory fallback. */ }
      layerHidden.set(area,new Set(Array.isArray(values)?values:[]));
    }
    return layerHidden.get(area);
  }
  function paintLayers() {
    const list=el('object-layers');
    list.replaceChildren();
    const off=hiddenLayers();
    for(const option of [...el('find').options].slice(1)) {
      const row=element('div',{className:'layer-row'});
      const chooseLayer=element('button',{type:'button',textContent:option.textContent});
      chooseLayer.onclick=event=>{
        if(outdoorEditor()) choose(option.value,event.shiftKey);
        else areaEditor.choose(option.value,true);
      };
      const visibility=element('button',{type:'button',textContent:off.has(option.value)?'Show':'Hide'});
      visibility.hidden=!outdoorEditor();
      visibility.onclick=()=>{
        if(off.has(option.value)) off.delete(option.value);else off.add(option.value);
        try {localStorage.setItem('sweet-home-hidden-layers-'+area,JSON.stringify([...off]));} catch { /* In-memory fallback. */ }
        paintLayers();
      };
      row.append(chooseLayer,visibility);list.append(row);
    }
  }
  for(const [id,layers] of [['show-assets',false],['show-layers',true]]) el(id).onclick=()=>{
    el('asset-browser').hidden=layers;el('layer-browser').hidden=!layers;
    el('show-assets').setAttribute('aria-pressed',String(!layers));
    el('show-layers').setAttribute('aria-pressed',String(layers));
    if(layers) paintLayers();
  };
  function hidden(item) {
    const group=item.art==='resident'?'residents':item.art==='animal'?'animals':
      item.type==='tropical'||item.asset?.includes('/nature/')?'vegetation':
      item.type==='village-house'||item.type==='village-building'?'buildings':'props';
    const key=item.art==='resident'?'npc:'+item.id.replace(/^npc-/,''):item.art==='animal'?'animal:'+item.id.replace(/^animal-/,''):item.id;
    return !visibility.get(group)||hiddenLayers().has(key);
  }
  function outline(points,color,fill=null,width=1.5) {
    if(!points.length) return;
    ctx.beginPath();
    ctx.moveTo(...points[0]);
    for(const point of points.slice(1)) ctx.lineTo(...point);
    if(fill) {
      ctx.fillStyle=fill;ctx.fill();
    }
    ctx.strokeStyle=color;ctx.lineWidth=width/viewport.scale();ctx.stroke();
  }
  function mark([x,y],color,r=4) {
    ctx.beginPath();ctx.arc(x,y,r/viewport.scale(),0,2*Math.PI);
    ctx.fillStyle=color;ctx.fill();
    ctx.strokeStyle='#263e33';ctx.lineWidth=1/viewport.scale();ctx.stroke();
  }
  function rectangle(item,color,fill=null) {
    const {x,y,w,d}=item;
    const corners=[[x,y],[x+w,y],[x+w,y+d],[x,y+d],[x,y]];
    outline(corners.map(([x,y])=>VillageDocument.project({x,y})),color,fill);
  }

  function sampleGround() {
    const points=new Map(),step=1;
    const x0=road.minX,y0=road.minY;
    for(let y=0;y<road.depth;y+=step) for(let x=0;x<road.width;x+=step) {
      const at={x:x0+x+.5,y:y0+y+.5};
      if(road.canStand(at.x,at.y)) points.set(x+','+y,{...at,grid:[x,y]});
    }
    const entrance=layout.arrivals.farmGate.points.map(([x,y])=>({x,y})).find(({x,y})=>road.canStand(x,y));
    const visit=[...points.values()].find(item=>entrance&&Math.hypot(item.x-entrance.x,item.y-entrance.y)<1.5&&road.clearSegment(entrance,item));
    if(visit) visit.connected=true;
    const queue=visit?[visit]:[];
    for(let i=0;i<queue.length;i++) {
      const at=queue[i],[x,y]=at.grid;
      for(const [dx,dy] of [[-1,0],[1,0],[0,-1],[0,1]]) {
        const next=points.get((x+dx)+','+(y+dy));
        if(next&&!next.connected&&road.clearSegment(at,next)) {
          next.connected=true;queue.push(next);
        }
      }
    }
    return [...points.values()].map(({x,y,connected})=>({point:VillageDocument.project({x,y}),connected}));
  }

  function overlays(frame) {
    if(tool==='connections') connectedEditor.draw(ctx,frame,outline,mark);
    if(animalPreview?.route.checked) {
      const actor=simulations.flatMap(sim=>sim.life.roamers).find(actor=>actor.site.id===animalPreview.entry.id);
      if(actor) {
        const {origin,point,path,destinations,site:{roam}}=actor;
        const project=({x,y})=>VillageDocument.project({x,y});
        const circle=Array.from({length:41},(_,i)=>{
          const angle=i*Math.PI/20;
          return project({x:origin.x+Math.cos(angle)*roam.radius,y:origin.y+Math.sin(angle)*roam.radius});
        });
        outline(circle,'#78db99','#78db9920');
        if(roam.territory) {
          const [x,y,w,d]=roam.territory;
          outline([[x,y],[x+w,y],[x+w,y+d],[x,y+d],[x,y]].map(([x,y])=>project({x,y})),'#77dded');
        }
        for(const destination of destinations) mark(project(destination),'#78db99',2);
        if(path.length) outline([point,...path].map(project),'#ffe098',null,2);
      }
    }
    const within=([x,y])=>WorldLighting.within(frame,x,y,130,90);
    if(visibility.get('walkable')||visibility.get('disconnected')) {
      sampled??=sampleGround();
      for(const {point,connected} of sampled) {
        if(!within(point)||!visibility.get(connected?'walkable':'disconnected')) continue;
        mark(point,connected?'#78e59ba7':'#f06e50c7',2);
      }
    }
    for(const [key,entry] of entries) {
      const item=entry.item,p=at(entry),building=['village-house','village-building'].includes(item.type);
      if(!within(p)) continue;
      if(selection.has(key)&&!hidden(item)) {
        const bounds=VillageArt.paintedBounds(road.project,item);
        if(bounds) {
          const {x,y,width:w,height:h}=bounds;
          const l=x+41,t=y+41,r=x+w-41,b=y+h-41;
          outline([[l,t],[r,t],[r,b],[l,b],[l,t]],'#f6de91',null,2);
        }
        mark(p,locked(entry)?'#b2bac0':'#ffe098',5);
        if(item.w&&item.d) rectangle(item,'#ffde88','#f0ca4e23');
      }
      if(tool==='select'&&selection.has(key)&&!scalePreview&&selected().every(canScale)) {
        for(const point of handles(entry)) mark(point,'#fff5d0',4);
      }
      if(building&&visibility.get('footprints')) rectangle(item,'#edaa5e','#eb974529');
      if(!building&&visibility.get('collisions')&&item.w&&(item.blocks?.()??true)) rectangle(item,'#f78068','#ed6a5131');
      if(entry.kind==='portal'&&visibility.get('portals')) mark(p,'#75cdea',6);
      if(visibility.get('interactions')&&(entry.kind==='residents'||entry.kind==='animals'||building)) {
        const target=entry.kind==='residents'?entry.record.interaction??p:entry.kind==='animals'?entry.record.metadata?.interaction??p:
          VillageDocument.project(layout.door(item));
        mark(target,issuesFor(entry).length?'#f0775b':'#d7d581');
        if(item.entrance) mark(VillageDocument.project(item.entrance),'#f9a057');
        if(item.standing) mark(VillageDocument.project(item.standing),'#dbb7fa');
      }
      if(visibility.get('lights')&&item.asset) {
        const art=SweetHomePackData.assets[item.asset];
        const fit={scale:item.size/(art.bounds[2]-art.bounds[0])};
        const light=NightLighting.sources(item,art,fit,...item.at);
        if(light) {
          for(const point of light.windows) mark(point,'#ffb755');
          for(const point of light.landings) mark(point,'#ffdfab');
        }
      }
    }
    if(visibility.get('bridges')) for(const deck of [...layout.bridges,layout.dock,layout.stairs]) {
      const [a,b]=[deck.near,deck.far],dx=b[0]-a[0],dy=b[1]-a[1],length=Math.hypot(dx,dy);
      const ox=-dy/length*deck.halfWidth,oy=dx/length*deck.halfWidth;
      outline([[a[0]+ox,a[1]+oy],[b[0]+ox,b[1]+oy],[b[0]-ox,b[1]-oy],[a[0]-ox,a[1]-oy],
        [a[0]+ox,a[1]+oy]],'#51cecb','#38bdbe30');
      outline([a,b],'#53e8d5',null,4);
      if(deck.object.rail) {
        const art=SweetHomePackData.assets[deck.object.asset];
        const [l,t,r,bottom]=art.bounds,[ax,ay]=deck.object.anchor??art.anchor;
        const scale=deck.object.size/(r-l),origin=[deck.object.at[0]+(l-ax)*scale,deck.object.at[1]+(t-ay)*scale];
        outline(deck.object.rail.map(([u,v])=>[origin[0]+deck.object.size*u,origin[1]+(bottom-t)*scale*v]),'#ffcc78',null,2);
      }
      for(const point of [deck.near,deck.far]) mark(point,'#78f3df',6);
    }
    if(tool==='bounds'&&doc.showBounds!==false) drawBounds(frame);
    else drawFrameGuide();
    if(tool==='background') drawBackgroundGuide(frame);
    if(geometryTool()) {
      const nodes=(sketch.length?sketch:terrainPoints()).map((point,index)=>ghost?.terrain===index?ghost.target:point);
      if(nodes.length&&nodes.every(point=>Array.isArray(point)&&point.length===2&&point.every(Number.isFinite))) {
        const channel=tool==='water'&&el('channel-width')?.valueAsNumber;
        const close=tool==='water'&&!channel||terrainType==='land';
        const width=el('road-width')?.valueAsNumber??channel;
        const curve=nodes.length>1&&el('road-shape')?.value!=='straight';
        const center=curve&&(!close||nodes.length>2)?base.curve(nodes,close):[...nodes];
        if(center.length>1) {
          const color=tool==='water'?'#74e9ee':'#fff1aa';
          if(channel&&nodes.length>1) {
            const polygon=VillageDocument.waterPolygon({nodes,width:channel});
            outline([...polygon,polygon[0]],color,'#62e7ed33',2);
          } else {
            if(close) center.push(center[0]);
            outline(center,color,close?'#81d5bd32':null,tool==='roads'?Math.max(2,width):2);
          }
        }
        for(const point of nodes) mark(point,'#f5c175',5);
      }
    }
    for(const entry of ghost?.targets??[]) {
      const [x,y]=at(entry),[dx,dy]=ghost.offset;
      const to=snap([x+dx,y+dy]);
      outline([[x,y],to],'#ffecaa',null,2);
      if(entry.item.asset) {
        // Reuse the exact approved sprite while dragging. Commit rebuilds collision and depth once.
        ctx.save();ctx.globalAlpha=.58;ctx.translate(to[0]-x,to[1]-y);
        VillageArt.place(ctx,road.project,entry.item,0);
        ctx.restore();
      }
      mark(to,'#ffd267',5);
    }
  }
  const visualFields={
    contact:'Contact shadow intensity',directional:'Directional shadow intensity',softness:'Shadow softness',
    direction:'Sunlight direction',wind:'Vegetation wind strength',terrain:'Terrain detail intensity',
    movement:'Vegetation movement',foreground:'Foreground transparency',lightweight:'Lightweight rendering',
  };
  let visualInputs;
  const visualSettings=()=>visualPreview??doc.visuals??EnvironmentPreview.approved;
  function syncVisualSettings() {
    if(!visualInputs) return;
    const values=visualSettings(),outside=(outdoorEditor()||AreaLayout.outdoor(area));
    el('visual-mode-row').hidden=!outside;
    el('visual-effect-fields').hidden=!outside;
    el('visual-frame').hidden=!outdoorEditor();
    el('visual-route').hidden=!outdoorEditor()||!walkLength;
    syncBackground();
    syncWater();
    syncMovement();
    el('visual-mode').value=values.mode;
    el('time').value=el('visual-time').value=values.previewMinute??'';
    for(const [key,{input,output}] of Object.entries(visualInputs)) {
      if(output) {
        input.value=values[key];
        output.value=key==='direction'?values[key]+'°':Math.round(values[key]*100)+'%';
      } else input.checked=values[key];
      input.closest('label').hidden=key==='terrain'&&area==='garden';
      input.disabled=values.mode!=='enhanced'||(['wind','movement'].includes(key)&&values.lightweight);
    }
  }
  function commitVisual(patch) {
    visualPreview=null;
    const visuals={...EnvironmentPreview.approved,...doc.visuals,...patch};
    if(visuals.previewMinute===undefined) delete visuals.previewMinute;
    change({...doc,visuals},'Visual settings updated.',{visualOnly:true});
  }
  function connectVisualControls() {
    visualInputs=Object.fromEntries(Object.entries(visualFields).map(([key,name])=>{
      const limits=EnvironmentPreview.ranges[key];
      const input=element('input',{id:'visual-'+key,type:limits?'range':'checkbox'});
      const label=element('label',{htmlFor:input.id,className:limits?'stack':'check'});
      let output;
      if(limits) {
        [input.min,input.max]=limits;
        input.step=key==='direction'?1:.01;
        output=element('output',{htmlFor:input.id});
        const line=text('span',name,'visual-parameter');
        line.append(output);
        label.append(line,input);
        input.addEventListener('input',()=>{
          visualPreview={...(doc.visuals??EnvironmentPreview.approved),[key]:Number(input.value)};
          output.value=key==='direction'?input.value+'°':Math.round(Number(input.value)*100)+'%';
        });
        input.addEventListener('pointercancel',()=>{
          visualPreview=null;
          syncVisualSettings();
        });
      } else label.append(input,document.createTextNode(name));
      input.addEventListener('change',()=>commitVisual({[key]:limits?Number(input.value):input.checked}));
      el('visual-effect-fields').append(label);
      return [key,{input,output}];
    }));
    el('visual-mode').onchange=event=>commitVisual({mode:event.target.value});
    el('time').onchange=el('visual-time').onchange=event=>commitVisual({
      previewMinute:event.target.value?Number(event.target.value):undefined,
    });
    el('visual-position').oninput=stopWalk;
    action('visual-reset',()=>change({...doc,visuals:{...EnvironmentPreview.approved}},'Visual settings reset.',{visualOnly:true}));
    action('visual-frame',()=>{
      if(viewingHome) el('home-reference').click();
      const area=EnvironmentPreview.area,center={x:area.x+area.width/2,y:area.y+area.height/2};
      viewport.reset(center);
      const frame=viewport.worldFrame();
      viewport.zoomBy(Math.min(frame.width/(area.width+35),frame.height/(area.height+35)));
      viewport.focus(center);
      demonstration=true;
      buildWalk();
    });
    action('visual-walk',()=>{
      if(walkStarted!==null) return stopWalk();
      walkStarted=performance.now();
      el('visual-walk').textContent='Pause walk';
      el('visual-walk').setAttribute('aria-pressed','true');
    });
  }
  const backgroundLabels={scale:'Uniform background scale',x:'Horizontal position',y:'Vertical position',
    horizon:'Horizon alignment',haze:'Atmospheric haze',brightness:'Brightness',saturation:'Saturation',blend:'Terrain edge blending',density:'Mountain coverage'};
  let backgroundInputs,backgroundPreview;
  const backgroundSettings=()=>backgroundPreview??WorldScenery.resolveBackdrop(area,doc.background);
  const backgroundSite=()=>HouseArt.borderSite(forestZone(),undefined,session.boundsAnchors);
  function backgroundBox() {
    return WorldScenery.backgroundFrame(forestZone(),backgroundSettings(),backgroundSite(),forestSettings().width);
  }
  function backgroundGrips(box) {
    return [[box.x,box.y],[box.x+box.width,box.y],
      [box.x+box.width,box.y+box.height],[box.x,box.y+box.height]];
  }
  function backgroundHit([x,y]) {
    const box=backgroundBox();
    if(!box||!backgroundSettings().visible) return null;
    const radius=14/viewport.scale();
    const corners=backgroundGrips(box);
    const index=corners.findIndex(([a,b])=>Math.hypot(a-x,b-y)<radius);
    if(index>=0) return {index,box};
    if(backgroundSettings().image!=='hpaan'&&Math.hypot(box.x+box.width/2-x,box.y+box.height*.65-y)<radius) return {horizon:true,box};
    if(WorldScenery.intersects(box,{x,y,width:0,height:0})) return {box};
    return null;
  }
  function backgroundDrag(start) {
    const hit=backgroundHit(start);
    if(!hit) return null;
    const {box}=hit,current=backgroundSettings(),preview=backgroundPreview;
    const corners=backgroundGrips(box);
    return {move(event){
      const [x,y]=eventPoint(event),dx=x-start[0],dy=y-start[1];
      if(hit.horizon) {
        backgroundPreview={...current,horizon:Math.max(-.5,Math.min(.5,current.horizon+dy/box.height))};
      } else {
        let left=box.x,top=box.y,scale=current.scale;
        if(hit.index!==undefined) {
          const [u,v]=corners[hit.index],[a,b]=corners[(hit.index+2)%4];
          const width=u-a,height=v-b;
          scale=Math.max(current.image==='hpaan'?1:.25,Math.min(12,current.scale*(1+(dx*width+dy*height)/(width*width+height*height))));
          left=Math.min(a,a+width*scale/current.scale);
          top=Math.min(b,b+height*scale/current.scale);
        } else {left+=dx;top+=dy;}
        backgroundPreview=WorldScenery.adjustBackground(forestZone(),current,{x:left,y:top,scale},backgroundSite(),forestSettings().width);
      }
      syncBackground();
    },finish(cancelled){if(cancelled) {backgroundPreview=preview;syncBackground();}}};
  }
  function framePainting() {
    const box=backgroundBox();
    if(!box) return;
    const scene=outdoorEditor()?layout.view:WorldScenes.maps.garden.view;
    viewport.setView(WorldScenery.artView(scene,backgroundSettings(),backgroundSite()));
    viewport.overview();
  }
  function fitBackground(fill) {
    if(backgroundSettings().image==='hpaan'||WorldScenery.surroundKey(backgroundSettings(),backgroundSite())) {
      backgroundPreview={...backgroundSettings(),x:0,y:0,horizon:0,scale:fill?1.12:1,visible:true};
      syncBackground();return;
    }
    const box=backgroundBox();
    if(!box) return message('Wait for the background artwork to load.',true);
    const points=outdoorEditor()?frameCorners(currentBox()):[
      ...VillageDocument.areaPolygon({bounds:[0,0,WorldScenes.maps.garden.width,WorldScenes.maps.garden.depth]}).map(([x,y])=>{
        const p=WorldScenes.maps.garden.project(x,y);return [p.x,p.y];
      }),
    ];
    const xs=points.map(([x])=>x),ys=points.map(([,y])=>y),left=Math.min(...xs),top=Math.min(...ys);
    const width=Math.max(...xs)-left,height=(Math.max(...ys)-top)*.75;
    const scale=Math.max(.25,Math.min(12,backgroundSettings().scale*(fill?Math.max:Math.min)(width/box.width,height/box.height)));
    const ratio=scale/backgroundSettings().scale,config={...backgroundSettings(),visible:true};
    backgroundPreview=WorldScenery.adjustBackground(forestZone(),config,{scale,
      x:left+(width-box.width*ratio)/2,y:top+height*.16-box.height*ratio*.74});
    syncBackground();
  }
  function drawBackgroundGuide(frame) {
    const box=backgroundBox();
    if(!box||!backgroundSettings().visible) return;
    const corners=backgroundGrips(box),height=box.y+box.height*.65;
    outline([...corners,corners[0]],'#fff2b7',null,2);
    if(backgroundSettings().image==='hpaan') {
      for(const corner of corners) mark(corner,'#fff4c6',6);
      return;
    }
    ctx.save();ctx.setLineDash([6/viewport.scale(),6/viewport.scale()]);
    outline([[box.x,height],[box.x+box.width,height]],'#fff2b7',null,1.5);
    ctx.restore();
    for(const corner of corners) mark(corner,'#fff4c6',6);
    mark([box.x+box.width/2,height],'#b0ead0',6);
  }
  function syncBackground() {
    if(!backgroundInputs) return;
    const outside=(outdoorEditor()||AreaLayout.outdoor(area));
    el('background-panel').hidden=!outside;
    if(!outside) return;
    const values=backgroundSettings(),select=el('background-image');
    el('background-edit-actions').lastElementChild.hidden=values.image!=='hpaan';
    select.replaceChildren(...Object.entries(EnvironmentPreview.backgroundImages).map(([value,label])=>new Option(label,value)));
    if(EnvironmentPreview.isImage(values.image)) select.append(new Option('Imported background','imported'));
    select.value=EnvironmentPreview.isImage(values.image)?'imported':values.image;
    const preview=el('background-preview');
    const site=backgroundSite(),source=WorldScenery.backgroundSource(forestZone(),values,site);
    if(preview.getAttribute('src')!==source) preview.src=source;
    for(const [key,{input,output}] of Object.entries(backgroundInputs)) {
      const value=values[key]??.85;
      const original=values.image==='hpaan';
      if(key==='scale') input.min=original?1:.25;
      if(['horizon','haze','brightness','saturation','blend'].includes(key)) input.parentElement.hidden=original;
      input.value=value;
      output.value=key==='x'||key==='y'?String(value):Math.round(value*100)+'%';
      if(key==='density') input.parentElement.hidden=!WorldScenery.surroundKey(values,site);
    }
    el('background-visible').checked=values.visible;
  }
  function commitBackground(values) {
    const background={...backgroundSettings(),...values};
    if(tool==='background') {backgroundPreview=background;syncBackground();return;}
    backgroundPreview=null;
    change({...doc,background},'Background updated.',{visualOnly:true});
  }
  function connectBackground() {
    function apply() {
      if(!backgroundPreview) return;
      const background=backgroundPreview;
      backgroundPreview=null;
      change({...doc,background},'Background applied.',{visualOnly:true});
    }
    const controls=buttons(['Auto Fit',()=>fitBackground(false)],['Fill',()=>fitBackground(true)],
      ['Apply background',apply],['Cancel background',()=>{backgroundPreview=null;syncBackground();}],
      ['Save background',()=>{apply();el('save').click();}]);
    controls.children[2].classList.add('primary');
    el('background-edit-actions').append(controls,buttons(['View painting',framePainting]));
    const root=el('background-fields');
    backgroundInputs=Object.fromEntries(Object.entries(backgroundLabels).map(([key,name])=>{
      const [min,max]=EnvironmentPreview.backgroundRanges[key];
      const point=key==='x'||key==='y',input=element('input',{id:'background-'+key,type:'range',min,max,step:point?1:.01});
      const label=element('label',{className:'stack',htmlFor:input.id});
      const line=text('span',name,'visual-parameter');
      const output=element('output',{htmlFor:input.id});
      line.append(output);label.append(line,input);root.append(label);
      input.oninput=()=>{
        backgroundPreview={...backgroundSettings(),[key]:Number(input.value)};
        output.value=point?input.value:Math.round(Number(input.value)*100)+'%';
      };
      input.onchange=()=>commitBackground({[key]:Number(input.value)});
      input.onpointercancel=()=>{backgroundPreview=null;syncBackground();};
      return [key,{input,output}];
    }));
    const visibility=element('input',{id:'background-visible',type:'checkbox'});
    const label=element('label',{htmlFor:visibility.id,className:'check'});
    label.append(visibility,document.createTextNode('Show mountain / background layer'));
    root.append(label);
    visibility.onchange=()=>commitBackground({visible:visibility.checked});
    el('background-image').onchange=event=>{
      if(event.target.value!=='imported') commitBackground(event.target.value==='hpaan'?{image:'hpaan',visible:true,x:0,y:0,scale:1,horizon:0}:{image:event.target.value});
    };
    action('background-reset',()=>{
      if(tool==='background') {backgroundPreview={...WorldScenery.resolveBackdrop(area)};syncBackground();return;}
      backgroundPreview=null;
      change({...doc,background:undefined},'Area default background restored.',{visualOnly:true});
    });
    action('background-import',()=>el('background-file').click());
    el('background-file').onchange=async event=>{
      const file=event.target.files[0],openingArea=area;
      if(!file) return;
      try {
        if(!['image/png','image/jpeg','image/webp'].includes(file.type)||file.size>16*1024*1024) {
          throw Error('Choose a PNG, JPEG or WebP no larger than 16 MB.');
        }
        const objectUrl=URL.createObjectURL(file);
        try {
          const image=new Image();image.src=objectUrl;
          await image.decode();
          if(!image.naturalWidth||!image.naturalHeight||image.naturalWidth*image.naturalHeight>32e6) throw Error('Choose artwork under 32 megapixels.');
          const canvas=document.createElement('canvas');
          const context=canvas.getContext('2d');
          let source;
          for(const max of [2048,1600,1280,1024]) {
            const factor=Math.min(1,max/Math.max(image.naturalWidth,image.naturalHeight));
            canvas.width=Math.max(1,Math.round(image.naturalWidth*factor));
            canvas.height=Math.max(1,Math.round(image.naturalHeight*factor));
            context.drawImage(image,0,0,canvas.width,canvas.height);
            source=canvas.toDataURL('image/webp',.84);
            if(!EnvironmentPreview.isImage(source)) source=canvas.toDataURL('image/jpeg',.84);
            if(EnvironmentPreview.isImage(source)) break;
          }
          if(!EnvironmentPreview.isImage(source)) throw Error('This image could not fit in the draft.');
          if(area!==openingArea) throw Error('Open the target area before importing its background.');
          commitBackground({image:source});
        } finally {URL.revokeObjectURL(objectUrl);}
      } catch(error) {errors(error);}
      finally {event.target.value='';}
    };
  }

  function connectAreas() {
    const picker=el('area');
    el('stage-name').textContent=mapName(area);
    picker.append(...Object.entries(AreaLayout.names).map(([id])=>new Option(mapName(id),id)));
    const group=element('optgroup',{label:'Standalone maps'});
    group.append(...Object.entries(session.maps??{}).map(([id,map])=>new Option(mapName(id),id)));
    if(group.children.length) picker.append(group);
    picker.onchange=async()=>{
      const target=picker.value,previous=area;
      if(workflowBusy||target===previous||!keepInspector()) {picker.value=previous;return;}
      picker.disabled=true;
      try {
        let workspace=workspaces.get(target);
        if(!workspace) {
          const response=await fetch('/studio/session/'+target);
          if(!response.ok) throw Error('Could not open '+mapName(target)+'.');
          const value=await response.json();
          const initial=value.draft??value.git?.document??(value.initial??(target==='road'?VillageDocument.empty():AreaLayout.empty(target)));
          workspace={session:value,doc:initial,expectedDraft:value.draftRevision,saved:JSON.stringify(initial),undo:[],redo:[]};
        }
        if(workspace.refreshTransfer) {
          const response=await fetch('/studio/session/'+target);
          if(response.ok) workspace.session.overlay=(await response.json()).overlay;
          workspace.refreshTransfer=false;
        }
        workspaces.set(previous,{session,doc,expectedDraft,saved,undo,redo});
        workspaces.delete(target);
        area=target;
        ({session,doc,expectedDraft,saved,undo,redo}=workspace);
        selection=new Set();
        scalePreview=visualPreview=backgroundPreview=waterPreview=ghost=builderPreview=null;
        for(const mode of ['background','forest']) document.querySelector('[data-tool='+mode+']').hidden=!outdoorEnvironment();
        for(const mode of ['roads','water','scale','bounds']) document.querySelector('[data-tool='+mode+']').hidden=!outdoorEditor();
        document.querySelector('[data-tool=connections]').hidden=!doc.connected?.areas||!Object.keys(doc.connected.areas).length;
        viewingHome=false;stopWalk();
        el('home-reference').setAttribute('aria-pressed','false');
        el('stage-name').textContent=mapName(area);
        canvas.setAttribute('aria-label','Interactive '+mapName(area)+' map');
        el('terrain-panel').hidden=!outdoorEditor();
        el('local-area-panel').hidden=outdoorEditor();
        el('layers').hidden=!outdoorEditor();
        el('home-reference').hidden=area!=='road';
        document.querySelector('[data-tool=terrain]').hidden=!(outdoorEditor()||AreaLayout.outdoor(area));
        document.querySelector('[data-tool=place]').hidden=area==='house';
        el('library-panel').classList.toggle('no-area-assets',area==='house');
        changeLibrary();setTool('select');rebuild({areaChanged:true});renderTerrain();updateVersions();
        if(!flow().validated) el('validation-status').textContent='Validation pending';
        else el('validation-status').textContent='Routes valid';
        renderValidationReport();
        el('validation-results').textContent=flow().validated?'The last validation passed. Validate again to see details.':'Validate to check entrances and routes.';
        message(JSON.stringify(doc)!==saved?'Unsaved area draft resumed.':session.draft?'Saved area draft loaded.':'Approved area loaded.');
      } catch(error) {picker.value=previous;errors(error);}
      finally {picker.disabled=false;}
    };
  }

  function stopWalk() {
    walkStarted=null;
    el('visual-walk').textContent='Walk Juju';
    el('visual-walk').setAttribute('aria-pressed','false');
  }
  function buildWalk() {
    const stand=(x,y)=>road.nearbyStanding(road.unproject(x,y),null,1.8);
    // Use the same navigation and projection as Play Draft. Authored edits can make this route unavailable.
    const start=stand(1398,1000),end=stand(1468,1076);
    const route=start&&end&&road.findPath(start,end);
    walkSegments=[];
    walkLength=0;
    let from=start;
    for(const to of route??[]) {
      const length=Math.hypot(to.x-from.x,to.y-from.y);
      if(length>.001) {
        walkSegments.push({from,to,length,start:walkLength});
        walkLength+=length;
      }
      from=to;
    }
    if(!walkLength) stopWalk();
    el('visual-route').hidden=!walkLength;
  }
  function demonstrationActor(now) {
    if(!demonstration||!walkLength) return null;
    const input=el('visual-position');
    const moving=walkStarted!==null;
    const stride=moving?(now-walkStarted)/1000*3.05:0;
    const traveled=moving?stride%(walkLength*2):Number(input.value)*walkLength;
    const distance=traveled>walkLength?2*walkLength-traveled:traveled;
    const segment=walkSegments.find(({start,length})=>distance<=start+length)??walkSegments.at(-1);
    const {from,to,start,length}=segment;
    const t=(distance-start)/length;
    const direction=traveled>walkLength?-1:1;
    const dx=(to.x-from.x)*direction,dy=(to.y-from.y)*direction;
    if(moving) input.value=distance/walkLength;
    const person={id:'juju',zone:'road',moving,stride,
      facing:Math.abs(dx)>Math.abs(dy)?dx>0?'se':'nw':dy>0?'sw':'ne',
      x:from.x+(to.x-from.x)*t,y:from.y+(to.y-from.y)*t};
    return {...person,draw:(context,foot)=>PeopleArt.draw(context,foot,person,now,true,false,
      {wearBag:true,reduceMotion:prefersStill.matches,clock:prefersStill.matches?0:now,worldScale:layout.worldScale?.[person.id]})};
  }

  const waterLabels={animation:'Water animation',riverSpeed:'River flow speed',streamSpeed:'Stream flow speed',
    pondRipple:'Pond ripple intensity',detail:'Water surface detail',reflection:'Reflection intensity',
    lotus:'Lotus movement intensity',shoreline:'Shoreline ripple intensity'};
  function updateWater(key,value,commit) {
    const next=clone(doc.water??{}),body=el('water-body').value;
    const options=body?((next.overrides??={})[body]??={}):next;
    options[key]=value;
    if(commit) {
      waterPreview=null;
      change({...doc,water:next},'Water settings updated.',{visualOnly:true});
    } else waterPreview=next;
  }
  function syncWater() {
    const panel=el('water-panel'),outdoor=(outdoorEditor()||AreaLayout.outdoor(area));
    panel.hidden=!outdoor;
    el('bridge-debug-row').hidden=!outdoorEditor();
    if(!outdoor) return;
    const select=el('water-body'),zone=outdoorEditor()?'road':area,bodies=WaterSettings.bodies[zone],previous=select.value;
    select.replaceChildren(new Option('Area defaults',''),...bodies.map(id=>new Option(title(id),id)));
    select.value=bodies.includes(previous)?previous:'';
    const config=WaterSettings.resolve(doc.water,zone,select.value),controls=el('water-controls');
    controls.replaceChildren();
    for(const [key,label] of Object.entries(waterLabels)) {
      const body=select.value;
      if(key==='riverSpeed'&&(!outdoorEditor()||body&&body!=='river')||
        key==='streamSpeed'&&(!outdoorEditor()||body&&body!=='stream')||
        ['pondRipple','lotus'].includes(key)&&body&&body!=='pond'||key==='lotus'&&area==='garden') continue;
      const row=text('label',label,key==='animation'?'check':'stack');
      const input=element('input',{type:key==='animation'?'checkbox':'range',id:'water-'+key});
      if(key==='animation') input.checked=config[key];
      else {
        [input.min,input.max]=WaterSettings.ranges[key];input.step=.01;input.value=config[key];
        const output=text('output',Math.round(config[key]*100)+'%');
        row.append(output);
        input.oninput=()=>{output.value=Math.round(input.value*100)+'%';updateWater(key,input.valueAsNumber,false);};
        input.onpointercancel=()=>{waterPreview=null;syncWater();};
      }
      input.onchange=()=>updateWater(key,key==='animation'?input.checked:input.valueAsNumber,true);
      row.append(input);controls.append(row);
    }
  }
  el('water-body').onchange=()=>{waterPreview=null;syncWater();};
  el('water-reset').onclick=()=>{
    const next=clone(doc.water??{}),body=el('water-body').value;
    if(body&&next.overrides) delete next.overrides[body];
    change({...doc,water:body?next:undefined},'Water defaults restored.',{visualOnly:true});
  };
  el('bridge-debug').onchange=event=>{visibility.set('bridges',event.target.checked);};
  const movementLabels={indoorWalk:'Indoor walk (tiles/s)',outdoorRun:'Outdoor jog (tiles/s)',
    walkFPS:'Walk playback (FPS)',runFPS:'Run playback (FPS)',acceleration:'Acceleration (tiles/s²)',deceleration:'Deceleration (tiles/s²)'};
  const movementCharacter=el('movement-character'),movementPreset=el('movement-preset');
  const movementCanvas=el('movement-preview'),movementContext=movementCanvas.getContext('2d');
  const movementFrame=el('movement-frame'),movementPanel=el('movement-panel');
  let movementLive=null,movementCycle=0;
  const movementScope=()=>movementPreset.value==='shared'?'shared':movementCharacter.value;
  const movementSource=()=>{
    if((outdoorEditor()||AreaLayout.outdoor(area))||area==='house') return [];
    return [session?.related?.house?.movement];
  };
  function movementTuning(preview=false) {
    const who=preview?movementCharacter.value:movementScope();
    return MovementSettings.resolve(who,...movementSource(),doc.movement,movementLive);
  }
  const movementFields=Object.entries(movementLabels).map(([key,label])=>{
    const [min,max,step]=MovementSettings.ranges[key];
    const row=element('label',{className:'stack',textContent:label});
    const input=element('input',{type:'range',min,max,step,id:'movement-'+key});
    const value=element('output');
    row.append(input,value);
    el('movement-fields').append(row);
    input.oninput=()=>{
      movementLive={[movementScope()]:{[key]:input.valueAsNumber}};
      value.value=input.value;
    };
    input.onchange=()=>{
      const scope=movementScope();
      const movement={...doc.movement,[scope]:{...doc.movement?.[scope],[key]:input.valueAsNumber}};
      movementLive=null;
      change({...doc,movement},'Movement preset updated.',{visualOnly:true});
    };
    input.onpointercancel=()=>{movementLive=null;syncMovement();};
    return {key,input,value};
  });
  function syncMovement() {
    movementLive=null;
    const tuning=movementTuning();
    for(const {key,input,value} of movementFields) input.value=value.value=tuning[key];
    const pose=el('movement-pose');
    pose.querySelector('[value=run]').disabled=!(outdoorEditor()||AreaLayout.outdoor(area));
    if(pose.selectedOptions[0].disabled) pose.value='walk';
  }
  movementCharacter.onchange=movementPreset.onchange=syncMovement;
  el('movement-reset').onclick=()=>{
    const movement={...doc.movement};
    delete movement[movementScope()];
    change({...doc,movement:Object.keys(movement).length?movement:undefined},'Movement preset reset.',{visualOnly:true});
  };
  function paintMovement(now) {
    if(!movementPanel.open) return;
    const id=movementCharacter.value,zone=outdoorEditor()?'road':AreaLayout.zone(area),facing=el('movement-direction').value;
    const requested=el('movement-pose').value,movement=movementTuning(true);
    const running=requested==='run'&&(outdoorEditor()||AreaLayout.outdoor(area));
    const artwork=running&&CharacterVisual.hasRunArtwork(id,facing)&&CharacterAssets.runFrames[id].every(VisualPacks.ready);
    const pace=MovementSettings.pace(movement,zone,artwork,false);
    const fps=artwork?movement.runFPS:movement.walkFPS;
    const dt=Math.min(.05,(now-previous)/1000);
    movementCycle=(movementCycle+dt*fps/(artwork?8:6))%1;
    const moving=requested!=='idle';
    const person={...CharacterAssets.profiles.find(person=>person.id===id),zone,facing,moving,running,movement,gaitPhase:movementCycle};
    const foot={x:128,y:112};
    movementContext.clearRect(0,0,256,144);
    const state=PeopleArt.draw(movementContext,foot,person,now,false,false,{reduceMotion:prefersStill.matches});
    if(el('movement-anchor').checked) {
      movementContext.beginPath();
      movementContext.moveTo(foot.x-21,foot.y);
      movementContext.lineTo(foot.x+21,foot.y);
      movementContext.moveTo(foot.x,foot.y-8);
      movementContext.lineTo(foot.x,foot.y+8);
      movementContext.strokeStyle='#b34f33';
      movementContext.stroke();
    }
    const caption=running&&!artwork?'Walking fallback':state.animation.label;
    const description=caption+' · '+(state.frame+1)+' / '+state.animation.frameCount+
      (moving?' · '+fps+' FPS · '+pace.toFixed(2)+' tiles/s':'');
    if(movementFrame.value!==description) movementFrame.value=description;
  }

  let previous=performance.now();
  function paint(now) {
    const began=performance.now();
    paintMovement(now);
    const frame=viewport.worldFrame(),zone=outdoorEditor()?(viewingHome?'garden':'road'):AreaLayout.zone(area);
    viewport.startFrame(ctx);
    const environment=visualSettings(),minute=environment.previewMinute??660;
    const sampledLook=WorldLighting.sample(minute);
    let look=sampledLook;
    if(area==='garden'||area==='house') look={...sampledLook,lamps:sampledLook.lamps*(doc.light??1)};
    if(zone==='house') {
      const documents={...session.related,[area]:doc};
      look={...look,lamps:sampledLook.lamps*(documents.house?.light??1),
        roomLamps:Object.fromEntries([...House.rooms.map(({id})=>id),'bathroom'].map(id=>[id,documents[id]?.light]))};
    }
    if(!outdoorEditor()) {
      areaEditor.draw(ctx,{...state,waterSettings:waterPreview??doc.water},frame,now,look,environment,backgroundSettings(),forestSettings(),session.boundsAnchors);
      if(area==='garden') drawFrameGuide();
      if(tool==='background') drawBackgroundGuide(frame);
      drawPortals();
      recordFrame(now,began);
      return;
    }
    if(viewingHome) homeBackdrop??=HouseArt.backdrop('garden');
    HouseArt.frameBase(ctx,zone,frame,homeBackdrop,viewingHome?null:backgroundSettings(),
      viewingHome?null:forestSettings(),tool==='bounds'?proposedBox():undefined,session.boundsAnchors);
    if(tool==='bounds'&&!viewingHome&&boundsProposals.has(area)) {
      boundsDifference(frameCorners(proposedBox()),frameCorners(currentBox()),()=>VillageTerrain.previewGrass(ctx,frame));
    }
    const ambient=prefersStill.matches?0:now;
    const elapsed=Math.min(.05,(now-previous)/1000);
    const actors=[];
    if(!viewingHome) for(const sim of simulations) {
      VillageLife.tick(sim.life,minute>=1200?'night':'afternoon',elapsed,{motion:!prefersStill.matches});
      actors.push(...VillageLife.visibleActors(sim.life,true,frame).filter(item=>!hidden(item)));
      ResidentMotion.tick(sim.residents,{phase:residentPreview?.panel.open?residentPreview.previewPhase.value:'afternoon',dt:elapsed});
      actors.push(...ResidentMotion.actors(sim.residents));
    }
    const active=viewingHome?null:demonstrationActor(now);
    if(!viewingHome&&tool==='scale') {
      const reference=road.unproject(frame.x+frame.width*.52,frame.y+frame.height*.57);
      const sample=road.nearbyStanding(reference,null,5);
      const arrival=sample?[sample.x,sample.y]:road.arrivals.farmGate?.points[0];
      for(const [i,id] of (arrival?['juju','thithi']:[]).entries()) {
        const person={id,x:arrival[0]+i*.7,y:arrival[1],zone:'road',facing:'se'};
        actors.push({...person,draw:(context,foot)=>PeopleArt.draw(context,foot,person,now,false,false,
          {wearBag:true,reduceMotion:true,worldScale:layout.worldScale?.[id]})});
      }
    }
    if(active) actors.push(active);
    const visualFocus=selected().find(entry=>entry.kind==='residents')?.item;
    HouseArt.dynamic(ctx,{...state,lighting:look,worldFrame:frame,environment,environmentGlobal:true,waterSettings:waterPreview??doc.water,active,visualFocus,
      hidden:viewingHome?null:item=>hidden(item)||scalePreview?.has(item.id),lamps:look.lamps>.37},
      actors,null,[],now,zone,look.lamps,ambient);
    if(!viewingHome&&scalePreview) for(const entry of selected()) {
      const factor=scalePreview.get(entry.id)/currentScale(entry);
      if(!Number.isFinite(factor)) continue;
      const [x,y]=at(entry);
      ctx.save();
      ctx.translate(x,y);
      ctx.scale(factor,factor);
      ctx.translate(-x,-y);
      HouseArt.previewRoadObject(ctx,entry.item,{...state,lighting:look,worldFrame:frame});
      ctx.restore();
    }
    if(!viewingHome) {overlays(frame);paintResidentPreview(now);paintAnimalPreview(now);drawPortals();}
    recordFrame(now,began);
  }
  function recordFrame(now,began) {
    const size=Math.round(viewport.scale()*100)+'%';
    if(el('zoom').textContent!=='Zoom '+size) el('zoom').textContent='Zoom '+size;
    if(metrics.render.length===180) {metrics.render.shift();metrics.frame.shift();}
    metrics.render.push(performance.now()-began);
    metrics.frame.push(now-previous);
    previous=now;
    requestAnimationFrame(paint);
  }

  function locateValidationObject(location) {
    if(!keepInspector()) return;
    if(!outdoorEditor()) {
      areaEditor.choose(location,true);
      return;
    }
    if(viewingHome) el('home-reference').click();
    const entry=entries.get(location);
    if(entry&&!choose(location)) return;
    const site=!entry&&road.objects.find(item=>item.id===location.replace(/^portal:/,''));
    const feature=!entry&&!site&&(layout.paths.find(path=>path.id===location)||layout.waterFeatures?.find(body=>body.id===location));
    if(feature) {
      setTool(feature.nodes?'roads':'water');
      terrainType=location;
      renderTerrain();
    }
    const point=entry?at(entry):site?Object.values(road.project(site.x,site.y)):(feature?.nodes??feature?.polygon)?.[0];
    if(!point) return;
    if(viewport.scale()<.48) viewport.zoomBy(.48/viewport.scale());
    viewport.focus({x:point[0],y:point[1]});
  }
  function renderValidationReport() {
    const panel=el('workflow-validation'),summary=el('validation-summary'),progress=el('validation-progress'),content=el('validation-issues');
    const report=flow().validation;
    panel.hidden=!report;
    if(!report) return;
    const elapsed=(report.elapsed/1000).toFixed(1)+' s';
    progress.hidden=!report.running;
    if(report.running) {
      summary.textContent='Checking routes, arrivals and crossings… '+elapsed+' elapsed';
      content.replaceChildren();
      return;
    }
    const result=report.result;
    if(!result) return;
    const {errors,warnings,checks}=result;
    const count=(value,word)=>value+' '+word+(value===1?'':'s');
    summary.textContent=(result.ok?'Validation passed':'Validation failed')+' · '+count(errors.length,'error')+' · '+
      count(warnings.length,'warning')+' · '+elapsed+' elapsed';
    content.replaceChildren();
    const structured=result.issues??[];
    for(const [severity,reasons] of [['error',errors],['warning',warnings]]) {
      if(!reasons.length) continue;
      const reported=structured.filter(issue=>issue.severity===severity);
      const known=new Set(reported.map(issue=>issue.reason));
      const issues=[...reported,...reasons.filter(reason=>!known.has(reason)).map(reason=>({
        reason,suggestion:'Review the indicated location or setting and run Validate again.',
      }))];
      const list=element('ul',{className:'validation-list'});
      const grouped=new Map();
      for(const issue of issues) {
        const key=issue.reason,group=grouped.get(key);
        if(group) group.count++;
        else grouped.set(key,{issue,count:1});
      }
      for(const {issue,count} of grouped.values()) {
        const row=element('li',{className:'validation-issue'});
        const copy=element('div');
        if(issue.name) copy.append(text('strong',issue.name));
        copy.append(text('p',issue.reason+(count>1?' ('+count+' points)':'')),text('p',issue.suggestion,'hint'));
        row.append(copy);
        if(issue.location&&(entries.has(issue.location)||road.objects.some(item=>item.id===issue.location)||layout.paths.some(path=>path.id===issue.location)||
          layout.waterFeatures?.some(body=>body.id===issue.location)||!outdoorEditor())) {
          const button=element('button',{className:'small',textContent:'Locate Object',
            onclick:()=>locateValidationObject(issue.location)});
          row.append(button);
        }
        list.append(row);
      }
      if(severity==='error') content.append(list);
      else {
        const details=element('details');
        details.append(text('summary','Review '+count(warnings.length,'warning')),list);
        content.append(details);
      }
    }
    if(!checks.length&&!errors.length) summary.textContent+=' · No route checks';
  }
  function showValidation(result,elapsed=result.routeMs??0) {
    flow().validation={result,elapsed};
    renderValidationReport();
    const contents=el('validation-results');
    contents.replaceChildren(text('p',result.checks.length+' route and crossing checks passed.'));
    for(const [entries,className] of [[result.errors,'error'],[result.warnings,'hint']]) {
      if(!entries.length) continue;
      const list=element('ul',{className});
      list.append(...entries.map(value=>text('li',value)));
      contents.append(list);
    }
    el('validation-status').textContent=result.ok?'Routes valid · '+result.warnings.length+' warnings':result.errors.length+' validation '+(result.errors.length===1?'error':'errors');
  }
  function workflowStage(step,detail) {
    workflowBusy=step;
    flow().detail=detail;
    updateWorkflow();
  }
  function checkSnapshot(snapshot) {
    if(doc!==snapshot||pendingProperties()?.pending()) throw Error('The draft changed during this step. Save the current edits and try again.');
  }
  async function validate(snapshot) {
    workflowStage('validate','Checking crossings and routes…');
    const started=performance.now();
    const report={running:true,elapsed:0};
    flow().validation=report;
    renderValidationReport();
    const timer=setInterval(()=>{
      report.elapsed=performance.now()-started;
      if(flow().validation===report) el('validation-summary').textContent='Checking routes, arrivals and crossings… '+
        (report.elapsed/1000).toFixed(1)+' s elapsed';
    },100);
    try {
      const result=await api('validate',{document:snapshot});
      checkSnapshot(snapshot);
      showValidation(result,performance.now()-started);
      flow().validated=result.ok;
      if(!result.ok) {
        flow().previewed=false;
        throw Error('Review the errors below the workflow, then validate again.');
      }
      message('Navigation checks passed.');
    } catch(error) {
      if(flow().validation===report) showValidation({ok:false,errors:[error.message],warnings:[],checks:[]},performance.now()-started);
      throw error;
    } finally {clearInterval(timer);}
  }
  function guided(step,run) {
    action(step,async()=>{
      if(workflowBusy||el('area').disabled) return;
      flow().error=null;
      workflowStage(step);
      try {await run();}
      catch(error) {
        flow().error={step:workflowBusy,message:error.message};
        errors(error);
      } finally {
        workflowBusy=null;
        updateWorkflow();
      }
    });
  }
  async function confirmAction(title,description,word) {
    const dialog=el('confirm-dialog');
    el('confirm-title').textContent=title;
    el('confirm-text').textContent=description;
    el('confirm-input').value='';
    el('confirm-submit').disabled=true;
    el('confirm-input').oninput=()=>{el('confirm-submit').disabled=el('confirm-input').value!==word;};
    dialog.returnValue='';
    dialog.showModal();
    el('confirm-input').focus();
    return new Promise(resolve=>dialog.addEventListener('close',()=>resolve(dialog.returnValue==='ok'&&el('confirm-input').value===word),{once:true}));
  }
  function updateVersions() {
    el('publish-repository').title=session.git?.error??'Write game map data to this Git checkout';
    el('published-link').href=session.published??session.playUrl;
    el('load-repository').hidden=standalone()||!session.git?.revision;
    el('repository-link').href=session.playUrl+'repository/';
    const options=session.versions.slice().reverse().map(({id,date})=>new Option(
      (id===session.current?'Current · ':'')+(date?new Date(date).toLocaleString()+' · '+id.slice(0,8):'Approved village source'),id));
    el('history').replaceChildren(...options);
    const current=session.versions.find(entry=>entry.id===session.current);
    if(current?.previous) el('history').value=current.previous;
  }
  const action=(id,run)=>{
    el(id).addEventListener('click',async()=>{
      try {await run();} catch(error) {errors(error);}
    });
  };
  action('undo',()=>travelHistory(undo,redo,'Undone.'));
  action('redo',()=>travelHistory(redo,undo,'Redone.'));
  guided('validate',async()=>{
    if(!keepInspector()) throw Error('Save the Inspector edits before validating.');
    await validate(doc);
  });
  let portalNetwork,portalPair,portalStep='source',portalSide='a',portalGhost=null;
  const portalArea=()=>outdoorEditor()?area:AreaLayout.zone(area);
  const portalNav=()=>outdoorEditor()?road:WorldScenes.maps[portalArea()];
  const portalName=id=>portalNetwork?.names[id==='garden'?'house':id]??mapName(id);
  const portalOn=id=>portalNetwork?.enabled[id==='garden'?'house':id];
  const portalError=error=>{
    const feedback=el('portal-feedback');
    if(feedback) feedback.textContent=error.message;
    errors(error);
  };
  async function loadPortalNetwork() {
    portalNetwork=await api('map-network',{});
    if(tool==='portal') renderPortalEditor();
  }
  async function openPortalMap(id) {
    if(area!==id) {
      el('area').value=id;
      await el('area').onchange();
      if(area!==id) throw Error('Apply or cancel the open Inspector properties first.');
    }
    setTool('portal');
    renderPortalEditor();
  }
  async function beginPortal(from,to=null,pair=null) {
    portalNetwork=await api('map-network',{});
    portalPair=pair?structuredClone(pair):{id:'map-'+crypto.randomUUID(),a:{area:from},b:{area:to}};
    portalSide=pair&&pair.b.area===from?'b':'a';
    portalStep=pair?'review':'source';
    await openPortalMap(from);
  }
  function resetPortal() {
    portalPair=null;portalStep='source';portalSide='a';portalGhost=null;
    renderPortalEditor();
  }
  const localPortals=()=>portalNetwork?.pairs.flatMap(pair=>['a','b']
    .filter(side=>pair[side].area===portalArea()).map(side=>({pair,side,end:pair[side]})))??[];
  function portalHit(at) {
    return localPortals().find(({end})=>{
      const point=portalNav().project(...end.at);
      return Math.hypot(point.x-at[0],point.y-at[1])<20/viewport.scale();
    });
  }
  function choosePortal(hit) {
    portalPair=structuredClone(hit.pair);portalSide=hit.side;portalStep='review';renderPortalEditor();
  }
  async function placePortal(at,side) {
    const pair=portalPair,map=portalArea(),point=portalNav().unproject(...at);
    const {area:placedArea,...placement}=await api('portal-point',{
      map,at:[point.x,point.y].map(value=>Math.round(value*100)/100),
    });
    if(pair===portalPair) pair[side]={...pair[side],area:placedArea,...placement};
    return pair===portalPair;
  }
  async function clickPortal(at) {
    if(!portalNetwork) return;
    const hit=portalHit(at);
    if(hit&&(!portalPair||portalStep==='review')) {choosePortal(hit);return;}
    if(!portalPair) portalPair={id:'map-'+crypto.randomUUID(),a:{area:portalArea()},b:{}};
    if(portalStep==='source') {
      if(!await placePortal(at,'a')) return;
      portalStep=portalPair.b.area?'return':'destination';
      if(portalStep==='return') await openPortalMap(portalPair.b.area);
    } else if(portalStep==='return'||portalStep==='move') {
      if(!await placePortal(at,portalStep==='return'?'b':portalSide)) return;
      portalStep='review';
    }
    renderPortalEditor();
  }
  function portalDrag(start) {
    const hit=portalHit(start);
    if(!hit||portalPair&&portalStep!=='review') return null;
    return {move:event=>{portalGhost=eventPoint(event);},finish:cancelled=>{
      const target=portalGhost;portalGhost=null;
      if(cancelled||!target) return;
      choosePortal(hit);
      placePortal(target,hit.side).then(renderPortalEditor).catch(portalError);
    }};
  }
  async function savePortal(remove=false) {
    const current=portalPair;
    if(!remove) for(const [side,other] of [['a','b'],['b','a']]) {
      current[side].label=current[side].label?.trim()||'Go to '+portalName(current[other].area);
    }
    const pairs=portalNetwork.pairs.filter(pair=>pair.id!==current.id);
    if(!remove) pairs.push(current);
    portalNetwork=await api('save-map-network',{...portalNetwork,pairs});
    for(const workspace of workspaces.values()) if(workspace.session.git) workspace.session.git.network=portalNetwork.revision;
    if(session.git) session.git.network=portalNetwork.revision;
    if(remove) resetPortal();
    else {portalPair=structuredClone(portalNetwork.pairs.find(pair=>pair.id===current.id));renderPortalEditor();}
    message(remove?'Connection removed.':'Two-way portal saved.');
  }
  function renderPortalEditor() {
    const panel=el('portal-inspector');
    if(tool!=='portal'||!portalNetwork) return;
    const hint=el('canvas-hint'),feedback=text('p','','error');
    feedback.id='portal-feedback';
    panel.replaceChildren(text('h3','Portals'),feedback);
    const existing=localPortals();
    const pick=builderSelect(panel,'Connection on this map','editor-portals',[['','New portal'],...existing.map(({pair,side,end})=>[pair.id+side,end.label])]);
    pick.value=portalPair?portalPair.id+portalSide:'';
    pick.onchange=()=>{
      const hit=existing.find(({pair,side})=>pair.id+side===pick.value);
      if(hit) choosePortal(hit);else resetPortal();
    };
    if(!portalPair||portalStep==='source'||portalStep==='return'||portalStep==='move') {
      hint.textContent=portalStep==='return'?'Click walkable ground for the return portal.':
        portalStep==='move'?'Click a new position for this portal.':'Click walkable ground to place a portal, or select an existing one.';
      panel.append(text('p',hint.textContent,'hint'));
    }
    function destination(side) {
      const other=side==='a'?'b':'a',options=[...Object.entries(portalNetwork.names).map(([id,label])=>
        id==='house'?['garden',label]:[id,label]),['house',portalNetwork.names.house+' / Indoors']]
        .filter(([id])=>id!==portalPair[other].area);
      const select=builderSelect(panel,'Destination map','editor-portal-destination',[['','Choose a map'],...options.map(([id,label])=>
        [id,label+(portalOn(id)?'':' (disabled)')])]);
      select.value='';
      select.onchange=async()=>{
        if(!select.value) return;
        try {
          if(portalPair[other].label==='Go to '+portalName(portalPair[side].area)) delete portalPair[other].label;
          portalPair[side]={area:select.value};
          portalSide=side;portalStep=side==='b'?'return':'move';
          await openPortalMap(select.value);
        } catch(error) {portalError(error);}
      };
    }
    if(portalStep==='destination') {
      hint.textContent='Choose a destination in Properties.';
      destination(portalSide==='a'?'b':'a');
    }
    if(portalPair&&portalStep==='review') {
      hint.textContent='Drag a portal to move it, or confirm the connection in Properties.';
      panel.append(text('p',portalName(portalPair.a.area)+' ↔ '+portalName(portalPair.b.area),'guided-summary'));
      if(!portalOn(portalPair.a.area)||!portalOn(portalPair.b.area)) {
        panel.append(text('p','This connection is saved even while one of its maps is disabled.','hint'));
      }
      const advanced=element('details');advanced.append(text('summary','Advanced'));
      for(const side of ['a','b']) {
        const end=portalPair[side],other=side==='a'?'b':'a';
        const label=builderField(panel,portalName(end.area)+' button label','editor-portal-'+side+'-label',
          end.label??'Go to '+portalName(portalPair[other].area),{type:'text'});
        label.maxLength=72;label.oninput=()=>{end.label=label.value;};
        const art=builderSelect(panel,'Entrance art','editor-portal-'+side+'-art',
          [['','Marker only'],['wooden_gate','Wooden gate'],['market_gate','Market gate']]);
        art.value=end.art??'';art.onchange=()=>{end.art=art.value||undefined;};
        for(const key of ['at','arrival']) {
          const field=builderField(advanced,portalName(end.area)+' '+(key==='at'?'entrance':'arrival')+' x, y',
            'editor-portal-'+side+'-'+key,end[key].join(', '),{type:'text'});
          field.onchange=()=>{
            const values=field.value.trim().split(/[ ,]+/).map(Number);
            if(values.length!==2||!values.every(Number.isFinite)) {portalError(Error('Enter two tile coordinates.'));return;}
            end[key]=values;
          };
        }
      }
      panel.append(advanced);
      const existing=portalNetwork.pairs.some(pair=>pair.id===portalPair.id);
      const controls=buttons([existing?'Save connection':'Confirm connection',()=>savePortal().catch(portalError)],
        ['Move entrance',()=>{portalStep='move';openPortalMap(portalPair[portalSide].area).catch(portalError);}],
        ['Show other end',()=>{portalSide=portalSide==='a'?'b':'a';openPortalMap(portalPair[portalSide].area).catch(portalError);}]);
      controls.firstElementChild.classList.add('primary');panel.append(controls);
      if(existing) {
        const options=buttons(['Reconnect destination',()=>{portalStep='destination';renderPortalEditor();}],
          ['Delete connection',()=>{if(confirm('Delete both ends of this portal?')) return savePortal(true).catch(portalError);}]);
        panel.append(options);
      }
    }
    if(portalPair) panel.append(buttons(['Cancel portal edit',resetPortal]));
  }
  function drawPortals() {
    if(tool!=='portal'||!portalNetwork) return;
    const entries=localPortals().filter(({pair})=>pair.id!==portalPair?.id);
    if(portalPair) for(const side of ['a','b']) {
      const end=portalPair[side];
      if(end.area===portalArea()&&end.at) entries.push({pair:portalPair,side,end});
    }
    for(const {pair,side,end} of entries) {
      const other=pair[side==='a'?'b':'a'];
      const point=portalNav().project(...end.at),[x,y]=[point.x,point.y];
      const selected=pair.id===portalPair?.id,scale=viewport.scale();
      if(end.art) {
        const art=VisualPacks.get(VillageDocument.entranceArt(end.art));
        if(art) VisualPacks.draw(ctx,art,x,y,{scale:68/(art.bounds[2]-art.bounds[0])});
      }
      mark([x,y],selected?'#ffd37d':portalOn(other.area)?'#9cda9a':'#b6b9ad',8);
      ctx.save();ctx.font='bold '+(12/scale)+'px system-ui';ctx.textAlign='center';
      ctx.strokeStyle='#24392e';ctx.lineWidth=4/scale;ctx.fillStyle='#fff8e2';
      const name='↗ '+(end.label??(other.area?portalName(other.area):'New portal'));
      ctx.strokeText(name,x,y-14/scale);ctx.fillText(name,x,y-14/scale);ctx.restore();
    }
    if(portalGhost) mark(portalGhost,'#ffd37d',9);
  }

  let overviewCamera;
  action('map-network',async()=>{
    const dialog=el('map-network-dialog'),cards=el('map-network-cards'),panel=el('map-network-form');
    const surface=el('world-overview-surface'),canvas=el('world-portal-lines'),line=canvas.getContext('2d');
    const settingsPanel=el('world-settings-fields'),status=el('map-network-status');
    let network=await api('map-network',{}),editing=null,drag=null,pickPoint=null,skipClick=false,pending=false,working=false;
    const camera=overviewCamera??={x:0,y:0,scale:1};
    const cardsById=new Map(),hitLines=[];
    let wire=null,connectFrom=null;
    const entryMap=id=>id==='house'?'garden':id;
    async function editOnCanvas(from,to=null,pair=null) {
      if(pending) await save();
      dialog.close();
      await beginPortal(entryMap(from),to&&entryMap(to),pair);
    }
    const tilePick=()=>area!=='road'&&!standalone()?'house':area;
    const canLeave=()=>!pending||confirm('Leave World Overview without saving its changes?');
    const refreshOverlay=async()=>{
      const requested=area,value=await api('session');
      if(area!==requested) return;
      session.overlay=value.overlay;
      for(const workspace of workspaces.values()) workspace.refreshTransfer=true;
      if(outdoorEditor()) rebuild({camera:false});
    };
    const go=async id=>{
      if(!canLeave()) return;
      dialog.close();await refreshOverlay();
      el('area').value=id==='house'?'garden':id;el('area').dispatchEvent(new Event('change'));
    };
    dialog.oncancel=event=>{if(!canLeave()) event.preventDefault();};
    dialog.querySelector('.world-head form').onsubmit=event=>{if(!canLeave()) event.preventDefault();};
    const newSpawn=id=>id==='house'?[5.58,House.depth-1.09]:id==='road'?
      WorldScenes.baseRoad().arrivals.farmGate.points[0]:network.maps[id].min.map((min,i)=>
        min+Math.min(i?10:5,network.maps[id].size[i]/2));
    const changed=()=>{pending=true;status.textContent='Unsaved world changes.';};
    const updateNames=()=>{
      worldNames=network.names;
      for(const option of el('area').options) option.textContent=mapName(option.value);
      el('stage-name').textContent=mapName(area);
    };
    function refreshCards() {
      for(const [id,card] of cardsById) {
        const [x,y]=network.positions[id];
        card.style.left=x+'px';card.style.top=y+'px';
        card.dataset.enabled=String(network.enabled[id]);
      }
      drawLines();
    }
    function drawLines() {
      cards.style.transform='translate('+camera.x+'px,'+camera.y+'px) scale('+camera.scale+')';
      const ratio=Math.min(devicePixelRatio,2),w=surface.clientWidth,h=surface.clientHeight;
      if(canvas.width!==Math.round(w*ratio)||canvas.height!==Math.round(h*ratio)) {
        canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio);
      }
      line.setTransform(ratio,0,0,ratio,0,0);
      line.clearRect(0,0,w,h);hitLines.length=0;
      const pairs=[{a:{area:'house'},b:{area:'road'},builtIn:true},...network.pairs];
      const mapOf=id=>id==='garden'?'house':id;
      const route=pair=>[mapOf(pair.a.area),mapOf(pair.b.area)].sort().join(':');
      const groups=new Map();
      for(const pair of pairs) {
        const key=route(pair);
        if(!groups.has(key)) groups.set(key,[]);
        groups.get(key).push(pair);
      }
      for(const pair of pairs) {
        const [a,b]=route(pair).split(':');
        if(!network.positions[a]||!network.positions[b]) continue;
        const [x,y]=network.positions[a],[u,v]=network.positions[b];
        const [sx,sy,dx,dy]=[x+102,y+58,u+102,v+58].map((n,i)=>n*camera.scale+(i%2?camera.y:camera.x));
        const parallel=groups.get(route(pair));
        const bend=(parallel.indexOf(pair)-(parallel.length-1)/2)*42;
        const path=new Path2D();path.moveTo(sx,sy);
        if(Math.abs(x-u)<25&&Math.abs(y-v)>200) {
          const offset=210*camera.scale+bend;
          path.bezierCurveTo(sx+offset,sy,sx+offset,dy,dx,dy);
        } else {
          const length=Math.hypot(dx-sx,dy-sy)||1;
          path.quadraticCurveTo((sx+dx)/2-bend*(dy-sy)/length,(sy+dy)/2+bend*(dx-sx)/length,dx,dy);
        }
        const active=network.enabled[a]&&network.enabled[b];
        line.strokeStyle=active?(pair.builtIn?'#a8c189':'#d7c18b'):'#777e72';
        line.lineWidth=editing?.id===pair.id&&!pair.builtIn?5:active?2.5:1.2;
        line.setLineDash(active?[]:[5,6]);line.stroke(path);
        if(!pair.builtIn) hitLines.push({path,pair});
      }
      line.setLineDash([]);
      if(wire) {
        line.strokeStyle='#d7ebb1';line.lineWidth=3;
        line.beginPath();line.moveTo(wire.x,wire.y);line.lineTo(wire.toX,wire.toY);line.stroke();
      }
    }
    function fit() {
      const positions=Object.values(network.positions),xs=positions.map(([x])=>x),ys=positions.map(([,y])=>y);
      const x=Math.min(...xs),y=Math.min(...ys),w=Math.max(...xs)-x+205,h=Math.max(...ys)-y+118;
      camera.scale=Math.min(1.4,(surface.clientWidth-48)/w,(surface.clientHeight-58)/h);
      camera.scale=Math.max(.22,camera.scale);
      camera.x=(surface.clientWidth-w*camera.scale)/2-x*camera.scale;
      camera.y=(surface.clientHeight-h*camera.scale)/2-y*camera.scale;
      drawLines();
    }
    function zoom(mult,x=surface.clientWidth/2,y=surface.clientHeight/2) {
      const next=Math.max(.22,Math.min(2.6,camera.scale*mult)),factor=next/camera.scale;
      camera.x=x-(x-camera.x)*factor;camera.y=y-(y-camera.y)*factor;camera.scale=next;drawLines();
    }
    surface.onwheel=event=>{
      event.preventDefault();
      if(event.ctrlKey||event.metaKey) {
        const bounds=surface.getBoundingClientRect();
        zoom(Math.exp(-event.deltaY*.006),event.clientX-bounds.left,event.clientY-bounds.top);
      } else {camera.x-=event.deltaX;camera.y-=event.deltaY;drawLines();}
    };
    surface.onpointerdown=event=>{
      if(event.button!==0||event.target.closest('input,label')) return;
      const handle=event.target.closest('.world-connect-handle');
      if(handle) {
        const rect=surface.getBoundingClientRect(),bounds=handle.getBoundingClientRect();
        const x=bounds.x+bounds.width/2-rect.x,y=bounds.y+bounds.height/2-rect.y;
        wire={from:handle.dataset.map,x,y,toX:x,toY:y,pointer:event.pointerId};
        surface.setPointerCapture(event.pointerId);drawLines();return;
      }
      if(!event.target.closest('.map-network-card')) {
        const rect=surface.getBoundingClientRect(),x=event.clientX-rect.x,y=event.clientY-rect.y;
        line.save();line.setTransform(1,0,0,1,0,0);line.lineWidth=16;line.setLineDash([]);
        const hit=hitLines.slice().reverse().find(({path})=>line.isPointInStroke(path,x,y));
        line.restore();
        if(hit) {editing=hit.pair;panel.closest('details').open=true;paintPortals();drawLines();return;}
      }
      const card=event.target.closest('.world-card-open'),id=card?.dataset.map;
      drag={pointer:event.pointerId,id,x:event.clientX,y:event.clientY,started:false,
        origin:id?[...network.positions[id]]:[camera.x,camera.y]};
    };
    surface.onpointermove=event=>{
      if(wire?.pointer===event.pointerId) {
        const rect=surface.getBoundingClientRect();wire.toX=event.clientX-rect.x;wire.toY=event.clientY-rect.y;
        const target=document.elementFromPoint(event.clientX,event.clientY)?.closest('[data-world-map]')?.dataset.worldMap;
        for(const [id,card] of cardsById) card.classList.toggle('portal-drop-target',id===target&&id!==wire.from);
        drawLines();return;
      }
      if(drag?.pointer!==event.pointerId) return;
      const dx=event.clientX-drag.x,dy=event.clientY-drag.y;
      if(!drag.started&&Math.hypot(dx,dy)<5) return;
      if(!drag.started) {drag.started=true;surface.setPointerCapture(event.pointerId);}
      if(drag.id) {
        network.positions[drag.id]=[drag.origin[0]+dx/camera.scale,drag.origin[1]+dy/camera.scale];
        changed();refreshCards();
      } else {camera.x=drag.origin[0]+dx;camera.y=drag.origin[1]+dy;drawLines();}
    };
    surface.onpointerup=surface.onpointercancel=event=>{
      if(wire) {
        const {from}=wire;
        for(const card of cardsById.values()) card.classList.remove('portal-drop-target');
        const to=document.elementFromPoint(event.clientX,event.clientY)?.closest('[data-world-map]')?.dataset.worldMap;
        wire=null;drawLines();
        if(event.type!=='pointercancel') {
          if(to&&to!==from) editOnCanvas(from,to).catch(error=>{status.textContent=error.message;});
          else {connectFrom=from;status.textContent='Drop on a destination card, or click a destination to continue.';}
        }
      }
      if(drag?.started) {skipClick=true;setTimeout(()=>{skipClick=false;},0);}
      drag=null;
    };
    el('world-zoom-in').onclick=()=>zoom(1.22);
    el('world-zoom-out').onclick=()=>zoom(1/1.22);
    el('world-fit').onclick=fit;
    const observer=new ResizeObserver(drawLines);
    observer.observe(surface);
    dialog.addEventListener('close',()=>{
      refreshOverlay().catch(errors);
      observer.disconnect();
      surface.onwheel=surface.onpointerdown=surface.onpointermove=surface.onpointerup=surface.onpointercancel=null;
    },{once:true});
    function thumbnail(id,map) {
      const image=element('canvas',{width:410,height:154});
      image.setAttribute('aria-hidden','true');
      const ctx=image.getContext('2d'),[w,h]=map.size,[minX,minY]=map.min;
      const scale=Math.min(366/(w+h),107/((w+h)*.48)),origin=[205-(w-h)*scale/2,23];
      const point=({x,y})=>[origin[0]+(x-minX-y+minY)*scale,origin[1]+(x-minX+y-minY)*scale*.48];
      image.worldTile=event=>{
        const rect=image.getBoundingClientRect();
        const u=((event.clientX-rect.left)*image.width/rect.width-origin[0])/scale;
        const v=((event.clientY-rect.top)*image.height/rect.height-origin[1])/(scale*.48);
        return [minX+(u+v)/2,minY+(v-u)/2].map(value=>Math.round(value*100)/100);
      };
      const assets=map.objects.flatMap(item=>{
        const art=SweetHomePackData.assets[item.asset];
        if(!art) return [];
        const sprite=new Image();sprite.src=art.groundTreatment?.path??art.path;
        return [{...item,art,sprite}];
      }).sort((a,b)=>a.x+a.y-b.x-b.y);
      function path(points) {
        ctx.beginPath();ctx.moveTo(...point(points[0]));for(const entry of points.slice(1)) ctx.lineTo(...point(entry));
      }
      function draw() {
        ctx.fillStyle='#c4d3ab';ctx.fillRect(0,0,image.width,image.height);
        if(id==='house') {
          homeBackdrop??=HouseArt.backdrop('garden');
          const map=WorldScenes.maps.garden,frame=map.view.overview??map.view.bounds;
          if(frame) {
            const ratio=homeBackdrop.width/map.view.width;
            const width=image.width,height=image.height,scale=Math.min(width/frame.width,height/frame.height);
            const x=frame.x-width/scale/2,y=frame.y-height/scale/2,worldFrame={x,y,width:width/scale,height:height/scale};
            ctx.drawImage(homeBackdrop,x*ratio,y*ratio,worldFrame.width*ratio,worldFrame.height*ratio,0,0,width,height);
            ctx.save();ctx.setTransform(scale,0,0,scale,-x*scale,-y*scale);
            const look=WorldLighting.sample(660);
            HouseArt.dynamic(ctx,{...state,worldFrame,lighting:look},[],null,[],0,'garden',0,0);
            ctx.restore();
          } else ctx.drawImage(homeBackdrop,0,0,image.width,image.height);
          return;
        }
        path(map.land);ctx.fillStyle='#a5bb82';ctx.fill();
        ctx.save();
        path([{x:minX,y:minY},{x:minX+w,y:minY},{x:minX+w,y:minY+h},{x:minX,y:minY+h}]);ctx.closePath();ctx.clip();
        for(const road of map.roads) {path(road);ctx.strokeStyle='#d9bd87';ctx.lineWidth=2.4;ctx.stroke();}
        for(const water of map.water) {path(water);ctx.closePath();ctx.lineWidth=3;ctx.strokeStyle='#d2ba8b';ctx.stroke();ctx.fillStyle='#70a4ad';ctx.fill();}
        ctx.restore();
        for(const {x,y,w,d,at,size,art,sprite,flipX} of assets) if(sprite.complete&&sprite.naturalWidth) {
          const [u,v]=point(at??{x:x+w/2,y:y+d/2}),[l,t,r,b]=art.bounds,[ax,ay]=art.anchor;
          const factor=(size??55)/(r-l)*scale/24;
          const k=sprite.naturalWidth/art.size[0],j=sprite.naturalHeight/art.size[1];
          ctx.save();ctx.translate(u,v);if(flipX) ctx.scale(-1,1);
          ctx.drawImage(sprite,l*k,t*j,(r-l)*k,(b-t)*j,(l-ax)*factor,(t-ay)*factor,(r-l)*factor,(b-t)*factor);
          ctx.restore();
        }
      }
      draw();
      let frame;
      for(const {sprite} of assets) sprite.addEventListener('load',()=>{
        if(frame!==undefined) return;
        frame=requestAnimationFrame(()=>{frame=undefined;draw();});
      },{once:true});
      return image;
    }
    function paintCards() {
      cards.replaceChildren();cardsById.clear();
      for(const [id,name] of Object.entries(network.names)) {
        const card=element('article',{className:'map-network-card'});card.dataset.worldMap=id;
        const open=element('button',{type:'button',className:'world-card-open',title:'Open '+name});
        open.dataset.map=id;
        open.setAttribute('aria-label','Open '+name);
        const image=thumbnail(id,network.maps[id]);
        open.append(image,text('span',name),text('small',network.maps[id].size.join(' × ')+' tiles'));
        open.onclick=event=>{
          if(skipClick) return;
          if(connectFrom&&connectFrom!==id) {
            editOnCanvas(connectFrom,id).catch(error=>{status.textContent=error.message;});return;
          }
          if(pickPoint) {
            if(id!==pickPoint.id||event.target!==image) {status.textContent='Click the preview image for '+network.names[pickPoint.id]+'.';return;}
            const [x,y]=image.worldTile(event),map=network.maps[id];
            if(x<map.min[0]||y<map.min[1]||x>map.min[0]+map.size[0]||y>map.min[1]+map.size[1]) {
              status.textContent='Choose a point inside the map.';return;
            }
            const {field}=pickPoint;
            pickPoint=null;field.value=x+', '+y;field.dispatchEvent(new Event('input'));
            status.textContent='Map point selected.';
            return;
          }
          go(id);
        };
        const label=element('label',{className:'world-card-enabled'});
        const check=element('input',{type:'checkbox',checked:network.enabled[id]});
        check.setAttribute('aria-label','Enable '+name);
        check.onchange=()=>{
          network.enabled[id]=check.checked;
          if(!network.enabled[network.start]) {
            network.start=Object.keys(network.enabled).find(key=>network.enabled[key])??'';
            network.spawn=network.start?newSpawn(network.start):[0,0];
          }
          changed();refreshCards();paintSettings();
        };
        label.append(check);
        const handle=element('button',{type:'button',className:'world-connect-handle',textContent:'+'});
        handle.dataset.map=id;handle.setAttribute('aria-label','Connect from '+name);
        handle.onclick=()=>{connectFrom=id;status.textContent='Choose a destination card.';};
        card.append(open,label,handle);cards.append(card);cardsById.set(id,card);
      }
      refreshCards();
    }
    function pickTile(id,field) {
      if(id==='house'||id==='garden') {status.textContent='Use the Home workspace cursor readout for this entrance.';return;}
      if(!network.maps[id]) return;
      pickPoint={id,field};
      status.textContent='Click the preview image for '+network.names[id]+'.';
    }
    function coords(field) {
      const values=field.value.trim().split(/[ ,]+/).map(Number);
      if(values.length!==2||!values.every(Number.isFinite)) throw Error('Enter two tile coordinates separated by a comma.');
      return values;
    }
    async function save() {
      if(working) throw Error('A world save is in progress.');
      working=true;
      try {
        network=await api('save-map-network',network);
    for(const workspace of workspaces.values()) if(workspace.session.git) workspace.session.git.network=network.revision;
    if(session.git) session.git.network=network.revision;
        pending=false;updateNames();paintCards();paintSettings();paintPortals();paintTransfers();
        status.textContent='World draft saved locally.';
      } finally {working=false;}
    }
    function paintSettings() {
      settingsPanel.replaceChildren();
      const initial=builderSelect(settingsPanel,'Starting map','world-start',Object.entries(network.names).filter(([id])=>network.enabled[id]));
      initial.value=network.start;
      const at=builderField(settingsPanel,'Spawn x, y (tiles)','world-spawn',network.spawn.join(', '),{type:'text'});
      at.oninput=()=>{try {network.spawn=coords(at);changed();} catch(error) {status.textContent=error.message;}};
      initial.onchange=()=>{network.start=initial.value;network.spawn=newSpawn(initial.value);at.value=network.spawn.join(', ');changed();};
      settingsPanel.append(buttons(['Pick spawn on preview',()=>pickTile(initial.value,at)]),text('h3','Map name'));
      const pick=builderSelect(settingsPanel,'Map','world-rename-map',Object.entries(network.names));
      pick.value=tilePick();
      const name=builderField(settingsPanel,'Name','world-map-name',network.names[pick.value],{type:'text'});
      name.maxLength=50;
      pick.onchange=()=>{name.value=network.names[pick.value];};
      name.onchange=()=>{
        if(!name.value.trim()) {name.value=network.names[pick.value];return;}
        network.names[pick.value]=name.value.trim();changed();paintCards();
      };
      settingsPanel.append(buttons(['Open selected map',()=>go(pick.value)]));
    }
    function paintPortals() {
      panel.replaceChildren();
      const pairs=builderSelect(panel,'Portal pairs','map-network-pairs',[['','Create a portal pair'],
        ...network.pairs.map(pair=>[pair.id,network.names[pair.a.area==='garden'?'house':pair.a.area]+' ↔ '+network.names[pair.b.area==='garden'?'house':pair.b.area]])]);
      pairs.value=editing?.id??'';
      pairs.onchange=()=>{editing=network.pairs.find(pair=>pair.id===pairs.value);paintPortals();drawLines();};
      if(editing) panel.append(buttons(['Edit connection on map',async()=>{
        if(pending) await save();
        const pair=network.pairs.find(pair=>pair.id===pairs.value);
        if(!pair) return;
        dialog.close();await beginPortal(pair.a.area,null,pair);
      }],['Remove connection',async()=>{
        if(!confirm('Delete both ends of this portal?')) return;
        const previous=network.pairs;network.pairs=previous.filter(pair=>pair.id!==editing.id);
        try {editing=null;await save();} catch(error) {network.pairs=previous;status.textContent=error.message;}
      }]));
      else panel.append(text('p','Drag a connection handle to another map, then place each entrance.','hint'));
      const technical=element('details');
      technical.append(text('summary','Advanced'));
      panel.append(technical);
      const form=element('form');
      const endpoints=['a','b'].map((key,i)=>{
        const side=element('fieldset'),saved=editing?.[key];
        side.append(text('legend',i?'Destination':'Source'));
        const options=Object.entries(network.names).filter(([id])=>network.enabled[id]||id===saved?.area);
        if(network.enabled.house||saved?.area==='garden') options.push(['garden',network.names.house+' / Farmyard']);
        const select=builderSelect(side,'Map','network-'+key+'-map',options);
        select.value=saved?.area??options[i]?.[0]??options[0]?.[0]??'';
        const location=builderField(side,'Entrance x, y','network-'+key+'-at',saved?.at.join(', ')??'5, '+(i?16:6),{type:'text'});
        const arrival=builderField(side,'Arrival x, y','network-'+key+'-arrival',saved?.arrival.join(', ')??'5.65, '+(i?16:6),{type:'text'});
        const label=builderField(side,'Button label','network-'+key+'-label',saved?.label??'',{type:'text'});
        side.append(buttons(['Pick entrance',()=>pickTile(select.value,location)],
          ['Pick arrival',()=>pickTile(select.value,arrival)]));
        form.append(side);
        return destination=>({area:select.value,at:coords(location),arrival:coords(arrival),
          label:label.value.trim()||'Go to '+network.names[destination==='garden'?'house':destination],
          reach:saved?.reach??1.15,facing:saved?.facing??'se',art:saved?.art});
      });
      form.append(element('button',{type:'submit',className:'primary',textContent:editing?'Save portal pair':'Create portal pair'}));
      if(editing) form.append(buttons(['Delete portal pair',async()=>{
        network.pairs=network.pairs.filter(pair=>pair.id!==editing.id);editing=null;changed();drawLines();paintPortals();
      }]));
      form.onsubmit=async event=>{
        event.preventDefault();
        try {
          const [source,destination]=['a','b'].map(key=>form.querySelector('#network-'+key+'-map').value);
          if(!source||!destination||source===destination) throw Error('Choose two different enabled maps.');
          const id=editing?.id??'map-'+crypto.randomUUID(),a=endpoints[0](destination),b=endpoints[1](source);
          const previous=network.pairs;
          network.pairs=[...previous.filter(pair=>pair.id!==id),{id,a,b}];
          try {editing=null;await save();}
          catch(error) {network.pairs=previous;throw error;}
        } catch(error) {status.textContent=error.message;}
      };
      technical.append(form);
    }
    function paintTransfers() {
      const panel=el('map-transfer-form');
      panel.replaceChildren();
      panel.append(text('p','Move compatible scenery or an original resident or animal. Home fixtures and protected services stay in place.','hint'));
      const history=builderSelect(panel,'Existing moves','world-transfer-history',[['','New move'],
        ...network.transfers.map(move=>[move.id,move.id+' → '+network.names[move.to]])]);
      const sources=Object.entries(network.names).filter(([id])=>id!=='house');
      const from=builderSelect(panel,'Source','world-transfer-from',sources);
      const filter=builderField(panel,'Find object','world-transfer-search','',{type:'search'});
      const item=builderSelect(panel,'Object','world-transfer-item',[]);
      const to=builderSelect(panel,'Destination','world-transfer-to',sources);
      const position=builderField(panel,'Destination x, y','world-transfer-at','12, 12',{type:'text'});
      let previous=null;
      function inventory() {
        const query=filter.value.trim().toLowerCase();
        item.replaceChildren(...(network.inventory[from.value]??[]).filter(entry=>
          (!query||(entry.label+' '+entry.id).toLowerCase().includes(query))&&
          (entry.id===previous?.id||!network.transfers.some(move=>move.id===entry.id)))
          .map(entry=>new Option(entry.label,entry.id)));
      }
      from.onchange=()=>{inventory();to.value=sources.find(([id])=>id!==from.value)?.[0];};
      filter.oninput=inventory;
      history.onchange=()=>{
        previous=network.transfers.find(move=>move.id===history.value);
        if(!previous) {from.disabled=false;inventory();return;}
        from.value=previous.from;from.disabled=true;filter.value='';inventory();
        item.value=previous.id;to.value=previous.to;position.value=previous.at.join(', ');
      };
      from.value='road';from.onchange();
      panel.append(buttons(['Move object',async()=>{
        const id=item.value;
        if(!id||from.value===to.value) {status.textContent='Choose an object and a different destination map.';return;}
        const backup=network.transfers;
        try {
          network.transfers=[...backup.filter(move=>move.id!==id),{id,from:from.value,to:to.value,at:coords(position)}];
          await save();
        } catch(error) {network.transfers=backup;status.textContent=error.message;}
      }],['Return to source',async()=>{
        if(!previous) return;
        const backup=network.transfers;
        network.transfers=backup.filter(move=>move.id!==previous.id);
        try {await save();}
        catch(error) {network.transfers=backup;status.textContent=error.message;}
      }]));
    }
    el('world-save').onclick=()=>save().catch(error=>{status.textContent=error.message;});
    el('world-play').onclick=async()=>{
      const popup=window.open('about:blank','_blank');
      if(!popup) {status.textContent='Allow the local gameplay preview popup.';return;}
      try {
        if(pending) await save();
        const result=await api('preview-map-network',{});popup.location.href=result.url;
      } catch(error) {popup.close();status.textContent=error.message;}
    };
    status.textContent='';updateNames();paintCards();paintSettings();paintPortals();paintTransfers();
    dialog.showModal();fit();
  });
  action('overview',()=>{
    if(!outdoorEditor()) return areaEditor.resetView();
    if(viewingHome) return viewport.reset();
    if(tool==='connections') return connectedEditor.updateView();
    viewport.setView(layout.view);
    viewport.overview();
  });
  action('zoom-in',()=>viewport.zoomBy(1.32));
  action('zoom-out',()=>viewport.zoomBy(1/1.32));
  action('home-reference',()=>{
    if(area!=='road'||!keepInspector()) return;
    viewingHome=!viewingHome;
    el('home-reference').setAttribute('aria-pressed',String(viewingHome));
    el('stage-name').textContent=viewingHome?'My Home · Farmyard scale reference':mapName(area);
    viewport.setView(viewingHome?WorldScenes.maps.garden.view:layout.view);
    if(!viewingHome) viewport.overview();
    showSelection();
  });
  async function saveDraft() {
    workflowStage('save','Saving the draft to this Mac…');
    try {
      const properties=pendingProperties();
      if(properties?.pending()&&await properties.apply()===false) {
        message('Draft save cancelled. Your Inspector changes are still open.');
        return null;
      }
      if(builderPreview) cancelBuilderPreview();
      const snapshot=doc;
      message('Saving draft…');
      const result=await api('save',{document:snapshot,expectedDraft});
      if(result.saved!==true||typeof result.draftRevision!=='string'||!result.draftRevision) {
        throw Error('The server did not confirm the save. Check that the local Studio server is running and try again.');
      }
      expectedDraft=session.draftRevision=result.draftRevision;
      session.draftSavedAt=result.draftSavedAt;
      session.draft=snapshot;
      saved=JSON.stringify(snapshot);
      message(dirty()?'Draft saved locally. Newer edits are still unsaved.':'Draft saved locally.');
      return snapshot;
    } catch(error) {
      throw Error('Draft save failed. '+error.message+' Your edits are still in this tab.');
    }
  }
  guided('save',saveDraft);
  action('load',async()=>{
    if(workflowBusy) return;
    const target=area;
    const latest=await api('session');
    if(area!==target||workflowBusy) return;
    if(!latest.draft) return message('There is no saved draft.',true);
    if(dirty()&&!confirm('Load the saved draft and replace current unsaved edits? Cancel to keep editing or save first.')) return;
    session=latest;
    expectedDraft=latest.draftRevision;
    invalidateWorkflow();
    if(JSON.stringify(doc)===JSON.stringify(session.draft)) {
      rebuild();
      message('Saved draft loaded.');
    } else change(clone(session.draft),'Saved draft loaded.',{fromInspector:true});
    saved=JSON.stringify(doc);updateHistory();renderTerrain();
    el('versions-dialog').close();
  });
  action('export',async()=>{
    const properties=pendingProperties();
    if(properties?.pending()&&await properties.apply()===false) return;
    const url=URL.createObjectURL(new Blob([JSON.stringify(doc,null,2)+'\n'],{type:'application/json'}));
    const link=element('a',{download:'sweet-home-village.world.json',href:url});
    link.click();
    setTimeout(()=>URL.revokeObjectURL(url),1000);
  });
  action('import',()=>el('map-file').click());
  el('map-file').onchange=async event=>{
    const file=event.target.files[0];
    try {
      if(!file) return;
      if(workflowBusy) return;
      const target=area,snapshot=doc;
      if(file.size>770000) throw Error('The map document is too large.');
      const next=JSON.parse(await file.text()),result=await api('validate',{document:next});
      if(area!==target||doc!==snapshot||workflowBusy) throw Error('The draft changed during import. Try the import again.');
      if(!result.ok) {showValidation(result);return;}
      if(dirty()&&!confirm('Import this map and replace current unsaved edits? Cancel to save or export your edits first.')) return;
      if(outdoorEditor()&&Object.keys(next.edges).some(key=>next.edges[key]<doc.edges[key])&&
        !await confirmAction('Import smaller map','Type SHRINK to import the validated map with smaller boundaries.','SHRINK')) return;
      change(next,'World document imported.',{fromInspector:true});
      showValidation(result);
      renderTerrain();el('versions-dialog').close();
    } catch(error) {errors(error);}
    finally {event.target.value='';}
  };
  guided('open-preview',async()=>{
    const tab=window.open('about:blank','_blank');
    if(!tab) throw Error('Allow a new tab to open the playable preview.');
    tab.opener=null;
    tab.document.body.textContent='Saving the draft before opening the game…';
    try {
      const snapshot=await saveDraft();
      if(!snapshot) {tab.close();return;}
      workflowStage('open-preview','Opening the saved draft in the game…');
      checkSnapshot(snapshot);
      const {url}=await api('preview',{document:snapshot});
      checkSnapshot(snapshot);
      if(tab.closed) throw Error('The preview tab was closed. Open Play Draft again.');
      tab.location=url;
      flow().previewed=true;
      message('Opened an isolated playable draft.');
    } catch(error) {tab.close();throw error;}
  });
  action('versions',()=>{
    if(workflowBusy) return;
    updateVersions();el('versions-dialog').showModal();
  });
  async function publishDraft(repository) {
    const revision=session.git?.revision;
    if(repository&&!revision) throw Error(session.git?.error??'Repository publishing is unavailable.');
    const publishing=await saveDraft();
    if(!publishing) return;
    checkSnapshot(publishing);
    await validate(publishing);
    const draftRevision=expectedDraft;
    const shrink=outdoorEditor()&&VillageDocument.shrinks(publishing.edges,repository?session.git?.document?.edges:session.publishedEdges);
    const word=repository?'WRITE MAP':shrink?'SHRINK':'PUBLISH';
    const warning=shrink?' This also confirms the smaller map boundaries.':'';
    const title=repository?'Publish to Git files':'Publish '+mapName(area)+' locally';
    const description=repository?'Type WRITE MAP to write the saved maps and portal connections into assets/world/published-map.js. Studio will back up the previous map. Commit and push separately in GitHub Desktop.'+warning:
      'Type '+word+' to approve this map for the isolated playable server. A backup of the previous version will remain available.';
    workflowStage('publish-repository','Review the confirmation before writing any files.');
    if(!await confirmAction(title,description,word)) return;
    checkSnapshot(publishing);
    workflowStage('publish-repository','Writing the confirmed map…');
    if(!repository) {
      session=await api('publish',{document:publishing,expectedDraft:draftRevision,expected:session.current,confirm:'PUBLISH',shrink});
      updateVersions();
      message('Published locally. The previous version is backed up.');
      return;
    }
    const result=await api('publish-repository',{document:publishing,expectedDraft:draftRevision,expected:revision,networkRevision:session.git.network,confirm:'WRITE MAP',shrink});
    session.git={...session.git,revision:result.revision,document:publishing};
    for(const workspace of workspaces.values()) if(workspace.session.git?.revision===revision) workspace.session.git.revision=result.revision;
    if(doc===publishing&&!pendingProperties()?.pending()) flow().published=true;
    showValidation(result.validation);
    message(result.files.length?'Git files updated. Review the changes in GitHub Desktop.':'Repository files already match this area.');
  }
  guided('publish-repository',()=>publishDraft(true));
  guided('publish',()=>{
    if(!el('versions-dialog').open) return;
    el('versions-dialog').close();
    return publishDraft(false);
  });
  action('load-repository',async()=>{
    if(workflowBusy) return;
    const target=area,latest=await api('session');
    if(area!==target) return;
    if(!latest.git?.revision) throw Error(latest.git?.error??'Repository map is unavailable.');
    const warning=dirty()?' This replaces the unsaved edits in this tab. Cancel to save or export them first.':'';
    if(!await confirmAction('Load repository map','Type LOAD MAP to open the repository version in the editor. The saved local draft remains available under Versions.'+warning,'LOAD MAP')) return;
    if(area!==target) return;
    session=latest;
    expectedDraft=latest.draftRevision;
    invalidateWorkflow();
    change(clone(latest.git.document??empty()),'Repository map loaded.',{fromInspector:true});
    updateWorkflow();
    renderTerrain();
    el('versions-dialog').close();
    message('Repository map loaded into the editor.');
  });
  action('restore',async()=>{
    const version=el('history').value;
    if(!await confirmAction('Restore published version','Type RESTORE. This creates a new publication using the selected backup. Your current draft is kept.','RESTORE')) return;
    session=await api('restore',{version,expected:session.current,confirm:'RESTORE'});
    updateVersions();message('Previous village version restored.');
  });
  for(const button of document.querySelectorAll('[data-tool]')) button.onclick=()=>setTool(button.dataset.tool);
  window.addEventListener('keydown',event=>{
    if(el('confirm-dialog').open||el('versions-dialog').open||el('replace-dialog').open||el('map-network-dialog').open) return;
    if((event.metaKey||event.ctrlKey)&&event.key.toLowerCase()==='s') {
      event.preventDefault();
      el('save').click();
      return;
    }
    if(event.key==='Escape'&&tool==='background'&&backgroundPreview) {event.preventDefault();backgroundPreview=null;syncBackground();return;}
    if(event.key==='Escape'&&tool==='forest'&&forestDrafts.has(area)) {event.preventDefault();forestDrafts.delete(area);renderTerrain();return;}
    if(event.key==='Escape'&&tool==='portal'&&portalPair) {resetPortal();event.preventDefault();return;}
    if(event.key==='Escape'&&tool==='connections'&&connectedEditor.cancel()) {event.preventDefault();return;}
    if(event.key==='Escape'&&['roads','water','bounds','scale'].includes(tool)) {
      event.preventDefault();sketch=[];
      if(tool==='bounds') boundsProposals.delete(area);
      cancelBuilderPreview();renderTerrain();return;
    }
    if(event.target.closest('input,textarea,select')) return;
    if(tool==='connections'&&(event.target===canvas||!event.target.closest('button,summary'))) {
      const handled=event.key==='Enter'&&connectedEditor.closeBoundary()||
        (event.key==='Delete'||event.key==='Backspace')&&connectedEditor.deleteVertex()||
        (event.metaKey||event.ctrlKey)&&event.key.toLowerCase()==='z'&&connectedEditor.history(event.shiftKey);
      if(handled) {event.preventDefault();return;}
    }
    if(event.key==='Escape'&&panels.expanded()) {
      panels.toggleExpanded();
      return;
    }
    if(event.key==='Escape') {setTool('select');if(outdoorEditor()) choose('');else areaEditor.choose('');}
    if(!event.metaKey&&!event.ctrlKey&&!event.altKey&&!event.repeat&&event.key.toLowerCase()==='f') {
      event.preventDefault();
      panels.toggleExpanded();
      return;
    }
    if(event.key==='Delete'||event.key==='Backspace') {
      event.preventDefault();removeSelected();
    }
    if(!(event.metaKey||event.ctrlKey)) return;
    const key=event.key.toLowerCase();
    if(['z','y','d'].includes(key)) event.preventDefault();
    if(key==='z'&&!event.shiftKey) el('undo').click();
    if(key==='y'||key==='z'&&event.shiftKey) el('redo').click();
    if(key==='d') try {duplicate();} catch(error) {errors(error);}
  });
  for(const event of ['input','change']) el('selection').addEventListener(event,()=>{
    if(!pendingProperties()?.pending()) return;
    invalidateWorkflow();
    updateWorkflow();
  });
  window.addEventListener('beforeunload',event=>{
    if(dirty()||[...workspaces.values()].some(entry=>JSON.stringify(entry.doc)!==entry.saved)) event.preventDefault();
  });
  // Read-only diagnostics for the local performance measurements.
  Object.defineProperty(window,'worldStudioMetrics',{value:()=>({
    draw:metrics.render.slice(),intervals:metrics.frame.slice(),terrain:HouseArt.roadTerrainStats(),textures:VillageArt.textureStats(),
    frame:viewport.worldFrame(),canvasBytes:canvas.width*canvas.height*4,
    lightingBytes:WorldLighting.memoryBytes()+NightLighting.memoryBytes(),environmentBytes:EnvironmentEffects.memoryBytes(),sceneryBytes:WorldScenery.memoryBytes(),
  })});
  el('published-link').href=session.playUrl;
  connectVisualControls();connectBackground();connectAreas();renderLibrary();rebuild();renderTerrain();setTool('select');updateVersions();
  message(session.draft?'Saved draft loaded.':'Approved village loaded.');
  requestAnimationFrame(paint);
})().catch(error=>{
  document.querySelector('#map-size').textContent='Studio startup failed';
  document.querySelector('#message').textContent=error.message;
  console.error(error);
});
