'use strict';

const fs=require('node:fs');
const path=require('node:path');
const {randomUUID}=require('node:crypto');

const format=2;
const filename='world-versions.json';
const baseline={id:'approved',date:null,document:null,previous:null};
const initial=()=>({format,draft:null,draftRevision:null,current:'approved',versions:[baseline]});

function durableWrite(target,bytes,{exclusive=false}={}) {
  const directory=path.dirname(target);
  fs.mkdirSync(directory,{recursive:true,mode:0o700});
  const temporary=path.join(directory,'.'+randomUUID()+'.tmp');
  try {
    const file=fs.openSync(temporary,'wx',0o600);
    try {
      fs.writeFileSync(file,bytes);
      fs.fsyncSync(file);
    } finally {fs.closeSync(file);}
    if(exclusive) fs.linkSync(temporary,target);
    else fs.renameSync(temporary,target);
    const folder=fs.openSync(directory,'r');
    try {fs.fsyncSync(folder);}
    catch(error) {
      if(!['EINVAL','ENOTSUP','EBADF','EPERM'].includes(error.code)) throw error;
    } finally {fs.closeSync(folder);}
  } finally {
    fs.rmSync(temporary,{force:true});
  }
}

function shape(state) {
  return state&&[1,format].includes(state.format)&&Object.hasOwn(state,'draft')&&
    (state.format===1||state.draft===null&&state.draftRevision===null||
      typeof state.draftRevision==='string'&&state.draft!==null)&&
    Array.isArray(state.versions)&&state.versions.length>0&&
    new Set(state.versions.map(version=>version?.id)).size===state.versions.length&&
    state.versions.every(version=>version&&typeof version.id==='string'&&Object.hasOwn(version,'document')&&
      (version.date===null||typeof version.date==='string')&&
      (version.previous===null||state.versions.some(entry=>entry?.id===version.previous)))&&
    state.versions.some(entry=>entry.id===state.current);
}

function prepare(raw,validateDocument,migrateDocument) {
  const previous=JSON.parse(raw);
  if(!shape(previous)) throw Error('Unrecognized World Studio storage format. Keep the original store for recovery.');
  const convert=document=>{
    if(document===null) return null;
    const updated=migrateDocument(structuredClone(document));
    const issues=validateDocument(updated);
    if(issues.length) throw Error('Stored map requires a supported migration. '+issues[0]);
    return updated;
  };
  const draft=convert(previous.draft);
  const versions=previous.versions.map(entry=>({...entry,document:convert(entry.document)}));
  const draftChanged=JSON.stringify(draft)!==JSON.stringify(previous.draft);
  return {...previous,format,draft,versions,draftRevision:draft===null?null:
    draftChanged||previous.format!==format?randomUUID():previous.draftRevision};
}

function preserveBackup(directory,reason,bytes) {
  const when=new Date().toISOString().replaceAll(':','-');
  durableWrite(path.join(directory,'backups',when+'-'+reason+'-'+randomUUID()+'.json'),bytes,{exclusive:true});
}

function openWorldStore({directory,validateDocument,migrateDocument=document=>document}) {
  const target=path.join(directory,filename);
  let state=initial();
  if(fs.existsSync(target)) {
    const raw=fs.readFileSync(target,'utf8');
    state=prepare(raw,validateDocument,migrateDocument);
    if(JSON.stringify(state)!==JSON.stringify(JSON.parse(raw))) {
      preserveBackup(directory,'pre-migration',raw);
      durableWrite(target,serialize(state));
    }
  }
  function commit(next,reason) {
    if(reason) preserveBackup(directory,reason,fs.existsSync(target)?fs.readFileSync(target):serialize(state));
    durableWrite(target,serialize(next));
    state=next;
  }
  function saveDraft(document,expected) {
    if(expected!==state.draftRevision) return false;
    commit({...state,draft:document,draftRevision:randomUUID(),draftSavedAt:new Date().toISOString()});
    return true;
  }
  function addVersion(document,reason) {
    const entry={id:randomUUID(),date:new Date().toISOString(),document,previous:state.current};
    commit({...state,current:entry.id,versions:[...state.versions,entry]},reason);
  }
  return {read:()=>state,saveDraft,addVersion};
}

const serialize=state=>JSON.stringify(state,null,2)+'\n';
function adoptStore({source,directory,validateDocument,migrateDocument=document=>document}) {
  const target=path.join(directory,filename);
  if(fs.existsSync(target)) throw Error('A project store already exists. Export/import the draft you want to keep through Studio.');
  const raw=fs.readFileSync(source,'utf8');
  const migrated=prepare(raw,validateDocument,migrateDocument);
  preserveBackup(directory,'pre-adoption',raw);
  durableWrite(target,serialize(migrated),{exclusive:true});
}

module.exports={openWorldStore,adoptStore,durableWrite};
