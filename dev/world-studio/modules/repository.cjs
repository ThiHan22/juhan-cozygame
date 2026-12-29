'use strict';

const fs=require('node:fs');
const path=require('node:path');
const {createHash,randomUUID}=require('node:crypto');
const {durableWrite}=require('../world-store.cjs');
const {model,areas,inspect,inspectArea}=require('../validation.cjs');

const mapFile='assets/world/published-map.js';
const frameDir='assets/world/npc-frames';
const districtDir='assets/world/areas',sourceDir='dev/world-studio/connected-sources';
const prefix='globalThis.SweetHomePublishedWorld = ';
const encode=bundle=>prefix+JSON.stringify(bundle,null,2).replaceAll('<','\\u003c')+';\n';
const hash=bytes=>createHash('sha256').update(bytes).digest('hex');
const isRecord=value=>value&&typeof value==='object'&&!Array.isArray(value);

function decode(bytes) {
  const text=String(bytes).trimEnd();
  if(!text.startsWith(prefix)||!text.endsWith(';')) throw Error('Repository map file has an invalid format.');
  let value;
  try {value=JSON.parse(text.slice(prefix.length,-1));}
  catch {throw Error('Repository map file contains invalid JSON.');}
  if(!isRecord(value)||Object.keys(value).some(key=>!['road','areas','districtRevision','network'].includes(key))||
    value.districtRevision!==undefined&&!/^[a-f0-9]{64}$/.test(value.districtRevision)||!Object.hasOwn(value,'road')||!isRecord(value.areas)||
    value.road!==null&&model.schema(value.road).length||
    Object.entries(value.areas).some(([id,doc])=>!areas.office(id)||doc?.area!==id||areas.schema(doc).length)) {
    throw Error('Repository map file contains unsupported world data.');
  }
  return value;
}

function repository({root,directory,sourceFrames}) {
  const target=path.join(root,mapFile);
  const lock=path.join(path.dirname(target),'.publish-lock');
  const read=()=>{
    const bytes=fs.readFileSync(target);
    const bundle=decode(bytes);
    if(bundle.districtRevision) {
      const source=fs.readFileSync(path.join(root,sourceDir,bundle.districtRevision+'.json'));
      if(hash(source)!==bundle.districtRevision) throw Error('The connected world source has changed.');
      const road=JSON.parse(source);
      if(model.schema(road).length) throw Error('The connected world source is invalid.');
      bundle.road=road;
      delete bundle.districtRevision;
    }
    return {bytes,bundle,revision:hash(bytes)};
  };

  function publish({area,document,expected,confirm,shrink,networkPayload}) {
    if(confirm!=='WRITE MAP'||area==='road'&&Object.values(document?.edges??{}).some(value=>value<0)&&shrink!==true) {
      return [403,{error:'Confirm writing to the repository and any map shrink explicitly.'}];
    }
    if(area!=='road'&&!areas.office(area)&&!(networkPayload&&model.independent(area))) return [404,{error:'Unknown World Studio area.'}];
    if(!document||(area==='road'?model.schema(document).length:model.independent(area)?model.independentSchema(document,area).length:document.area!==area||areas.schema(document).length)) {
      return [422,{error:'The selected area document is invalid.'}];
    }
    let handle;
    try {handle=fs.openSync(lock,'wx');}
    catch(error) {
      if(error.code==='EEXIST') return [409,{error:'The repository map is locked by another publish. Try again when it finishes.'}];
      throw error;
    }
    try {
      const previous=read();
      if(previous.revision!==expected) return [409,{error:'Repository map changed since the area was opened. Save the draft and reopen Studio before publishing.'}];
      const bundle=previous.bundle,priorEdges=bundle.road?.edges;
      if(area==='road'&&model.shrinks(document.edges,priorEdges)&&shrink!==true) {
        return [403,{error:'Confirm writing to the repository and any map shrink explicitly.'}];
      }
      if(area==='road') bundle.road=document;
      else if(!model.independent(area)) bundle.areas[area]=document;
      const validation=model.independent(area)?{ok:true,errors:[],warnings:[]}:area==='road'?inspect(document,{previousEdges:priorEdges,areas:bundle.areas}):inspectArea(document,bundle.areas);
      if(!validation.ok) return [422,{...validation,error:'Fix the route and collision errors before writing the repository map.'}];

      // Resolve all required images before creating a backup or changing Git-visible files.
      const ids=new Set(Object.values(bundle.road?.residents??{}).flatMap(resident=>Object.values(resident.motion?.walk??{}).flat()));
      const copies=[];
      for(const id of ids) {
        const name=id+'.png',dest=path.join(root,frameDir,name);
        const source=fs.existsSync(dest)?dest:path.join(sourceFrames,name);
        if(!fs.existsSync(source)) return [422,{error:'Reimport the NPC PNGs referenced by this map before publishing to Git files.'}];
        const bytes=fs.readFileSync(source);
        if(hash(bytes)!==id) return [422,{error:'An NPC frame differs from its recorded content. Restore the original PNG before publishing.'}];
        if(source!==dest) copies.push({dest,bytes,file:frameDir+'/'+name});
      }

      let packaged=bundle;
      if(bundle.road?.connected) {
        const source=JSON.stringify(bundle.road)+'\n';
        const revision=hash(source);
        const artifacts=[[sourceDir+'/'+revision+'.json',source],...Object.keys(bundle.road.connected.areas).map(id=>
          [districtDir+'/'+revision+'/'+id+'.json',JSON.stringify(model.partition(bundle.road,id))+'\n'])];
        for(const [file,content] of artifacts) {
          const dest=path.join(root,file),bytes=Buffer.from(content);
          if(!fs.existsSync(dest)) copies.push({dest,bytes,file});
          else if(!fs.readFileSync(dest).equals(bytes)) return [409,{error:'A packaged area differs from its generated data. Restore the original file.'}];
        }
        const road=model.partition(bundle.road,'road');
        road.connected.pairs=bundle.road.connected.pairs;
        packaged={...bundle,road,districtRevision:revision};
      }
      if(networkPayload) {
        const {network,maps,areas:rooms,road}=networkPayload;
        const revision=hash(JSON.stringify(maps));
        for(const [id,doc] of Object.entries(maps)) {
          if(!model.independent(id)) throw Error('Invalid outdoor map.');
          const file=districtDir+'/'+revision+'/'+id+'.json';
          const dest=path.join(root,file),bytes=Buffer.from(JSON.stringify(doc)+'\n');
          if(!fs.existsSync(dest)) copies.push({dest,bytes,file});
          else if(!fs.readFileSync(dest).equals(bytes)) return [409,{error:'Packaged map has changed.'}];
        }
        packaged={...packaged,areas:{...bundle.areas,...rooms},network:{...network,revision}};
        if(network.enabled.road) packaged.road=road;
      }
      const bytes=encode(packaged);
      if(hash(bytes)===previous.revision&&!copies.length) return [200,{files:[],revision:previous.revision,validation}];
      const backup=path.join(directory,'repository-backups',new Date().toISOString().replaceAll(':','-')+'-'+randomUUID()+'.js');
      durableWrite(backup,previous.bytes,{exclusive:true});
      for(const {dest,bytes} of copies) durableWrite(dest,bytes,{exclusive:true});
      durableWrite(target,bytes);
      return [200,{files:[mapFile,...copies.map(copy=>copy.file)],backup,revision:hash(bytes),validation}];
    } finally {
      fs.closeSync(handle);
      fs.unlinkSync(lock);
    }
  }
  return {read,publish};
}

module.exports={repository,mapFile,frameDir,encode,decode};
