'use strict';

(async () => {
  const el=id=>document.getElementById(id);
  const canvas=el('preview'),ctx=canvas.getContext('2d');
  const comparison=el('comparison'),clock=el('clock'),minute=el('minute'),view=el('view'),enabled=el('enabled'),movement=el('movement'),cycle=el('cycle');
  el('controls').addEventListener('submit',event=>event.preventDefault());

  // Run the same renderer modules as the game without the gameplay bootstrap.
  // This page creates its own scene fixture and never calls the slot repository.
  try {
    const response=await fetch('index.html');
    if(!response.ok) throw Error('Could not load the game script list.');
    const entry=new DOMParser().parseFromString(await response.text(),'text/html');
    for(const script of entry.querySelectorAll('script[src]')) {
      const path=script.getAttribute('src');
      if(!/^(src|assets)\//.test(path)||/^src\/main\.js(?:\?|$)/.test(path)) continue;
      await new Promise((resolve,reject)=>{
        const loader=document.createElement('script');
        loader.src=path;
        loader.onload=resolve;
        loader.onerror=()=>reject(Error(`Could not load ${path}.`));
        document.head.append(loader);
      });
    }
  } catch(error) {
    el('status').textContent=`${error.message} Open this page through the local game server.`;
    return;
  }

  const views={
    village:{zone:'road',frame:{x:125,y:85,width:3090,height:1690}},
    central:{zone:'road',frame:{x:1337,y:760,width:590,height:525}},
    southwest:{zone:'road',frame:{x:476,y:1078,width:846,height:468}},
    east:{zone:'road',frame:{x:2600,y:790,width:557,height:528}},
    upperBridge:{zone:'road',frame:{x:1900,y:520,width:640,height:369}},
    lowerBridge:{zone:'road',frame:{x:2187,y:1137,width:660,height:378}},
    market:{zone:'road',frame:{x:290,y:660,width:670,height:530}},
    pond:{zone:'road',frame:{x:692,y:765,width:660,height:470}},
    dock:{zone:'road',frame:{x:1560,y:1355,width:730,height:465}},
    farm:{zone:'garden',frame:{x:270,y:145,width:1940,height:1165}},
    home:{zone:'garden',frame:{x:585,y:69,width:955,height:697}},
    ...Object.fromEntries(House.rooms.map(room=>{
      const {x,y,width,height}=House.roomFrame(room);
      return [room.id,{zone:'house',frame:{x:x-width/2,y:y-height/2,width,height}}];
    })),
  };
  const bases={};
  const wildlife=VillageLife.create(WorldScenes.animals);
  const still=matchMedia('(prefers-reduced-motion: reduce)');
  if(still.matches) movement.checked=false;
  const clothes=Laundry.restore(null,1);
  const state={outdoors:OutdoorProgress.initial(),farm:Farm.initial(),fishing:{attempt:null},people:[],washing:[],
    done:new Set(Housekeeping.work.map(item=>item.id)),plantResources:PlantResources.restore(null,WorldScenes.plants,1),
    clothing:clothes,carriedItems:CarryItems.restore(null,new Set()),kitchen:Kitchen.initial(),plates:Plates.initial(),bathroom:Bathroom.restore(null),
    lucky:Lucky.initial(),production:Production.initial(),upgrades:Upgrades.initial()};
  let playback=null,previous=performance.now(),elapsed=0,lastTime=-1;
  const duration=12000;

  function stop() {
    playback=null;
    cycle.textContent='Play full cycle';
  }

  function paint(now) {
    const dt=Math.min(100,now-previous);
    previous=now;
    if(movement.checked) elapsed+=dt;
    if(playback!==null) {
      minute.value=Math.round(Math.min(1,(now-playback)/duration)*1440);
      if(Number(minute.value)===1440) stop();
    }
    const time=Number(minute.value);
    const look=enabled.checked?WorldLighting.sample(time,comparison.value):WorldLighting.disabled;
    if(time!==lastTime) {
      clock.value=GameTime.format(time%1440);
      lastTime=time;
    }
    const {zone,frame}=views[view.value];
    const x=frame.x??0,y=frame.y??0;
    const scale=Math.min(canvas.width/frame.width,canvas.height/frame.height);
    const worldFrame={x:x+(frame.width-canvas.width/scale)/2,y:y+(frame.height-canvas.height/scale)/2,
      width:canvas.width/scale,height:canvas.height/scale};
    ctx.resetTransform();
    ctx.fillStyle='#aab37c';
    ctx.fillRect(0,0,canvas.width,canvas.height);
    ctx.setTransform(scale,0,0,scale,-worldFrame.x*scale,-worldFrame.y*scale);
    if(zone!=='road') bases[zone]??=HouseArt.backdrop(zone);
    HouseArt.frameBase(ctx,zone,worldFrame,bases[zone]);
    const animated=movement.checked?elapsed:0;
    const phase=time>=360&&time<720?'morning':time>=720&&time<1020?'afternoon':'night';
    VillageLife.tick(wildlife,phase,movement.checked?dt/1000:0);
    const actors=zone==='road'?VillageLife.visibleActors(wildlife,movement.checked,worldFrame):[];
    HouseArt.dynamic(ctx,{...state,worldFrame,ambientTime:animated,lighting:look,lamps:look.lamps>.37},
      actors,null,[],now,zone,look.lamps,animated);
    requestAnimationFrame(paint);
  }

  el('presets').addEventListener('click',event=>{
    const button=event.target.closest('button[data-minute]');
    if(!button) return;
    stop();
    minute.value=button.dataset.minute;
    if(button.dataset.view) view.value=button.dataset.view;
  });
  minute.addEventListener('input',stop);
  cycle.addEventListener('click',()=>{
    if(playback!==null) stop();
    else {
      playback=performance.now();
      cycle.textContent='Stop cycle';
    }
  });
  el('status').textContent='';
  requestAnimationFrame(paint);
})();
