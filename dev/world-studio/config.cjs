'use strict';

const path=require('node:path');
const fs=require('node:fs');
const {createHash}=require('node:crypto');
const {parseArgs}=require('node:util');

const studioRoot=__dirname;
const root=fs.realpathSync(path.resolve(studioRoot,'../..'));
const defaultDirectory=path.join(root,'.world-studio');
const identity=value=>createHash('sha256').update(value).digest('hex');

function canonicalPath(directory) {
  const absolute=path.resolve(directory);
  if(fs.existsSync(absolute)) return fs.realpathSync(absolute);
  const parent=path.dirname(absolute);
  return path.join(canonicalPath(parent),path.basename(absolute));
}

function config(args) {
  const {values,positionals}=parseArgs({args,allowPositionals:true,options:{
    port:{type:'string',default:'4431'},
    'play-port':{type:'string',default:'4432'},
    'data-dir':{type:'string'},
    'no-browser':{type:'boolean'},
  }});
  const studioPort=port(values.port),playPort=port(values['play-port']);
  if(studioPort===playPort) throw Error('Choose separate ports for Studio and the playable game.');
  const directory=canonicalPath(values['data-dir']??defaultDirectory);
  return {root,studioRoot,directory,studioPort,playPort,positionals,repositoryPublishing:directory===canonicalPath(defaultDirectory),browser:!values['no-browser'],
    studioOrigin:'http://127.0.0.1:'+studioPort,playOrigin:'http://127.0.0.1:'+playPort,
    projectId:identity(root),storageId:identity(directory)};
}
function port(raw) {
  const value=Number(raw);
  if(!Number.isInteger(value)||value<1024||value>65535) throw Error('Ports must be between 1024 and 65535.');
  return value;
}

module.exports={config};
