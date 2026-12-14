'use strict';

const {randomUUID}=require('node:crypto');
const {model,inspect,areas,inspectArea}=require('../validation.cjs');

// Register only real modules. This boundary keeps transport and access checks shared.
function world({store,areaStores=new Map(),playOrigin,token,repository=null,hasNpcFrame=()=>true}) {
  const previews=new Map();
  const areaStore=area=>area==='road'?store:areaStores.get(area);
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
        git={revision,document:area==='road'?bundle.road:bundle.areas[area]??null};
      } catch(error) {
        git={error:error.message};
      }
    }
    return {area,token,playUrl:playOrigin+'/',draft,draftRevision,draftSavedAt,current,related,git,
      versions:versions.map(({id,date,previous})=>({id,date,previous}))};
  };
  const publishedDocument=source=>source.read().versions.find(entry=>entry.id===source.read().current).document;
  const bundle=(area,document)=>({
    road:area==='road'?document:publishedDocument(store),
    areas:Object.fromEntries([...areaStores].map(([id,source])=>[id,id===area?document:publishedDocument(source)])),
  });
  const savedFor=(source,body)=>source&&typeof body.expectedDraft==='string'&&
    source.draftRevision===body.expectedDraft&&JSON.stringify(source.draft)===JSON.stringify(body.document);
  const saveFirst=[409,{error:'The draft changed since saving. Save the current draft and try publishing again.'}];
  const actions={
    'publish-repository':body=>{
      if(!repository) return [403,{error:'Open Studio with its main project store to write Git files.'}];
      const area=body.area??'road',selected=areaStore(area);
      if(!selected) return [404,{error:'Unknown World Studio area.'}];
      if(!savedFor(selected.read(),body)) return saveFirst;
      return repository.publish({...body,area});
    },
  };
  for(const action of ['save','validate','preview','publish','restore']) actions[action]=body=>{
    const area=body.area??'road',selected=areaStore(area);
    if(!selected) return [404,{error:'Unknown World Studio area.'}];
    const state=selected.read();
    const verify=document=>area==='road'?inspect(document):inspectArea(document,bundle(area,document).areas);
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
    const errors=area==='road'?model.schema(document):document?.area!==area?['Document belongs to another area.']:areas.schema(document);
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
    if(action==='validate') return [200,verify(document)];
    if(action==='preview') {
      const result=area==='road'?null:verify(document);
      if(result&&!result.ok) return [422,{...result,error:'Fix route and collision checks before playing this draft.'}];
      const id=randomUUID();
      previews.set(id,{...bundle(area,document),start:area});
      while(previews.size>12) previews.delete(previews.keys().next().value);
      return [200,{url:playOrigin+'/draft/'+id+'/'}];
    }
    if(!savedFor(state,body)) return saveFirst;
    if(state.current!==body.expected) return [409,{error:'Published version changed. Reload Studio.'}];
    if(body.confirm!=='PUBLISH'||area==='road'&&Object.values(document.edges).some(edge=>edge<0)&&body.shrink!==true) {
      return [403,{error:'Confirm publishing and any map shrink explicitly.'}];
    }
    const result=verify(document);
    if(!result.ok) return [422,{...result,error:'Fix the routes marked as errors before publishing.'}];
    selected.addVersion(document,'pre-publication');
    return [200,{...session(area),validation:result,published:playOrigin+'/'}];
  };
  return {session,actions,previews,published:()=>store.read().current,
    version:id=>{
      if(previews.has(id)) return previews.get(id);
      const publication=store.read().versions.find(entry=>entry.id===id);
      return publication?bundle('road',publication.document):undefined;
    }};
}
module.exports={world};
