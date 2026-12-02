'use strict';

const GameOptions = (() => {
  const key='sweet-home-preferences-v1';
  const defaults={music:.32,effects:.65,environment:.27,muted:false,animations:true,reduced:false,hints:true,confirmExit:true};
  function read() {
    let raw;
    try { raw=JSON.parse(localStorage.getItem(key)); } catch {}
    return Object.fromEntries(Object.entries(defaults).map(([name,value])=>[name,
      typeof value==='number'&&Number.isFinite(raw?.[name])?Math.max(0,Math.min(1,raw[name])):
        typeof value==='boolean'&&typeof raw?.[name]==='boolean'?raw[name]:value]));
  }
  function write(settings) {
    try { localStorage.setItem(key,JSON.stringify(settings)); } catch {}
  }
  return {defaults,read,write};
})();
