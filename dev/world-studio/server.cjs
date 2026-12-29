'use strict';

const fs=require('node:fs');
const path=require('node:path');
const http=require('node:http');
const {randomUUID}=require('node:crypto');
const {config}=require('./config.cjs');
const {claim}=require('./lifecycle.cjs');
const {loadRelease}=require('./release.cjs');
const {openWorldStore}=require('./world-store.cjs');
const {world}=require('./modules/world.cjs');
const {npcFrames}=require('./modules/npc-frames.cjs');
const {repository,frameDir}=require('./modules/repository.cjs');
const {model,areas}=require('./validation.cjs');

const settings=config(process.argv.slice(2));
const {root,studioRoot,directory,studioPort,playPort,studioOrigin,playOrigin,projectId,storageId}=settings;
const token=randomUUID();
let owner,modules;

const types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8',
  '.png':'image/png','.webp':'image/webp','.jpg':'image/jpeg','.jpeg':'image/jpeg','.svg':'image/svg+xml',
  '.wav':'audio/wav','.ogg':'audio/ogg','.mp3':'audio/mpeg','.json':'application/json; charset=utf-8'};
const release=loadRelease(root,studioRoot);
const staticPath=/^\/(?:src\/[a-z0-9_./-]+\.js|assets\/[a-z0-9_./ -]+|[a-z0-9-]+\.css)$/i;
const send=(res,status,type,body)=>{
  res.writeHead(status,{'Content-Type':type,'Content-Length':Buffer.byteLength(body),'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});
  res.end(body);
};
const json=(res,status,result)=>send(res,status,types['.json'],JSON.stringify(result));
function file(res,base,name) {
  const address=path.resolve(base,name);
  if(!address.startsWith(base+path.sep)||!types[path.extname(address)]||!fs.existsSync(address)||!fs.statSync(address).isFile()) return json(res,404,{error:'File not found.'});
  // Only serve real files rooted in the requested directory.
  if(!fs.realpathSync(address).startsWith(base+path.sep)) return json(res,404,{error:'File not found.'});
  const mime=types[path.extname(address)];
  res.writeHead(200,{'Content-Type':mime,'Content-Length':fs.statSync(address).size,
    'Cache-Control':mime.startsWith('image/')?'public, max-age=3600':'no-store','X-Content-Type-Options':'nosniff'});
  fs.createReadStream(address).pipe(res);
}

async function readBody(req,limit=770000) {
  const parts=[];
  let bytes=0;
  for await(const part of req) {
    bytes+=part.length;
    if(bytes>limit) throw Error('The map document exceeds the local size limit.');
    parts.push(part);
  }
  return JSON.parse(Buffer.concat(parts).toString('utf8'));
}

async function api(req,res,route) {
  if(req.method==='GET'&&route==='/studio/status') return json(res,200,owner.instance);
  const sessionArea=/^\/studio\/session(?:\/([a-z-]+))?$/.exec(route);
  if(req.method==='GET'&&sessionArea) {
    const session=modules.world.session(sessionArea[1]);
    return session?json(res,200,session):json(res,404,{error:'Unknown World Studio area.'});
  }
  if(req.method!=='POST'||req.headers.origin!==studioOrigin||req.headers['x-world-studio']!==token||
    !req.headers['content-type']?.startsWith('application/json')) return json(res,403,{error:'Studio authorization required.'});
  const [,group,subgroup,operation]=route.split('/');
  const moduleName=operation?subgroup:'world',action=operation??subgroup;
  const module=Object.hasOwn(modules,moduleName)?modules[moduleName]:null;
  if(group!=='studio'||!module||!Object.hasOwn(module.actions,action)) return json(res,404,{error:'No such action.'});
  const body=await readBody(req,moduleName==='npc-frames'?1140000:770000);
  if(!body||typeof body!=='object'||Array.isArray(body)) return json(res,400,{error:'Expected a Studio request object.'});
  const [status,result]=module.actions[action](body);
  return json(res,status,result);
}

function studio(req,res,url) {
  if(url.pathname.startsWith('/studio/')) return api(req,res,url.pathname);
  if(req.method!=='GET') return json(res,405,{error:'Method not allowed.'});
  if(/^\/npc-frames\/[a-f0-9]{64}\.png$/.test(url.pathname)) return file(res,modules['npc-frames'].folder,url.pathname.split('/').at(-1));
  const name=url.pathname==='/'?'index.html':url.pathname.slice(1);
  if(url.pathname==='/game-entry.html') return send(res,200,types['.html'],release.gameEntry);
  if(release.editor.has(name)) return send(res,200,types[path.extname(name)],release.editor.get(name));
  if(staticPath.test(url.pathname)) return gameAsset(res,name);
  return json(res,404,{error:'File not found.'});
}

function gameAsset(res,name) {
  const frame=/^assets\/world\/npc-frames\/([a-f0-9]{64})\.png$/.exec(name);
  if(frame&&!fs.existsSync(path.join(root,frameDir,frame[1]+'.png'))) return file(res,modules['npc-frames'].folder,frame[1]+'.png');
  const startup=release.shared.get(name);
  return startup?send(res,200,types[path.extname(name)],startup):file(res,root,name);
}

function playable(req,res,url) {
  if(req.method!=='GET') return json(res,405,{error:'The playable server is read-only.'});
  if(/^\/npc-frames\/[a-f0-9]{64}\.png$/.test(url.pathname)) return file(res,modules['npc-frames'].folder,url.pathname.split('/').at(-1));
  const draft=/^\/draft\/([a-f0-9-]{36})\/$/.exec(url.pathname)?.[1];
  const publication=/^\/published\/([a-f0-9-]{36})\/$/.exec(url.pathname)?.[1];
  const world=modules.world;
  if(publication&&!world.version(publication)) return json(res,404,{error:'Enable the map in World Overview or open an available publication.'});
  if(draft&&!world.previews.has(draft)) return json(res,404,{error:'This draft preview has expired. Open another preview from Studio.'});
  if(url.pathname==='/repository/') {
    const html=release.gameEntry.toString().replace('<head>','<head><base href="/"><script>globalThis.SweetHomeRepositoryPlaytest=true;</script>')
      .replace(/<script defer src="src\/main\.js[^"]*"><\/script>/,match=>'<script defer src="/preview-slot.js"></script>'+match);
    return send(res,200,types['.html'],html);
  }
  if(draft||publication||url.pathname==='/'||url.pathname==='/index.html') {
    const id=draft??publication??world.published();
    const bootstrap='<base href="/"><script defer src="/world-version/'+id+'.js"></script>';
    let html=release.gameEntry.toString().replace('<head>','<head>'+bootstrap);
    if(publication) html=html.replace('<head>','<head><script>globalThis.SweetHomeRepositoryPlaytest=true;</script>');
    if(draft||publication) html=html.replace(/<script defer src="src\/main\.js[^"]*"><\/script>/,match=>'<script defer src="/preview-slot.js"></script>'+match);
    return send(res,200,types['.html'],html);
  }
  const district=/^\/world-version\/(approved|[a-f0-9-]{36})\/(area-[a-z0-9-]{1,40})\.json$/.exec(url.pathname);
  if(district) {
    const version=world.version(district[1]),document=version?.road;
    const payload=version?.maps?.[district[2]]??(!version?.network&&document?.connected&&model.partition(document,district[2]));
    return payload?json(res,200,payload):json(res,404,{error:'This playable area is unavailable.'});
  }
  const version=/^\/world-version\/(approved|[a-f0-9-]{36})\.js$/.exec(url.pathname)?.[1];
  if(version) {
    const document=world.version(version);
    if(document===undefined) return json(res,404,{error:'World version not found.'});
    const playtest=world.previews.has(version)?'globalThis.SweetHomeDraftPlaytest=true;':'';
    const scriptData=(name,data)=>'globalThis.'+name+'='+JSON.stringify(data).replaceAll('<','\\u003c')+';';
    const connected=document.road?.connected;
    const master=document.network?{areas:document.network.areas,pairs:document.network.pairs,
      enabled:document.network.enabled,spawn:document.network.spawn}:connected;
    const bootstrap=master?scriptData('SweetHomeConnections',master)+
      scriptData('SweetHomeDistrictSource','/world-version/'+version+'/')+
      scriptData('SweetHomeConnectedPreviewKey',version):'';
    return send(res,200,types['.js'],playtest+bootstrap+scriptData('SweetHomeVillageData',connected?model.partition(document.road,'road'):document.road)+scriptData('SweetHomeAreaData',document.areas)+scriptData('SweetHomeDraftArea',document.start??null)+scriptData('SweetHomeDraftSpawn',document.spawn??null));
  }
  if(url.pathname==='/preview-slot.js') return send(res,200,types['.js'],release.preview);
  if(staticPath.test(url.pathname)) return gameAsset(res,url.pathname.slice(1));
  return json(res,404,{error:'No editor or write endpoints on the playable server.'});
}

function server(port,handle) {
  const instance=http.createServer(async(req,res)=>{
    if(req.headers.host!=='127.0.0.1:'+port) return json(res,403,{error:'Use the displayed loopback URL.'});
    res.setHeader('Cross-Origin-Resource-Policy','same-origin');
    res.setHeader('X-Frame-Options','DENY');
    if(!modules) return json(res,503,{error:'World Studio is starting.'});
    try {
      const url=new URL(req.url,'http://127.0.0.1:'+port);
      const decoded=decodeURIComponent(url.pathname);
      if(decoded.includes('..')||decoded.includes('\\')||decoded.includes('\0')) return json(res,404,{error:'File not found.'});
      await handle(req,res,{pathname:decoded});
    } catch(error) {
      if(!res.headersSent) json(res,400,{error:error.message});
      else res.end();
    }
  });
  return instance;
}
function listen(instance,port) {
  return new Promise((resolve,reject)=>{
    instance.once('error',reject);
    instance.listen(port,'127.0.0.1',()=>{
      instance.removeListener('error',reject);
      resolve();
    });
  });
}
const dashboard=server(studioPort,studio),game=server(playPort,playable);

function shutdown() {
  const closed=[dashboard,game].filter(instance=>instance.listening).map(instance=>new Promise(resolve=>{
    instance.close(resolve);
    instance.closeIdleConnections();
  }));
  Promise.all(closed).then(()=>owner?.release());
}
process.once('SIGTERM',shutdown);
process.once('SIGINT',shutdown);
process.on('exit',()=>owner?.release());

(async()=>{
  await listen(dashboard,studioPort);
  await listen(game,playPort);
  owner=claim(directory,{projectId,storageId,studioPort,playPort,release:release.id});
  const store=openWorldStore({directory,validateDocument:model.schema});
  const areaStores=new Map(Object.keys(areas.names).filter(areas.office).map(area=>[
    area,openWorldStore({directory:path.join(directory,'areas',area),validateDocument:document=>
      document?.area===area?areas.schema(document):['Document belongs to another area.']}),
  ]));
  const independentStores=new Map(Object.keys(model.independentMaps).map(id=>[id,openWorldStore({
    directory:path.join(directory,'maps',id),validateDocument:document=>model.independentSchema(document,id),
  })]));
  const foundation=store.read().draft??store.read().versions.find(entry=>entry.id===store.read().current)?.document;
  for(const [id,mapStore] of independentStores) {
    const state=mapStore.read();
    if(!state.draft) mapStore.saveDraft(model.independentDraft(id,foundation??undefined),state.draftRevision);
  }
  const networkStore=openWorldStore({directory:path.join(directory,'maps','network'),validateDocument:document=>
    Array.isArray(document?.pairs)?[]:['Invalid map network.']});
  const frames=npcFrames(directory);
  const repo=settings.repositoryPublishing?repository({root,directory,sourceFrames:frames.folder}):null;
  modules={'npc-frames':frames,world:world({store,areaStores,independentStores,networkStore,playOrigin,token,repository:repo,hasNpcFrame:id=>
    frames.has(id)||fs.existsSync(path.join(root,frameDir,id+'.png'))})};
  console.log('Sweet Home World Studio  '+studioOrigin+'/');
  console.log('Isolated playable village  '+playOrigin+'/');
  console.log('Local world versions  '+directory);
})().catch(error=>{
  console.error(error.message);
  process.exitCode=1;
  shutdown();
});
