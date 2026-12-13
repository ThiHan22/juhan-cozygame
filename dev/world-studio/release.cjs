'use strict';

const fs=require('node:fs');
const path=require('node:path');
const {createHash}=require('node:crypto');

// Serve the startup files captured by this process. A launcher compares the same
// revision before reusing a running server.
function loadRelease(root,studioRoot) {
  const files=new Map();
  function capture(file) {
    if(!files.has(file)) files.set(file,fs.readFileSync(file));
    return files.get(file);
  }
  const index=capture(path.join(studioRoot,'index.html'));
  const editor=new Map([['index.html',index]]);
  for(const [,name] of index.toString().matchAll(/\b(?:src|href)="\/([a-z0-9-]+\.(?:js|css))"/g)) {
    editor.set(name,capture(path.join(studioRoot,name)));
  }
  const preview=capture(path.join(studioRoot,'preview-slot.js'));
  const gameEntry=capture(path.join(root,'index.html'));
  const shared=new Map();
  for(const [,name] of gameEntry.toString().matchAll(/\b(?:src|href)="([a-z0-9_./-]+\.(?:js|css))(?:\?[^"]*)?"/gi)) {
    if(name!=='assets/world/published-map.js') shared.set(name,capture(path.join(root,name)));
  }
  const compiler='src/systems/village-document.js';
  shared.set(compiler,capture(path.join(root,compiler)));

  for(const dir of [studioRoot,path.join(studioRoot,'modules')]) {
    for(const entry of fs.readdirSync(dir,{withFileTypes:true})) {
      if(entry.isFile()&&entry.name.endsWith('.cjs')) capture(path.join(dir,entry.name));
    }
  }
  const digest=createHash('sha256');
  for(const file of [...files.keys()].sort()) {
    const bytes=files.get(file);
    digest.update(path.relative(root,file)+'\0'+bytes.length+'\0');
    digest.update(bytes);
  }
  return {id:digest.digest('hex'),editor,gameEntry,shared,preview};
}

module.exports={loadRelease};
