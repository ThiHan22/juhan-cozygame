'use strict';

const HomeEntry = (() => {
  const story=[
    {title:'One Month Ago',view:'wedding',line:'Every beautiful story begins somewhere. Ours began with a promise.'},
    {title:'A Fresh Start',view:'travel',line:'One month after our wedding, we moved to a quiet countryside town with 500 coins and a dream of building a family business.'},
    {title:'Our New Home',view:'arrival',line:"Juju: “Our own little house and farmyard.”\nThihan: “Let’s see what we can grow here.”"},
    {title:'A Little House, A Big Dream',view:'dream',line:"We can grow vegetables, fish at the pond, and save for equipment to build our own business."},
    {title:'A New Beginning',view:'dream',line:'Start small. Grow together.'},
  ];

  function create({backdrops,settings,motion,onStart,onLoad,onSettings}) {
    const el=id=>document.getElementById(id);
    const root=el('home-screen');
    const title=el('title-screen');
    const cutscene=el('story-screen');
    const sky=el('night-screen');
    const canvas=el('home-cover');
    const dialog=el('entry-dialog');
    const body=el('entry-body');
    const message=el('entry-message');
    const line=el('story-line');
    let screen='',scene=0,sceneAt=0,finish,nightAt,day,lastPaint=-Infinity,stamp,dialogGeneration=0;

    const text=(tag,value)=>{
      const node=document.createElement(tag);
      node.textContent=value;
      return node;
    };
    function button(label,action,options={}) {
      const node=text('button',label);
      node.type='button';
      node.className=options.primary?'action-button':'header-button';
      node.disabled=!!options.disabled;
      if(options.aria) node.setAttribute('aria-label',options.aria);
      node.addEventListener('click',action);
      return node;
    }

    function show(next) {
      lastPaint=-Infinity;
      screen=next;
      root.hidden=next==='game';
      root.dataset.screen=next;
      title.hidden=next!=='title';
      cutscene.hidden=next!=='story';
      sky.hidden=next!=='overnight';
    }
    function home() {
      dialog.close();
      show('title');
      el('continue-game').disabled=LocalGame.latest()===null;
      el('new-game').focus({preventScroll:true});
    }
    function game() { dialog.close(); show('game'); }

    function openPanel(heading) {
      dialogGeneration++;
      el('entry-title').textContent=heading;
      message.textContent='';
      body.replaceChildren();
      if(!dialog.open) dialog.showModal();
      else el('close-entry').focus({preventScroll:true});
    }
    function confirm(heading,detail,actionLabel,action,back) {
      openPanel(heading);
      const actions=text('div','');
      actions.className='panel-actions';
      actions.append(button(actionLabel,action,{primary:true}),button('Back',back));
      body.append(text('p',detail),actions);
      actions.lastChild.focus();
    }
    function starting(index) {
      dialog.close();
      startStory(()=>onStart(index));
    }
    function backup(index,version='current') {
      const data=version==='plates'?LocalGame.exportBeforePlates(index):
        version==='v1'?LocalGame.exportBeforeV2(index):version==='field'?LocalGame.exportBeforeTerrain(index):
        version==='inventory'?LocalGame.exportBeforeInventory(index):LocalGame.exportSlot(index);
      if(!data) { message.textContent='This save is unavailable.';return; }
      const url=URL.createObjectURL(new Blob([data],{type:'application/json'}));
      const link=document.createElement('a');
      link.href=url;
      link.download=`sweet-home-slot-${index+1}${version==='current'?'':version==='plates'?'-before-plates':version==='field'?'-before-dynamic-farm':version==='inventory'?'-before-shoulder-bags':'-v1'}.json`;
      link.click();
      setTimeout(()=>URL.revokeObjectURL(url),1000);
      message.textContent='Save backup downloaded.';
    }
    function slots(action,options={}) {
      openPanel(action==='new'?'Choose a save slot':action==='import'?'Choose a destination':'Load Game');
      const entries=LocalGame.list();
      el('continue-game').disabled=!entries.some(entry=>entry.valid);
      const group=text('div','');
      group.className='save-slots';
      const back=()=>slots(action,options);
      for(const entry of entries) {
        const {index,valid,occupied}=entry;
        const section=text('section','');
        section.className='save-slot';
        const desc=text('div','');
        desc.append(text('h3',`Save Slot ${index+1}`));
        desc.append(text('p',valid?`Day ${entry.day} · ${entry.time} · ${entry.money} coins`:
          occupied?'Unreadable save':'Empty'));
        if(valid) desc.append(text('small',entry.savedAt?new Date(entry.savedAt).toLocaleString():'Save time unavailable'));
        const actions=text('div','');
        actions.className='slot-actions';
        if(action==='import') {
          const write=()=>{
            if(LocalGame.importSlot(index,options.data)) { slots('load'); message.textContent='Save imported.'; }
            else message.textContent='The save could not be written to this browser.';
          };
          actions.append(button(occupied?'Replace':'Import here',
            ()=>occupied?confirm('Replace this save?',`Importing will replace Slot ${index+1}.`,'Replace save',write,back):write(),
            {primary:true,disabled:options.protectedSlot===index,aria:`Import to Slot ${index+1}`}));
        } else if(action==='new') {
          const start=()=>starting(index);
          actions.append(button(occupied?'Replace':'New game',
            ()=>occupied?confirm('Replace this save?',`Starting over will replace Slot ${index+1} when Day 1 begins.`,'Replace save',start,back):start(),
            {primary:true,aria:`Start new game in Slot ${index+1}`}));
        } else if(occupied) {
          if(valid) {
            const load=()=>{dialog.close();onLoad(index);};
            actions.append(button('Load',()=>options.fromPause?
              confirm('Load a save?', 'Loading will leave the current session. Save first to keep your latest activity.',
                'Load save',load,back):load(),{primary:true,aria:`Load Slot ${index+1}`}),
              button('Export',()=>backup(index),{aria:`Export Slot ${index+1}`}));
            if(entry.plateBackup) actions.append(button('Export original',()=>backup(index,'plates'),
              {aria:`Export original Slot ${index+1} before plate migration`}));
            if(entry.fieldBackup) actions.append(button('Export farm backup',()=>backup(index,'field'),
              {aria:`Export Slot ${index+1} before dynamic farm migration`}));
            if(entry.inventoryBackup) actions.append(button('Export inventory backup',()=>backup(index,'inventory')));
            if(entry.v1Backup) actions.append(button('Export V1 backup',()=>backup(index,'v1'),
              {aria:`Export V1 backup for Slot ${index+1}`}));
          }
          const remove=()=>{
            if(LocalGame.remove(index)) {
              back();
              el('continue-game').disabled=LocalGame.latest()===null;
              message.textContent='Save slot deleted.';
            } else message.textContent='The save could not be deleted.';
          };
          actions.append(button('Delete',()=>confirm('Delete this save?',`Slot ${index+1} will be empty.`,'Delete save',remove,back),
            {disabled:options.protectedSlot===index,aria:`Delete Slot ${index+1}`}));
        }
        section.append(desc,actions);
        group.append(section);
      }
      body.append(group);
      if(action==='load') {
        const input=document.createElement('input');
        input.type='file';
        input.accept='.json,application/json';
        input.hidden=true;
        input.addEventListener('change',async()=>{
          const file=input.files?.[0];
          if(!file) return;
          if(file.size>2_000_000) { message.textContent='Choose a Sweet Home JSON file under 2 MB.'; return; }
          const request=dialogGeneration;
          let data;
          try { data=LocalGame.parseImport(await file.text()); } catch {}
          if(!dialog.open||request!==dialogGeneration) return;
          if(!data) { message.textContent='This file is damaged or uses an unsupported save format.'; return; }
          slots('import',{data,protectedSlot:options.protectedSlot,returnTo:options});
        });
        body.append(input,button('Import JSON',()=>input.click()));
      } else if(action==='import') body.append(button('Back to saves',()=>slots('load',options.returnTo)));
    }

    function preferences() {
      openPanel('Settings');
      function changed() {
        GameOptions.write(settings);
        onSettings();
      }
      const sections=[
        ['Audio',[['music','Music volume'],['effects','Sound effects volume'],['environment','Environmental sound volume'],['muted','Mute audio']]],
        ['Display',[['animations','Environmental animations'],['reduced','Reduced motion']]],
        ['Gameplay',[['hints','Tutorial hints'],['confirmExit','Confirm return to main menu']]],
      ];
      for(const [heading,controls] of sections) {
        const group=text('fieldset','');
        group.append(text('legend',heading));
        for(const [id,label] of controls) {
          const row=text('label',label);
          const input=document.createElement('input');
          const slider=typeof settings[id]==='number';
          input.type=slider?'range':'checkbox';
          const value=text('output',slider?`${Math.round(settings[id]*100)}%`:'');
          if(slider) {
            Object.assign(input,{min:0,max:100,step:1,value:Math.round(settings[id]*100)});
            row.append(input,value);
          } else { input.checked=settings[id]; row.append(input); }
          input.addEventListener('input',()=>{
            settings[id]=slider?Number(input.value)/100:input.checked;
            if(slider) value.textContent=`${input.value}%`;
            changed();
          });
          group.append(row);
        }
        if(heading==='Display') {
          const row=text('label','World rendering');
          const select=document.createElement('select');
          for(const [id,label] of [['enhanced','Enhanced'],['original','Original'],['lightweight','Lightweight']]) {
            select.append(new Option(label,id));
          }
          select.value=settings.environmentStyle;
          select.onchange=()=>{settings.environmentStyle=select.value;changed();};
          row.append(select);
          group.append(row);
          group.append(button(document.fullscreenElement?'Exit fullscreen':'Fullscreen',async()=>{
            try {
              if(document.fullscreenElement) await document.exitFullscreen();
              else if(document.documentElement.requestFullscreen) await document.documentElement.requestFullscreen();
              else { message.textContent='Fullscreen is unavailable in this browser.';return; }
              preferences();
            } catch { message.textContent='Fullscreen is unavailable in this browser.'; }
          }));
        }
        body.append(group);
      }
      const actions=text('div','');
      actions.className='panel-actions';
      actions.append(button('Restore Defaults',()=>{
        Object.assign(settings,GameOptions.defaults);
        changed();
        preferences();
      }),button('Back',()=>dialog.close(),{primary:true}));
      if(screen==='title') actions.append(button('Replay opening',()=>{
        dialog.close();
        startStory(home);
      }));
      body.append(actions);
    }

    function renderScene() {
      const current=story[scene];
      sceneAt=performance.now();
      cutscene.dataset.scene=String(scene);
      el('story-chapter').textContent=scene===4?'Sweet Home':`Our story · ${scene+1} / 4`;
      el('story-heading').textContent=current.title;
      line.textContent=motion()||scene===story.length-1?current.line:'';
      el('next-intro').textContent=scene===4?'Begin Day 1':'Next';
    }
    function startStory(callback) {
      scene=0;
      finish=callback;
      show('story');
      renderScene();
      el('next-intro').focus({preventScroll:true});
    }
    function finishStory() {
      const callback=finish;
      finish=null;
      callback?.();
    }
    function nextStory() {
      const current=story[scene];
      if(line.textContent!==current.line) {
        line.textContent=current.line;
        return;
      }
      if(scene===story.length-1) { finishStory();return; }
      scene++;
      renderScene();
    }

    function overnight(completedDay,callback) {
      day=completedDay;
      nightAt=performance.now();
      finish=callback;
      stamp=null;
      root.dataset.phase='fade';
      show('overnight');
      tick(nightAt,0);
    }
    function tick(time,ambient) {
      let view=screen;
      if(screen==='story') {
        const current=story[scene];
        view=current.view;
        if(line.textContent!==current.line) {
          line.textContent=motion()?current.line:current.line.slice(0,Math.floor((time-sceneAt)/15));
        }
      } else if(screen==='overnight') {
        const elapsed=(time-nightAt)/GameTime.config.overnightMs;
        if(elapsed>=1) { finishStory();return; }
        if(elapsed<.065) return;
        const phase=elapsed<.29?'done':elapsed<.55?'rest':'morning';
        view=phase==='morning'?'morning':'night';
        if(stamp!==phase) {
          stamp=phase;
          root.dataset.phase=phase;
          el('night-chapter').textContent=phase==='morning'?'Sweet Home':'';
          el('night-heading').textContent=phase==='done'?`Day ${day} Complete`:phase==='rest'?'A peaceful night…':`Day ${day+1}`;
          el('night-line').textContent=phase==='done'?'You’ve worked hard today.':phase==='rest'?
            'Resting and preparing for tomorrow.':'A fresh morning at home.';
          el('night-subtitle').textContent=phase==='done'?'Goodnight, Juju and Thihan.':'';
        }
      }
      if(time-lastPaint>32&&screen!=='game') {
        lastPaint=time;
        const dawn=view==='morning'?Math.min(1,Math.max(0,(time-nightAt-GameTime.config.overnightMs*.55)/430)):1;
        HomeCover.paint(canvas,backdrops,view,ambient,motion()?1:dawn);
      }
    }

    el('new-game').addEventListener('click',()=>slots('new'));
    el('continue-game').addEventListener('click',()=>{
      const index=LocalGame.latest();
      if(index!==null) onLoad(index);
    });
    el('load-game').addEventListener('click',()=>slots('load'));
    el('game-settings').addEventListener('click',preferences);
    el('close-entry').addEventListener('click',()=>dialog.close());
    el('next-intro').addEventListener('click',nextStory);
    el('skip-intro').addEventListener('click',finishStory);
    cutscene.addEventListener('click',event=>{if(!event.target.closest('button')) nextStory();});
    dialog.addEventListener('close',()=>{if(!dialog.open) dialogGeneration++;});
    return {home,game,slots,preferences,overnight,tick,dialog,screen:()=>screen};
  }
  return {create};
})();
