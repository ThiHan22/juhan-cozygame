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
  const viewport=GameViewport.attach(stage,canvas,el('markers'),base.view,null,{objectDrag});
  const state={outdoors:OutdoorProgress.initial(),farm:Farm.initial(),fishing:{attempt:null},people:[],washing:[],
    done:new Set(Housekeeping.work.map(item=>item.id)),plantResources:PlantResources.restore(null,WorldScenes.plants,1),
    clothing:Laundry.restore(null,1),carriedItems:CarryItems.restore(null,new Set()),kitchen:Kitchen.initial(),
    plates:Plates.initial(),bathroom:Bathroom.restore(null),lucky:Lucky.initial(),production:Production.initial(),upgrades:Upgrades.initial()};
  const original=new Map(base.furniture.map(item=>[item.id,item]));
  const workspaces=new Map();
  const empty=()=>area==='road'?VillageDocument.empty():AreaLayout.empty(area);
  const areaEditor=StudioAreaEditor.attach({canvas,viewport,getArea:()=>area,getDocument:()=>doc,getSession:()=>session,
    change,message,point:event=>eventPoint(event),getTool:()=>tool,verify:document=>api('validate',{document})});
  let doc=session.draft??session.git?.document??VillageDocument.empty(),layout=base,road,life,residentLife,residentPreview,animalPreview,residents,animals,viewingHome=false,homeBackdrop;
  let scalePreview=null,visualPreview=null,waterPreview=null;
  let demonstration=false,walkStarted=null,walkSegments=[],walkLength=0;
  const prefersStill=matchMedia('(prefers-reduced-motion: reduce)');
  let selection=new Set(),entries=new Map(),tool='select',placementAsset=null,ghost=null;
  let terrainType='road-0',terrainElement=null,cacheKey='',cameraKey='';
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
  const areaLibrary=()=>area==='road'?villageLibrary:area==='garden'?villageLibrary.filter(item=>AreaLayout.asset(area,item.id)):
    area==='house'?[]:AreaLayout.interiorLibrary().map(id=>({id,name:title(id),category:'Furniture'}));
  function changeLibrary() {
    library=areaLibrary();
    libraryLimit=30;
    el('search').value='';
    const groups=area==='road'?categories:[...new Set(library.map(item=>item.category))];
    el('category').replaceChildren(new Option('All categories',''),...groups.map(name=>new Option(name)));
    el('category').value=area==='road'?'Residential buildings':'';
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
    tool=next;
    if(next!=='place') {
      placementAsset=null;
      for(const button of el('assets').querySelectorAll('[aria-pressed=true]')) button.setAttribute('aria-pressed','false');
    }
    stage.dataset.tool=tool;
    for(const button of document.querySelectorAll('[data-tool]')) button.setAttribute('aria-pressed',String(button.dataset.tool===next));
    el('canvas-hint').textContent=area==='road'?stageHints[tool]:
      tool==='select'?'Click to inspect. Drag a compatible object to move it or empty ground to pan.':
        tool==='terrain'?'Click to paint a surface patch. Configure it under Area settings.':stageHints[tool];
    if(next==='terrain') el(area==='road'?'terrain-panel':'local-area-panel').open=true;
  }

  function idEntry(id,kind,record,item) { return {id,kind,record,item}; }
  function rebuild({camera=true,inspector=true,areaChanged=false}={}) {
    if(area!=='road') {
      areaEditor.rebuild({camera:areaChanged});
      updateHistory();
      syncVisualSettings();
      return;
    }
    layout=VillageDocument.compile(doc);
    ({road,animals,residents}=WorldScenes.createRoad(layout));
    WorldScenes.maps.road=road;
    VillageLayout=layout;
    life=VillageLife.create(animals,road,frame=>VisualPacks.ready(frame));
    residentLife=ResidentMotion.create(residents,road,residentTerrain(),frame=>VisualPacks.ready(frame));
    if(demonstration) buildWalk();
    const key=JSON.stringify([doc.edges,doc.roads,doc.banks,doc.ground,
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
      viewport.setView(layout.view);
      viewport.overview();
    }
    el('map-size').textContent=layout.width+' × '+layout.depth+' tiles · '+layout.width*layout.depth+' tile²';
    if(inspector) {
      el('find').replaceChildren(new Option('Choose an object',''),...[...entries.entries()].sort(([a],[b])=>a.localeCompare(b)).map(([key,entry])=>
        new Option((entry.kind==='residents'?entry.record.name+' · ':entry.kind==='animals'&&entry.record.pet?entry.record.pet.name+' · ':'')+key,key)));
      showSelection();
    }
    updateHistory();
    syncVisualSettings();
  }

  function change(next,label,{visualOnly=false,fromInspector=false}={}) {
    if(!fromInspector&&!visualOnly&&!keepInspector()) return;
    const problems=area==='road'?VillageDocument.schema(next):AreaLayout.schema(next);
    if(problems.length) throw Error(problems.join(' '));
    if(JSON.stringify(next)===JSON.stringify(doc)) return;
    undo.push({doc,selection:[...selection]});
    if(undo.length>64) undo.shift();
    redo=[];
    doc=next;
    invalidateWorkflow();
    visualPreview=waterPreview=null;
    if(visualOnly) {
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
    to.push({doc,selection:[...selection]});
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
  const locked=entry=>fixed(entry)||readPatch(entry).locked;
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
    if(area!=='road') return areaEditor.choose(event.target.value,true);
    if(!choose(event.target.value)) return;
    const entry=selected()[0];
    if(entry&&!viewingHome) {
      const [x,y]=at(entry);
      viewport.focus({x,y});
    }
  };
  function removeSelected() {
    if(area!=='road') return areaEditor.remove();
    const allowed=selected().filter(entry=>entry.kind==='object'&&!locked(entry)&&!VillageDocument.protectedIds.has(entry.id));
    if(!allowed.length) return message('Select an unlocked scenery object to remove.',true);
    const next=clone(doc);
    for(const entry of allowed) patch(next,entry).deleted=true;
    change(next,allowed.length+' object'+(allowed.length===1?'':'s')+' removed.');
  }
  function duplicate() {
    if(area!=='road') return areaEditor.duplicate();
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
  const currentScale=entry=>readPatch(entry).scale??1;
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
  const pendingProperties=()=>area==='road'?roadProperties:areaEditor.properties();
  function showSelection() {
    roadProperties=null;
    const pane=el('selection'),list=selected();
    const keepResidentOpen=residentPreview?.panel.open&&residentPreview.id===list[0]?.id;
    residentPreview=null;
    animalPreview=null;
    el('find').value=selection.size===1?[...selection][0]:'';
    const buttons=(...pairs)=>{
      const row=element('div',{className:'dialog-actions'});
      for(const [label,click] of pairs) {
        const button=element('button',{type:'button',className:'small',textContent:label});
        button.onclick=()=>{try { click(); } catch(error) {errors(error);}};
        row.append(button);
      }
      return row;
    };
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
    if(fixed(entry)) {pane.append(text('p','Stable gameplay portal · '+at(entry).map(round).join(', '),'hint'));return;}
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
      if(canScale(entry)) field(grid,'Uniform scale','scale',config.scale??1,'number');
      field(grid,'Depth offset (tile)','depth',config.depth??0,'number');
      field(grid,'Solid (true / false)','solid',String(item.blocks?.()??true));
      const more=element('details');
      more.append(text('summary','Footprint and anchors'));
      form.append(more);
      const foot=base.point([x,y]),scale=config.scale??1;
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
        for(const key of ['home','interaction','spawn','waypoints','area']) if(changed(key)) edit[key]=parse(key);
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
    const {name}=entry.record.pet;
    const id=suffix=>pilot.key+'-'+suffix;
    const panel=element('details',{id:id('movement'),open:true});
    panel.append(text('summary',name+' movement'));
    const label=text('label','Enable '+name+' roaming in this draft','toggle');
    const enabled=element('input',{type:'checkbox',id:id('enabled')});
    enabled.checked=!!roam;
    enabled.disabled=locked(entry);
    label.prepend(enabled);
    panel.append(label);
    const cfg={...pilot,...roam};
    field(panel,'Walking speed (tiles/s)',id('speed'),cfg.speed,'number');
    field(panel,'Roaming radius (tiles)',id('radius'),cfg.radius,'number');
    field(panel,'Resting pause (seconds)',id('rest'),cfg.rest,'number');
    const direction=element('select',{id:id('direction'),'aria-label':'Preview direction'});
    for(const [key] of VillageLife.headings) direction.add(new Option(key.toUpperCase(),key));
    const pose=element('select',{id:id('pose'),'aria-label':'Preview pose'});
    for(const name of ['Walk','Stand','Sit']) pose.add(new Option(name,name.toLowerCase()));
    const canvas=element('canvas',{id:id('preview'),width:220,height:120,'aria-label':name+' animation preview'});
    const overlay=element('input',{type:'checkbox',id:id('anchor-overlay')});
    const anchorLabel=text('label','Show ground anchor','check');
    anchorLabel.prepend(overlay);
    panel.append(direction,pose,anchorLabel,canvas);
    form.append(panel);
    animalPreview={panel,direction,pose,overlay,canvas,entry,pilot};
    return {prefix:pilot.key+'-',changed:()=>enabled.checked!==!!roam,read:parse=>{
      if(!enabled.checked) return undefined;
      const movement={speed:parse(id('speed')),radius:parse(id('radius')),rest:parse(id('rest'))};
      if(Object.values(movement).some(value=>value===undefined)||!VillageLife.validRoam(movement)) {
        throw Error('Use speed 0.4–2.2, radius 0.65–3 and rest 0.5–12 seconds.');
      }
      return movement;
    }};
  }

  function paintAnimalPreview(now) {
    if(!animalPreview?.panel.open) return;
    const {direction,pose,overlay,canvas,entry,pilot}=animalPreview;
    const ctx=canvas.getContext('2d');
    const art=VisualPacks.get(entry.item.asset);
    ctx.clearRect(0,0,canvas.width,canvas.height);
    const walking=pose.value==='walk'&&!prefersStill.matches;
    const frame=VillageLife.roamingFrame(pilot,direction.value,walking,walking?Math.floor(now*VillageLife.fps/1000)%6:0);
    const {width,height}=canvas,x=width/2,y=height-22;
    if(pose.value==='sit'||!VisualPacks.draw(ctx,frame,x,y,{scale:80/(pilot.poseWidth??244)})) {
      VisualPacks.draw(ctx,art,x,y,{scale:80/(art.bounds[2]-art.bounds[0])});
    }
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
      const path=ResidentMotion.route({map:road,...residentTerrain()},actor,goal);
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
    if(!airborne&&!road.canStand(p.x,p.y)) issues.push('Standing position is blocked.');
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

  function selectedRoad() {
    const key=terrainType,index=Number(key.slice(5));
    return doc.roads[key]??base.paths[index]??{nodes:[],size:27};
  }
  const bankTypes=['land','pond','stream','river'];
  const terrainPoints=()=>terrainType.startsWith('road-')?selectedRoad().nodes:bankTypes.includes(terrainType)?layout.controls[terrainType]:[];
  function editNode(next,index,position) {
    const nodes=terrainPoints().map(point=>[...point]);
    if(index<nodes.length) nodes[index]=position;
    else nodes.push(position);
    if(terrainType.startsWith('road-')) next.roads[terrainType]={size:selectedRoad().size,nodes};
    else next.banks[terrainType]=nodes;
  }
  function renderTerrain() {
    if(area!=='road') return;
    const section=el('terrain-controls');
    section.replaceChildren();
    const picker=element('select',{id:'terrain-feature'});
    picker.append(...base.paths.map((_,i)=>new Option('Dirt road '+(i+1),'road-'+i)),
      ...Object.keys(doc.roads).filter(key=>Number(key.slice(5))>=base.paths.length&&!doc.roads[key].deleted)
        .map(key=>new Option('New dirt road '+(Number(key.slice(5))+1),key)),
      new Option('New dirt road','new-road'),new Option('Grass boundary','land'),new Option('Pond shoreline','pond'),
      new Option('Stream banks','stream'),new Option('River banks','river'),new Option('Add walkable grass','ground'),new Option('Add blocked area','blocked'));
    picker.value=terrainType;
    picker.onchange=()=>{
      terrainType=picker.value;
      terrainElement=null;
      setTool('terrain');
      renderTerrain();
    };
    const label=text('label','Terrain feature','stack');
    label.append(picker);
    section.append(label);
    const form=element('form',{id:'terrain-form'});
    function field(label,id,value,numeric=false) {
      const line=text('label',label,'stack');
      const control=element('input',{id,value:String(value),type:numeric?'number':'text'});
      if(numeric) control.step='any';
      line.append(control);
      form.append(line);
      return control;
    }
    const nodes=terrainPoints();
    if(nodes.length) {
      const nodeField=field('Control points [[x, y], …]','terrain-nodes',JSON.stringify(nodes.map(point=>point.map(round))));
      const width=terrainType.startsWith('road-')?field('Road width (px)','road-width',selectedRoad().size,true):null;
      form.append(element('button',{textContent:'Apply terrain'}));
      form.onsubmit=event=>{
        event.preventDefault();
        try {
          const next=clone(doc),coords=JSON.parse(nodeField.value);
          if(width) next.roads[terrainType]={nodes:coords,size:Number(width.value)};
          else next.banks[terrainType]=coords;
          change(next,'Terrain updated.');
          renderTerrain();
        } catch(error) {errors(error);}
      };
      if(width) {
        const remove=element('button',{type:'button',textContent:'Remove road',className:'small'});
        remove.onclick=()=>{
          const next=clone(doc);
          next.roads[terrainType]={...selectedRoad(),deleted:true};
          change(next,'Road removed.');
          terrainType='new-road';renderTerrain();
        };
        form.append(remove);
      }
      section.append(text('p','Drag a point to adjust it. Shift-click to append a point.','hint'));
    } else if(terrainType==='new-road') {
      section.append(text('p','Click two points on the map to create a road. Add more control points with Shift-click.','hint'));
    } else {
      field('Brush width (tiles)','area-w',3,true);
      field('Brush depth (tiles)','area-d',3,true);
      const remove=element('button',{type:'button',textContent:'Remove last area',className:'small'});
      remove.onclick=()=>{
        const next=clone(doc);
        next[terrainType].pop();
        change(next,'Area removed.');
      };
      form.append(remove);
      section.append(text('p','Click to add an area centered on the cursor.','hint'));
    }
    section.append(form);
    const edges=element('form',{id:'edges-form'});
    const grid=element('div',{className:'field-grid'});
    for(const key of ['north','south','east','west']) {
      const field=text('label',title(key)+' (tiles)','stack');
      field.append(element('input',{name:key,type:'number',min:-28,max:120,step:1,value:doc.edges[key]}));
      grid.append(field);
    }
    edges.append(text('h3','Map boundaries'),grid,element('button',{textContent:'Apply edges'}));
    edges.onsubmit=async event=>{
      event.preventDefault();
      try {
        const next=clone(doc);
        next.edges=Object.fromEntries([...new FormData(edges)].map(([key,value])=>[key,Number(value)]));
        const shrink=Object.keys(next.edges).some(key=>next.edges[key]<doc.edges[key]);
        if(shrink) {
          if(!await confirmAction('Shrink village bounds','Type SHRINK to validate these smaller map bounds. Existing objects and routes must fit.','SHRINK')) return;
          const result=await api('validate',{document:next});
          if(!result.ok) {showValidation(result);return;}
        }
        change(next,'Map boundaries updated.');
      } catch(error) {errors(error);}
    };
    section.append(edges);
  }

  function canPlace(asset) {
    return VillageDocument.placeable(asset);
  }
  function useAsset(asset,where) {
    if(!canPlace(asset)) {
      const found=[...entries].find(([,entry])=>entry.item.asset===asset&&entry.kind!=='object');
      if(!found) return message('This sprite has no matching live resident or animal in the current village.',true);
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
    if(area!=='road') return areaEditor.drag(event);
    if(viewingHome) return null;
    const start=eventPoint(event);
    if(tool==='terrain') {
      const index=terrainPoints().findIndex(([x,y])=>Math.hypot(x-start[0],y-start[1])<13/viewport.scale());
      if(index<0) return null;
      let target=null;
      return {move(event){target=snap(eventPoint(event));ghost={terrain:index,target};},
        finish(cancel){
          ghost=null;
          if(cancel||!target) return;
          try {
            const next=clone(doc);
            editNode(next,index,target);
            change(next,'Terrain control point moved.');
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
      if(area!=='road') return areaEditor.click(where,event.shiftKey);
      if(tool==='select') choose(hit(where),event.shiftKey);
      if(tool==='place'&&placementAsset) useAsset(placementAsset,where);
      if(tool!=='terrain') return;
      const next=clone(doc);
      if(terrainType==='new-road') {
        if(!terrainElement) {terrainElement=snap(where);message('Click the next road point.');return;}
        let index=base.paths.length;
        while(doc.roads['road-'+index]) index++;
        terrainType='road-'+index;
        next.roads[terrainType]={nodes:[terrainElement,snap(where)],size:27};
        terrainElement=null;
      } else if(terrainType==='ground'||terrainType==='blocked') {
        const {x,y}=gridPoint(snap(where)),w=Number(el('area-w').value),d=Number(el('area-d').value);
        next[terrainType].push([x-w/2,y-d/2,w,d]);
      } else if(event.shiftKey) editNode(next,terrainPoints().length,snap(where));
      else return;
      change(next,'Terrain updated.');
      renderTerrain();
    } catch(error) {errors(error);}
  });
  stage.addEventListener('pointermove',event=>{
    const point=area==='road'?layout.point(eventPoint(event)):WorldScenes.maps[AreaLayout.zone(area)].unproject(...eventPoint(event));
    el('cursor').textContent='Cursor '+point.x.toFixed(2)+', '+point.y.toFixed(2)+' tiles';
  });
  el('assets').addEventListener('click',event=>{
    const asset=event.target.closest('[data-asset]')?.dataset.asset;
    if(!asset) return;
    if(area!=='road') {placementAsset=asset;areaEditor.selectAsset(asset);setTool('place');renderLibrary();return;}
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
    if(area!=='road') {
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
  function hidden(item) {
    const group=item.art==='resident'?'residents':item.art==='animal'?'animals':
      item.type==='tropical'||item.asset?.includes('/nature/')?'vegetation':
      item.type==='village-house'||item.type==='village-building'?'buildings':'props';
    return !visibility.get(group);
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
    if(tool==='terrain') {
      const nodes=terrainPoints().map((point,index)=>ghost?.terrain===index?ghost.target:point);
      if(bankTypes.includes(terrainType)) nodes.push(nodes[0]);
      if(nodes.length) {
        outline(nodes,'#fff1aa',null,2);
        for(const point of nodes) mark(point,'#f5c175',5);
      }
      if(terrainElement) mark(terrainElement,'#fff1aa');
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
    const values=visualSettings(),outside=AreaLayout.outdoor(area);
    el('visual-mode-row').hidden=!outside;
    el('visual-effect-fields').hidden=!outside;
    el('visual-frame').hidden=area!=='road';
    el('visual-route').hidden=area!=='road'||!walkLength;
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
    horizon:'Horizon alignment',haze:'Atmospheric haze',brightness:'Brightness',saturation:'Saturation',blend:'Terrain edge blending'};
  let backgroundInputs,backgroundPreview;
  const backgroundSettings=()=>backgroundPreview??doc.background??{
    ...EnvironmentPreview.backgroundDefaults,...(area==='garden'?{blend:.38}:{}),
  };
  function syncBackground() {
    if(!backgroundInputs) return;
    const outside=AreaLayout.outdoor(area);
    el('background-panel').hidden=!outside;
    if(!outside) return;
    const values=backgroundSettings(),select=el('background-image');
    select.replaceChildren(...Object.entries(EnvironmentPreview.backgroundImages).map(([value,label])=>new Option(label,value)));
    if(EnvironmentPreview.isImage(values.image)) select.append(new Option('Imported background','imported'));
    select.value=EnvironmentPreview.isImage(values.image)?'imported':values.image;
    const preview=el('background-preview');
    const source=EnvironmentPreview.isImage(values.image)?values.image:
      values.image==='legacy'?'/assets/environment/village/road-panorama.webp':'/assets/environment/village/horizon.webp';
    if(preview.getAttribute('src')!==source) preview.src=source;
    for(const [key,{input,output}] of Object.entries(backgroundInputs)) {
      input.value=values[key];
      output.value=key==='x'||key==='y'?String(values[key]):Math.round(values[key]*100)+'%';
    }
    el('background-visible').checked=values.visible;
  }
  function commitBackground(values) {
    const background={...backgroundSettings(),...values};
    backgroundPreview=null;
    change({...doc,background},'Background updated.',{visualOnly:true});
  }
  function connectBackground() {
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
    label.append(visibility,document.createTextNode('Show background'));
    root.append(label);
    visibility.onchange=()=>commitBackground({visible:visibility.checked});
    el('background-image').onchange=event=>{
      if(event.target.value!=='imported') commitBackground({image:event.target.value});
    };
    action('background-reset',()=>{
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
    picker.append(...Object.entries(AreaLayout.names).map(([id,label])=>new Option(label,id)));
    picker.onchange=async()=>{
      const target=picker.value,previous=area;
      if(workflowBusy||target===previous||!keepInspector()) {picker.value=previous;return;}
      picker.disabled=true;
      try {
        let workspace=workspaces.get(target);
        if(!workspace) {
          const response=await fetch('/studio/session/'+target);
          if(!response.ok) throw Error('Could not open '+AreaLayout.names[target]+'.');
          const value=await response.json();
          const initial=value.draft??value.git?.document??(target==='road'?VillageDocument.empty():AreaLayout.empty(target));
          workspace={session:value,doc:initial,expectedDraft:value.draftRevision,saved:JSON.stringify(initial),undo:[],redo:[]};
        }
        workspaces.set(previous,{session,doc,expectedDraft,saved,undo,redo});
        workspaces.delete(target);
        area=target;
        ({session,doc,expectedDraft,saved,undo,redo}=workspace);
        selection=new Set();
        scalePreview=visualPreview=backgroundPreview=waterPreview=ghost=null;
        viewingHome=false;stopWalk();
        el('home-reference').setAttribute('aria-pressed','false');
        el('stage-name').textContent=AreaLayout.names[area];
        canvas.setAttribute('aria-label','Interactive '+AreaLayout.names[area]+' map');
        el('terrain-panel').hidden=area!=='road';
        el('local-area-panel').hidden=area==='road';
        el('layers').closest('details').hidden=area!=='road';
        el('home-reference').hidden=area!=='road';
        document.querySelector('[data-tool=terrain]').hidden=!AreaLayout.outdoor(area);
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
      {wearBag:true,reduceMotion:prefersStill.matches,clock:prefersStill.matches?0:now})};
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
    const panel=el('water-panel'),outdoor=AreaLayout.outdoor(area);
    panel.hidden=!outdoor;
    el('bridge-debug-row').hidden=area!=='road';
    if(!outdoor) return;
    const select=el('water-body'),bodies=WaterSettings.bodies[area],previous=select.value;
    select.replaceChildren(new Option('Area defaults',''),...bodies.map(id=>new Option(title(id),id)));
    select.value=bodies.includes(previous)?previous:'';
    const config=WaterSettings.resolve(doc.water,area,select.value),controls=el('water-controls');
    controls.replaceChildren();
    for(const [key,label] of Object.entries(waterLabels)) {
      const body=select.value;
      if(key==='riverSpeed'&&(area!=='road'||body&&body!=='river')||
        key==='streamSpeed'&&(area!=='road'||body&&body!=='stream')||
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
    if(AreaLayout.outdoor(area)||area==='house') return [];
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
    pose.querySelector('[value=run]').disabled=!AreaLayout.outdoor(area);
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
    const id=movementCharacter.value,zone=AreaLayout.zone(area),facing=el('movement-direction').value;
    const requested=el('movement-pose').value,movement=movementTuning(true);
    const running=requested==='run'&&AreaLayout.outdoor(area);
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
    const frame=viewport.worldFrame(),zone=area==='road'?(viewingHome?'garden':'road'):AreaLayout.zone(area);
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
    if(area!=='road') {
      areaEditor.draw(ctx,{...state,waterSettings:waterPreview??doc.water},frame,now,look,environment,backgroundSettings());
      recordFrame(now,began);
      return;
    }
    if(viewingHome) homeBackdrop??=HouseArt.backdrop('garden');
    HouseArt.frameBase(ctx,zone,frame,homeBackdrop,viewingHome?null:backgroundSettings());
    const ambient=prefersStill.matches?0:now;
    if(!viewingHome) VillageLife.tick(life,minute>=1200?'night':'afternoon',Math.min(.05,(now-previous)/1000),{motion:!prefersStill.matches});
    const actors=viewingHome?[]:VillageLife.visibleActors(life,true,frame).filter(item=>!hidden(item));
    const active=viewingHome?null:demonstrationActor(now);
    if(active) actors.push(active);
    if(!viewingHome) {
      ResidentMotion.tick(residentLife,{phase:residentPreview?.panel.open?residentPreview.previewPhase.value:'afternoon',
        dt:Math.min(.05,(now-previous)/1000)});
      actors.push(...ResidentMotion.actors(residentLife));
    }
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
    if(!viewingHome) {overlays(frame);paintResidentPreview(now);paintAnimalPreview(now);}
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
    if(area!=='road') {
      areaEditor.choose(location,true);
      return;
    }
    if(viewingHome) el('home-reference').click();
    const entry=entries.get(location);
    if(entry&&!choose(location)) return;
    const site=!entry&&road.objects.find(item=>item.id===location.replace(/^portal:/,''));
    const point=entry?at(entry):site&&Object.values(road.project(site.x,site.y));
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
        if(issue.location&&(entries.has(issue.location)||road.objects.some(item=>item.id===issue.location)||area!=='road')) {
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
    el('load-repository').hidden=!session.git?.revision;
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
  action('overview',()=>area!=='road'?areaEditor.resetView():viewingHome?viewport.reset():viewport.overview());
  action('zoom-in',()=>viewport.zoomBy(1.32));
  action('zoom-out',()=>viewport.zoomBy(1/1.32));
  action('home-reference',()=>{
    if(area!=='road'||!keepInspector()) return;
    viewingHome=!viewingHome;
    el('home-reference').setAttribute('aria-pressed',String(viewingHome));
    el('stage-name').textContent=viewingHome?'My Home · Farmyard scale reference':'Village Road';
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
      if(area==='road'&&Object.keys(next.edges).some(key=>next.edges[key]<doc.edges[key])&&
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
    const shrink=area==='road'&&Object.values(publishing.edges).some(value=>value<0);
    const word=repository?'WRITE MAP':shrink?'SHRINK':'PUBLISH';
    const warning=shrink?' This also confirms the smaller map boundaries.':'';
    const title=repository?'Publish to Git files':'Publish local village';
    const description=repository?'Type WRITE MAP to write '+AreaLayout.names[area]+' into assets/world/published-map.js. Studio will back up the previous map. Commit and push separately in GitHub Desktop.'+warning:
      'Type '+word+' to approve this map for the isolated playable server. A backup of the previous version will remain available.';
    workflowStage('publish-repository','Review the confirmation before writing any files.');
    if(!await confirmAction(title,description,word)) return;
    checkSnapshot(publishing);
    workflowStage('publish-repository','Writing the confirmed map…');
    if(!repository) {
      session=await api('publish',{document:publishing,expectedDraft:draftRevision,expected:session.current,confirm:'PUBLISH',shrink});
      el('published-link').href=session.published;
      message('Published locally. The previous version is backed up.');
      return;
    }
    const result=await api('publish-repository',{document:publishing,expectedDraft:draftRevision,expected:revision,confirm:'WRITE MAP',shrink});
    session.git={revision:result.revision,document:publishing};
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
    if(el('confirm-dialog').open||el('versions-dialog').open||el('replace-dialog').open) return;
    if((event.metaKey||event.ctrlKey)&&event.key.toLowerCase()==='s') {
      event.preventDefault();
      el('save').click();
      return;
    }
    if(event.target.closest('input,textarea,select')) return;
    if(event.key==='Escape'&&panels.expanded()) {
      panels.toggleExpanded();
      return;
    }
    if(event.key==='Escape') {setTool('select');if(area==='road') choose('');else areaEditor.choose('');}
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
