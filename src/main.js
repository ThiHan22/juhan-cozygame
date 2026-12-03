'use strict';

(() => {
  const icons = {
    hands: '<path d="M7.8 12V6.6a1.3 1.3 0 0 1 2.6 0v4M10.4 10.6V4.9a1.3 1.3 0 1 1 2.6 0v5.6M13 10.5V6a1.3 1.3 0 0 1 2.6 0v5.4M15.6 11.4V8.5a1.3 1.3 0 0 1 2.6 0v5.2c0 4.4-2.2 6.9-5.8 6.9h-.6c-2.5 0-4-1.1-5.1-2.8l-2.4-3.6a1.4 1.4 0 0 1 2.2-1.7l2 2"/>',
    broom: '<path d="m14.6 10.6 5.6-7.5M10.7 10.2l3.6 2.7 1.6-2.1-3.6-2.7zM10.8 10.4c-3.1.9-4.9 2.7-7.1 4.1l7.8 6c1.1-3 1.8-5.4 2.8-7.5M8.4 13.7l-2.1 2.5m4.1-1-2.1 2.6"/>',
    mop: '<path d="m13.6 12 6.2-8.8m-9.4 8 4.3 2.9m-4.2-2.8c-2.6.8-3.4 1.2-4.7 3.1l-2.2 3.2m7.5-5.8c-.7 2.9-2.2 5-4.2 7.6m6-6.4c-.3 3-1.4 5.5-2.8 7.8m4.1-7.2c1.2 2.5.8 5-.3 7.3"/>',
    sponge: '<path d="M4 10.3 7.9 6c.5-.5 1.1-.7 1.8-.6l9.8 1.9c.7.1 1.1.7 1.1 1.4v5.5c0 .5-.2 1.1-.6 1.4l-3.6 3.2c-.4.4-1 .5-1.5.4L5 17.4c-.8-.1-1.4-.8-1.4-1.6v-4.3c0-.4.1-.9.4-1.2Z"/><path d="m4.3 11.1 9.8 1.8c.7.1 1.3-.1 1.8-.5l4.4-3.9M15.2 13v5.5M8 9.2h.1m3.4-.6h.1m2.6 1.9h.1m2.5-1.8h.1"/>',
    soap: '<path d="M5.4 11.2 8 8.1c.4-.5.9-.8 1.5-.8h2.3c.5 0 .9.1 1.3.3l5.8 2.8c1 .4 1.5 1.3 1.5 2.2v2.7c0 1-.7 1.8-1.6 2.2l-4.6 1.8a3 3 0 0 1-2.2.1l-5.5-1.9c-1.1-.4-1.9-1.3-1.9-2.4v-2.4c0-.6.3-1.1.8-1.5Z"/><path d="m5.1 13 6.8 2.4c.7.2 1.4.2 2-.1l5.9-2.5M5 5v3M3.5 6.5h3M17 3.2v3.4m-1.7-1.7h3.4"/>',
    volume: '<path d="M4 9v6h4l5 4V5L8 9H4Z"/><path d="M16 9a4 4 0 0 1 0 6m2.3-8.4a7 7 0 0 1 0 10.8"/>',
    muted: '<path d="M4 9v6h4l5 4V5L8 9H4Zm12 1 4 4m0-4-4 4"/>',
    hoe: '<path d="m17 4 3 3L8 19l-2-2L18 5m-8 10-5-3-2 2 5 4"/>',
    seed: '<path d="M12 20v-8m0 3Q5 14 5 7q6 0 7 7m0-2q1-8 7-8 1 7-7 9M5 20h14"/>',
    water: '<path d="M7 10h10v8H7zM17 11q5-3 5 2 0 3-5 3M7 13 3 8 1 10l6 7m4-7V7h3v3M2 5v1m2 0v1"/>',
    inspect: '<circle cx="10" cy="10" r="5.5"/><path d="m14 14 6 6M10 8v4m-2-2h4"/>',
    cloth: '<path d="m4 6 10-2 6 5-4 11-10-2-3-6zM5 8l8 2 5-1m-6 1-2 7m4-15v3"/>' ,
    rod: '<path d="M3 21 15 5q3-4 6 0v9m-7-8 4 4m1 5q0 4 3 2"/>' ,
    bin: '<path d="M6 8h12l-1 12H7zM4 8h16M9 5h6m-5 6v6m4-6v6"/>' ,
    gate: '<path d="M4 21V4h3v17m10 0V4h3v17M7 9h10M7 15h10m-9 4 8-9"/>',
    branch: '<path d="M4 20 19 4M10 14 8 7m5 4 7 2m-4-5 5-1"/>',
    stone: '<path d="m3 16 4-6 6-2 6 3 2 5-5 3H7zM7 10l5 4 7-3m-7 3 4 5"/>',
    hammer: '<path d="m8 4 5-1 5 4-3 4-3-2-7 11-2-2 8-11z"/>',
    cart: '<path d="M3 6h4l2 9h10l2-6H8m1 6-1 2h12"/><circle cx="10" cy="19" r="1.5"/><circle cx="18" cy="19" r="1.5"/>',
    house: '<path d="m3 11 9-7 9 7M6 10v10h12V10m-8 10v-6h4v6"/>',
    coin: '<circle cx="12" cy="12" r="8"/><path d="M10.7 8.1h2a1.8 1.8 0 0 1 0 3.6h-2a1.8 1.8 0 1 0 0 3.6h2M12 6.9v10"/>',
    heart: '<path d="M12 20.2 4.5 13A4.7 4.7 0 0 1 11 6.3l1 1 1-1a4.7 4.7 0 0 1 6.5 6.7Z"/>',
    paw: '<path d="M12 12c2.3 0 3.2 2.4 5 4.1 1.7 1.6 0 4.1-2.2 3.6l-2.8-.9-2.8.9c-2.2.5-3.9-2-2.2-3.6 1.8-1.7 2.7-4.1 5-4.1Z"/><ellipse cx="5.9" cy="10.1" rx="1.45" ry="2"/><ellipse cx="10.1" cy="7.2" rx="1.45" ry="2"/><ellipse cx="14.4" cy="7.2" rx="1.45" ry="2"/><ellipse cx="18.6" cy="10.1" rx="1.45" ry="2"/>',
    tasks: '<path d="M9 5H6a1 1 0 0 0-1 1v14h14V6a1 1 0 0 0-1-1h-3"/><path d="M9 3h6v4H9zM8.5 12l1.2 1.1 2-2m1.6 1.2h3m-7.8 4h1.2m3.6 0h3"/>',
    pause: '<path d="M8 6v12m8-12v12"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.4 1.4m11.2 11.2L19 19M19 5l-1.4 1.4M6.4 17.6 5 19"/>',
    sunrise: '<path d="M3 17h18M6 17a6 6 0 0 1 12 0M12 3v4m-2-2 2-2 2 2M3 10l2 2m16-2-2 2M7 21h10"/>',
    sunset: '<path d="M3 17h18M6 17a6 6 0 0 1 12 0M12 3v5m-2-2 2 2 2-2M3 10l2 2m16-2-2 2M7 21h10"/>',
    night: '<path d="M14 4a8 8 0 1 0 6 11A7 7 0 0 1 14 4Zm4 1v4m-2-2h4m1 3v2m-1-1h2"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    minus: '<path d="M5 12h14"/>',
    overview: '<path d="M8 4H4v4m12-4h4v4M4 16v4h4m12-4v4h-4"/><circle cx="12" cy="12" r="2"/>',
    pointer: '<path d="M5 3.5v15l4-4 3 6 2-1-3-6h6.4z"/>',
    bed: '<path d="M3 19v-8m18 8v-5a2 2 0 0 0-2-2H9v5m-6 0h18M5 12V8a2 2 0 0 1 2-2h3a2 2 0 0 1 2 2v4m-7 0h4"/>',
    pot: '<path d="M5 11h14v6a3 3 0 0 1-3 3H8a3 3 0 0 1-3-3zm-3 2h3m14 0h3M4 11l2-3h12l2 3M10 8V5h4v3"/>',
    folded: '<path d="M4 9 8 5h8l4 4-4 4H8zm0 0v8l4 3h8l4-3v-8M4 13l4 4h8l4-4m-12 0v7"/>',
    plates: '<ellipse cx="12" cy="9" rx="8" ry="4"/><path d="M4 13c0 2.2 3.6 4 8 4s8-1.8 8-4M4 17c0 2.2 3.6 4 8 4s8-1.8 8-4"/><ellipse cx="12" cy="9" rx="4" ry="1.8"/>',
    toolkit: '<rect x="3" y="8" width="18" height="12" rx="2"/><path d="M8 8V5h8v3M3 13h18m-11 0v2h4v-2"/>',
    check: '<path d="m4 12 5 5L20 6"/>',
    lock: '<rect x="6" y="10" width="12" height="10" rx="2"/><path d="M9 10V7a3 3 0 0 1 6 0v3m-3 4v2"/>',
    sit: '<path d="M6 10v6h12v-6M8 14V8a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v6M7 16v3m10-3v3"/>',
    sleep: '<path d="M20.2 15A8.2 8.2 0 0 1 9 3.8 8.3 8.3 0 1 0 20.2 15Z"/><path d="M16.5 3v4m-2-2h4m1.5 3v3m-1.5-1.5h3"/>',
    chest: '<path d="M3 9h18v11H3zM3 9l3-5h12l3 5M3 13h18m-11-2h4v4h-4z"/>',
    drop: '<path d="M12 3v9m-3-3 3 3 3-3M4 15h16v5H4z"/>',
    basket: '<path d="M4 11h16l-2 8H6zM8 11l3-6m5 6-3-6m-5 9v2m4-2v2m4-2v2"/>',
  };
  const icon = name => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[name]}</svg>`;
  const dom = id => document.getElementById(id);
  const stage=dom('stage');
  const canvas = dom('house');
  const context = canvas.getContext('2d');
  const {maps,names,pondInteraction}=WorldScenes;
  const backdrops=Object.fromEntries(Object.keys(maps).map(zone=>[zone,document.createElement('canvas')]));
  const panels=GamePanels.build();
  const household=HouseholdUI.build();
  const dishDialog=dom('dish-scene');
  const stageHint = dom('stage-hint');
  const toolButtons = new Map();
  const markers = new Map();
  const floorTargets = new Map();
  const keys = new Set();
  const heldOnHandoff = new Set();
  const directionTaps = new Set();
  const merchantTarget=WorldScenes.maps.road.objects.find(item=>item.kind==='merchant');
  const luckyTarget={id:'lucky',kind:'pet',label:'Approach the terrier',bubble:42,symbol:'paw',reach:1.05,...Lucky.spots.gate};
  const landlordTarget=ChapterStory.landlord;
  const chapterSeen=new Set();
  const choreById = Object.fromEntries(Housekeeping.work.map(task => [task.id, task]));
  const restById = Object.fromEntries([...House.rests,...Object.values(House.sharedRests)].map(item=>[item.id,item]));
  const pickup = { id:'basket', label:'Pick up clean laundry', target:'wash-tub', bubble:35, kind:'pickup' };
  const chest = { id:'house-storage', label:'Open house storage', target:'house-storage', bubble:41, kind:'chest' };
  const nightBed={id:'overnight-bed',label:'Sleep for the night',target:'bed',kind:'night',marker:[.90,-.43,67],symbol:'sleep'};
  const mealTable={id:'eat-at-table',target:'dining-table',label:'Eat together',kind:'meal-table',bubble:67,symbol:'heart'};
  const mealDishes={id:'used-dishes',target:'dining-table',label:'Collect used plates',kind:'meal-dishes',bubble:34,symbol:'sponge'};
  const cleanRack={id:'collect-clean-plates',target:'sink',label:'Collect clean plates',kind:'clean-rack',bubble:49,symbol:'sponge'};
  const plateCupboard={id:'plate-cupboard',target:'sink',label:'Open plate cupboard',kind:'plate-cupboard',bubble:27,symbol:'chest'};
  const pantryFetch={id:'cook-cupboard',target:'house-storage'};
  const fridge={id:'food-fridge',target:'pantry',label:'Open refrigerator',kind:'fridge',bubble:85,symbol:'chest'};
  const wardrobe={id:'store-clothes',target:'wardrobe',label:'Put dry clothes away',kind:'wardrobe',bubble:76,symbol:'chest'};
  const starts=[{x:6.04,y:8.91,facing:'se'},{x:8.14,y:4.88,facing:'sw'}];
  const houseObjects=[...Housekeeping.work,...House.rests,nightBed,wardrobe,fridge,mealTable,mealDishes,cleanRack,plateCupboard,Housekeeping.bin,pickup,chest,...WorldScenes.portals.house];
  const map=(person=active)=>maps[person.zone];
  const baseObjects=()=>active.zone==='garden'?[...map().objects,luckyTarget,landlordTarget]:map().objects??houseObjects;
  const sceneObjects=()=>[...baseObjects(),...floorTargets.values()];
  const direction = {
    KeyW: [0,-1], ArrowUp: [0,-1], KeyA: [-1,0], ArrowLeft: [-1,0],
    KeyS: [0,1], ArrowDown: [0,1], KeyD: [1,0], ArrowRight: [1,0],
  };
  const backdropScale=2;
  const touchLayout=matchMedia('(any-pointer: coarse), (max-width: 1050px) and (max-height: 520px) and (orientation: landscape), (max-width: 1050px) and (orientation: portrait)');
  const viewport=GameViewport.attach(stage,canvas,dom('markers'),House.view,touchLayout);
  let people, active, done, carriedItems, effects, now, marker, currentNearby, currentRoom, currentHint;
  let economy, slotRevision, lucky, luckyNavigation, luckySceneShown, merchantWaveUntil, chapterProgress, landlordPresent;
  let toolSet, farm, outdoors, housekeeping, fishing, light, ambientTime, seed, plates, timeState, routine, clothing, kitchen, tutorial, story, washOwner, pause, openPlot, savedAt, showClockAt;
  let hoverPlot=null,markerLayoutKey='';
  const selectedTool=()=>toolSet[active.id][active.zone];
  const motion=matchMedia('(prefers-reduced-motion: reduce)');
  const settings=GameOptions.read();
  const reduced=()=>settings.reduced||motion.matches;
  const audio=HomeAudio.create(settings);
  const front=HomeEntry.create({backdrops,settings,motion:reduced,onStart:index=>enter(index,null),
    onLoad:loadSlot,onSettings:()=>{audio.unlock();applySettings();}});
  const chime=audio.chime, soundCue=audio.cue;
  let activeSlot=null, completingDay=false, tutorialTarget, tutorialDisplayed, saveNoticeUntil=0;
  const fade=dom('scene-fade');
  const worldLight=dom('world-light');
  let fadeAnimation;
  const taskList=DailyTasks.build({icon,onSelect:(zone,task)=>{
    canvas.focus({preventScroll:true});
    selectDaily(zone,task);
  }});
  let previous = performance.now();

  for(const [zone,backdrop] of Object.entries(backdrops)) {
    const {width,height}=maps[zone].view;
    backdrop.width=Math.round(width*backdropScale);
    backdrop.height=Math.round(height*backdropScale);
    const ctx=backdrop.getContext('2d');
    if(zone==='house') HouseArt.makeBase(ctx,backdropScale);
    else HouseArt.makeOutdoorBase(ctx,backdropScale,zone);
  }
  document.querySelector('.sun-mark').innerHTML=icon('sun');
  for(const name of ['pointerdown','click','keydown']) window.addEventListener(name,audio.unlock);
  motion.addEventListener?.('change',applySettings);
  dom('coin-mark').innerHTML=icon('coin');
  dom('energy-mark').innerHTML=icon('heart');
  dom('tasks-mark').innerHTML=icon('tasks');
  dom('drop-symbol').innerHTML=icon('drop');
  dom('drop-item').title='Set down an item (G)';
  dom('inventory-button').innerHTML=`${icon('basket')}<span>Basket</span>`;
  dom('inventory-button').title='Basket (I)';
  const toolsToggle=dom('tools-toggle');
  const toolsTray=dom('tools-tray');
  toolsToggle.innerHTML=`${icon('toolkit')}<span>Tools</span>`;
  toolsToggle.title='Manual tools (T)';
  toolsToggle.addEventListener('click',()=>toggleTools());
  dom('pause-button').innerHTML=icon('pause');
  dom('pause-button').title='Pause (Esc)';

  const dishScene=DishScene.build({
    changed:()=>save(),chime,soundCue,
    canWash:()=>washOwner&&CharacterEnergy.canSpend(washOwner,CharacterEnergy.costs.house.dishes),
    charge:()=>spendEnergy(washOwner,CharacterEnergy.costs.house.dishes),
    setPause:value=>{pause=value;},
    racked:lastAtSink=>{refresh();save(lastAtSink);},
    close:()=>{washOwner=null;save();},
  });
  panels.dialog.addEventListener('close',()=>{
    if(panels.dialog.open||dishDialog.open||front.screen()!=='game') return;
    pause=false;
    openPlot=null;
  });
  dom('inventory-button').addEventListener('click', inventory);
  dom('pause-button').addEventListener('click', showPause);
  dom('tasks-button').addEventListener('click',openTasks);
  dom('routine-button').addEventListener('click',showRoutine);
  dom('finance-button').addEventListener('click',showFinances);
  dom('chapter-button').addEventListener('click',showChapterJournal);
  const characterHUD=CharacterHUD.build();
  const portraits=Object.fromEntries(PeopleArt.profiles.map(person=>[person.id,dom(`play-${person.id}`)]));
  for(const [id,button] of Object.entries(portraits)) {
    button.addEventListener('click',event=>{
      switchTo(id);
      if(event.detail>0) canvas.focus({preventScroll:true});
    });
  }
  dom('drop-item').addEventListener('click',dropShortcut);
  const pondHUD=PondHUD.build({icon,onChoice:choosePondAction,onDismiss:()=>closePond(true),onReel:()=>reelFish(active)});
  const houseGuide=dom('house-guide');
  const guideSummary=houseGuide.querySelector('summary');
  const roomButtons=new Map();
  for(const room of [{id:'',name:'Whole house'},...House.rooms]) {
    const button=document.createElement('button');
    button.type='button';
    button.className='header-button';
    button.textContent=room.name;
    button.addEventListener('click',()=>{
      if(room.id) {
        setRoomView(room.id);
        viewport.frameRoom(House.roomFrame(room));
      } else resetCamera();
      closeHouseGuide(true);
    });
    dom('house-room-buttons').append(button);
    roomButtons.set(room.id,button);
  }
  for(const [category,symbol,name,action] of [
    ['activity','broom','Cleaning','Select the action icon to use the right tool'],
    ['water','sponge','Washing','Wash plates or laundry'],
    ['storage','chest','Storage','Open a chest, cupboard or fridge'],
    ['trash','bin','Trash','Pick up or empty rubbish'],
    ['rest','sit','Rest','Sit, nap or sleep'],
    ['together','heart','Together','Share a meal at the table'],
  ]) {
    const row=document.createElement('li');
    row.innerHTML=`<span class="legend-icon" data-marker-category="${category}">${icon(symbol)}</span><span><strong>${name}</strong><small>${action}</small></span>`;
    dom('house-icon-legend').append(row);
  }

  function closeHouseGuide(restoreFocus=false) {
    if(!houseGuide.open) return;
    houseGuide.open=false;
    if(restoreFocus) guideSummary.focus({preventScroll:true});
  }

  function setRoomView(id='') {
    stage.dataset.focusRoom=id;
    markerLayoutKey='';
    for(const [roomId,button] of roomButtons) button.setAttribute('aria-pressed',String(roomId===id));
  }

  function resetCamera() {
    setRoomView();
    viewport.reset();
  }

  const touchCamera=dom('touch-camera');
  const worldActions=dom('world-actions');
  const actionButtons=dom('world-action-buttons');
  dom('close-world-actions').addEventListener('click',()=>closeWorldActions(true));
  for(const [id,symbol,action] of [
    ['zoom-in','plus',()=>viewport.zoomBy(1.25,map().project(active.x,active.y))],
    ['zoom-out','minus',()=>viewport.zoomBy(.8,map().project(active.x,active.y))],
    ['zoom-reset','overview',resetCamera],
  ]) {
    const button=dom(id);
    button.innerHTML=icon(symbol);
    button.addEventListener('click',action);
  }

  function updateTouchLayout() {
    touchCamera.hidden=!touchLayout.matches;
    stage.dataset.touch=String(touchLayout.matches);
    currentHint=null;
  }
  updateTouchLayout();
  touchLayout.addEventListener?.('change',updateTouchLayout);

  const saveNotice=dom('save-notice');
  const marketNotice=dom('market-notice');
  let marketNoticeUntil=0;
  const tutorialCard=dom('onboarding');
  const tutorialConfirmation=dom('confirm-tutorial');
  dom('skip-tutorial').addEventListener('click',()=>{
    tutorial.skipped=true;
    renderTutorial(true);
    save();
  });
  tutorialConfirmation.addEventListener('click',()=>{
    const step=Onboarding.current(tutorial);
    if(step?.button) noteTutorial(step.id);
  });
  dom('wake-character').addEventListener('click',()=>wake(active));

  function save(notify=false,changes={},charge=null,fresh=false) {
    if(activeSlot===null||!people||completingDay) return false;
    savedAt=now;
    const revision=LocalGame.commit(activeSlot,{chapter:1,done:[...done],farm,outdoors,housekeeping,fishing,plates,economy,
      lucky,chapterProgress,merchant:MerchantNPC.visit(routine.day,timeState.minutes),
      time:{...timeState,period:GameTime.lightAt(timeState.minutes).id,speed:settings.speed},routine,laundryState:clothing,kitchen,tutorial,story,seed,toolSet,carriedItems,active:active.id,
      people:Object.fromEntries(people.map(({id,x,y,facing,zone,energy,action,rest,sleeping})=>[id,{x,y,facing,zone,
        energy:charge?.person.id===id?CharacterEnergy.clamp(energy-charge.cost):energy,sleeping,
        action:zone==='house'&&action?.item?{id:action.item.id,remaining:Math.max(0,action.end-now)}:undefined,
        rest:rest?{id:rest.item.id,remaining:rest.remaining}:undefined}])),...changes},slotRevision,{fresh});
    const ok=revision!==null;
    if(ok) slotRevision=revision;
    if(notify) {
      saveNotice.textContent=ok?'Game saved':'Save unavailable in this browser';
      saveNotice.hidden=false;
      saveNoticeUntil=now+2200;
    }
    return ok;
  }

  function loadSlot(index) {
    const stored=LocalGame.read(index);
    if(stored) enter(index,stored);
  }

  function enter(index,stored) {
    activeSlot=index;
    slotRevision=stored?stored.slotRevision:LocalGame.revision(index);
    if(panels.dialog.open) panels.close();
    stage.hidden=false;
    front.game();
    reset(stored);
    if(GameTime.atMidnight(timeState)) {
      startOvernight(routine.day);
      return;
    }
    remindRent();
    save(!stored||stored.version<LocalGame.version,{},null,!stored);
    canvas.focus({preventScroll:true});
  }

  function returnHome() {
    activeSlot=null;
    panels.close();
    stage.hidden=true;
    front.home();
    previous=performance.now();
  }

  function renderTutorial(force=false) {
    const step=settings.hints&&tutorial?Onboarding.current(tutorial):null;
    if(!force&&step===tutorialDisplayed) return;
    tutorialDisplayed=step;
    tutorialTarget?.removeAttribute('data-guidance');
    tutorialTarget=null;
    tutorialCard.hidden=!step;
    if(!step) return;
    dom('tutorial-heading').textContent=step.title;
    dom('tutorial-text').textContent=step.text;
    tutorialConfirmation.hidden=!step.button;
    tutorialConfirmation.textContent=step.button??'';
    tutorialTarget=step.marker?markers.get(step.marker):step.target?document.querySelector(step.target):null;
    tutorialTarget?.setAttribute('data-guidance','true');
  }

  function noteTutorial(id,checkpoint=true) {
    if(Onboarding.record(tutorial,id)) {
      renderTutorial();
      if(checkpoint) save();
    }
  }

  function reset(stored=null) {
    now=performance.now();
    previous=now;
    const occupied=new Set();
    done=new Set(stored?.done);
    housekeeping=Housekeeping.restore(stored?.housekeeping,done);
    carriedItems=CarryItems.restore(stored,done);
    people=PeopleArt.profiles.map((profile,index)=>{
      const record=stored?.people?.[profile.id];
      const zone=Object.hasOwn(maps,record?.zone)?record.zone:'house';
      let position=WorldScenes.restorePoint(zone,record,stored?.legacyGarden)??starts[index];
      const energy=CharacterEnergy.clamp(record?.energy);
      const facing=['sw','se','nw','ne'].includes(record?.facing)?record.facing:starts[index].facing;
      const legacy=stored?.version<3 && !record?.rest;
      const stationId=legacy?record?.action?.id:record?.rest?.id;
      const station=zone==='house'&&Object.hasOwn(restById,stationId)?restById[stationId]:null;
      const sleeping=record?.sleeping===true&&zone==='house'&&House.canInteract(position,nightBed);
      let rest=null;
      if(!sleeping&&station&&!occupied.has(station.id)) {
        const route=House.canInteract(position,station)?[]:House.findPath(position,House.center(station),null,station);
        if(route) {
          rest=legacy?CharacterEnergy.startRest(station,energy):CharacterEnergy.restoreRest(station,energy,record.rest);
          if(rest) {
            position=route.at(-1)??position;
            occupied.add(station.id);
          }
        }
      }
      const item=zone==='house'&&Object.hasOwn(choreById,record?.action?.id)?choreById[record.action.id]:null;
      const remaining=record?.action?.remaining;
      const resume=!sleeping&&!rest&&item&&!['dishes','laundry','cook'].includes(item.id)&&!done.has(item.id)&&energy>=item.energy&&
        Number.isFinite(remaining)&&remaining>=0&&
        (item.id!=='fold'||CarryItems.held(carriedItems,profile.id).some(entry=>entry.kind==='laundry'));
      const timeLeft=resume?Math.min(item.ms,remaining):0;
      const action=resume?{item,pose:item.pose,start:now+timeLeft-item.ms,end:now+timeLeft}:null;
      return {...profile,...position,zone,facing,energy,stride:0,moving:false,carried:[],action,rest,sleeping,route:[],intent:null,queued:null,followTask:null,
        notice:null,energyNotice:null,switchAt:-Infinity,replanned:false};
    });
    const [first,second]=people;
    if(first.zone===second.zone && !first.rest && !second.rest && !first.sleeping && !second.sleeping && !map(second).canStand(second.x,second.y,first)) {
      const nearby=WorldScenes.restorePoint(second.zone,second,false,first);
      if(nearby) Object.assign(second,nearby);
      else Object.assign(second,starts.find(point=>map(second).canStand(point.x,point.y,first)));
    }
    active=people.find(person=>person.id===stored?.active)??people[0];
    farm=stored?.farm??Farm.initial();
    if(!stored) farm.money=Economy.config.startingMoney;
    outdoors=stored?.outdoors??OutdoorProgress.initial();
    for(const person of people) {
      const repair=Repair.jobFor(outdoors,person.id);
      if(repair&&person.zone==='garden') setRepairPose(person,...repair);
    }
    fishing=stored?.fishing??Fishing.initial();
    if(fishing.attempt&&!fishing.attempt.suspended&&!people.some(person=>person.id===fishing.attempt.owner&&person.zone==='garden'&&
      maps.garden.canInteract(person,pondInteraction))) fishing.attempt=null;
    plates=stored?.plates??Plates.initial();
    seed=Object.hasOwn(Farm.catalog,stored?.seed)?stored.seed:'chili';
    toolSet=Object.fromEntries(people.map(person=>[person.id,Object.fromEntries(
      Object.entries(maps).map(([zone,{tools}])=>{
        const previous=stored?.toolSet?.[person.id]?.[zone]??stored?.toolSet?.[zone];
        return [zone,tools.some(entry=>entry.id===previous&&(entry.id!=='rod'||fishing.rod))?previous:'hands'];
      })
    )]));
    timeState=stored?.time??GameTime.initial();
    routine=stored?.routine??DailyRoutine.initial(timeState.lastOvernight,timeState.minutes%1440);
    economy=stored?.economy??Economy.initial(routine.day);
    clothing=stored?.laundryState??Laundry.restore(null,routine.day);
    kitchen=stored?.kitchen??Kitchen.initial();
    refreshOutfits();
    tutorial=stored?.tutorial??Onboarding.initial();
    story=stored?.story??{introSeen:true,rentPaid:false,luckyAdopted:false,morning:1};
    chapterProgress=stored?.chapterProgress??ChapterStory.initial();
    landlordPresent=landlordHere();
    chapterSeen.clear();
    lucky=stored?.lucky??Lucky.initial();
    ChapterStory.cross(chapterProgress,routine.day,timeState.minutes,chapterFacts());
    luckyNavigation=Lucky.navigation();
    luckySceneShown=null;
    merchantWaveUntil=0;
    Object.assign(luckyTarget,{x:lucky.x,y:lucky.y});
    completingDay=false;
    saveNotice.hidden=true;
    marketNotice.hidden=true;
    marketNoticeUntil=0;
    pause=false;
    openPlot=null;
    washOwner=null;
    effects=[];
    keys.clear();
    heldOnHandoff.clear();
    directionTaps.clear();
    marker=null;
    closeWorldActions();
    savedAt=now;
    showClockAt=now;
    ambientTime=0;
    updateClock();
    Feelings.clear();
    hoverPlot=null;
    active.notice={text:lucky.stage==='care'?'The little terrier is waiting just inside the farmyard gate.':
      stored?'Ready to pick up where we left off.':'Choose a task or start with the dust in the living room.',until:now+8500};
    setupWorld();
    refresh();
    renderTutorial(true);
  }

  function refreshOutfits() {
    for(const person of people) {
      const {name,...fabric}=Laundry.palette(person.id,clothing.outfits[person.id]);
      Object.assign(person,fabric,{outfitId:clothing.outfits[person.id]});
    }
  }

  function showRoutine() {
    closeWorldActions();
    stopWalk();
    const dishes=dishBacklog();
    const other=pickOther();
    const route=(task,owner=active)=>()=>{
      household.close();
      if(owner!==active) switchTo(owner.id);
      selectDaily('house',task);
    };
    const plateActions=[];
    if(dishes.table) plateActions.push(['Collect table plates',route(mealDishes)]);
    if(dishes[other.id]) plateActions.push([`Bring ${other.name}’s dirty plates to the sink`,route(choreById.dishes,other)]);
    if(dishes.rack) plateActions.push(['Collect clean plates from the rack',route(cleanRack)]);
    if(Plates.cleanHeld(plates,active.id).length) plateActions.push(['Put clean plates away',route(plateCupboard)]);
    if(Plates.cleanHeld(plates,other.id).length) plateActions.push([`Put ${other.name}’s clean plates away`,route(plateCupboard,other)]);
    household.schedule({state:routine,bedtime:bedtimeStatus(dishes),dishes,minutes:timeState.minutes,
      cupboard:Plates.at(plates,'cupboard').length,owned:plates.items.length,plateActions,canWash:canWashDishes(active),
      sleep:()=>{household.close();selectDaily('house',nightBed);},
      breakfast:routine.meals.breakfast.status==='available'?()=>{household.close();queueBreakfast();}:null,
      mealStatus:id=>id==='prepLunch'||id==='prepDinner'?planStatus(id==='prepLunch'?'lunch':'dinner'):null,
      skip:kind=>{
        if(!routine.postponed.includes(kind)) routine.postponed.push(kind);
        save(true);
        showRoutine();
      },
      wash:()=>{household.close();selectDaily('house',choreById.laundry);},
      washDishes:()=>{household.close();selectDaily('house',choreById.dishes);},
    });
  }

  function openTasks() {
    closeWorldActions();
    stopWalk();
    taskList.open(active.zone);
  }

  function laundryLocation(item=CarryItems.laundry(carriedItems)) {
    if(!item) return '';
    const place={
      tub:'by the wash tub',
      chest:'in the house storage chest',
      'garden-cache':'in the garden basket',
      floor:`on the ground in the ${names[item.zone].toLowerCase()}`,
      hand:`with ${people.find(person=>person.id===item.owner)?.name}`,
    }[item.place];
    return `The clean laundry is ${place}.`;
  }

  function inventory() {
    closeWorldActions();
    stopWalk();
    const laundry=CarryItems.laundry(carriedItems);
    panels.inventory(farm,OutdoorProgress.materials(outdoors),active.carried,laundry?.owner===active.id?'':laundryLocation(laundry),item=>{
      if(dropItem(item)) inventory();
    },fishing,Housekeeping.held(housekeeping,active.id).length,kitchen.stock.basket,outdoors.hammer);
  }

  function dropShortcut() {
    if(!active.carried.length) return;
    if(active.carried.length>1) inventory();
    else if(dropItem(active.carried[0])) canvas.focus({preventScroll:true});
  }

  function dropItem(item) {
    if(!active.carried.includes(item)) return false;
    if(active.action&&active.action.pose!=='celebrate') {
      speak(active,'Let me finish this first.');
      return false;
    }
    const from=standingPoint(active);
    if(!from) {
      speak(active,'I need a little room to stand up.');
      return false;
    }
    const heading={ne:[0,-1],se:[1,0],sw:[0,1],nw:[-1,0]}[active.facing];
    const angle=Math.atan2(heading[1],heading[0]);
    const existing=CarryItems.onFloor(carriedItems,active.zone);
    for(const turn of [0,1,-1,2,-2,3,-3,4]) {
      const towards=angle+turn*Math.PI/4;
      const x=from.x+Math.cos(towards)*.71;
      const y=from.y+Math.sin(towards)*.71;
      if(!map().clearSegment(from,{x,y},collisionPeer(active))) continue;
      if(existing.some(entry=>Math.hypot(entry.x-x,entry.y-y)<.55)) continue;
      leaveRest(active,from);
      stopWalk();
      CarryItems.move(carriedItems,item,{place:'floor',zone:active.zone,x,y});
      speak(active,`${CarryItems.label(item)} is on the ground.`,null,2500);
      refresh();
      save();
      return true;
    }
    speak(active,'I need a clearer spot to set this down.');
    return false;
  }

  function openStorage(place) {
    stopWalk();
    panels.storage(place,active.carried,CarryItems.at(carriedItems,place),(item,store)=>{
      if(store?item.place!=='hand'||item.owner!==active.id:item.place!==place) return;
      CarryItems.move(carriedItems,item,store?{place}:{place:'hand',owner:active.id});
      speak(active,store?`I put away the ${CarryItems.label(item).toLowerCase()}.`:
        `I picked up the ${CarryItems.label(item).toLowerCase()}.`,null,2300);
      refresh();
      save();
      openStorage(place);
    },place==='chest'?()=>{panels.close();showFoodStorage('pantry',active);}:null);
  }

  function showPause() {
    toggleTools(false);
    closeWorldActions();
    stopWalk();
    pause=true;
    panels.pause({
      touch:touchLayout.matches, save:()=>save(true),
      load:()=>front.slots('load',{fromPause:true,protectedSlot:activeSlot}),
      settings:()=>front.preferences(),
      exit:()=>{
        if(!settings.confirmExit&&save()) returnHome();
        else panels.leave({save:()=>{
          if(!save()) return false;
          returnHome();
          return true;
        },discard:returnHome,back:showPause});
      },
    });
  }
  function stopWalk() {
    closeWorldActions();
    closePond();
    active.route=[];
    active.intent=null;
    active.queued=null;
    active.followTask=null;
    active.moving=false;
    marker=null;
    for(const key of keys) heldOnHandoff.add(key);
    keys.clear();
    directionTaps.clear();
  }

  function applySettings() {
    document.documentElement.dataset.reducedMotion=String(reduced());
    audio.update();
    const button=dom('sound');
    const description=settings.muted?'Enable sound':'Mute sound';
    button.innerHTML=icon(settings.muted?'muted':'volume');
    button.setAttribute('aria-label',description);
    button.setAttribute('aria-pressed',String(!settings.muted));
    button.title=description;
    if(people) renderTutorial(true);
  }
  dom('sound').addEventListener('click',event=>{
    settings.muted=!settings.muted;
    GameOptions.write(settings);
    audio.unlock();
    applySettings();
    if(event.detail>0) canvas.focus({preventScroll:true});
  });
  applySettings();

  function toggleTools(open=toolsTray.hidden,focus=false) {
    if(open&&(overlayOpen()||routine.dining)) return;
    if(open) stopWalk();
    toolsTray.hidden=!open;
    toolsToggle.setAttribute('aria-expanded',String(open));
    if(focus) (open?toolButtons.get(selectedTool())??toolsToggle:toolsToggle).focus({preventScroll:true});
  }

  function markerPoint(item) {
    const center=map().center(item);
    if(item.kind==='rest'||item.kind==='night') {
      const [dx,dy,height]=item.marker;
      return House.project(center.x+dx,center.y+dy,height);
    }
    if(item.id==='bedmake') return House.project(center.x+.29,center.y-.34,51);
    if(item.id==='wipe') return House.project(center.x+.16,center.y-.42,34);
    if(item.id==='basket') return House.project(center.x+.55,center.y+.76,item.bubble);
    if(item===mealDishes) return House.project(center.x+.60,center.y+.38,item.bubble);
    if(item===cleanRack) return House.project(center.x+.95,center.y-.14,item.bubble);
    if(item===plateCupboard) return House.project(center.x+.59,center.y+.53,item.bubble);
    if(item.repair==='shed') return map().project(center.x+.79,center.y-.23,item.bubble);
    return map().project(center.x,center.y,item.bubble);
  }
  function setupWorld() {
    viewport.setView(map().view);
    setRoomView();
    closeHouseGuide();
    toggleTools(false);
    houseGuide.hidden=active.zone!=='house';
    const focused=document.activeElement;
    const focusWorld=dom('tools').contains(focused)||dom('markers').contains(focused);
    stage.dataset.zone=active.zone;
    dom('tools').replaceChildren();
    dom('markers').replaceChildren();
    toolButtons.clear();
    markers.clear();
    floorTargets.clear();
    if(active.zone==='garden') Object.assign(luckyTarget,{x:lucky.x,y:lucky.y});
    currentNearby=null;
    currentRoom=null;
    currentHint=null;
    hoverPlot=null;
    stageHint.innerHTML=`${icon('pointer')}${touchLayout.matches?'Tap the ground to walk':'Click the ground to walk'}`;
    const descriptions={
      house:'Isometric house with a bedroom, living room, kitchen and laundry area',
      garden:'Cottage and farmyard with eight crop beds, a pond and a seed shed',
      road:'Countryside road with a merchant cart bay and the road to town',
    };
    canvas.setAttribute('aria-label',descriptions[active.zone]);
    dom('markers').setAttribute('aria-label',`${names[active.zone]} interactions`);
    for (const entry of map().tools) {
      const button=document.createElement('button');
      button.className='tool';
      button.dataset.tool=entry.id;
      button.type='button';
      button.innerHTML=`${icon(entry.id)}<span>${entry.label}</span><kbd aria-hidden="true">${entry.key}</kbd>`;
      button.title=`${entry.label} (${entry.key})`;
      button.setAttribute('aria-label',entry.label);
      button.addEventListener('click',()=>{
        chooseTool(entry.id);
        toggleTools(false);
        canvas.focus({preventScroll:true});
      });
      dom('tools').append(button);
      toolButtons.set(entry.id,button);
    }
    for(const item of baseObjects()) addMarker(item);
    if(focusWorld) canvas.focus({preventScroll:true});
  }

  function addMarker(item) {
    const point=markerPoint(item);
    const button=document.createElement('button');
    button.className='marker';
    button.dataset.target=item.id;
    button.type='button';
    const {width,height}=map().view;
    button.style.left=`${point.x/width*100}%`;
    button.style.top=`${point.y/height*100}%`;
    button.setAttribute('aria-label',item.label);
    if(active.zone==='house') {
      const room=House.roomAt(House.center(item));
      if(room) button.dataset.room=room.id;

    }
    if(item.kind==='plot') {
      const index=Farm.indexOf(item.id);
      button.classList.add('is-plot');
      button.dataset.plot=String(index+1);
      const highlight=()=>{hoverPlot=index;updateGardenReadout();};
      const clear=()=>{if(hoverPlot===index){hoverPlot=null;updateGardenReadout();}};
      button.addEventListener('pointerenter',highlight);
      button.addEventListener('pointerleave',clear);
      button.addEventListener('focus',highlight);
      button.addEventListener('blur',clear);
    }
    if(item===pondInteraction) {
      button.setAttribute('aria-controls','pond-actions');
      button.setAttribute('aria-expanded','false');
    }
    button.addEventListener('click',event=>{
      if(event.detail>1) return;
      requestInteraction(item);
      if(event.detail>0&&!overlayOpen()&&!pondHUD.isOpen()&&worldActions.hidden) canvas.focus({preventScroll:true});
    });
    dom('markers').append(button);
    markers.set(item.id,button);
  }

  function updateFloorMarkers() {
    const floor=CarryItems.onFloor(carriedItems,active.zone);
    for(const [id] of floorTargets) {
      if(floor.some(item=>item.id===id)) continue;
      markers.get(id).remove();
      markers.delete(id);
      floorTargets.delete(id);
    }
    for(const item of floor) {
      if(floorTargets.has(item.id)) continue;
      const target={id:item.id,kind:'pickup',x:item.x,y:item.y,bubble:29,label:`Pick up ${CarryItems.label(item).toLowerCase()}`};
      addMarker(target);
      floorTargets.set(item.id,target);
    }
  }

  function setImage(img, src) {
    if (img.getAttribute('src')!==src) img.setAttribute('src',src);
  }
  function pickOther(person = active) { return people.find(other => other!==person); }
  function drawDialogue() {
    const text=active.notice?.until>now ? active.notice.text :
      !currentNearby && !active.rest && CharacterEnergy.low(active.energy) ? 'I could use a seat or a nap.' : '';
    const speech=dom('speech');
    if(speech.textContent!==text) speech.textContent=text;
    dom('speech-row').hidden=!text;
    if(text) {
      const expression=active.notice?.until>now&&active.notice.mood?active.notice.mood:Feelings.get(active,now);
      setImage(dom('speech-portrait'),Feelings.portrait(active.id,expression));
      dom('speech-portrait').dataset.emotion=expression;
    }
    stageHint.hidden=!!text&&!(touchLayout.matches&&active.intent);
    for(const person of people) setImage(portraits[person.id].querySelector('img'),Feelings.portrait(person.id,Feelings.get(person,now)));
  }

  function drawPortrait() {
    stage.dataset.active=active.id;
    if(dom('speaker').textContent!==active.name) dom('speaker').textContent=active.name;
    for(const person of people) {
      const button=portraits[person.id];
      const selected=person===active;
      button.setAttribute('aria-pressed',String(selected));
      const location=names[person.zone];
      button.title=selected?`${person.name} · Playing · ${location}`:`Play as ${person.name} · ${location} (Q)`;
    }
  }

  function overlayOpen() {
    return dishDialog.open||panels.dialog.open||taskList.dialog.open||front.dialog.open||household.dialog.open;
  }

  const contextAction=item=>ContextActions.resolve(item,farm);
  const contextProblem=(person,action)=>ContextActions.blocked(action,
    {person,tools:map(person).tools,rod:fishing.rod,farm});

  function isAvailable(item,person=active,action=contextAction(item)) {
    if(item.kind==='plot') return !!action;
    if(item===luckyTarget) return Lucky.visible(lucky);
    if(item===landlordTarget) return landlordHere();
    if(item.kind==='seed-discovery') return !farm.discovered&&WorldScenes.debris.some(entry=>entry.type==='weeds'&&outdoors.cleared.includes(entry.id));
    if(item.kind==='debris') return !outdoors.cleared.includes(item.id);
    if(item.kind==='repair') return item.repair==='doghouse'||!outdoors.repaired[item.repair];
    if(item.id==='dishes') return canWashDishes(person);
    if(item.id==='cook') return true;
    if(item.id==='laundry') return Laundry.available(clothing).length>0||clothing.items.some(entry=>entry.location==='washed-basket');
    if(item===wardrobe) return Laundry.held(clothing,person.id).some(entry=>entry.phase==='dry');
    if(item===Housekeeping.bin) return Housekeeping.held(housekeeping,person.id).length>0;
    if(item===mealDishes) return Plates.dirtyAt(plates,'table').length>0;
    if(item===cleanRack) return Plates.at(plates,'rack').length>0;
    if(item===pickup) return CarryItems.laundry(carriedItems)?.place==='tub';
    if(item.kind==='pickup') {
      const carried=CarryItems.get(carriedItems,item.id);
      return carried?.place==='floor'&&carried.zone===person.zone;
    }
    if(item.category==='trash') return !housekeeping.trash[item.id];
    return !done.has(item.id);
  }
  function isLocked(item) { return item.id==='fold' && !done.has('laundry'); }
  function restBlocker(item,person) {
    if(!item.target||item===nightBed) return null;
    const other=pickOther(person);
    if(other.zone!==person.zone) return null;
    if(other.sleeping&&item.target==='bed'&&item.kind!=='night') return other;
    const resting=item.kind==='rest'||item.kind==='night';
    if(other.rest?.item.target===item.target || (resting&&other.action?.item?.target===item.target)) return other;
    return null;
  }
  function updateMarkers() {
    updateFloorMarkers();
    for(const item of sceneObjects()) {
      const button=markers.get(item.id);
      const action=contextAction(item);
      const inUse=pickOther().action?.item?.id===item.id||active.action?.item?.id===item.id;
      const visible=isAvailable(item,active,action)&&!isLocked(item)&&!inUse;
      button.classList.toggle('is-done',!visible);
      if(!visible) continue;
      const occupant=restBlocker(item,active);
      const repairReason=item.kind==='repair'&&!outdoors.repaired[item.repair]?Repair.gate(outdoors,item.repair,routine.day):'';
      const blocked=occupant?`In use by ${occupant.name}`:contextProblem(active,action)||repairReason||
        (item.id==='town-entrance'?'Opens in Chapter 2':'');
      const isPond=item===pondInteraction;
      const markerCaption=item.kind==='portal'?names[item.to]:isPond?item.label:item.kind==='supplies'?'Storage shed':
        item===merchantTarget?(routine.merchant?MerchantNPC.name:'Merchant cart'):
        item===luckyTarget&&lucky.stage==='adopted'?'Lucky':item===landlordTarget?'Mr. Oliver':'';
      const biting=isPond&&liveCast(active)&&fishing.attempt.phase==='bite';
      const label=biting?'Reel in at the pond':
        item===merchantTarget?(routine.merchant?'Talk to Uncle Ben':'Check cart hours'):
        item===luckyTarget&&lucky.stage==='adopted'?'Visit Lucky':
        item===plateCupboard&&Plates.cleanHeld(plates,active.id).length?'Put clean plates away':
        item.repair==='doghouse'&&outdoors.repaired.doghouse?'Visit the doghouse':action.label;
      const key=item.repair==='doghouse'&&outdoors.repaired.doghouse?'house':action.icon;
      if(button.dataset.symbol!==key||button.dataset.caption!==markerCaption) {
        button.dataset.symbol=key;
        button.dataset.caption=markerCaption;
        button.innerHTML=icon(key)+(item.kind==='plot'?'<span class="plot-number" aria-hidden="true"></span>':'')+
          (markerCaption?'<span class="marker-caption" aria-hidden="true"></span>':'')+'<span class="marker-tooltip" aria-hidden="true"></span>';
        if(item.kind==='plot') button.querySelector('.plot-number').textContent=button.dataset.plot;
        if(markerCaption) button.querySelector('.marker-caption').textContent=markerCaption;
      }
      button.dataset.markerCategory=action.category;
      button.dataset.action=action.id;
      button.querySelector('.marker-tooltip').textContent=blocked||label;
      const plotLabel=item.kind==='plot'?` · Plot ${button.dataset.plot}`:'';
      button.setAttribute('aria-label',label+plotLabel+(blocked?` · ${blocked}`:''));
      button.classList.toggle('is-portal',item.kind==='portal');
      button.classList.toggle('is-rest',item.kind==='rest'||item.kind==='night');
      button.classList.toggle('is-locked',!!blocked);
      button.classList.toggle('fish-bite',biting);
    }
    markerLayoutKey='';
    layoutMarkers();
  }
  function layoutMarkers() {
    const scale=viewport.scale();
    const room=stage.dataset.focusRoom;
    const key=`${active.zone}:${room}:${scale}:${touchLayout.matches}`;
    if(key===markerLayoutKey) return;
    markerLayoutKey=key;
    const buttons=[...markers.values()].filter(button=>!button.classList.contains('is-done')&&
      (!room||!button.dataset.room||button.dataset.room===room));
    const {width,height}=map().view;
    const points=buttons.map(button=>({
      x:parseFloat(button.style.left)*width*scale/100,
      y:parseFloat(button.style.top)*height*scale/100,
    }));
    const offsets=WorldTargets.spaceMarkers(points,touchLayout.matches?27:33);
    for(const [i,button] of buttons.entries()) {
      button.style.setProperty('--marker-x',`${offsets[i].x}px`);
      button.style.setProperty('--marker-y',`${offsets[i].y}px`);
    }
  }

  function refresh() {
    observeChapter();
    for(const person of people) person.carried=CarryItems.held(carriedItems,person.id);
    drawPortrait();
    dom('wake-character').hidden=!active.sleeping;
    dom('drop-item').hidden=!active.carried.length;
    dom('drop-label').textContent=active.carried.length===1?`Set down ${CarryItems.label(active.carried[0]).toLowerCase()}`:'Set down an item';
    characterHUD.update(people,active,washOwner,now,fishing.attempt);
    const today=Housekeeping.completed(done,housekeeping);
    if(Laundry.dirty(clothing).length) today.delete('laundry');
    if(dishBacklog().total) today.delete('dishes');
    else today.add('dishes');
    taskList.update(active.zone,today,farm.milestones,outdoors,routine.day);
    dom('rent-objective').textContent=story.rentPaid?'Rent paid':
      `Rent · ${Economy.config.rent} kyat · Day ${Economy.config.rentDay} · ${farm.money} kyat saved`;
    const trash=Housekeeping.held(housekeeping,active.id).length;
    dom('trash-readout').hidden=!trash;
    dom('trash-readout').textContent=`Rubbish ${trash} / ${Housekeeping.capacity}`;
    const plots=farm.plots.filter(plot=>plot.crop).map(Farm.describe);
    const ready=plots.filter(plot=>plot.ready).length;
    const dry=plots.filter(plot=>plot.soil==='dry').length;
    const cleaning=Housekeeping.progress(today,housekeeping);
    dom('cleanliness').textContent=`House ${cleaning.overall}% clean`;
    const counts=cleaning.counts;
    dom('cleaning-breakdown').innerHTML=`<strong>Basic cleaning · ${cleaning.basic}%</strong>
      <span>Rubbish ${cleaning.collected}/${counts.trash[1]} collected · ${counts.trash[0]} disposed</span>
      <span>Dust ${counts.dust.join('/')} · Stains ${counts.stain.join('/')} · Organized ${counts.organize.join('/')} · Furniture ${counts.furniture.join('/')}</span>
      <small>${Object.entries(cleaning.rooms).map(([room,value])=>`${room} ${value}%`).join(' · ')}</small>`;
    const summary=[plots.length-ready-dry>0?`${plots.length-ready-dry} growing`:'',
      dry?`${dry} need water`:'',ready?`${ready} ready`:''].filter(Boolean).join(' · ');
    dom('garden-status').textContent=summary?`Garden · ${summary}`:'Garden · No crops';
    dom('money').textContent=`${farm.money} kyat`;
    updateTools();
    updateMarkers();
    updateGardenReadout();
    drawDialogue();
  }
  function updateTools() {
    const tool=selectedTool();
    for(const [key,button] of toolButtons) {
      button.hidden=!ContextActions.owns(key,{tools:map().tools,rod:fishing.rod});
      button.setAttribute('aria-pressed',String(key===tool));
    }
    if(active.zone==='garden') {
      const can=toolButtons.get('water');
      can.title=`Watering can (4) · ${farm.water} of 6 pours`;
      can.setAttribute('aria-label',`Watering can, ${farm.water} of 6 pours`);
    }
  }
  function updateGardenReadout() {
    const nearby=currentNearby?.kind==='plot'?Farm.indexOf(currentNearby.id):null;
    const index=hoverPlot??nearby;
    dom('garden-readout').hidden=active.zone!=='garden'||index===null;
    if(active.zone!=='garden'||index===null) return;
    const status=Farm.describe(farm.plots[index]);
    dom('garden-readout').dataset.soil=status.soil;
    dom('plot-summary').textContent=`Plot ${index+1} · ${status.title}`;
    dom('plot-advice').textContent=status.advice;
    const symbol=dom('garden-readout').querySelector('.plot-readout-icon');
    if(symbol.dataset.icon!==status.symbol) {
      symbol.dataset.icon=status.symbol;
      symbol.innerHTML=icon(status.symbol);
    }
  }

  function speak(person,text,mood=null,lifetime=4600) {
    if(mood) Feelings.express(person.id,mood,now+Math.min(lifetime,2350));
    person.notice={text,until:now+lifetime,mood:mood?Feelings.normalize(mood):null};
    if(person===active) drawDialogue();
  }

  function animateGesture(person,pose,duration=680) {
    person.gesture={pose,start:now,until:now+duration};
  }

  function energyNotice(person,text,state,lifetime=4700) {
    person.energyNotice={text,state,until:now+lifetime};
  }

  function spendEnergy(person,cost) {
    const state=CharacterEnergy.spend(person,cost);
    if(state==='low') energyNotice(person,`${person.name} is getting tired.`,state);
    if(state==='empty') energyNotice(person,`${person.name} is out of energy. Time for a rest.`,state);
  }

  function tired(person) {
    const text=person.zone==='house'?'Not enough energy. Try the kitchen stool, daybed, or bed.':
      'Not enough energy. Head inside to find somewhere to rest.';
    speak(person,text,'tired');
    return text;
  }

  function fadeWorld() {
    if(reduced()) return;
    fadeAnimation?.cancel();
    if(fade.width!==canvas.width||fade.height!==canvas.height) {
      fade.width=canvas.width;
      fade.height=canvas.height;
    }
    fade.getContext('2d').drawImage(canvas,0,0);
    fadeAnimation=fade.animate([{opacity:1},{opacity:0}],{duration:270,easing:'ease-out'});
  }

  function switchTo(id) {
    const person=people.find(entry=>entry.id===id);
    if(person===active || overlayOpen()) return;
    const changesZone=active.zone!==person.zone;
    if(changesZone) fadeWorld();
    stopWalk();
    if(people.some(entry=>entry.rest?.remaining>0)) noteTutorial('rest-switch',false);
    noteTutorial('switch',false);
    active=person;
    ChapterStory.record(chapterProgress,'switch');
    active.switchAt=now;
    if(changesZone) setupWorld();
    renderTutorial(true);
    if(!active.rest&&!active.sleeping&&active.carried.some(item=>item.kind==='laundry')&&!(active.notice?.until>now)) speak(active,'I have the clean laundry. Let’s fold it.',null,3200);
    refresh();
    save();
  }

  function chooseTool(id,person=active,checkpoint=true) {
    if(!ContextActions.owns(id,{tools:map(person).tools,rod:fishing.rod})) return false;
    toolSet[person.id][person.zone]=id;
    if(id==='broom') noteTutorial('tool',false);
    if(person===active) updateTools();
    if(checkpoint) save();
    return true;
  }
  function selectDaily(zone,task) {
    if(task===choreById.dishes&&!canWashDishes(active)) {
      const remaining=dishBacklog();
      if(remaining.table) task=mealDishes;
      else if(Plates.cleanHeld(plates,active.id).length) task=plateCupboard;
      else if(remaining.rack) task=cleanRack;
      else {showRoutine();return;}
    }
    if(task===landlordTarget) {
      if(active.zone==='garden') approach(task);
      else approach(WorldScenes.nextPortal(active.zone,'garden'),{zone:'garden',task});
      return;
    }
    if(task.kind==='repair') {
      if(active.zone===zone) requestInteraction(task);
      else approach(WorldScenes.nextPortal(active.zone,zone),{zone,task});
      return;
    }
    if(zone==='house'?!['dishes','cook','laundry'].includes(task.id)&&Housekeeping.completed(done,housekeeping).has(task.id):farm.milestones.includes(task.id)) return;
    if(isLocked(task)) {
      speak(active,'First, let’s wash the clothes.','puzzled');
      return;
    }
    const plots=zone==='garden'?eligiblePlots(task):null;
    if(plots&&!plots.length) {
      const text=task.id==='harvest'?'No crops are ready to pick yet.':task.id==='water'?
        farm.plots.some(plot=>plot.crop)?'No planted plots need water right now.':'Plant a seed before watering.':
        task.id==='plant'?'Till an empty plot first.':'All the plots are already tilled.';
      speak(active,text);
      return;
    }
    if(active.zone!==zone) {
      approach(WorldScenes.nextPortal(active.zone,zone),{zone,task});
      return;
    }
    if(task.kind==='rest-task') {
      if(!CharacterEnergy.low(active.energy)) {
        speak(active,'Use a seat or the bed when your energy is low.');
        return;
      }
      const rest=House.rests.filter(item=>!restBlocker(item,active))
        .sort((a,b)=>House.distance(active,a)-House.distance(active,b))[0];
      approach(rest);
      return;
    }
    approach(plots?Farm.plots[plots[0].index]:task);
  }

  function nearestTask(person) {
    let nearest;
    let best=Infinity;
    const resting=CharacterEnergy.low(person.energy);
    for(const item of sceneObjects()) {
      const action=contextAction(item);
      if(!isAvailable(item,person,action)||isLocked(item)||item===person.rest?.item||restBlocker(item,person)) continue;
      const distance=map(person).distance(person,item);
      const rank=distance + (item.kind==='rest'?(resting?-.10:.11):item.kind==='night'?.24:0)+
        (contextProblem(person,action)?1.5:0);
      if(rank < best && map(person).canInteract(person,item)) { nearest=item; best=rank; }
    }
    return nearest;
  }

  function face(person,dx,dy) {
    const facing={x:['nw','se'],y:['ne','sw']};
    if (Math.abs(dx)+Math.abs(dy) < .005) return;
    const useX=Math.abs(dx)>=Math.abs(dy);
    person.facing=facing[useX?'x':'y'][(useX?dx:dy)>0?1:0];
  }

  function goTo(person,destination,item = null,replanned=false) {
    const from=standingPoint(person);
    const path=from?map(person).findPath(from,destination,collisionPeer(person),item):null;
    person.intent=null;
    person.route=[];
    marker=null;
    if(path===null) return false;
    leaveRest(person,from);
    person.route=path;
    person.intent=item;
    person.replanned=replanned;
    if(path.length) marker=path.at(-1);
    return true;
  }

  function gate(person,item,action=contextAction(item)) {
    if(!isAvailable(item,person,action)||routine.dining||item.expectedAction&&item.expectedAction!==action?.id) return false;
    const blocked=contextProblem(person,action);
    if(blocked) {
      speak(person,blocked,'puzzled',5200);
      return false;
    }
    if(person.action) return false;
    if(chapterProgress.together) return false;
    if(person.rest?.item===item) return false;
    const occupant=restBlocker(item,person);
    if(occupant) {
      speak(person,`${occupant.name} is using this spot. Try another.`,null,3300);
      return false;
    }
    if(pickOther(person).action?.item?.id===item.id) {
      speak(person,'We’re already working on that.',null,3300);
      return false;
    }
    if(isLocked(item)) {
      speak(person,'First, let’s wash the clothes.','puzzled');
      return false;
    }
    if(item.id==='fold'&&!person.carried.some(entry=>entry.kind==='laundry')) {
      speak(person,laundryLocation()||'Let’s pick up the clean laundry first.','puzzled');
      return false;
    }
    if(item.category==='trash'&&Housekeeping.held(housekeeping,person.id).length>=Housekeeping.capacity) {
      speak(person,'My rubbish basket is full. Let’s empty it into the kitchen bin.');
      return false;
    }
    if(!['laundry','cook','dishes'].includes(item.id)&&item.energy&&!CharacterEnergy.canSpend(person,item.energy)) {
      tired(person);
      return false;
    }
    return true;
  }

  function begin(person,item) {
    person.intent=null;
    person.route=[];
    person.moving=false;
    marker=null;
    const action=contextAction(item);
    if(!gate(person,item,action)) return;
    if(action.tool&&!chooseTool(action.tool,person,false)) return;
    noteTutorial('interact',false);
    ChapterStory.record(chapterProgress,'interact');
    const at=map(person).center(item);
    face(person,at.x-person.x,at.y-person.y);
    if(item===nightBed) {
      if(bedtimeStatus().requirements.length) {
        showRoutine();
        return;
      }
      person.sleeping=true;
      if(people.every(entry=>entry.sleeping)) startOvernight(routine.day);
      else {
        speak(person,'Goodnight. You can switch characters while I sleep.',null,3400);
        refresh();
        save(true);
      }
      return;
    }
    if(item.kind==='rest') {
      person.rest=CharacterEnergy.startRest(item,person.energy);
      if(CharacterEnergy.low(person.energy)) housekeeping.rested=true;
      if(person.rest.remaining) {
        noteTutorial('rest',false);
        energyNotice(person,item.pose==='sleep'?`${person.name} is taking a nap.`:`${person.name} is resting.`,'rest');
      } else speak(person,'My energy is already full.',null,2500);
      refresh();
      save();
      return;
    }
    if(item.kind==='portal') { travel(person,item); return; }
    if(item===landlordTarget) { showLandlord(person);return; }
    if(item.kind==='couple') { finishCoupleApproach(person,item);return; }
    if(item===luckyTarget) {
      if(lucky.stage==='rescue'||lucky.stage==='welcome') showLuckyStory();
      else if(lucky.stage==='leading') speak(person,'The little terrier is on his way to the resting spot.');
      else showLuckyMenu(person);
      return;
    }
    if(item.kind==='chest') { openStorage('chest'); return; }
    if(item.id==='laundry') { openLaundry(person); return; }
    if(item.id==='cook') { openCooking(person); return; }
    if(item===mealTable) { useDiningTable(person); return; }
    if(item===mealDishes) {
      const count=Plates.collectUsed(plates,person.id);
      speak(person,`I’ll take ${Plates.label(count)} to the sink.`);
      refresh();
      save();
      return;
    }
    if(item===cleanRack) {
      const count=Plates.collectClean(plates,person.id);
      speak(person,`I’m carrying ${Plates.label(count)}. The clean plates go in the cupboard under the sink.`);
      refresh();
      save();
      return;
    }
    if(item===plateCupboard) {
      if(Plates.store(plates,person.id)) {
        if(!dishBacklog().total) {
          routine.dishSkips=0;
          if(!done.has('dishes')) completeHouse(person,choreById.dishes);
        }
        refresh();
        save(true);
      }
      household.plateCupboard(plates);
      return;
    }
    if(item.kind==='wardrobe') { openWardrobe(person); return; }
    if(item.kind==='fridge') { showFoodStorage('fridge',person); return; }
    if(item.kind==='pickup') {
      const carried=item===pickup?CarryItems.laundry(carriedItems):CarryItems.get(carriedItems,item.id);
      CarryItems.move(carriedItems,carried,{place:'hand',owner:person.id});
      speak(person,`I picked up the ${CarryItems.label(carried).toLowerCase()}.`,null,2500);
      refresh();
      save();
      return;
    }
    if(person.zone!=='house') { outdoorInteraction(person,item); return; }
    if(item.kind==='dispose') {
      const count=Housekeeping.dispose(housekeeping,person.id);
      speak(person,count?`I put ${count} rubbish ${count===1?'item':'items'} in the bin.`:'My rubbish basket is empty.',count?'happy':null);
      if(count) {
        effects.push({...at,z:16,start:now,zone:'house'});
        chime();
      }
      refresh();
      save();
      return;
    }
    if(item.id==='dishes') {
      stopWalk();
      if(Plates.unload(plates,person.id)) {
        refresh();
        save();
      }
      const remaining=dishBacklog().sink;
      if(!remaining) {
        showRoutine();
        return;
      }
      washOwner=person;
      dishScene.open(plates);
      save();
      return;
    }
    person.action={item,pose:action.pose,start:now,end:now+action.duration};
    updateMarkers();
    speak(person,item===choreById.fold?'Let’s get these clothes folded.':`${item.label}…`,null,item.ms);
    save();
  }

  function closeWorldActions(restoreFocus=false) {
    if(worldActions.hidden) return;
    worldActions.hidden=true;
    actionButtons.replaceChildren();
    if(restoreFocus) canvas.focus({preventScroll:true});
  }

  function showChoices(title,choices) {
    stopWalk();
    toggleTools(false);
    dom('world-actions-title').textContent=title;
    for(const {label,icon:picture,run} of choices) {
      const button=document.createElement('button');
      button.type='button';
      button.className='header-button';
      if(picture) button.insertAdjacentHTML('beforeend',icon(picture));
      button.append(document.createTextNode(label));
      button.addEventListener('click',()=>{
        closeWorldActions(true);
        run();
      });
      actionButtons.append(button);
    }
    worldActions.hidden=false;
    actionButtons.firstElementChild.focus({preventScroll:true});
  }

  function showWorldActions(items) {
    showChoices('Choose an action',items.map(item=>({
      label:interactionLabel(item),icon:contextAction(item)?.icon,run:()=>requestInteraction(item),
    })));
  }

  function requestInteraction(item) {
    if(overlayOpen()) return;
    closeWorldActions();
    toggleTools(false);
    if(item===nightBed&&bedtimeStatus().requirements.length) {
      showRoutine();
      return;
    }
    if(routine.dining||chapterProgress.together) return;
    if(item.kind==='repair'&&!liveCast(active)&&!active.action) {
      closePond();
      showRepair(item);
      return;
    }
    if(item!==pondInteraction) {
      closePond();
      approach(item);
      return;
    }
    if(liveCast(active)) {
      reelFish(active);
      return;
    }
    stopWalk();
    pondHUD.show(fishBlockReason(active),fishing.attempt?.suspended&&fishing.attempt.owner===active.id);
    markers.get(item.id)?.setAttribute('aria-expanded','true');
  }

  function closePond(restoreFocus=false) {
    if(!pondHUD.isOpen()) return;
    pondHUD.close();
    const button=markers.get(pondInteraction.id);
    button?.setAttribute('aria-expanded','false');
    if(restoreFocus) button?.focus({preventScroll:true});
  }

  function choosePondAction(action) {
    closePond();
    canvas.focus({preventScroll:true});
    approach({...pondInteraction,pondAction:action});
  }

  function approach(item,followTask=null) {
    if(!item) return;
    if(liveCast(active)) {
      speak(active,'Let’s finish this cast first.');
      return;
    }
    const action=contextAction(item);
    const issue=active.action?contextProblem(active,action):'';
    if(issue) {
      speak(active,issue,'puzzled',5200);
      return;
    }
    if(item.kind==='plot'&&!item.expectedAction&&action) item={...item,expectedAction:action.id};
    if(active.intent?.id===item.id&&active.intent.expectedAction===item.expectedAction) return;
    if(active.action?.item?.id===item.id||active.action?.targetId===item.id) return;
    if(active.action && isAvailable(item,active,action)) {
      active.route=[];
      active.intent=null;
      marker=null;
      active.queued={item,followTask};
      return;
    }
    if(!gate(active,item,action)) return;
    active.followTask=followTask;
    const from=standingPoint(active);
    if(from&&map().canInteract(from,item)) {
      leaveRest(active,from);
      begin(active,item);
      return;
    }
    if(!goTo(active,map().center(item),item)) {
      active.followTask=null;
      speak(active,'I can’t get there from here.','puzzled',2900);
    }
  }

  function travel(person,item) {
    const zone=item.to;
    const other=pickOther(person);
    const arrival=WorldScenes.arrival(zone,item.arrival,other.zone===zone&&!other.rest&&!other.sleeping?other:null);
    const next=person.followTask;
    person.followTask=null;
    if(!arrival) {
      speak(person,'The path is blocked.','puzzled');
      return;
    }
    fadeWorld();
    stopWalk();
    Object.assign(person,arrival,{zone});
    if(zone==='garden') noteTutorial('yard',false);
    if(zone==='garden') ChapterStory.record(chapterProgress,'garden');
    setupWorld();
    renderTutorial(true);
    speak(person,zone==='garden'?'Out in the farmyard.':zone==='road'?'We’re on the merchant road.':'Back inside.',null,2000);
    refresh();
    save();
    if(next) selectDaily(next.zone,next.task);
  }

  function eligiblePlots(task) {
    if(!Farm.chores.some(chores=>chores.id===task.id)) return null;
    const eligible=farm.plots.map((plot,index)=>({plot,index}))
      .filter(({plot})=>Farm.plotAction(plot)?.id===task.id);
    if(active.zone==='garden') {
      const distance=entry=>maps.garden.distance(active,Farm.plots[entry.index]);
      eligible.sort((a,b)=>distance(a)-distance(b));
    }
    return eligible;
  }

  function openSeedShed() {
    stopWalk();
    panels.seedShed(farm,OutdoorProgress.materials(outdoors),outdoors.shed.restocked,()=>{
      if(!farm.discovered) return;
      for(const id of Object.keys(Farm.crops)) farm.seeds[id]=Math.max(4,farm.seeds[id]);
      outdoors.shed.restocked=true;
      chooseTool('seed');
      speak(active,'The seed packets are stocked again.','happy');
      refresh();
      save();
      openSeedShed();
    },{found:fishing.rod,canTake:active.id==='thithi',icon:icon('rod'),take:()=>{
      if(fishing.rod||active.id!=='thithi') return;
      fishing.rod=true;
      chooseTool('rod');
      speak(active,'I found a fishing rod! Let’s try the pond.','excited');
      refresh();
      save();
      panels.close();
    }},()=>{panels.close();showFoodStorage('pantry',active);},{
      taken:outdoors.shed.starterKit,hammer:outdoors.hammer,
      take:()=>{
        const result=commitEconomy(({outdoors:yard})=>({ok:OutdoorProgress.takeStarterKit(yard),message:'The kit is unavailable.'}));
        if(!result.ok) { panels.message(result.message);return; }
        speak(active,'A hammer and two nails for our repairs.','excited');
        openSeedShed();
      },
      repair:outdoors.repaired.shed?null:()=>{
        panels.close();
        showRepair(Repair.tasks.find(task=>task.repair==='shed'));
      },
    });
  }

  function fishBlockReason(person) {
    const blocked=contextProblem(person,contextAction({...pondInteraction,pondAction:'fish'}));
    if(blocked) return blocked;
    if(fishing.attempt?.suspended&&fishing.attempt.owner===person.id) return '';
    if(fishing.attempt) return 'Someone is fishing here. Try again after they finish.';
    if(!CharacterEnergy.canSpend(person,CharacterEnergy.costs.fish)) return 'Fishing takes 5 energy. Head inside to rest.';
    return '';
  }

  function usePond(person,action) {
    if(action==='water') {
      farm.water=6;
      ChapterStory.record(chapterProgress,'waterFill');
      speak(person,'Fresh pond water. The watering can is full.','happy');
      return;
    }
    if(action!=='fish') return;
    const reason=fishBlockReason(person);
    if(reason) { speak(person,reason,'puzzled'); return; }
    if(fishing.attempt?.suspended&&fishing.attempt.owner===person.id) {
      fishing.attempt.suspended=false;
      speak(person,'Back to the bobber.');
      save();
      return;
    }
    if(!Fishing.start(fishing,person.id)) return;
    spendEnergy(person,CharacterEnergy.costs.fish);
    person.castAt=now;
    speak(person,'There goes the line. Watch the bobber.',null,2200);
  }

  function fishFeedback(person,result) {
    const fish=Fishing.fish[result];
    const point=maps.garden.center({target:'pond'});
    effects.push({...point,z:1,start:now,zone:'garden',kind:'splash',fish:fish?.color});
    speak(person,fish?(result==='golden'?'A rare golden fish!':`You caught a ${fish.name.toLowerCase()}!`):
      result==='escaped'?'The fish got away. Try again!':'The hook came back empty. Try again!',fish?(result==='golden'?'excited':'happy'):null);
    if(fish) chime();
    refresh();
    save(true);
  }

  function reelFish(person) {
    if(!liveCast(person)||pause||overlayOpen()||routine.dining) return;
    const result=Fishing.reel(fishing,person.id);
    if(!result) {
      speak(person,'Wait for a bite.',null,1600);
      return;
    }
    person.action={pose:'reel',start:now,end:now+530};
    fishFeedback(person,result);
  }

  function tickFishing(seconds) {
    const owner=people.find(person=>person.id===fishing.attempt?.owner);
    if(!owner) return;
    const change=Fishing.tick(fishing,seconds,owner===active&&active.zone==='garden'&&!overlayOpen());
    if(change==='bite') {
      speak(owner,'Something is biting! Reel in.','surprised',4800);
      refresh();
      save();
    } else if(change==='escaped') fishFeedback(owner,change);
  }

  function dishBacklog() {
    return Plates.backlog(plates);
  }

  function canWashDishes(person) {
    return Plates.at(plates,'sink').length>0||Plates.dirtyAt(plates,Plates.hand(person.id)).length>0;
  }

  function bedtimeStatus(remaining=dishBacklog()) {
    return DailyRoutine.bedtime(routine,clothing,remaining,timeState.minutes);
  }

  function planStatus(id) {
    const meal=routine.meals[id];
    if(meal.portions) return 'ready';
    if(kitchen.job?.meal===id) return `${people.find(person=>person.id===kitchen.job.worker).name} · ${Kitchen.phases[kitchen.job.step]??'Serving'}`;
    return meal.status;
  }

  function queueBreakfast() {
    if(routine.meals.breakfast.status!=='available') return;
    routine.meals.breakfast.status='queued';
    speak(active,'Let’s have breakfast together.');
    save();
  }

  function useDiningTable(person) {
    const id=DailyRoutine.requestMeal(routine);
    if(!id) {
      speak(person,'We’ve shared all our meals for today.');
      return;
    }
    routine.manualGather=false;
    if(!Plates.ready(plates,Kitchen.config.portions)) {
      speak(person,'We need two clean plates in the cupboard to share a meal.');
      showRoutine();
      save();
      return;
    }
    if(routine.meals[id].portions===Kitchen.config.portions&&beginSharedMeal(id)) return;
    if(routine.meals[id].portions<Kitchen.config.portions) speak(person,`Let’s get ${id} ready, then sit down together.`);
    save(true);
  }

  function mealForCooking() {
    return [routine.requestedMeal,'lunch','dinner','breakfast'].find(id=>{
      const meal=routine.meals[id];
      return meal&&!meal.portions&&['queued','required'].includes(meal.status);
    })??null;
  }

  function startCooking(person,recipe,mode,meal=mealForCooking()) {
    if(!CharacterEnergy.canSpend(person,Kitchen.config.energy)) { tired(person);return false; }
    if(!Kitchen.start(kitchen,foodContext(person.id),recipe,person.id,mode,meal)) return false;
    spendEnergy(person,Kitchen.config.energy);
    if(meal) {
      const job=routine.meals[meal];
      job.recipe=recipe;
      if(job.status!=='required') job.status='in progress';
    }
    refresh();
    save();
    return true;
  }

  function finishCooking() {
    const job=Kitchen.finish(kitchen,routine);
    if(!job) return;
    done.add('cook');
    const person=people.find(entry=>entry.id===job.worker);
    speak(person,job.meal?`${Kitchen.recipes[job.recipe].name} is ready for ${job.meal}.`:'Two portions are in the refrigerator.','happy',4400);
    chime();
    refresh();
    save(true);
  }

  function openCooking(person) {
    stopWalk();
    if(kitchen.job?.worker===person.id) kitchen.job.mode='manual';
    household.cooking({kitchen,context:foodContext(person.id),person,start:recipe=>{
      if(startCooking(person,recipe,'manual')) openCooking(person);
    },advance:amount=>{
      const job=kitchen.job;
      if(!job||job.worker!==person.id||job.step===3) return;
      if(job.step===Kitchen.phases.length) {
        finishCooking();
        household.close();
      } else if(Kitchen.progress(job,amount)) {
        save();
        openCooking(person);
      } else {
        updateCookProgress(job);
        save();
      }
    },help:kind=>{
      const job=kitchen.job;
      if(!job||job.worker===person.id||job.helper||job.helped) return;
      job.helper={id:person.id,leg:'storage',kind};
      household.close();
      speak(person,kind==='table'?'I’ll set the table.':'I’ll bring the reserved ingredients.');
      save();
    },pauseCooking:()=>{
      if(kitchen.job?.worker===person.id) kitchen.job.mode='auto';
      household.close();
      save();
    }});
  }

  function updateCookProgress(job) {
    const bar=dom('meal-progress');
    const duration=Kitchen.recipes[job.recipe].seconds[job.step];
    if(bar) bar.value=job.step+(duration?job.progress/duration:0);
  }

  function foodContext(owner=active.id,source={farm,fishing,outdoors,carriedItems}) {
    return {farm:source.farm,fishing:source.fishing,materials:()=>OutdoorProgress.materials(source.outdoors),
      addMaterial:(id,count)=>OutdoorProgress.addMaterial(source.outdoors,id,count),
      addHammer:count=>OutdoorProgress.addHammer(source.outdoors,count),hasHammer:()=>source.outdoors.hammer,
      takeCrop:(id,count)=>CarryItems.takeCrop(source.carriedItems,id,count,owner)};
  }

  function commitEconomy(apply,payer=null) {
    const changes=structuredClone({economy,farm,kitchen,fishing,outdoors,carriedItems,story,lucky,chapterProgress});
    const context=foodContext(active.id,changes);
    const result=apply({...changes,context,day:routine.day,minutes:timeState.minutes});
    if(!result.ok) return result;
    const charge=payer&&result.energy?{person:payer,cost:result.energy}:null;
    if(!save(false,changes,charge)) {
      return {ok:false,message:'The change could not be saved. If another tab is playing this slot, reload here first.'};
    }
    ({economy,farm,kitchen,fishing,outdoors,carriedItems,story,lucky,chapterProgress}=changes);
    if(charge) spendEnergy(payer,charge.cost);
    refresh();
    return result;
  }

  function showRepair(item) {
    stopWalk();
    const details=Repair.inspect(outdoors,item.repair,active,routine.day);
    panels.repair(details,outdoors.hammer,()=>{
      panels.close();
      canvas.focus({preventScroll:true});
      approach({...item,startRepair:true});
    });
  }

  function setRepairPose(person,id,job) {
    person.action={repair:id,pose:'repair',start:now-(job.duration-job.remaining)*1000,end:Infinity};
  }

  function startRepair(person,item) {
    const id=item.repair;
    const result=commitEconomy(({outdoors:yard,kitchen:food})=>Repair.start(yard,food.stock.pantry,id,person,routine.day),person);
    if(!result.ok) {
      speak(person,result.message,'worried');
      showRepair(item);
      return;
    }
    setRepairPose(person,id,outdoors.repairs[id]);
    speak(person,`I’ll mend the ${Repair.facilities[id].name.toLowerCase()}.`,null,2300);
    refresh();
  }

  function tickRepairs(seconds) {
    for(const [id,job] of Object.entries(outdoors.repairs)) {
      const person=people.find(entry=>entry.id===job.owner);
      const site=Repair.facilities[id];
      person.activity=`Repairing ${site.name.toLowerCase()} · ${Math.max(1,Math.ceil(job.remaining-seconds))}s`;
      if(Math.floor(job.remaining*2)!==Math.floor((job.remaining-seconds)*2)&&!reduced()&&settings.animations) {
        effects.push({...maps.garden.center(site),z:site.bubble-18,start:now,zone:'garden',kind:'wood'});
      }
    }
    const completed=Repair.tick(outdoors,seconds);
    if(!completed.length) return;
    for(const {id,owner} of completed) {
      const person=people.find(entry=>entry.id===owner);
      if(person.action?.repair===id) person.action=null;
      person.activity=null;
      const message=id==='doghouse'?'The doghouse is ready!':`${Repair.facilities[id].name} repaired!`;
      speak(person,message,'happy',4800);
      if(person!==active) speak(active,id==='doghouse'?message:`${person.name} finished repairing the ${Repair.facilities[id].name.toLowerCase()}.`,'happy',5100);
      if(id==='doghouse') {
        const juju=people.find(entry=>entry.id==='juju');
        if(person!==juju&&juju!==active) speak(juju,lucky.stage==='adopted'?'Lucky has a place of his own now.':'Maybe someday we’ll have a little friend to live here.','happy',6500);
      }
    }
    chime();
    refresh();
    save();
  }

  function showMerchant(person) {
    if(Economy.market(routine.day,timeState.minutes)?.phase!=='open') {
      speak(person,routine.day<Economy.config.firstMarketDay?
        'Uncle Ben starts visiting on Day 2.':`Uncle Ben opens his cart here from ${Economy.marketHours()}.`);
      return;
    }
    stopWalk();
    if(!economy.greeted.includes(person.id)) economy.greeted.push(person.id);
    merchantWaveUntil=now+1600;
    save();
    let talkIndex=0;
    let saleIndex=0;
    const greeting=MerchantNPC.greeting(routine.day,timeState.minutes-(routine.day-1)*1440);
    const shop=()=>MarketUI.encounter(household,{
      greeting,talk:()=>MerchantNPC.talk[talkIndex++%MerchantNPC.talk.length],
      balance:()=>farm.money,
      offers:kind=>Economy.offers(economy,kitchen,foodContext(person.id),story.luckyAdopted,kind),
      saleRisksMeal:(offer,count)=>Economy.saleRisksMeal(kitchen,foodContext(person.id),routine,offer,count),
      trade:command=>{
        const result=commitEconomy(state=>Economy.trade(state,command));
        if(result.ok&&command.kind==='sell') {
          result.message=`${MerchantNPC.sales[saleIndex++%MerchantNPC.sales.length]} ${result.message}`;
        }
        return result;
      },
    });
    MarketUI.introduction(household,{step:economy.introStep,shop,next:()=>commitEconomy(({economy:state})=>{
      state.introStep=Math.min(Economy.speakers.length,state.introStep+1);
      return {ok:true};
    })});
  }

  function greetFromCart() {
    if(active.zone!=='road'||!routine.merchant||overlayOpen()||routine.dining||active.intent||
      economy.greeted.includes(active.id)||(active.notice?.until??0)>now) return;
    if(maps.road.distance(active,merchantTarget)>1.95) return;
    economy.greeted.push(active.id);
    merchantWaveUntil=now+1800;
    speak(active,`Uncle Ben: ${MerchantNPC.greeting(routine.day,timeState.minutes-(routine.day-1)*1440)}`,'happy',3800);
    save();
  }

  function showLuckyStory() {
    luckySceneShown=lucky.stage;
    stopWalk();
    LuckyUI.dialogue(household,lucky,()=>{
      const result=commitEconomy(({lucky:pet,story:chapter})=>{
        if(!Lucky.nextLine(pet)) return {ok:false,message:'This part of the story is already complete.'};
        chapter.luckyAdopted=pet.stage==='adopted';
        return {ok:true};
      });
      if(!result.ok) return result.message;
      if(lucky.stage==='rescue'||lucky.stage==='welcome') showLuckyStory();
      else {
        household.close();
        syncLuckyMarker();
        if(lucky.stage==='adopted') {
          chime();
          speak(active,'Welcome home, Lucky!','happy',6000);
        } else speak(active,'The little terrier is waiting just inside the farmyard gate.',null,6500);
      }
    });
  }

  function showLuckyMenu(person,last='') {
    stopWalk();
    const context=foodContext(person.id);
    const stock=Kitchen.amount(kitchen,context,'basket','dog-food')+Kitchen.amount(kitchen,context,'pantry','dog-food');
    LuckyUI.menu(household,{state:lucky,person,stock,water:farm.water>0,ready:Repair.doghouseReady(outdoors),run:command=>{
      const result=commitEconomy(({lucky:pet,kitchen:food,farm:field,context:ledger,chapterProgress:progress})=>{
        const message=Lucky.interact(pet,command,{person:person.id,
          food:()=>Kitchen.withdraw(food,ledger,'basket','dog-food',1)||Kitchen.withdraw(food,ledger,'pantry','dog-food',1),
          water:()=>{if(!field.water) return false;field.water--;return true;},
        });
        if(message&&pet.stage==='adopted'&&['feed','play'].includes(command)) ChapterStory.record(progress,'petCare');
        return {ok:!!message,message:message||'That action is unavailable right now.'};
      });
      if(!result.ok||lucky.stage==='care') {
        showLuckyMenu(person,result.message);
        return;
      }
      household.close();
      canvas.focus({preventScroll:true});
      if(command==='lead') goTo(person,Lucky.home(Repair.doghouseReady(outdoors)));
      speak(person,result.message,'happy',3200);
    }},last);
  }

  function syncLuckyMarker() {
    if(active.zone!=='garden') return;
    const button=markers.get(luckyTarget.id);
    if(!button||luckyTarget.x===lucky.x&&luckyTarget.y===lucky.y) return;
    Object.assign(luckyTarget,{x:lucky.x,y:lucky.y});
    const {x,y}=markerPoint(luckyTarget);
    button.style.left=`${x/map().view.width*100}%`;
    button.style.top=`${y/map().view.height*100}%`;
  }

  function tickLucky(dt,seconds) {
    const changed=Lucky.tick(lucky,luckyNavigation,{dt,seconds,minute:timeState.minutes-(routine.day-1)*1440,
      ready:Repair.doghouseReady(outdoors),people,held:active.intent===luckyTarget||active.queued?.item===luckyTarget||chapterProgress.together?.kind==='pet'});
    syncLuckyMarker();
    if(changed) save();
  }

  function presentLuckyEvents() {
    if(front.screen()!=='game'||overlayOpen()||routine.dining) return;
    if(lucky.stage==='queued'&&!active.action&&!liveCast(active)&&!active.activity) {
      Lucky.startRescue(lucky);
      save();
      refresh();
      soundCue('bark');
      showLuckyStory();
    } else if((lucky.stage==='rescue'||lucky.stage==='welcome')&&luckySceneShown!==lucky.stage&&!active.action&&!active.route.length) {
      showLuckyStory();
    } else if(lucky.reminderPending&&!(active.notice?.until>now)) {
      lucky.reminderPending=false;
      if(lucky.hunger<Lucky.config.needsFood) speak(active,'Lucky could use some breakfast.',null,4500);
      save();
    }
  }

  function showFinances() {
    if(routine.dining||overlayOpen()) return;
    stopWalk();
    MarketUI.finances(household,{
      data:()=>({economy,farm,story,day:routine.day}),
      visitText:landlordHere()?'Mr. Oliver is near the porch now.':
        `Mr. Oliver visits from ${GameTime.format(ChapterStory.config.landlordAt)} to ${GameTime.format(ChapterStory.config.landlordUntil)}.`,
      visit:landlordHere()?()=>{household.close();selectDaily('garden',landlordTarget);}:null,
    });
  }

  function landlordHere() {
    return ChapterStory.landlordHere(routine.day,timeState.minutes,story.rentPaid);
  }

  function chapterFacts() {
    return {paid:story.rentPaid,money:farm.money,introStep:economy.introStep,luckyStage:lucky.stage};
  }

  function observeChapter() {
    const tutorialFacts=Object.fromEntries(tutorial.done.map(id=>[id,true]));
    const planted=farm.plots.some(plot=>plot.crop);
    const goals={...tutorialFacts,home:people.some(person=>person.zone==='house'),
      garden:tutorialFacts.yard||people.some(person=>person.zone==='garden'),
      clean:Housekeeping.progress(done,housekeeping).basic===100,
      weeds:WorldScenes.debris.filter(item=>item.type==='weeds').every(item=>outdoors.cleared.includes(item.id)),
      seeds:farm.discovered,rod:fishing.rod,rest:tutorialFacts.rest||housekeeping.rested,night:routine.day>1,
      till:farm.milestones.includes('till')||farm.plots.some(plot=>plot.soil==='tilled'),
      plant:farm.milestones.includes('plant')||planted,water:farm.milestones.includes('water')||farm.plots.some(plot=>plot.growth>0||plot.moisture>0),
      laundry:done.has('laundry'),
      merchant:economy.introStep>=Economy.speakers.length,cook:kitchen.cooked>0,
      sale:economy.lifetimeIncome>0,routine:routine.meals.lunch.status==='completed'&&routine.meals.dinner.status==='completed',
      doghouse:Repair.doghouseReady(outdoors),rescue:['leading','welcome','adopted'].includes(lucky.stage),lucky:story.luckyAdopted,
      harvest:farm.totalHarvested>0||farm.milestones.includes('harvest'),rentSaved:farm.money>=Economy.config.rent||story.rentPaid,
      landlord:chapterProgress.landlord.met,rent:story.rentPaid,ending:chapterProgress.complete};
    for(const [id,complete] of Object.entries(goals)) if(complete) ChapterStory.record(chapterProgress,id);
  }

  function rentReadout() {
    const {rent,rentDay}=Economy.config;
    const short=Math.max(0,rent-farm.money);
    return story.rentPaid?`Rent paid · ${farm.money} kyat remaining`:
      `${farm.money} kyat saved · ${rent} kyat due Day ${rentDay} · ${short?`${short} still needed`:'enough saved'}`;
  }

  function showChapterJournal() {
    if(routine.dining||overlayOpen()) return;
    stopWalk();
    observeChapter();
    ChapterUI.journal(household,{state:chapterProgress,day:routine.day,balance:rentReadout(),
      ready:['queued','in progress'].includes(chapterProgress.events.ending?.state),complete:chapterProgress.complete,
      ending:()=>showChapterEvent('ending'),summary:showChapterComplete,open:showChapterEvent});
  }

  function chapterReport() {
    return ChapterStory.report({day:routine.day,story,economy,farm,fishing,kitchen,outdoors,done,housekeeping,plates,clothing});
  }

  function showChapterComplete() {
    ChapterUI.complete(household,{facts:chapterProgress.report??chapterReport(),
      live:()=>{household.close();canvas.focus({preventScroll:true});},
      home:()=>{
        if(!save()) return 'The game could not save your progress here.';
        household.close();
        returnHome();
      },
    });
  }

  function showChapterEvent(id) {
    const event=ChapterStory.byId[id];
    if(!['queued','in progress'].includes(chapterProgress.events[id]?.state)) return;
    stopWalk();
    chapterSeen.add(id);
    if(ChapterStory.begin(chapterProgress,id)) save();
    const show=()=>ChapterUI.dialogue(household,{title:event.title,kicker:id==='ending'?'A New Beginning':`Day ${event.day}`,
      lines:ChapterStory.lines(chapterProgress,id,story.luckyAdopted),line:chapterProgress.events[id].line,
      detail:id==='day-6'?rentReadout():null,
      finalLabel:id==='ending'?'Finish Chapter 1':'Continue',
      night:id==='ending'?{backdrops,state:{outdoors,farm,fishing:{attempt:null},clothing,people},people,adopted:story.luckyAdopted}:null,next:()=>{
        const result=commitEconomy(({chapterProgress:progress,story:chapter})=>{
          const ok=ChapterStory.advance(progress,id,chapter.luckyAdopted);
          if(ok&&id==='ending'&&progress.complete) progress.report=chapterReport();
          return {ok,message:'This conversation is already complete.'};
        });
        if(!result.ok) return result.message;
        if(chapterProgress.events[id].state==='in progress') show();
        else if(id==='ending') showChapterComplete();
        else {
          household.close();
          canvas.focus({preventScroll:true});
        }
      },
    });
    show();
  }

  function presentChapterEvents() {
    if(front.screen()!=='game'||overlayOpen()||routine.dining||active.action||liveCast(active)||
      active.activity||active.route.length||active.intent||chapterProgress.together||lucky.stage==='queued') return;
    const pending=({id,mode})=>mode==='dialogue'&&!chapterSeen.has(id)&&
      ['queued','in progress'].includes(chapterProgress.events[id]?.state);
    const event=ChapterStory.events.find(event=>event.id===`day-${routine.day}`&&pending(event))??
      ChapterStory.events.find(pending);
    if(event) showChapterEvent(event.id);
  }

  function showLandlord(person) {
    if(!landlordHere()) return;
    stopWalk();
    const met=chapterProgress.landlord.met;
    chapterProgress.landlord.met=true;
    ChapterStory.record(chapterProgress,'landlord');
    save();
    ChapterUI.landlord(household,{money:farm.money,day:routine.day,met,pay:()=>{
      const result=commitEconomy(state=>{
        if(!ChapterStory.landlordHere(state.day,state.minutes,state.story.rentPaid)) {
          return {ok:false,message:'Mr. Oliver can collect rent during his porch visit.'};
        }
        const paid=Economy.payRent(state);
        if(paid.ok) {
          state.chapterProgress.landlord.paidDay=state.day;
          ChapterStory.cross(state.chapterProgress,state.day,state.minutes,{paid:true,money:state.farm.money});
          ChapterStory.record(state.chapterProgress,'rent');
        }
        return paid;
      });
      if(result.ok) {
        chime();
        speak(person,'Next month’s rent has been paid!','excited',8500);
        ChapterUI.receipt(household,farm.money);
      }
      return result;
    }});
  }

  function canSpendTime(person,target) {
    return person.zone===target.zone&&!routine.dining&&!chapterProgress.together&&
      ![person,target].some(who=>who.sleeping||who.action||who.rest?.remaining||liveCast(who));
  }

  function showCoupleMenu(target) {
    if(!target||overlayOpen()||routine.dining) return;
    stopWalk();
    const unavailable=!canSpendTime(active,target);
    const actions=[
      ['talk','Talk',false],['hug','Hug',false],['hands','Hold hands',false],
      ['relax','Relax together',active.zone!=='house'],['sit','Sit together',active.zone!=='house'],
      ['eat','Eat together',active.zone!=='house'],['cook','Cook together',active.zone!=='house'],
    ];
    if(story.luckyAdopted) actions.push(['pet','Play with Lucky',active.zone!=='garden']);
    ChapterUI.couple(household,{target,actions:actions.map(([id,label,blocked])=>({id,label,blocked:unavailable||blocked})),act:command=>{
      if(!canSpendTime(active,target)) return 'Finish the current activity first.';
      household.close();
      canvas.focus({preventScroll:true});
      approach({id:'couple-approach',label:`Walk to ${target.name}`,kind:'couple',who:target.id,
        x:target.x,y:target.y,reach:.86,command});
    },switchTo:()=>{
      household.close();
      switchTo(target.id);
    }});
  }

  function finishCoupleApproach(person,item) {
    const target=people.find(who=>who.id===item.who);
    if(!canSpendTime(person,target)||Math.hypot(person.x-target.x,person.y-target.y)>1.22) {
      speak(person,'Let’s find a quiet moment together.',null,2600);
      return;
    }
    const kind=item.command;
    if(kind==='talk') {
      const lines=ChapterStory.dialogue(chapterProgress,routine.day,{
        tired:[person,target].some(who=>CharacterEnergy.low(who.energy)),
        harvest:farm.milestones.includes('harvest'),clean:Housekeeping.progress(done,housekeeping).basic>=55,
        dinner:routine.meals.dinner.status==='completed',rent:farm.money>=Economy.config.rent||story.rentPaid,garden:person.zone!=='house',
      });
      if(!lines) { speak(person,'It’s nice just being here with you.','happy');return; }
      save();
      const show=line=>ChapterUI.dialogue(household,{title:'A moment together',kicker:'Sweet Home',lines,line,next:()=>{
        if(line+1<lines.length) show(line+1);
        else {household.close();canvas.focus({preventScroll:true});}
      }});
      show(0);
      return;
    }
    if(kind==='eat') { useDiningTable(person);return; }
    if(kind==='cook') {
      if(!kitchen.job) {
        const recipe=Object.keys(Kitchen.recipes).find(id=>Kitchen.canCook(kitchen,foodContext(person.id),id));
        if(!recipe) { speak(person,'Let’s find a few ingredients first.','worried');return; }
        if(!startCooking(person,recipe,'auto')) return;
      }
      const job=kitchen.job;
      if(!job.helper&&!job.helped) job.helper={id:job.worker===person.id?target.id:person.id,leg:'storage',kind:'ingredients'};
      if(job.mode==='manual') job.mode='auto';
      speak(person,'Let’s make this one together.','happy');
      save();
      return;
    }
    const gather=['relax','sit','pet'].includes(kind);
    chapterProgress.together={kind,owner:person.id,zone:person.zone,phase:gather?'gather':'perform',remaining:gather?16:3.2};
    if(kind==='pet') chapterProgress.together.goal={x:lucky.x,y:lucky.y};
    if(!gather) {
      face(person,target.x-person.x,target.y-person.y);
      face(target,person.x-target.x,person.y-target.y);
      heartEffect(person,target);
    }
    save();
  }

  function heartEffect(person,target) {
    effects.push({x:(person.x+target.x)/2,y:(person.y+target.y)/2,z:45,start:now,duration:1450,kind:'heart',zone:person.zone});
  }

  function finishTogether() {
    chapterProgress.together=null;
    for(const person of people) {
      person.householdTrip=null;
      person.activity=null;
      person.householdPose=null;
      person.moving=false;
    }
    refresh();
    save();
  }

  function tickTogether(seconds,dt) {
    const pair=chapterProgress.together;
    pair.remaining-=seconds;
    if(pair.remaining<=0) {
      if(pair.phase==='gather') speak(active,'Let’s try again from a spot with a little more room.');
      finishTogether();
      return;
    }
    const labels={hug:'Hugging',hands:'Holding hands',relax:'Relaxing together',sit:'Sitting together',pet:'Playing with Lucky'};
    if(pair.phase==='gather') {
      const arrived=people.map(person=>{
        person.activity=labels[pair.kind];
        if(pair.kind==='pet'&&!pair.goal) return false;
        const goal=pair.kind==='pet'?{id:'play-with-lucky',...pair.goal,reach:1.25}:House.diningSeats[person.id];
        return autoWalk(person,goal,pair.zone,dt);
      }).every(Boolean);
      if(!arrived) return;
      if(pair.kind==='relax') {
        for(const person of people) {
          person.rest=CharacterEnergy.startRest(House.sharedRests[person.id],person.energy);
          person.facing=House.byId[person.rest.item.target].facing;
          if(person.rest.remaining) energyNotice(person,`${person.name} is resting.`,'rest');
        }
        finishTogether();
        return;
      }
      if(pair.kind==='pet') {
        Lucky.interact(lucky,'play');
        ChapterStory.record(chapterProgress,'petCare');
      }
      pair.phase='perform';
      pair.remaining=3.2;
      heartEffect(...people);
      save();
    }
    const poses={hug:'embrace',hands:'linked',sit:'sit',pet:'linked'};
    for(const person of people) {
      person.activity=labels[pair.kind];
      person.householdPose=poses[pair.kind];
    }
  }

  function remindRent() {
    if(routine.day<Economy.config.rentDay||story.rentPaid||economy.rentReminded) return false;
    economy.rentReminded=true;
    const message=landlordHere()?'Rent is due. Mr. Oliver is near the farmyard porch.':
      `Rent is due. Mr. Oliver visits the porch at ${GameTime.format(ChapterStory.config.landlordAt)}.`;
    speak(active,message,'worried',7800);
    return true;
  }

  function showFoodStorage(kind,person) {
    stopWalk();
    const context=foodContext(person.id);
    household.storage({kind,kitchen,context,resources:OutdoorProgress.materials(outdoors),person,transfer:(from,to,id,count)=>{
      if(!Kitchen.transfer(kitchen,context,from,to,id,count)) return false;
      if(to!=='basket') {
        ChapterStory.record(chapterProgress,'storage');
        if(Object.hasOwn(Farm.catalog,id)) ChapterStory.record(chapterProgress,'stockProduce');
      }
      refresh();
      save(true);
      return true;
    }});
  }

  function openLaundry(person) {
    stopWalk();
    household.washLaundry({state:clothing,person,save:()=>save(),act:(item,action)=>{
      const result=Laundry.step(clothing,item,action,person.energy);
      if(!result) { tired(person); return false; }
      if(action==='collect') ChapterStory.record(chapterProgress,'laundryStart');
      if(result.cost) spendEnergy(person,result.cost);
      if(action==='soap'||action==='rinse'||action==='squeeze') soundCue(action==='soap'?'soap':'water');
      save();
      return true;
    },onScrub:item=>{
      item.phase='scrubbed';
      save();
    },exit:()=>{
      const count=Laundry.take(clothing,person.id);
      household.close();
      speak(person,`I’m carrying ${count} damp ${count===1?'outfit':'outfits'}. Let’s use the farmyard clothesline.`);
      refresh();
      save(true);
    }});
  }

  function laundryLine(person) {
    const {node,button}=HouseholdUI;
    stopWalk();
    const content=node('div');
    const slots=Laundry.line(clothing);
    const damp=Laundry.held(clothing,person.id).filter(item=>item.phase==='squeezed').length;
    const dry=slots.filter(item=>item.phase==='dry').length;
    content.append(node('p',`${slots.length} / ${Laundry.config.lineCapacity} on the line · ${dry} dry · ${damp} damp with ${person.name}`));
    const actions=node('div','','routine-actions');
    actions.append(button('Hang damp clothes',()=>{
      const result=Laundry.hang(clothing,person.id,person.energy);
      if(result.cost) spendEnergy(person,result.cost);
      if(!Laundry.dirty(clothing).length) {
        routine.laundrySkips=0;
        done.add('laundry');
      }
      if(!result.count) content.append(node('p','Make space on the line or recover some energy first.'));
      else { animateGesture(person,'hang',950);refresh();save(true);laundryLine(person); }
    },{primary:true,disabled:!damp||slots.length>=Laundry.config.lineCapacity}),
    button('Collect dry clothes',()=>{
      Laundry.dry(clothing,person.id);
      refresh();
      save(true);
      laundryLine(person);
    },{disabled:!dry}));
    content.append(actions);
    for(const item of slots) content.append(node('p',`${Laundry.palette(item.owner,item.color).name} · ${item.phase==='dry'?'Dry':`${Math.floor(item.drying/Laundry.config.dryingMinutes*100)}% dry`}`));
    household.render('line','Clothesline','Farmyard',content);
  }

  function openWardrobe(person) {
    const {node,button}=HouseholdUI;
    stopWalk();
    const content=node('div');
    content.append(node('p',`${clothing.items.filter(item=>item.phase==='stored').length} clean outfits stored.`));
    const dry=Laundry.held(clothing,person.id).filter(item=>item.phase==='dry').length;
    content.append(button('Store dry outfits',()=>{
      Laundry.store(clothing,person.id);
      if(!Laundry.dirty(clothing).length&&!Laundry.line(clothing).length) done.add('fold');
      refresh();
      save(true);
      openWardrobe(person);
    },{primary:true,disabled:!dry}));
    household.render('wardrobe','Wardrobe','Bedroom',content);
  }

  function outdoorInteraction(person,item) {
    OutdoorProgress.visit(outdoors,item.id);
    if(item.kind==='clothesline') { laundryLine(person);return; }
    if(item.kind==='pond') {
      usePond(person,item.pondAction);
    } else if(item.kind==='seed-discovery') {
      if(person.id!=='thithi') speak(person,'Thihan can check the seed pouch.');
      else if(Farm.discover(farm)) speak(person,'Eight seeds for our eight plots!','excited');
    } else if(item.kind==='supplies') {
      openSeedShed();
    } else if(item.kind==='storage') {
      openStorage('garden-cache');
    } else if(item.kind==='debris') {
      const cost=item.type==='weeds'?CharacterEnergy.costs.weeds:0;
      if(!CharacterEnergy.canSpend(person,cost)) {
        tired(person);
        return;
      }
      outdoors.cleared.push(item.id);
      animateGesture(person,item.type==='weeds'?'clear':'pick');
      spendEnergy(person,cost);
      const foundSeeds=item.type==='weeds'&&person.id==='thithi'&&Farm.discover(farm);
      speak(person,foundSeeds?'I found eight seeds tucked into the weeds!':item.material?`I put ${item.count} ${item.material==='wood'?'pieces of wood':item.count===1?'stone':'stones'} in our basket.`:'That patch is clear.',foundSeeds?'excited':'happy');
      const point=map(person).center(item);
      effects.push({...point,z:7,start:now,zone:person.zone});
      chime();
    } else if(item.kind==='repair') {
      if(item.startRepair) startRepair(person,item);
      else showRepair(item);
      return;
    } else if(item===merchantTarget) {
      showMerchant(person);
    } else if(item.kind==='road-note') {
      const text='The town road opens in Chapter 2. For now, there’s plenty to explore near home.';
      speak(person,text,null,6200);
    } else if(item.kind==='plot') {
      usePlot(person,item);
      return;
    }
    refresh();
    save();
  }

  function usePlot(person,item) {
    const index=Farm.indexOf(item.id);
    if(item.inspectPlot) {
      stopWalk();
      openPlot=index;
      showPlot();
      return;
    }
    const action=contextAction(item);
    if(action?.tool==='seed') {
      const seeds=ContextActions.stockedSeeds(farm);
      if(seeds.length>1) {
        showChoices(`Plant in plot ${index+1}`,seeds.map(([crop,{name}])=>({
          label:`${name} · ${farm.seeds[crop]}`,icon:'seed',run:()=>performPlot(person,item,crop),
        })));
        return;
      }
      performPlot(person,item,seeds[0]?.[0]);
    } else performPlot(person,item);
  }

  function performPlot(person,item,crop) {
    if(person!==active||person.zone!=='garden'||!map(person).canInteract(person,item)) return null;
    const action=contextAction(item);
    if(!action||!gate(person,item,action)||!chooseTool(action.tool,person,false)) return null;
    if(crop) seed=crop;
    return applyFarm(person,Farm.indexOf(item.id),action.tool,crop??seed);
  }

  function showPlot() {
    const index=openPlot;
    if(index===null) return;
    const item=Farm.plots[index];
    const action=contextAction(item);
    panels.plot(index,farm,action&&contextProblem(active,action),crop=>{
      const result=performPlot(active,item,crop);
      if(!result) return;
      showPlot();
      dom('plot-instruction').textContent=result.text;
    });
  }

  function applyFarm(person,index,tool,crop) {
    const harvested=farm.plots[index].crop;
    const result=Farm.apply(farm,index,tool,crop,person.energy);
    if(result.needsEnergy) return {text:tired(person)};
    speak(person,result.text,result.error?'puzzled':result.milestone==='harvest'?'happy':null);
    if(!result.milestone) return result;
    spendEnergy(person,result.cost);
    if(result.milestone==='harvest') CarryItems.addHarvest(carriedItems,person.id,harvested,result.yield);
    const plot=maps.garden.center(Farm.plots[index]);
    if(!panels.dialog.open) person.action={
      targetId:Farm.plots[index].id,pose:result.milestone==='harvest'?'celebrate':result.milestone,
      artPose:result.milestone,start:now,end:now+620,
    };
    effects.push({...plot,z:10,start:now,zone:'garden',
      ...(result.yield?{crop:harvested,count:result.yield,duration:1500}:{})});
    if(result.milestone==='harvest') chime();
    refresh();
    save();
    return result;
  }

  function finishAction(person) {
    const {item}=person.action;
    person.action=null;
    if(item) completeHouse(person,item);
  }

  function completeHouse(person,item) {
    if(done.has(item.id)) return;
    done.add(item.id);
    if(item.pose==='sweep') noteTutorial('clean',false);
    if(item.id!=='dishes') spendEnergy(person,item.energy);
    if(item.category==='trash') housekeeping.trash[item.id]=person.id;
    if(item.id==='laundry') CarryItems.putLaundryAtTub(carriedItems);
    if(item.id==='fold') CarryItems.remove(carriedItems,CarryItems.laundry(carriedItems));
    person.action={pose:'celebrate',start:now,end:now+760};
    const point=House.center(item);
    effects.push({...point, z:item.target ? 35 : 9, start:now,zone:'house'});
    const all=Housekeeping.progress(done,housekeeping).basic===100;
    speak(person,all&&item.category&&item.category!=='trash'?'The basic house cleaning is complete.':item.line,all?'excited':'happy',all?10000:5100);
    chime();
    refresh();
    save(true);
  }

  function collisionPeer(person) {
    const companion=pickOther(person);
    return companion.zone===person.zone&&!companion.rest&&!companion.sleeping?companion:null;
  }

  function standingPoint(person) {
    const peer=collisionPeer(person);
    if(!person.rest&&!person.sleeping) return person;
    return nearbyStandingPoint(person,peer);
  }

  function nearbyStandingPoint(person,peer) {
    const navigation=map(person);
    if(navigation.canStand(person.x,person.y,peer)) return person;
    for(const radius of [.56,.8,1.12,1.45]) {
      for(let index=0;index<12;index++) {
        const angle=index*Math.PI/6;
        const point={x:person.x+Math.cos(angle)*radius,y:person.y+Math.sin(angle)*radius};
        if(navigation.canStand(point.x,point.y,peer)&&navigation.clearSegment(person,point,null)) return point;
      }
    }
    return null;
  }

  function wake(person) {
    if(!person.sleeping) return;
    if(leaveRest(person,standingPoint(person))) speak(person,'I’m awake.',null,2500);
  }

  function leaveRest(person,point) {
    if(!person.rest&&!person.sleeping) return true;
    if(!point) return false;
    person.rest=null;
    person.sleeping=false;
    dom('wake-character').hidden=true;
    person.x=point.x;
    person.y=point.y;
    if(person.energyNotice?.state==='rest') person.energyNotice=null;
    updateMarkers();
    save();
    return true;
  }

  function steer(person,dx,dy,dt) {
    const length=Math.hypot(dx,dy);
    if(length===0) return;
    const speed=person.carried.length?3.22:3.88;
    const amount=Math.min(length,speed*dt);
    const moveX=dx/length*amount;
    const moveY=dy/length*amount;
    const {x,y}=person;
    const other=collisionPeer(person);
    const navigation=map(person);
    if(navigation.clearSegment(person,{ x:x+moveX,y:y+moveY },other)) {
      person.x+=moveX;
      person.y+=moveY;
    } else {
      if(moveX && navigation.clearSegment(person,{ x:x+moveX,y },other)) person.x+=moveX;
      if(moveY && navigation.clearSegment(person,{ x:person.x,y:y+moveY },other)) person.y+=moveY;
    }
    const moved=Math.hypot(person.x-x,person.y-y);
    if(moved>.0001){
      person.moving=true;
      person.stride+=moved;
      face(person,person.x-x,person.y-y);
      noteTutorial('move');
      ChapterStory.record(chapterProgress,'move');
    }
  }

  function move(person,dt) {
    person.moving=false;
    if(person.action||liveCast(person)) {
      directionTaps.clear();
      return;
    }

    if(person.queued&&!keys.size&&!directionTaps.size) {
      const {item,followTask}=person.queued;
      person.queued=null;
      approach(item,followTask);
      if(person.action||overlayOpen()) return;
    }

    let dx=0,dy=0;
    for(const code of new Set([...keys,...directionTaps])) {
      dx+=direction[code][0];
      dy+=direction[code][1];
    }
    directionTaps.clear();
    if(dx || dy) {
      person.queued=null;
      if(!leaveRest(person,standingPoint(person))) return;
      person.route=[];
      person.intent=null;
      person.followTask=null;
      marker=null;
      steer(person,Math.sign(dx)*2,Math.sign(dy)*2,dt);
      return;
    }
    const next=person.route[0];
    if(next) {
      if(Math.hypot(next.x-person.x,next.y-person.y)<.001) {
        person.route.shift();
      } else {
        steer(person,next.x-person.x,next.y-person.y,dt);
        if(!person.moving && dt>.0001) {
          const goal=person.intent;
          const destination=goal?map(person).center(goal):person.route.at(-1);
          if(!person.replanned&&goTo(person,destination,goal,true)) return;
          person.route=[];
          person.intent=null;
          person.followTask=null;
          marker=null;
          speak(person,'There’s something in the way.','puzzled',2800);
        }
      }
    } else if(person.intent) {
      const item=person.intent;
      if(map(person).canInteract(person,item)) begin(person,item);
      else if(!goTo(person,map(person).center(item),item)) person.followTask=null;
    } else if(!marker?.until||now>=marker.until) marker=null;
  }

  function interactionLabel(item) {
    return markers.get(item.id)?.getAttribute('aria-label')?.split(' · ')[0]??item.label;
  }

  function hint() {
    const room=active.zone==='house'?House.roomAt(active)?.name??names.house:names[active.zone];
    if(room!==currentRoom) {
      currentRoom=room;
      dom('current-room').textContent=room;
    }
    const closeTo=active.sleeping?null:nearestTask(active);
    if(closeTo?.id!==currentNearby?.id) {
      if(currentNearby) markers.get(currentNearby.id)?.classList.remove('is-near');
      if(closeTo) markers.get(closeTo.id).classList.add('is-near');
      currentNearby=closeTo;
      updateGardenReadout();
    }
    const cast=liveCast(active)?fishing.attempt:null;
    const biting=cast?.phase==='bite';
    const target=active.intent??active.queued?.item;
    const label=active.activity??(active.sleeping?'Wake up or switch characters':cast?(biting?'Reel in':'Watch the bobber'):
      target?interactionLabel(target):closeTo?interactionLabel(closeTo):
      active.rest?'Move to stand up':touchLayout.matches?'Tap the ground to walk':'Click the ground to walk');
    const canInteract=cast?biting:!!closeTo&&(!target||target.id===closeTo.id);
    const prompt=canInteract?(touchLayout.matches?icon('hands'):'<kbd>E</kbd>'):icon('pointer');
    const content=`${prompt}${label}`;
    if(content!==currentHint) {
      currentHint=content;
      stageHint.innerHTML=content;
    }
  }

  function characterAnchor(person) {
    if(chapterProgress.together?.kind==='sit'&&chapterProgress.together.phase==='perform'&&person.zone==='house') {
      const seat=House.diningSeats[person.id];
      return {...House.center(seat),on:seat.target,pose:'sit',seatHeight:13};
    }
    if(routine.dining?.phase==='eat'&&person.zone==='house') {
      const seat=House.diningSeats[person.id];
      return {...House.center(seat),on:seat.target,pose:'sit',seatHeight:13};
    }
    if(person.sleeping) {
      const box=House.byId.bed;
      return {x:box.x+box.w*(person.id==='juju'?.61:.37),y:box.y+box.d*(person.id==='juju'?.52:.69),on:box.id,pose:'sleep'};
    }
    if(person.rest) {
      const {item}=person.rest;
      const [u,v]=item.seat;
      const box=House.byId[item.target];
      return {x:box.x+box.w*u,y:box.y+box.d*v,on:box.id,pose:item.pose,seatHeight:box.type==='sofa'?21:13};
    }
    return {x:person.x,y:person.y};
  }

  function actors() {
    const drawables=people.filter(person=>person.zone===active.zone).map(person => {
      person.still=reduced();
      person.dampCarry=Laundry.held(clothing,person.id).length;
      const householdPose=household.owner()===person&&household.dialog.open?
        ({laundry:'wash',cook:kitchen.job?.step===3?'cook':'prep'})[household.dialog.dataset.mode]:null;
      person.plateCarry=Plates.at(plates,Plates.hand(person.id));
      const pose=person===washOwner&&dishDialog.open?'dishes':householdPose;
      const anchor=characterAnchor(person);
      return {id:person.id,...anchor,
        draw:(ctx,point)=>PeopleArt.draw(ctx,point,person,now,person===active,liveCast(person),{pose,seatHeight:anchor.seatHeight})};
    });
    for(const item of CarryItems.onFloor(carriedItems,active.zone)) {
      drawables.push({id:item.id,x:item.x,y:item.y,draw:(_ctx,point)=>HouseArt.carriedBasket(point.x,point.y,.8,item)});
    }
    if(active.zone==='road') {
      const visit=MerchantNPC.visit(routine.day,timeState.minutes);
      if(visit) {
        const {cart,opacity,step}=visit;
        const draw=(art,arg)=> (ctx,point)=>{
          ctx.save();
          ctx.globalAlpha=opacity;
          art(ctx,point,arg);
          ctx.restore();
        };
        drawables.push({id:'merchant-cart',...cart,draw:draw(HouseArt.merchantCart,step)});
        drawables.push({id:'uncle-ben',...visit.person,draw:draw(MerchantArt.person,{...visit,
          activity:now<merchantWaveUntil&&visit.phase==='open'?'wave':visit.activity,clock:settings.animations&&!reduced()?ambientTime:0})});
      }
    }
    if(active.zone==='garden'&&Lucky.visible(lucky)) {
      if(lucky.stage==='adopted'||lucky.stage==='welcome') {
        const bed=Lucky.home(Repair.doghouseReady(outdoors));
        for(const [index,kind] of ['food','water'].entries()) drawables.push({
          id:`lucky-${kind}-bowl`,x:bed.x+.51+index*.34,y:bed.y+.35,
          draw:(ctx,point)=>LuckyArt.bowl(ctx,point,kind,lucky.bowls[kind]||lucky.activity===(kind==='food'?'eat':'drink')),
        });
      }
      drawables.push({id:'lucky',x:lucky.x,y:lucky.y,
        draw:(ctx,point)=>LuckyArt.dog(ctx,point,lucky,settings.animations&&!reduced()?ambientTime:0)});
    }
    if(active.zone==='garden'&&landlordHere()) {
      drawables.push({...landlordTarget,draw:(ctx,point)=>ChapterArt.oliver(ctx,point,settings.animations&&!reduced()?ambientTime:0)});
    }
    return drawables;
  }

  function updateClock() {
    const {minutes}=timeState;
    const next=GameTime.lightAt(minutes);
    if(light?.id!==next.id) {
      document.querySelector('.sun-mark').innerHTML=icon(next.id);
      dom('period-label').textContent=next.name;
      worldLight.dataset.period=next.id;
    }
    light=next;
    dom('clock').textContent=`Day ${routine.day} · ${GameTime.format(minutes)}`;
    worldLight.style.backgroundColor=light.color;
  }

  function startOvernight(completedDay) {
    if(front.screen()!=='game'||timeState.lastOvernight!==completedDay) return;
    completingDay=true;
    const sleepers=people.filter(person=>person.sleeping);
    const previousMinutes=timeState.minutes;
    stopWalk();
    if(dishDialog.open) dishScene.interrupt();
    if(taskList.dialog.open) taskList.dialog.close();
    if(panels.dialog.open) panels.close();
    if(household.dialog.open) household.close();
    closeHouseGuide();
    if(fishing.attempt) fishing.attempt.suspended=true;
    Plates.returnSetting(plates);
    chapterProgress.together=null;
    openPlot=null;
    washOwner=null;
    pause=false;
    effects=[];
    for(const person of people) {
      person.sleeping=true;
      person.energyNotice=null;
      person.notice=null;
      person.gesture=null;
      person.moving=false;
      person.route=[];
      person.intent=null;
      person.queued=null;
      person.followTask=null;
      person.householdTrip=null;
      person.activity=null;
      person.householdPose=null;
    }
    front.overnight(completedDay,()=>{
      front.game();
      canvas.focus({preventScroll:true});
      if(!saved) save(true);
      if(remindRent()) save();
      else if(story.morning===Repair.facilities.doghouse.day&&!Repair.doghouseReady(outdoors)) {
        speak(active,'The little doghouse needs some care. Let’s get it ready for a friend.',null,6200);
      } else speak(active,`Day ${story.morning} — ${GameTime.title(story.morning)}.`,null,4200);
    });

    GameTime.overnight(timeState,farm,people,completedDay);
    Laundry.tick(clothing,previousMinutes,timeState.minutes);
    routine=DailyRoutine.morning(routine,Laundry.dirty(clothing).length,dishBacklog().total);
    Economy.advanceDay(economy,routine.day);
    Lucky.clock(lucky,routine.day,previousMinutes,timeState.minutes);
    if(kitchen.job) kitchen.job.meal=null;
    Laundry.change(clothing,routine.day);
    refreshOutfits();
    story.morning=routine.day;
    ChapterStory.cross(chapterProgress,routine.day,timeState.minutes,chapterFacts());
    // Keep interrupted work at its saved location and separate manual sleepers at the shared bed.
    for(const person of sleepers) {
      const peer=collisionPeer(person);
      const point=nearbyStandingPoint(person,peer)??starts.find(start=>map(person).canStand(start.x,start.y,peer));
      if(point) Object.assign(person,point);
      person.facing='se';
    }
    updateClock();
    refresh();
    completingDay=false;
    const saved=save();
  }

  function freezeWork(elapsed) {
    for(const person of people??[]) if(person.action) {
      person.action.start+=elapsed;
      person.action.end+=elapsed;
    }
  }

  function liveCast(person) {
    return fishing.attempt?.owner===person.id&&!fishing.attempt.suspended;
  }

  function committed(person) {
    return chapterProgress.together||person.action||(person===active&&(person.route.length||person.intent))||
      (dishDialog.open&&washOwner===person)||(household.manual()&&household.owner()===person);
  }

  function autoWalk(person,target,zone,dt) {
    const tripItem=person.zone===zone?target:WorldScenes.nextPortal(person.zone,zone);
    if(!tripItem) return false;
    const area=map(person);
    const key=person.zone+'-'+tripItem.id;
    if(person.rest||person.sleeping) {
      const point=standingPoint(person);
      if(!point||!leaveRest(person,point)) return false;
    }
    if(area.canInteract(person,tripItem)) {
      person.householdTrip=null;
      person.moving=false;
      const destination=tripItem.to;
      if(!destination) return true;
      const other=pickOther(person);
      const landing=WorldScenes.arrival(destination,tripItem.arrival,
        other.zone===destination&&!other.rest&&!other.sleeping?other:null);
      if(!landing) return false;
      Object.assign(person,landing,{zone:destination});
      if(person===active) {
        fadeWorld();
        setupWorld();
        renderTutorial(true);
        refresh();
      }
      save();
      return false;
    }
    if(person.householdTrip?.key!==key) person.householdTrip={key,path:[],retry:0,failed:0};
    const trip=person.householdTrip;
    if(!trip.path.length) {
      if(now<trip.retry) return false;
      trip.path=area.findPath(person,area.center(tripItem),collisionPeer(person),tripItem)??[];
      trip.retry=now+350;
      trip.failed=trip.path.length?0:trip.failed+1;
    }
    const next=trip.path[0];
    if(!next||dt<=0) return false;
    person.moving=false;
    steer(person,next.x-person.x,next.y-person.y,dt);
    if(Math.hypot(next.x-person.x,next.y-person.y)<.01) trip.path.shift();
    else if(!person.moving) trip.path=[];
    return false;
  }

  function cookWorker() {
    return people.find(person=>person.id==='juju'&&!committed(person)&&!person.sleeping&&!person.rest?.remaining&&!liveCast(person)&&
      CharacterEnergy.canSpend(person,Kitchen.config.energy));
  }

  function emergencyMeal(id) {
    const meal=routine.meals[id];
    if(meal.portions||meal.status==='completed') return;
    meal.recipe='emergency';
    meal.portions=2;
    speak(active,'We’re short on time or ingredients. A simple household meal will do.','worried',3900);
    save();
  }

  function tickKitchen(seconds,dt) {
    const waiting=mealForCooking();
    let job=kitchen.job;
    if(!job&&waiting) {
      const meal=routine.meals[waiting];
      if(Kitchen.fromFridge(kitchen,routine,waiting)) {
        speak(active,`Two portions are ready for ${waiting}.`);
        save();
        return;
      }
      const recipe=Object.keys(Kitchen.recipes).find(id=>Kitchen.canCook(kitchen,foodContext(),id));
      const worker=workerFor(waiting);
      if(recipe&&worker&&startCooking(worker,recipe,'auto',waiting)) job=kitchen.job;
      else if(!recipe||(!worker&&!people.some(person=>CharacterEnergy.canSpend(person,Kitchen.config.energy)))) {
        if(meal.status==='required'||waiting==='breakfast') emergencyMeal(waiting);
        return;
      } else return;
    }
    if(!job) return;
    if(job.mode==='manual'&&household.manual()&&household.owner()?.id===job.worker) {
      if(job.step===3) {
        if(Kitchen.progress(job,seconds)) {
          save();
          openCooking(household.owner());
        } else updateCookProgress(job);
      }
      return;
    }
    if(job.mode==='manual') {
      if(routine.meals[job.meal]?.status!=='required'&&!waiting) return;
      job.mode='auto';
    }
    const worker=people.find(person=>person.id===job.worker);
    const help=job.helper;
    const helper=people.find(person=>person.id===help?.id);
    const sources=Kitchen.pickupLocations(job);
    const remaining=sources.find(place=>!job.fetched.includes(place));
    if(helper&&!committed(helper)&&!helper.rest?.remaining&&!liveCast(helper)) {
      helper.activity='Helping with the meal';
      const goal=help.kind==='table'?mealTable:help.leg==='storage'?(job.source==='fridge'?fridge:pantryFetch):choreById.cook;
      if(autoWalk(helper,goal,'house',dt)) {
        if(help.kind!=='table'&&help.leg==='storage') help.leg='stove';
        else {
          job.helper=null;
          job.helped=true;
          speak(helper,help.kind==='table'?'The table is set.':'The ingredients are ready.','happy',2700);
        }
        save();
      }
    }
    if(committed(worker)||worker.sleeping||worker.rest?.remaining||liveCast(worker)) return;
    if(worker===active&&(keys.size>0||directionTaps.size>0)) return;
    const atStorage=job.step===0&&!!remaining;
    const item=atStorage?(remaining==='fridge'?fridge:pantryFetch):House.cookStand;
    worker.activity=atStorage?'Fetching ingredients':job.meal?`Preparing ${job.meal}`:'Preparing a meal';
    if(!autoWalk(worker,item,'house',dt)) return;
    worker.householdPose=atStorage?'ingredients':'cook';
    if(!atStorage) face(worker,0,-1);
    if(atStorage) {
      job.fetched.push(remaining);
      save();
      if(job.fetched.length<sources.length) return;
    }
    if(Kitchen.progress(job,seconds*(job.helped?1.45:1))) save();
    if(job.step===Kitchen.phases.length) finishCooking();
  }

  function workerFor(meal) {
    const juju=cookWorker();
    if(juju||routine.meals[meal].status!=='required') return juju;
    return people.find(person=>!committed(person)&&!person.sleeping&&!person.rest?.remaining&&!liveCast(person)&&
      CharacterEnergy.canSpend(person,Kitchen.config.energy));
  }

  function beginSharedMeal(id) {
    if(!Plates.ready(plates,Kitchen.config.portions)) return false;
    if(routine.dining||people.some(committed)) {
      speak(active,'Let’s finish what we’re doing, then eat together.');
      return false;
    }
    if(fishing.attempt) fishing.attempt.suspended=true;
    stopWalk();
    for(const person of people) person.householdTrip=null;
    routine.manualGather=false;
    if(routine.requestedMeal===id) routine.requestedMeal=null;
    routine.dining={id,phase:'gather',remaining:Kitchen.config.diningSeconds};
    speak(active,`Let’s head to the table for ${id}.`,null,3900);
    save();
    return true;
  }

  function tickMeals(dt) {
    if(overlayOpen()) return;
    if(!routine.dining) {
      const requested=routine.requestedMeal;
      const id=requested&&routine.meals[requested].portions===Kitchen.config.portions?requested:
        DailyRoutine.readyMeal(routine,timeState.minutes);
      if(!id||!Plates.ready(plates,Kitchen.config.portions)||people.some(committed)) return;
      if(routine.manualGather&&!people.every(person=>person.zone==='house'&&House.canInteract(person,House.diningSeats[person.id]))) return;
      if(!beginSharedMeal(id)) return;
    }
    const dining=routine.dining;
    if(dining.phase==='eat') return;
    const meal=routine.meals[dining.id];
    const arrived=people.filter(person=>{
      person.activity=`Coming home for ${dining.id}`;
      return autoWalk(person,House.diningSeats[person.id],'house',dt);
    });
    meal.attendance=arrived.map(person=>person.id);
    if(people.some(person=>(person.householdTrip?.failed??0)>10)) {
      routine.manualGather=true;
      routine.dining=null;
      for(const person of people) { person.householdTrip=null; person.activity=null; }
      speak(active,'The path is blocked. Clear the way and tap the heart to try again.',null,6500);
      save();
      return;
    }
    if(arrived.length===people.length) {
      if(!Plates.serve(plates,Kitchen.config.portions)) {
        routine.dining=null;
        for(const person of people) person.activity=null;
        save();
        return;
      }
      dining.phase='eat';
      for(const person of people) person.facing=House.byId[House.diningSeats[person.id].target].facing;
      speak(active,`Having ${dining.id} together.`,'happy',4100);
      save();
    }
  }

  function tickEating(seconds) {
    const dining=routine.dining;
    if(dining?.phase!=='eat'||overlayOpen()||pause) return;
    for(const person of people) {
      person.activity=`Eating ${dining.id}`;
      person.householdPose='eat';
    }
    dining.remaining-=seconds;
    if(dining.remaining>0) return;
    if(Plates.setting(plates).length===Kitchen.config.portions&&Kitchen.completeMeal(routine,dining.id,people)) {
      Plates.leaveUsed(plates);
      speak(active,`We finished ${dining.id} together. The used plates are on the table.`,'happy',5200);
      chime();
    } else Plates.returnSetting(plates);
    routine.dining=null;
    for(const person of people) {
      person.activity=null;
      person.householdPose=null;
    }
    refresh();
    save(true);
  }

  function nextMealHint() {
    const next=['lunch','dinner'].find(id=>routine.meals[id].status!=='completed');
    if(!next) return '';
    if(routine.meals[next].portions&&!Plates.ready(plates,Kitchen.config.portions)) return 'Put two clean plates in the cupboard to serve the meal';
    return routine.meals[next].status==='required'?`${next==='lunch'?'Lunch':'Dinner'} is due`:
      `${next==='lunch'?'Lunch':'Dinner'} at ${GameTime.format(DailyRoutine.config.meals[next].at)}`;
  }

  function clockMode() {
    const manual=dishDialog.open||household.manual();
    return GameTime.clockMode({manual,
      blocked:pause||routine.dining?.phase==='eat'||front.dialog.open||panels.dialog.open||taskList.dialog.open||
        (household.dialog.open&&!manual)});
  }

  function scheduled(minutes) {
    const events=DailyRoutine.cross(routine,minutes);
    if(active.zone==='road'&&events.some(id=>id==='merchantOpen'||id==='merchantClose')) updateMarkers();
    for(const event of events) if(['laundry','dishes','lunch','dinner','breakfast'].includes(event)) routine.notices.push(event);
    const changed=ChapterStory.cross(chapterProgress,routine.day,minutes,chapterFacts());
    const present=landlordHere();
    if(present!==landlordPresent) {
      landlordPresent=present;
      if(active.zone==='garden') updateMarkers();
    }
    return !!events.length||changed;
  }

  function showRoutineNotice() {
    if(routine.dining||overlayOpen()||!routine.notices.length) return;
    const isMarket=id=>Object.hasOwn(Economy.marketNotices,id);
    const marketIndex=routine.notices.findIndex(isMarket);
    if(marketIndex>=0&&now>=marketNoticeUntil) {
      const [event]=routine.notices.splice(marketIndex,1);
      marketNotice.hidden=false;
      marketNotice.textContent=Economy.marketNotices[event];
      marketNoticeUntil=now+5800;
      save();
    }
    if(active.action||(active.notice?.until??0)>now) return;
    const choreIndex=routine.notices.findIndex(id=>!isMarket(id));
    if(choreIndex<0) return;
    const [event]=routine.notices.splice(choreIndex,1);
    const laundry=Laundry.dirty(clothing).length;
    const dishesLeft=dishBacklog();
    const text={
      laundry:laundry&&!routine.postponed.includes('laundry')?(routine.laundrySkips>=2?`Laundry is required today. ${laundry} outfits to wash or hang.`:`Laundry time. ${laundry} outfits to wash or hang.`):'',
      dishes:dishesLeft.total&&!routine.postponed.includes('dishes')?
        [dishesLeft.dirty?`Wash ${Plates.label(dishesLeft.dirty)}.`:'',dishesLeft.unstored?`Put away ${Plates.label(dishesLeft.unstored)}.`:''].filter(Boolean).join(' '):'',
      lunch:'It’s lunchtime.',dinner:'Dinner time.',breakfast:'Breakfast is available in the kitchen.',
    }[event];
    if(text) speak(active,text,null,4900);
    save();
  }

  function animate(time) {
    now=time;
    const elapsed=Math.max(0,time-previous);
    const dt=Math.min(.05,elapsed/1000);
    previous=time;
    const screen=front.screen();
    const animated=settings.animations&&!reduced();
    if(animated&&!document.hidden&&(screen!=='game'||!pause)) ambientTime+=dt*1000;
    audio.tick(screen==='game'?active.zone:'cover',screen==='game'?light.id:screen==='overnight'?'night':'sun');
    front.tick(time,animated?ambientTime:0);
    if(screen!=='game'||document.hidden) {
      freezeWork(elapsed);
      requestAnimationFrame(animate);
      return;
    }
    if(GameTime.atMidnight(timeState)) {
      freezeWork(elapsed);
      startOvernight(routine.day);
      requestAnimationFrame(animate);
      return;
    }
    LuckyUI.tick(animated?time:0);
    ChapterUI.tick(animated?ambientTime:0);
    for(const person of people) { person.activity=null; person.householdPose=null; }
    const mode=clockMode();
    tickEating(elapsed/1000);
    const diningPhase=routine.dining?.phase??'';
    if(stage.dataset.meal!==diningPhase) stage.dataset.meal=diningPhase;
    const scheduledActivity=routine.dining?`Sharing ${routine.dining.id}`:
      mode==='slow'?'Time slowed':mode==='paused'?'Time paused':
      kitchen.job?.meal?`Preparing ${kitchen.job.meal}`:nextMealHint();
    const clockNotice=dom('clock-mode');
    if(clockNotice.textContent!==scheduledActivity) clockNotice.textContent=scheduledActivity;
    if(mode!=='paused') {
      const completedDay=routine.day;
      const remaining=Math.max(0,GameTime.midnight(completedDay)-timeState.minutes);
      const rate=GameTime.clockRate(settings.speed,mode);
      const passed=Math.min(remaining,elapsed/1000*rate);
      const seconds=rate?passed/rate:elapsed/1000;
      completingDay=rate>0&&passed>=remaining;
      const prior=timeState.minutes;
      timeState.minutes+=passed;
      const changedSchedule=scheduled(timeState.minutes);
      const changedLuckyClock=Lucky.clock(lucky,routine.day,prior,timeState.minutes);
      const dried=Laundry.tick(clothing,prior,timeState.minutes);
      if(completingDay) freezeWork(elapsed-seconds*1000);
      dishScene.tick(seconds);
      tickFishing(seconds);
      tickRepairs(seconds);
      if(!completingDay) tickLucky(dt,seconds);
      if(Farm.tick(farm,passed)) {
        if(openPlot!==null&&panels.dialog.open) showPlot();
        refresh();
        save();
      }
      let recovered=false;
      for(const person of people) {
        if(CharacterEnergy.tickRest(person,seconds)) {
          ChapterStory.record(chapterProgress,'rest');
          energyNotice(person,`${person.name} is fully rested and ready to work!`,'ready',5500);
          Feelings.express(person.id,'happy',now+2100);
          recovered=true;
        }
        if(person.action&&now>=person.action.end) finishAction(person);
      }
      if(completingDay) {
        startOvernight(completedDay);
        requestAnimationFrame(animate);
        return;
      } else {
        if(chapterProgress.together&&!routine.dining) tickTogether(seconds,dt);
        if(!routine.dining) tickKitchen(seconds,dt);
        tickMeals(dt);
        if(dried) speak(active,`${dried} ${dried===1?'outfit is':'outfits are'} dry at the clothesline.`,null,4200);
        if(recovered||dried||changedSchedule||changedLuckyClock) save();
        showRoutineNotice();
        greetFromCart();
        presentLuckyEvents();
        presentChapterEvents();
        if(!overlayOpen()&&!routine.dining&&!active.activity&&front.screen()==='game') move(active,dt);
      }
      if(time-showClockAt>180) {
        showClockAt=time;
        updateClock();
        const growth=dom('info-body').querySelector('progress');
        if(openPlot!==null&&panels.dialog.open&&growth) growth.value=farm.plots[openPlot].growth;
      }
      if(front.screen()==='game'&&time-savedAt>=30000) save(true);
    } else freezeWork(elapsed);
    if(!saveNotice.hidden&&time>=saveNoticeUntil) saveNotice.hidden=true;
    if(!marketNotice.hidden&&time>=marketNoticeUntil) marketNotice.hidden=true;
    effects=effects.filter(effect=>time-effect.start<(effect.duration??790));
    if(active.moving&&!pause&&!overlayOpen()) viewport.follow(map().project(active.x,active.y,22));
    layoutMarkers();
    viewport.startFrame(context);
    const {width,height}=map().view;
    context.drawImage(backdrops[active.zone],0,0,width,height);
    const washing=people.filter(person=>['dust','stain'].includes(person.action?.item?.category));
    HouseArt.dynamic(context,{done,carriedItems,farm,outdoors,fishing,people,washing,plates,clothing,meal:routine.dining,lamps:light.lamps,merchant:routine.merchant},actors(),marker,
      effects.filter(effect=>effect.zone===active.zone),time,active.zone,light.windows,animated?ambientTime:0);
    hint();
    const cast=liveCast(active)?fishing.attempt:null;
    pondHUD.renderCast(cast,now-active.castAt<450);
    characterHUD.update(people,active,washOwner,now,fishing.attempt);
    drawDialogue();
    requestAnimationFrame(animate);
  }

  function invokeNearby() {
    if(routine.dining) return;
    if(active.sleeping) { wake(active);return; }
    if(liveCast(active)) { reelFish(active); return; }
    const item=nearestTask(active);
    if(item) requestInteraction(item);
    else if(!active.action) speak(active,'Walk closer or choose an object’s marker.',null,2800);
  }

  window.addEventListener('keydown',event => {
    if(front.screen()!=='game'||front.dialog.open||household.dialog.open||event.ctrlKey||event.metaKey||event.altKey) return;
    if(dishDialog.open) return;
    if(panels.dialog.open) {
      if(!event.repeat&&event.code==='KeyI'&&panels.dialog.dataset.panel==='inventory') {
        event.preventDefault();
        panels.close();
      }
      return;
    }
    if(taskList.dialog.open) {
      if(!event.repeat&&event.code==='KeyI') {
        event.preventDefault();
        taskList.dialog.close();
        inventory();
      }
      return;
    }
    if(direction[event.code]) {
      if(event.target?.tagName==='SELECT') return;
      event.preventDefault();
      if(heldOnHandoff.has(event.code)) return;
      closeWorldActions();
      closePond();
      if(document.activeElement!==canvas) canvas.focus({preventScroll:true});
      if(!keys.has(event.code)) directionTaps.add(event.code);
      keys.add(event.code);
      return;
    }
    if(event.repeat) return;
    if(event.code==='KeyQ') switchTo(pickOther().id);
    else if(event.code==='KeyE'&&!pondHUD.isOpen()) invokeNearby();
    else if(event.code==='KeyC') {
      const target=pickOther();
      if(target.zone===active.zone) showCoupleMenu(target);
      else speak(active,`${target.name} is in the ${names[target.zone].toLowerCase()}.`);
    }
    else if(/^Digit[1-6]$/.test(event.code)) {
      const tool=map().tools[Number(event.code.at(-1))-1];
      if(tool) chooseTool(tool.id);
    }
    else if(event.code==='KeyT') toggleTools(toolsTray.hidden,true);
    else if(event.code==='KeyI') inventory();
    else if(event.code==='KeyG') dropShortcut();
    else if(event.code==='Digit0'||event.code==='Numpad0') resetCamera();
    else if(['Equal','Minus','NumpadAdd','NumpadSubtract'].includes(event.code)) {
      viewport.zoomBy(event.code==='Equal'||event.code==='NumpadAdd'?1.25:.8);
    }
    else if(event.code==='Escape') {
      event.preventDefault();
      if(houseGuide.open) closeHouseGuide(true);
      else if(!worldActions.hidden) closeWorldActions(true);
      else if(pondHUD.isOpen()) closePond(true);
      else if(!toolsTray.hidden) toggleTools(false,true);
      else showPause();
    }
    else if(event.code==='Tab'&&!event.shiftKey&&(
      event.target===document.body||event.target===canvas||dom('markers').contains(event.target))) {
      event.preventDefault();
      openTasks();
    }
  });
  window.addEventListener('keyup',event=>{
    keys.delete(event.code);
    heldOnHandoff.delete(event.code);
  });
  window.addEventListener('blur',() => {
    keys.clear();
    heldOnHandoff.clear();
    directionTaps.clear();
  });
  canvas.addEventListener('click',event => {
    if(pause||overlayOpen()) return;
    toggleTools(false);
    closeHouseGuide();
    const art=viewport.toArt(event.clientX,event.clientY);
    const touch=touchLayout.matches||event.pointerType==='touch'||event.pointerType==='pen';
    const characters=people.filter(person=>person.zone===active.zone).map(person=>({id:person.id,...characterAnchor(person)}));
    const id=WorldTargets.characterAt(art,map().project,characters);
    if(id&&id!==active.id) {
      closeWorldActions();
      showCoupleMenu(people.find(person=>person.id===id));
      return;
    }
    if(touch&&id===active.id&&!liveCast(active)) return;
    if(routine.dining) return;
    closeWorldActions();
    if(liveCast(active)) {
      if(fishing.attempt.phase==='bite') reelFish(active);
      return;
    }
    if(active.zone==='road'&&Economy.market(routine.day,timeState.minutes)?.phase==='open') {
      const person=map().project(merchantTarget.x,merchantTarget.y);
      const cart=map().project(WorldScenes.cartRoute.bay.x,WorldScenes.cartRoute.bay.y);
      const overMerchant=Math.abs(art.x-person.x)<18&&art.y>=person.y-65&&art.y<=person.y+4;
      const overCart=Math.abs(art.x-cart.x)<35&&art.y>=cart.y-65&&art.y<=cart.y+8;
      if(overMerchant||overCart) {
        requestInteraction(merchantTarget);
        return;
      }
    }
    if(active.zone==='garden'&&WorldScenes.isPondPoint(art)) {
      requestInteraction(pondInteraction);
      return;
    }
    if(active.zone==='garden'&&Lucky.visible(lucky)) {
      const dog=map().project(lucky.x,lucky.y);
      if(Math.abs(art.x-dog.x)<23&&art.y<=dog.y+4&&art.y>=dog.y-40) {
        requestInteraction(luckyTarget);
        return;
      }
    }
    if(active.zone==='garden'&&landlordHere()) {
      const oliver=map().project(landlordTarget.x,landlordTarget.y);
      if(Math.abs(art.x-oliver.x)<18&&art.y<=oliver.y+4&&art.y>=oliver.y-64) {
        requestInteraction(landlordTarget);
        return;
      }
    }
    closePond();
    const items=WorldTargets.objectAt(art,map(),sceneObjects().filter(item=>item.kind==='plot'||isAvailable(item)));
    if(items[0]?.kind==='plot'&&(selectedTool()==='inspect'||!contextAction(items[0]))) {
      requestInteraction({...items[0],inspectPlot:true});
      return;
    }
    if(items.length>1) {
      showWorldActions(items);
      return;
    }
    if(items.length===1) {
      requestInteraction(items[0]);
      return;
    }
    if(active.action && active.action.pose!=='celebrate') return;
    const position=map().unproject(art.x,art.y);
    if(position.x<0 || position.y<0 || position.x>map().width || position.y>map().depth) return;
    active.queued=null;
    active.followTask=null;
    if(!goTo(active,position)) {
      marker=null;
      speak(active,'That spot is blocked. Try an open part of the floor.','puzzled',3000);
    } else if(touch) marker={...(marker??position),until:now+1050};
  });
  window.addEventListener('pagehide',()=>save());
  document.addEventListener('visibilitychange',()=>{
    const current=performance.now();
    freezeWork(Math.max(0,current-previous));
    previous=current;
    if(document.hidden) save();
  });
  ambientTime=0;
  front.home();
  requestAnimationFrame(animate);
})();
