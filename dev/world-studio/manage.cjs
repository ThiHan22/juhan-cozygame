'use strict';

const fs=require('node:fs');
const path=require('node:path');
const {spawn,spawnSync}=require('node:child_process');
const {setTimeout:delay}=require('node:timers/promises');
const {config}=require('./config.cjs');
const {read,alive}=require('./lifecycle.cjs');
const {loadRelease}=require('./release.cjs');

const settings=config(process.argv.slice(2));
const {directory,studioOrigin,studioRoot,studioPort,playPort,projectId,storageId}=settings;
const [command='open',source]=settings.positionals;
const log=path.join(directory,'server.log');

async function status() {
  let response;
  try {response=await fetch(studioOrigin+'/studio/status',{signal:AbortSignal.timeout(800)});}
  catch(error) {
    if(['ECONNREFUSED','ECONNRESET'].includes(error.cause?.code)) return null;
    if(error.name==='TimeoutError') throw Error('The service at '+studioOrigin+' did not answer.');
    throw error;
  }
  if(response.status===503) return 'starting';
  const info=await response.json().catch(()=>null);
  if(!response.ok||info?.product!=='Sweet Home World Studio'||info.projectId!==projectId||
    info.storageId!==storageId||info.studioPort!==studioPort||info.playPort!==playPort) {
    throw Error('Another service or World Studio store is using '+studioOrigin+'. Close it before starting this project.');
  }
  if(read(directory)?.instance!==info.instance||read(directory)?.pid!==info.pid) {
    throw Error('The running server could not be matched to this project’s process record.');
  }
  return info;
}

async function ready() {
  const until=Date.now()+11000;
  while(Date.now()<until) {
    const info=await status();
    if(info&&info!=='starting') return info;
    await delay(170);
  }
  throw Error('World Studio could not start. Check '+log+' for the startup error.');
}

async function start() {
  const release=loadRelease(settings.root,studioRoot).id;
  let running=await status();
  if(running==='starting') running=await ready();
  if(running?.release===release) return running;
  if(running) await stop(running.instance);

  fs.mkdirSync(directory,{recursive:true,mode:0o700});
  const output=fs.openSync(log,'a',0o600);
  try {
    const child=spawn(process.execPath,[path.join(studioRoot,'server.cjs'),'--port',String(studioPort),
      '--play-port',String(playPort),'--data-dir',directory],{cwd:settings.root,detached:true,stdio:['ignore',output,output]});
    child.unref();
    const current=await ready();
    if(current.release!==release) throw Error('World Studio changed during startup. Open the launcher again.');
    return current;
  } finally {fs.closeSync(output);}
}

async function stop(expected) {
  let running=await status();
  if(running==='starting') running=await ready();
  if(!running||(expected&&running.instance!==expected)) return;
  if(alive(running.pid)) process.kill(running.pid,'SIGTERM');
  const until=Date.now()+8000;
  while(Date.now()<until) {
    const current=read(directory);
    if(!current&&!await status()||current&&expected&&current.instance!==expected) return;
    await delay(100);
  }
  throw Error('World Studio is still shutting down. Wait for current requests to finish.');
}

function openDashboard() {
  if(!settings.browser) return;
  const launched=spawnSync('/usr/bin/open',[studioOrigin+'/'],{encoding:'utf8'});
  if(launched.status!==0) throw Error('Studio is running. Open '+studioOrigin+'/ in your browser.');
}

async function main() {
  switch(command) {
    case 'adopt': {
      if(!source) throw Error('Provide a previous world-versions.json file to adopt.');
      const {model}=require('./validation.cjs');
      const {adoptStore}=require('./world-store.cjs');
      const {claim}=require('./lifecycle.cjs');
      const lock=claim(directory,{projectId,storageId,studioPort,playPort});
      try {adoptStore({source,directory,validateDocument:model.schema});}
      finally {lock.release();}
      console.log('Imported draft and version history into '+directory);
      break;
    }
    case 'status': {
      const info=await status();
      console.log(info&&info!=='starting'?'Running at '+studioOrigin+'/ (PID '+info.pid+')':
        info==='starting'?'World Studio is starting.':'World Studio is stopped.');
      break;
    }
    case 'stop':
      await stop();
      console.log('World Studio stopped.');
      break;
    case 'restart':
      await stop();
      await start();
      openDashboard();
      console.log('World Studio restarted at '+studioOrigin+'/');
      break;
    case 'open':
    case 'start':
      await start();
      if(command==='open') openDashboard();
      console.log('World Studio is ready at '+studioOrigin+'/');
      break;
    default:
      throw Error('Use open, start, stop, restart, status, or adopt.');
  }
}
main().catch(error=>{console.error(error.message);process.exitCode=1;});
