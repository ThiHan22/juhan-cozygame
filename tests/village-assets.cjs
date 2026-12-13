const {test}=require('node:test');
const assert=require('node:assert/strict');
const {createHash}=require('node:crypto');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');

const root=path.resolve(__dirname,'..');
const read=(name,encoding)=>fs.readFileSync(path.join(root,name),encoding);
const pngSignature=Buffer.from([137,80,78,71,13,10,26,10]);

function load() {
  const context=vm.createContext({Image:class {
    constructor(){ throw Error('A registry entry must not instantiate a texture.'); }
  }});
  const evaluate=code=>vm.runInContext(code,context);
  evaluate(read('assets/packs/catalog.js','utf8'));
  const existing=evaluate('new Map(Object.entries(SweetHomePackData.assets))');
  evaluate(read('assets/packs/village-final/catalog.js','utf8'));
  evaluate(read('src/scenes/visual-packs.js','utf8'));
  evaluate(read('dev/village-asset-data.js','utf8'));
  return {existing,registry:evaluate('SweetHomePackData.assets'),rows:evaluate('VillageAssetValidation'),
    repairs:evaluate('VillageAssetRepairs'),resolve:evaluate('VisualPacks.get')};
}

test('the final village registry uses stable IDs, existing asset resolution and one texture per unique PNG',()=>{
  const {existing,registry,rows,resolve}=load();
  const validated=rows.filter(row=>row.status==='validated');
  assert.equal(new Set(rows.map(row=>row.id)).size,rows.length);
  const review=['padauk_bloom','hibiscus_bloom','mango_depleted_candidate','banana_depleted_candidate','coconut_depleted_candidate'];
  assert.equal(Object.keys(registry).length,existing.size+validated.length+review.length);
  for(const name of review) {
    const art=resolve('village-final/nature/'+name),png=read(art.path);
    assert(png.subarray(0,8).equals(pngSignature));
    assert.deepEqual([...art.size],[png.readUInt32BE(16),png.readUInt32BE(20)]);
    assert.equal(png[25],6,'RGBA nature cutout');
    assert(art.bounds[0]<=art.anchor[0]&&art.anchor[0]<=art.bounds[2]);
    assert(art.bounds[1]<=art.anchor[1]&&art.anchor[1]<=art.bounds[3]);
  }
  assert.equal(new Set(rows.map(row=>row.pack)).size,9);
  assert(validated.length>0);
  for(const [id,entry] of existing) assert.equal(registry[id],entry);
  const seen=new Map();
  for(const row of validated) {
    const entry=resolve(row.id);
    assert.match(row.id,/^village-final\/[a-z-]+\/[a-z0-9_-]+$/);
    assert.equal(entry.path,row.runtime,row.id);
    assert.equal(entry.kind,'sprite');
    const runtime=read(entry.path);
    if(!row.repair?.sourceSheet) assert(runtime.equals(read(row.source)),row.id);
    assert(runtime.subarray(0,8).equals(pngSignature),row.id);
    assert.equal(runtime.readUInt32BE(16),entry.size[0],row.id);
    assert.equal(runtime.readUInt32BE(20),entry.size[1],row.id);
    const [x,y]=entry.anchor,[width,height]=entry.size;
    assert(x>=0&&x<width&&y>=0&&y<=height,row.id);
    const hash=createHash('sha256').update(runtime).digest('hex');
    assert.equal(hash,row.sha256,row.id);
    if(seen.has(hash)) assert.equal(seen.get(hash),entry.path,row.id);
    else seen.set(hash,entry.path);
  }
});

test('quarantine and previews exclude source sheets and suspect sprites from the game loader',()=>{
  const {rows,resolve}=load();
  assert(rows.some(row=>row.status==='quarantined'));
  assert(rows.some(row=>row.status==='reference'));
  for(const row of rows.filter(row=>row.status!=='validated')) {
    assert.equal(resolve(row.id),null,row.id);
    assert.equal(row.runtime,undefined,row.id);
    assert(fs.existsSync(path.join(root,row.source)),row.id);
  }
  const game=read('index.html','utf8');
  const preview=read('dev/village-assets.html','utf8');
  assert(game.includes('village-final/catalog.js'));
  assert(!game.includes('asset_Imports new'));
  assert(!game.includes('dev/village-assets'));
  assert(preview.includes('village-final/catalog.js'));
});


test('reviewed V3 repairs preserve source provenance, stable IDs and quarantine boundaries',()=>{
  const {registry,rows,repairs}=load();
  const hash=name=>createHash('sha256').update(read(name)).digest('hex');
  assert.equal(repairs.items.length,17);
  assert.equal(rows.filter(row=>row.status==='validated'&&!row.repair).length,112);
  assert.equal(rows.filter(row=>row.pack==='SweetHome_Lighting'&&row.status==='quarantined').length,11);
  const held=[];
  for(const repair of repairs.items) {
    assert.equal(hash(repair.previous.path),repair.previous.sha256,repair.id);
    assert.equal(hash(repair.candidate.path),repair.provenance.candidateSha256,repair.id);
    if(repair.status==='validated') {
      assert.equal(hash(registry[repair.id].path),repair.reviewed.sha256,repair.id);
      assert.equal(registry[repair.id].repair.previous,repair.previous.path);
    } else {
      assert.equal(registry[repair.id],undefined,repair.id);
      assert(repair.issue,repair.id);
      assert.match(repair.reviewed.path,/^dev\/village-repair-previews\//);
      assert.equal(hash(repair.reviewed.path),repair.reviewed.sha256,repair.id);
      held.push(repair.id);
    }
    if(repair.provenance.sourceSheet) assert(fs.existsSync(path.join(root,repair.provenance.sourceSheet)));
  }
  assert.deepEqual(held.sort(),['village-final/terrain-roads/curved_road','village-final/water-river/flowing_river']);
  assert(fs.existsSync(path.join(root,repairs.layout)));
  assert(!read('index.html','utf8').includes(path.basename(repairs.layout)));
});

test('the runtime roster references all 18 NPC_V2 sprites byte for byte, including the corrected identity swap',()=>{
  const {registry}=load();
  const manifest=JSON.parse(read('asset_Imports new/NPC_V2/manifest.json','utf8'));
  assert.equal(manifest.length,18);
  assert.equal(new Set(manifest.map(npc=>npc.id)).size,18);
  for(const {id,asset,anchor} of manifest) {
    const entry=registry['village-final/npc/'+id];
    assert.deepEqual(Array.from(entry.anchor),anchor,id);
    assert.deepEqual(read(entry.path),read('asset_Imports new/NPC_V2/'+asset),id);
  }
  assert.equal(manifest.find(npc=>npc.id==='ma_myat').asset,'characters/01_ma_myat.png');
  assert.equal(manifest.find(npc=>npc.id==='gyi_gyi_moe').asset,'characters/04_gyi_gyi_moe.png');
});

test('all 20 approved village animals are distinct RGBA cutouts with static metadata',()=>{
  const {rows,resolve}=load();
  const animals=rows.filter(row=>row.pack==='SweetHome_Animals');
  const approved=animals.filter(row=>row.status==='validated');
  assert.equal(approved.length,20);
  assert.equal(animals.filter(row=>row.status==='reference').length,1);
  assert.equal(new Set(approved.map(row=>row.sha256)).size,20);
  for(const row of approved) {
    const art=resolve(row.id);
    assert.equal(art.animation,'static');
    assert.equal(art.size.join(','),'384,384');
    assert.equal(art.anchor.join(','),'192,368');
    assert.equal(read(art.path)[25],6,row.id);
  }
});
