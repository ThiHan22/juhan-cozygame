'use strict';

const fs=require('node:fs');
const path=require('node:path');
const {randomUUID}=require('node:crypto');

const address=directory=>path.join(directory,'server-lock.json');
const read=(directory)=>{
  try {return JSON.parse(fs.readFileSync(address(directory),'utf8'));}
  catch(error) {if(error.code==='ENOENT'||error instanceof SyntaxError) return null;throw error;}
};
function alive(pid) {
  if(!Number.isSafeInteger(pid)||pid<2) return false;
  try {process.kill(pid,0);return true;}
  catch(error) {if(error.code==='ESRCH') return false;if(error.code==='EPERM') return true;throw error;}
}
function claim(directory,descriptor) {
  fs.mkdirSync(directory,{recursive:true,mode:0o700});
  const instance={...descriptor,product:'Sweet Home World Studio',pid:process.pid,instance:randomUUID()};
  const file=address(directory),candidate=path.join(directory,'.server-'+instance.instance+'.tmp');
  fs.writeFileSync(candidate,JSON.stringify(instance)+'\n',{flag:'wx',mode:0o600});
  try {
    try {fs.linkSync(candidate,file);}
    catch(error) {
      if(error.code!=='EEXIST') throw error;
      const previous=read(directory);
      if(!previous||alive(previous.pid)) throw Error('This World Studio store is in use. Close its existing server first.');
      // Reclaim a dead owner's lock only if this exact file is still on disk.
      const opened=fs.statSync(file);
      const current=read(directory);
      if(current?.instance!==previous.instance||fs.statSync(file).ino!==opened.ino) throw Error('Another World Studio server is starting.');
      fs.unlinkSync(file);
      fs.linkSync(candidate,file);
    }
  } finally {fs.rmSync(candidate,{force:true});}
  const release=()=>{
    if(read(directory)?.instance===instance.instance) fs.rmSync(file,{force:true});
  };
  return {instance,release};
}
module.exports={claim,read,alive};
