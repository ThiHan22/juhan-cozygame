'use strict';

const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const os=require('node:os');
const path=require('node:path');
const {loadRelease}=require('../dev/world-studio/release.cjs');

test('Studio captures every dashboard script and its shared game entry in one release',()=>{
  const root=path.resolve(__dirname,'..');
  const studio=path.join(root,'dev/world-studio');
  const release=loadRelease(root,studio);
  const dashboard=release.editor.get('index.html').toString();
  const scripts=[...dashboard.matchAll(/<script[^>]+src="\/([^"]+)"/g)].map(([,name])=>name);
  assert(scripts.indexOf('area-editor.js')>=0);
  assert(scripts.indexOf('area-editor.js')<scripts.indexOf('studio.js'));
  for(const script of scripts) assert(release.editor.get(script)?.length,script);
  assert(release.shared.has('src/systems/village-document.js'));
  assert(release.shared.has('src/systems/scenes.js'));
  assert.match(release.id,/^[0-9a-f]{64}$/);
  assert.equal(release.id,loadRelease(root,studio).id);
});

function fixture(t) {
  const root=fs.mkdtempSync(path.join(os.tmpdir(),'sweet-studio-release-'));
  t.after(()=>fs.rmSync(root,{recursive:true,force:true}));
  const studio=path.join(root,'dev/world-studio');
  function put(name,text) {
    const file=path.join(root,name);
    fs.mkdirSync(path.dirname(file),{recursive:true});
    fs.writeFileSync(file,text);
  }
  put('dev/world-studio/index.html','<script defer src="/area-editor.js"></script>');
  put('dev/world-studio/area-editor.js','const StudioAreaEditor = {};');
  put('dev/world-studio/preview-slot.js','const preview = true;');
  put('dev/world-studio/modules/world.cjs','const mode = "old";');
  put('index.html','<script defer src="src/systems/scenes.js?v=1"></script>');
  put('src/systems/scenes.js','const WorldScenes = {};');
  put('src/systems/village-document.js','const VillageDocument = {};');
  return {root,studio,put};
}

test('a running release keeps its original dashboard, script and game entry after source edits',t=>{
  const {root,studio,put}=fixture(t);
  const before=loadRelease(root,studio);
  put('dev/world-studio/index.html','<script defer src="/next-editor.js"></script>');
  put('dev/world-studio/next-editor.js','const NextEditor = {};');
  put('index.html','<script defer src="src/systems/scenes.js?v=2"></script>');
  put('src/systems/scenes.js','const WorldScenes = {version:2};');
  const after=loadRelease(root,studio);
  assert.notEqual(before.id,after.id);
  assert.match(before.editor.get('index.html').toString(),/area-editor/);
  assert.equal(before.editor.has('next-editor.js'),false);
  assert.match(before.gameEntry.toString(),/v=1/);
  assert.equal(before.shared.get('src/systems/scenes.js').toString(),'const WorldScenes = {};');
  assert(after.editor.has('next-editor.js'));
  put('dev/world-studio/modules/world.cjs','const mode = "new";');
  assert.notEqual(after.id,loadRelease(root,studio).id);
});

test('a missing dashboard dependency fails release loading before the launcher can stop the current instance',t=>{
  const {root,studio}=fixture(t);
  fs.unlinkSync(path.join(studio,'area-editor.js'));
  assert.throws(()=>loadRelease(root,studio),/ENOENT.*area-editor\.js/);
});
