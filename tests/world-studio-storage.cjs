'use strict';

const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const os=require('node:os');
const {adoptStore,openWorldStore}=require('../dev/world-studio/world-store.cjs');
const {claim,read}=require('../dev/world-studio/lifecycle.cjs');

const file='world-versions.json';
const scope=t=>{
  const directory=fs.mkdtempSync(path.join(os.tmpdir(),'studio-storage-'));
  t.after(()=>fs.rmSync(directory,{recursive:true,force:true}));
  return directory;
};
const validateDocument=document=>document?.version===1?[]:['Use map schema 1.'];
const map=name=>({version:1,objects:{[name]:{scale:1}}});
const legacy=document=>({format:1,draft:document,current:'approved',
  versions:[{id:'approved',date:null,document:null,previous:null}]});
const readBackup=(directory,reason)=>{
  const folder=path.join(directory,'backups');
  const backup=fs.readdirSync(folder).find(name=>name.includes(reason));
  assert(backup,'Expected a '+reason+' backup.');
  return fs.readFileSync(path.join(folder,backup),'utf8');
};

test('saved drafts and revisions survive reopening, and stale authors cannot overwrite a newer draft',t=>{
  const directory=scope(t);
  const opened=openWorldStore({directory,validateDocument});
  assert(opened.saveDraft(map('house-a'),null));
  const revision=opened.read().draftRevision;
  const savedAt=opened.read().draftSavedAt;
  assert(Number.isFinite(Date.parse(savedAt)));
  const restarted=openWorldStore({directory,validateDocument});
  assert.deepEqual(restarted.read().draft,map('house-a'));
  assert.equal(restarted.read().draftRevision,revision);
  assert.equal(restarted.read().draftSavedAt,savedAt);
  assert(restarted.saveDraft(map('house-b'),revision));
  assert.equal(restarted.saveDraft(map('house-c'),revision),false);
  assert.deepEqual(openWorldStore({directory,validateDocument}).read().draft,map('house-b'));
});

test('migration preserves the prior bytes before changing storage format or map schema',t=>{
  const directory=scope(t),target=path.join(directory,file);
  const older={version:0,buildingKey:'house-a'};
  const raw=JSON.stringify(legacy(older));
  fs.writeFileSync(target,raw);
  assert.throws(()=>openWorldStore({directory,validateDocument}),/requires a supported migration/);
  assert.equal(fs.readFileSync(target,'utf8'),raw);
  const next=openWorldStore({directory,validateDocument,
    migrateDocument:document=>document.version===0?map(document.buildingKey):document});
  assert.equal(readBackup(directory,'pre-migration'),raw);
  assert.equal(next.read().format,2);
  assert.deepEqual(next.read().draft,map('house-a'));
  assert.equal(fs.readdirSync(path.join(directory,'backups')).length,1);
  openWorldStore({directory,validateDocument});
  assert.equal(fs.readdirSync(path.join(directory,'backups')).length,1);
});

test('publication and restoration back up the earlier store and retain the draft plus history',t=>{
  const directory=scope(t),options={directory,validateDocument};
  const store=openWorldStore(options);
  assert(store.saveDraft(map('draft'),null));
  const before=fs.readFileSync(path.join(directory,file),'utf8');
  store.addVersion(map('published'),'pre-publication');
  const published=store.read().current;
  const copy=JSON.parse(readBackup(directory,'pre-publication'));
  assert.deepEqual(copy,JSON.parse(before));
  store.addVersion(store.read().versions[0].document,'pre-restore');
  assert.equal(JSON.parse(readBackup(directory,'pre-restore')).current,published);
  const restored=openWorldStore(options).read();
  assert.equal(restored.versions.length,3);
  assert.equal(restored.versions.at(-1).previous,published);
  assert.equal(restored.versions.at(-1).document,null);
  assert.deepEqual(restored.draft,map('draft'));
});

test('adoption preserves the source and prevents replacing a previously adopted project store',t=>{
  const directory=scope(t),source=path.join(directory,'legacy.json'),destination=path.join(directory,'project');
  const prior=JSON.stringify(legacy(map('house-a')));
  fs.writeFileSync(source,prior);
  adoptStore({source,directory:destination,validateDocument});
  assert.equal(fs.readFileSync(source,'utf8'),prior);
  assert.equal(readBackup(destination,'pre-adoption'),prior);
  assert.throws(()=>adoptStore({source,directory:destination,validateDocument}),/already exists/);
  assert.deepEqual(openWorldStore({directory:destination,validateDocument}).read().draft,map('house-a'));
});

test('the same project store has one live owner and supports a later clean start',t=>{
  const directory=scope(t);
  const owner=claim(directory,{projectId:'project'});
  t.after(owner.release);
  assert.equal(read(directory).pid,process.pid);
  assert.throws(()=>claim(directory,{projectId:'project'}),/is in use/);
  owner.release();
  const next=claim(directory,{projectId:'project'});
  t.after(next.release);
  assert.notEqual(next.instance.instance,owner.instance.instance);
});
