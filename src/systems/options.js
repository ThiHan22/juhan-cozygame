'use strict';

const GameOptions = (() => {
  const key='sweet-home-preferences-v1';
  const defaults={music:.32,effects:.65,environment:.27,muted:false,animations:true,reduced:false,hints:true,confirmExit:true,speed:'normal',environmentStyle:'enhanced'};
  function read() {
    let raw;
    try { raw=JSON.parse(localStorage.getItem(key)); } catch {}
    return Object.fromEntries(Object.entries(defaults).map(([name,value])=>[name,
      typeof value==='number'&&Number.isFinite(raw?.[name])?Math.max(0,Math.min(1,raw[name])):
        name==='environmentStyle'&&['original','enhanced','lightweight'].includes(raw?.[name])?raw[name]:
        typeof value==='boolean'&&typeof raw?.[name]==='boolean'?raw[name]:
          name==='speed'&&Object.hasOwn(GameTime.config.speeds,raw?.speed)?raw.speed:value]));
  }
  function write(settings) {
    try { localStorage.setItem(key,JSON.stringify(settings)); } catch {}
  }
  return {defaults,read,write};
})();
