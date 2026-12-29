'use strict';

(() => {
  VisualPacks.setSceneryActive(false);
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
    speech: '<path d="M4 5h16v11H9l-5 4V5Zm4 5h8M8 13h5"/>',
    map: '<path d="m3 6 6-3 6 3 6-3v15l-6 3-6-3-6 3V6m6-3v15m6-12v15"/>',
    overview: '<path d="M8 4H4v4m12-4h4v4M4 16v4h4m12-4v4h-4"/><circle cx="12" cy="12" r="2"/>',
    focus: '<path d="M3 8V4h4m10 0h4v4m0 8v4h-4M7 20H3v-4M8 16c1-3 7-3 8 0"/><circle cx="12" cy="9" r="2.4"/>',
    pointer: '<path d="M5 3.5v15l4-4 3 6 2-1-3-6h6.4z"/>',
    bed: '<path d="M3 19v-8m18 8v-5a2 2 0 0 0-2-2H9v5m-6 0h18M5 12V8a2 2 0 0 1 2-2h3a2 2 0 0 1 2 2v4m-7 0h4"/>',
    pot: '<path d="M5 11h14v6a3 3 0 0 1-3 3H8a3 3 0 0 1-3-3zm-3 2h3m14 0h3M4 11l2-3h12l2 3M10 8V5h4v3"/>',
    folded: '<path d="M4 9 8 5h8l4 4-4 4H8zm0 0v8l4 3h8l4-3v-8M4 13l4 4h8l4-4m-12 0v7"/>',
    plates: '<ellipse cx="12" cy="9" rx="8" ry="4"/><path d="M4 13c0 2.2 3.6 4 8 4s8-1.8 8-4M4 17c0 2.2 3.6 4 8 4s8-1.8 8-4"/><ellipse cx="12" cy="9" rx="4" ry="1.8"/>',
    mill: '<path d="M5 3h14v4l-4 5v7H9v-7L5 7zM5 21h14M9 15h6m0 1h4v3h-4"/>',
    egg: '<path d="M12 3c-3 0-7 7-7 11a7 7 0 0 0 14 0c0-4-4-11-7-11Z"/>',
    toolkit: '<rect x="3" y="8" width="18" height="12" rx="2"/><path d="M8 8V5h8v3M3 13h18m-11 0v2h4v-2"/>',
    check: '<path d="m4 12 5 5L20 6"/>',
    lock: '<rect x="6" y="10" width="12" height="10" rx="2"/><path d="M9 10V7a3 3 0 0 1 6 0v3m-3 4v2"/>',
    sit: '<path d="M6 10v6h12v-6M8 14V8a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v6M7 16v3m10-3v3"/>',
    sleep: '<path d="M20.2 15A8.2 8.2 0 0 1 9 3.8 8.3 8.3 0 1 0 20.2 15Z"/><path d="M16.5 3v4m-2-2h4m1.5 3v3m-1.5-1.5h3"/>',
    chest: '<path d="M3 9h18v11H3zM3 9l3-5h12l3 5M3 13h18m-11-2h4v4h-4z"/>',
    drop: '<path d="M12 3v9m-3-3 3 3 3-3M4 15h16v5H4z"/>',
    toilet:'<path d="M5 3h7v8H5zM5 11h14c0 5-3 7-8 7H8l-2 3h8M9 6h1"/>',
    bath:'<path d="M4 10h16l-3 10H7zM6 10c0-8 12-8 12 0m-7 4h4m-5 3h5"/>',
    brush:'<path d="M5 20l9-9m-2-2 5-5 3 3-5 5zM12 9l-2-2m5 0-2-2m5 0-2-2"/>',
    bag: '<path d="M5 12h14l1 7H4zM6 12l4-8a2.5 2.5 0 0 1 4.6 1l2.4 7M6 15h12m-10 2h8"/>',
    basket: '<path d="M4 11h16l-2 8H6zM8 11l3-6m5 6-3-6m-5 9v2m4-2v2m4-2v2"/>',
  };
  icons.sickle='<path d="m4 21 6-8m0 0c8 4 13-6 8-10 4 7-2 10-7 6l-1 4Z"/>';
  icons.axe='<path d="m5 21 10-13m-2-3 4-3 4 3-4 7-5-3z"/>';
  icons.grass='<path d="M4 20h16M8 20Q8 10 4 6q5 1 8 9-1-7 2-12 2 6 0 14 2-4 6-6-2 3-3 9"/>';
  const icon = name => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[name]}</svg>`;
  const dom = id => document.getElementById(id);
  const stage=dom('stage');
  const canvas = dom('house');
  const context = canvas.getContext('2d');
  const {maps,names,pondInteraction}=WorldScenes;
  const backdrops={};
  function backdropFor(zone) {
    if(zone!=='road') return backdrops[zone]??=HouseArt.backdrop(zone);
    return null;
  }
  const panels=GamePanels.build();
  const household=HouseholdUI.build();
  const dishDialog=dom('dish-scene');
  const stageHint = dom('stage-hint');
  const toolButtons = new Map();
  const markers = new Map();
  const floorTargets = new Map();
  const farmTargets = new Map();
  const keys = new Set();
  const heldOnHandoff = new Set();
  const directionTaps = new Set();
  const customerTarget=WorldScenes.farmCustomer;
  const morningCustomer=()=>Economy.morningCustomer(economy,timeState.phase);
  const merchantTarget=WorldScenes.maps.garden.objects.find(item=>item.kind==='merchant');
  const luckyTarget={id:'lucky',kind:'pet',label:'Approach the terrier',bubble:42,symbol:'paw',reach:1.05,...Lucky.spots.gate};
  const choreById = Object.fromEntries(Housekeeping.work.map(task => [task.id, task]));
  const restById = Object.fromEntries([...House.rests,...Object.values(House.sharedRests)].map(item=>[item.id,item]));
  const pickup = { id:'pickup-clean-laundry', label:'Pick up clean laundry', target:'wash-tub', bubble:35, kind:'pickup' };
  const chest = { id:'house-storage', label:'Open Main Storage', target:'house-storage', bubble:41, kind:'chest' };
  const nightBed={id:'overnight-bed',label:'Sleep Together',target:'bed',kind:'night',marker:[.90,-.43,67],symbol:'sleep'};
  const mealTable={id:'eat-at-table',target:'dining-table',label:'Dining table',kind:'meal-table',bubble:67,symbol:'heart'};
  const mealDishes={id:'used-dishes',target:'dining-table',label:'Collect used plates',kind:'meal-dishes',bubble:34,symbol:'sponge'};
  const cleanRack={id:'collect-clean-plates',target:'sink',label:'Collect clean plates',kind:'clean-rack',bubble:49,symbol:'sponge'};
  const plateCupboard={id:'plate-cupboard',target:'sink',label:'Open plate cupboard',kind:'plate-cupboard',bubble:27,symbol:'chest'};
  const refillTarget={...pondInteraction,id:'pond-refill',pondAction:'water',label:'Refill watering can',
    pose:'water',energy:0,ms:Farm.watering.refillSeconds*1000};
  const riverFishing=WorldScenes.maps.road.objects.find(item=>item.id==='river-fishing');
  const fishingSpot=zone=>zone==='road'?riverFishing:pondInteraction;
  const fishingTarget={...pondInteraction,id:'pond-fishing',pondAction:'fish',symbol:'rod',bubble:39};
  const bringMeal={id:'bring-meal',target:'stove',kind:'bring-meal',label:'Bring food to the table',symbol:'pot',bubble:65};
  const fridge={id:'food-fridge',target:'pantry',label:'Open refrigerator',kind:'fridge',bubble:85,symbol:'chest'};
  const wardrobe={id:'store-clothes',target:'wardrobe',label:'Put dry clothes away',kind:'wardrobe',bubble:76,symbol:'chest'};
  const starts=[{x:6.04,y:8.91,facing:'se'},{x:8.14,y:4.88,facing:'sw'}];
  const bathroomTasks=Object.values(Bathroom.targets);
  const relaxTogether={id:'relax-on-sofa',label:'Relax Together',kind:'relax',target:'sofa',bubble:64,symbol:'sit'};
  const homeTea={id:'serve-home-tea',label:'Serve tea',kind:'home-tea',target:'tea-table',bubble:55,symbol:'pot'};
  const homeRadio={id:'listen-to-radio',label:'Listen to the radio',kind:'home-radio',target:'radio',bubble:60,symbol:'sit'};
  const indoorLucky={id:'lucky-indoors',kind:'pet',label:'Visit Lucky indoors',bubble:40,symbol:'paw',reach:.95,...Lucky.spots.livingRoom};
  let radioOn=false;
  const collectClothes={...QuickHousekeeping.task('collect-clothes'),bubble:36,symbol:'basket'};
  const houseObjects=[collectClothes,relaxTogether,homeTea,homeRadio,indoorLucky,...bathroomTasks,...Housekeeping.work,bringMeal,...House.rests,nightBed,wardrobe,fridge,mealTable,mealDishes,cleanRack,plateCupboard,Housekeeping.bin,pickup,chest,...WorldScenes.portals.house];
  const district=person=>person?.district??'road';
  const sameArea=(a,b)=>a.zone===b.zone&&(a.zone!=='road'||district(a)===district(b));
  const map=(person=active)=>person.zone==='road'&&district(person)==='road'&&WorldScenes.areaId()!=='road'?
    WorldScenes.baseRoad():maps[person.zone];
  const baseObjects=()=>active.zone==='garden'?[...map().objects.filter(item=>item.kind!=='plot'),fishingTarget,luckyTarget]:map().objects??houseObjects;
  const sceneObjects=()=>[...baseObjects(),...floorTargets.values(),...farmTargets.values()];
  const direction = {
    KeyW: [0,-1], ArrowUp: [0,-1], KeyA: [-1,0], ArrowLeft: [-1,0],
    KeyS: [0,1], ArrowDown: [0,1], KeyD: [1,0], ArrowRight: [1,0],
  };
  const touchLayout=matchMedia('(any-pointer: coarse), (max-width: 1050px) and (max-height: 520px) and (orientation: landscape), (max-width: 1050px) and (orientation: portrait)');
  const viewport=GameViewport.attach(stage,canvas,dom('markers'),House.view,touchLayout,{objectDrag:beginFarmDrag});
  let people, active, done, carriedItems, effects, now, marker, currentNearby, currentRoom, currentHint;
  let villageLife=null,residentMotion=null,villagePets={},villageCareId=null;
  let upgrades, upgradeNoticeUntil=0, production, openStation, economy, slotRevision, lucky, luckyNavigation, luckySceneShown, merchantWaveUntil, chapterProgress, relationship;
  let bedtime, companion, quick, toolSet, farm, outdoors, plantResources, housekeeping, fishing, light, ambientTime, seed, plates, timeState, routine, clothing, kitchen, tutorial, story, washOwner, pause, openPlot, savedAt, showClockAt;
  let bathroom,brushGather,paintBrushing,brushOpened;
  let buildMode=false,farmHover=null,farmLayout,farmEdit=null,farmUndo=null;
  let hoverPlot=null,markerLayoutKey='',catchNotice=null;
  const selectedTool=()=>toolSet[active.id][active.zone];
  const motion=matchMedia('(prefers-reduced-motion: reduce)');
  const settings=GameOptions.read();
  const areaDocs=AreaLayout.initial();
  const roomLamps=Object.fromEntries([...House.rooms.map(({id})=>id),'bathroom'].map(id=>[id,areaDocs[id]?.light]));
  const reduced=()=>settings.reduced||motion.matches;
  const audio=HomeAudio.create(settings);
  const front=HomeEntry.create({backdrops:new Proxy(backdrops,{get:(_,zone)=>backdropFor(zone)}),settings,motion:reduced,onStart:index=>enter(index,null),
    onLoad:loadSlot,onSettings:()=>{audio.unlock();applySettings();}});
  const chime=audio.chime, soundCue=audio.cue;
  let activeSlot=null, completingDay=false, tutorialTarget, tutorialDisplayed, saveNoticeUntil=0;
  const fade=dom('scene-fade');
  const travelLoading=dom('travel-loading');
  let travelTransition=null,areaLoad=null;
  travelLoading.addEventListener('cancel',event=>event.preventDefault());
  const lighting=WorldLighting.controller();
  let fadeAnimation;
  const taskList=DailyTasks.build({icon,onSelect:(zone,task)=>{
    canvas.focus({preventScroll:true});
    selectDaily(zone,task);
  }});
  let previous = performance.now();

  document.querySelector('.sun-mark').innerHTML=icon('sun');
  for(const name of ['pointerdown','click','keydown']) window.addEventListener(name,audio.unlock);
  motion.addEventListener?.('change',applySettings);
  dom('coin-mark').innerHTML=icon('coin');
  dom('energy-mark').innerHTML=icon('heart');
  dom('tasks-mark').innerHTML=icon('tasks');
  dom('drop-symbol').innerHTML=icon('drop');
  dom('drop-item').title='Set down an item (G)';
  dom('inventory-button').innerHTML=`${icon('bag')}<span>Inventory</span>`;
  dom('inventory-button').title='Inventory (I)';
  const toolsToggle=dom('tools-toggle');
  const toolsTray=dom('tools-tray');
  toolsToggle.innerHTML=`${icon('toolkit')}<span>Tools</span>`;
  toolsToggle.title='Manual tools (T)';
  toolsToggle.addEventListener('click',()=>toggleTools());
  dom('pause-button').innerHTML=icon('pause');
  dom('pause-button').title='Pause (Esc)';

  const dishScene=DishScene.build({
    changed:()=>save(),chime,soundCue,
    canWash:()=>washOwner&&Plates.canHandle(washOwner.id)&&CharacterEnergy.canSpend(washOwner,CharacterEnergy.costs.house.dishes),
    charge:()=>spendEnergy(washOwner,CharacterEnergy.costs.house.dishes),
    setPause:value=>{pause=value;},
    racked:lastAtSink=>{QuickHousekeeping.worked(quick,routine.day);refresh();save(lastAtSink);},
    close:()=>{washOwner=null;save();},
  });
  panels.dialog.addEventListener('close',()=>{
    if(panels.dialog.open||dishDialog.open||front.screen()!=='game') return;
    pause=false;
    openPlot=null;
  });
  dom('inventory-button').addEventListener('click', inventory);
  dom('pause-button').addEventListener('click', showPause);
  dom('needs-button').addEventListener('click',()=>{
    stopWalk();
    BathroomUI.needs(household,people);
  });
  household.dialog.addEventListener('close',()=>{
    if(household.dialog.open) return;
    if(paintBrushing||kitchen?.job) save();
    paintBrushing=null;
    brushOpened=null;
    if(bathroom?.privacy) {
      const owner=people.find(person=>person.id===bathroom.privacy.owner);
      Bathroom.leave(bathroom);
      clearBathroomDoor(owner);
      refresh();
      save();
    }
  });
  dom('tasks-button').addEventListener('click',openTasks);
  dom('routine-button').addEventListener('click',showRoutine);
  dom('companion-button').addEventListener('click',showCompanionCommands);
  dom('quick-housekeeping').addEventListener('click',()=>showQuickHousekeeping());
  dom('companion-clean').addEventListener('click',()=>{dom('companion-reminder').hidden=true;showQuickHousekeeping();});
  dom('companion-later').addEventListener('click',()=>{dom('companion-reminder').hidden=true;});
  dom('finance-button').addEventListener('click',showFinances);
  dom('upgrade-mark').innerHTML=icon('hammer');
  dom('upgrade-button').addEventListener('click',()=>{
    if(overlayOpen()) return;
    stopWalk();
    showUpgradeCenter();
  });
  dom('savings-hud').addEventListener('click',showFinances);
  dom('next-phase').addEventListener('click',requestPhaseAdvance);
  const refillControl=dom('watering-status');
  const waterRing=ProgressUI.ring(icon);
  const waterLabel=document.createElement('span');
  refillControl.append(waterRing.element,waterLabel);
  refillControl.addEventListener('click',()=>choosePondAction('water'));
  const activityRings=Object.fromEntries(PeopleArt.profiles.map(({id})=>{
    const ring=ProgressUI.ring(icon);
    ring.element.dataset.worker=id;
    ring.element.hidden=true;
    dom('activity-indicators').append(ring.element);
    return [id,ring];
  }));
  const worldActivityRings=Object.fromEntries(['doghouse','lucky',...Object.keys(WorldScenes.stations)].map(id=>[id,ProgressUI.ring(icon)]));
  for(const [id,ring] of Object.entries(worldActivityRings)) {
    ring.element.dataset.worker=id;
    ring.element.hidden=true;
    dom('activity-indicators').append(ring.element);
  }
  const characterHUD=CharacterHUD.build();
  const portraits=Object.fromEntries(PeopleArt.profiles.map(person=>[person.id,dom(`play-${person.id}`)]));
  for(const [id,button] of Object.entries(portraits)) {
    button.addEventListener('click',event=>{
      switchTo(id);
      if(event.detail>0) canvas.focus({preventScroll:true});
    });
  }
  dom('drop-item').addEventListener('click',dropShortcut);
  dom('bring-shared-meal').addEventListener('click',requestSharedMeal);
  dom('dismiss-catch').addEventListener('click',()=>{catchNotice=null;dom('catch-result').hidden=true;});
  const pondHUD=PondHUD.build({icon,onChoice:choosePondAction,onDismiss:()=>closePond(true),onReel:()=>reelFish(active),onStop:()=>{
    if(!liveCast(active)) return;
    fishing.attempt=null;
    speak(active,'Line reeled in. Ready to cast again.');
    refresh();
    save();
  }});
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
    viewport.reset(map().project(active.x,active.y,23));
  }

  const touchCamera=dom('touch-camera');
  const worldActions=dom('world-actions');
  const actionButtons=dom('world-action-buttons');
  dom('close-world-actions').addEventListener('click',()=>closeWorldActions(true));
  for(const [id,symbol,action] of [
    ['zoom-in','plus',()=>viewport.zoomBy(1.25,map().project(active.x,active.y))],
    ['zoom-out','minus',()=>viewport.zoomBy(.8,map().project(active.x,active.y))],
    ['focus-character','focus',()=>viewport.focus(map().project(active.x,active.y,23))],
    ['zoom-overview','map',()=>viewport.overview()],
    ['zoom-reset','overview',resetCamera],
  ]) {
    const button=dom(id);
    button.innerHTML=icon(symbol);
    button.addEventListener('click',action);
  }

  function updateTouchLayout() {
    const outdoor=active?.zone==='garden'||active?.zone==='road';
    touchCamera.hidden=!touchLayout.matches&&!outdoor;
    dom('focus-character').hidden=!outdoor;
    const village=active?.zone==='road';
    for(const id of ['zoom-in','zoom-out','zoom-reset']) dom(id).hidden=!touchLayout.matches&&!village;
    dom('zoom-overview').hidden=!village;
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

  function save(notify=false,changes={}, {charge,needs:updatedNeeds}={},fresh=false) {
    if(activeSlot===null||!people||completingDay) return false;
    savedAt=now;
    const revision=LocalGame.commit(activeSlot,{chapter:1,done:[...done],farm,outdoors,plantResources,relationship,housekeeping,fishing,plates,economy,production,upgrades,bathroom,farmLayout,
      lucky,villagePets,chapterProgress,merchant:MerchantNPC.visit(routine.day,timeState.minutes,timeState.phase),
      time:{...timeState,period:GameTime.lightAt(timeState.minutes).id,speed:settings.speed},routine,laundryState:clothing,kitchen,tutorial,story,seed,toolSet,carriedItems,bedtime,companion,quick,active:active.id,
      people:Object.fromEntries(people.map(({id,x,y,facing,zone,energy,needs,action,rest,sleeping,maxEnergy,district})=>[id,{x,y,facing,zone,district,
        energy:charge?.person.id===id?CharacterEnergy.clampFor({maxEnergy},energy-charge.cost):energy,
        needs:updatedNeeds?.[id]??(charge?.person.id===id?needsAfterWork(needs,charge.cost):needs),sleeping,
        action:action?.item&&!action.quick&&(zone==='house'||action.item.kind==='terrain-obstacle'||action.item===refillTarget)?{id:action.item.id,remaining:Math.max(0,action.end-now),duration:action.duration,farmingReduction:action.farmingReduction,waterLimit:action.waterLimit,companion:action.companion===true}:undefined,
        rest:rest?{id:rest.item.id,remaining:rest.remaining,target:rest.target}:undefined}])),...changes},slotRevision,{fresh});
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

  async function enter(index,stored) {
    if(areaLoad) return;
    await VillageTerrain.preloadGround();
    // The title screen may already have cached the fallback yard.
    delete backdrops.garden;
    const record=WorldScenes.recoverLocation(stored?.people?.[stored?.active??'juju'],stored?.active==='thithi'?1:0);
    const district=WorldScenes.savedDistrict(record);
    const id=district??(Object.hasOwn(maps,record?.zone)?record.zone:'house');
    if(district||record&&Number.isFinite(record.x)&&Number.isFinite(record.y)) {
      try {
        const data=await (areaLoad=WorldScenes.prepareArea(id,record));
        backdropFor(district?'road':id);
        changeArea(district??'road',data);
      } catch {
        // Keep the original slot recoverable if its destination is unavailable.
        dom('save-notice').textContent='The saved area could not load. Try opening the slot again.';
        dom('save-notice').hidden=false;
        return;
      } finally {areaLoad=null;}
    } else changeArea('road');
    activeSlot=index;
    slotRevision=stored?stored.slotRevision:LocalGame.revision(index);
    if(panels.dialog.open) panels.close();
    stage.hidden=false;
    front.game();
    reset(stored);
    save(!stored||stored.version<LocalGame.version,{},{},!stored);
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
    villageLife=null;
    residentMotion=null;
    villagePets=stored?.villagePets??{};
    radioOn=false;
    now=performance.now();
    previous=now;
    bathroom=stored?.bathroom??Bathroom.restore(null);
    bedtime=stored?.bedtime??Bedtime.initial();
    companion=stored?.companion??Companion.initial();
    const savedDay=stored?.time?.lastOvernight??1;
    quick=stored?.quick??QuickHousekeeping.initial(savedDay);
    economy=stored?.economy??Economy.initial(savedDay);
    production=stored?.production??Production.initial();
    upgrades=stored?.upgrades??Upgrades.initial();
    dom('upgrade-notice').hidden=true;
    openStation=null;
    WorldScenes.setEquipment(economy);
    dom('companion-reminder').hidden=true;
    brushGather=null;
    paintBrushing=null;
    brushOpened=null;
    House.setPrivacy(false);
    farm=stored?.farm??Farm.initial(Farm.startingPlots);
    farm.waterCapacity=Upgrades.value(upgrades,'watering');
    Farm.convertTerrain(farm);
    Farm.setField(farm);
    farmLayout=stored?.farmLayout??{positions:{}};
    WorldScenes.setFarmLayout(farmLayout.positions);
    HouseArt.refreshGardenDepth();
    farmUndo=null;
    outdoors=stored?.outdoors??OutdoorProgress.initial();
    const occupied=new Set();
    done=new Set(stored?.done);
    housekeeping=Housekeeping.restore(stored?.housekeeping,done);
    Housekeeping.morning(housekeeping,stored?.time?.lastOvernight??1);
    carriedItems=stored?.normalizedItems?stored.carriedItems:CarryItems.restore(stored,done);
    people=PeopleArt.profiles.map((profile,index)=>{
      const record=WorldScenes.recoverLocation(stored?.people?.[profile.id],index);
      const zone=Object.hasOwn(maps,record?.zone)?record.zone:'house';
      const savedArea=WorldScenes.savedDistrict(record);
      const inactive=savedArea&&savedArea!==WorldScenes.areaId();
      const nav=zone==='road'&&!savedArea?WorldScenes.baseRoad():maps[zone];
      const positionForDistrict=()=>inactive?{x:record.x,y:record.y}:
        nav.nearbyStanding(record,null,2)??nav.nearbyStanding({x:nav.minX+nav.width/2,y:nav.minY+nav.depth/2},null,8);
      let position=(savedArea?positionForDistrict():WorldScenes.restorePoint(zone,record,stored?.legacyGarden,null,nav))??starts[index];
      const stats=Upgrades.character(upgrades,profile.id);
      const energy=CharacterEnergy.clampFor(stats,record?.energy);
      const needs=PersonalNeeds.restore(record?.needs);
      const facing=['sw','se','nw','ne'].includes(record?.facing)?record.facing:starts[index].facing;
      const legacy=stored?.version<3 && !record?.rest;
      const stationId=legacy?record?.action?.id:record?.rest?.id;
      const station=zone==='house'&&Object.hasOwn(restById,stationId)?restById[stationId]:null;
      const sleeping=bedtime.occupants.includes(profile.id)&&zone==='house'&&House.canInteract(position,House.sleepPlaces[profile.id]);
      if(!sleeping) bedtime.occupants=bedtime.occupants.filter(id=>id!==profile.id);
      let rest=null;
      if(!sleeping&&station&&!occupied.has(station.id)) {
        const route=House.canInteract(position,station)?[]:House.findPath(position,House.center(station),null,station);
        if(route) {
          rest=legacy?CharacterEnergy.startRest(station,energy,stats):CharacterEnergy.restoreRest(station,energy,record.rest,stats);
          if(rest) {
            position=route.at(-1)??position;
            occupied.add(station.id);
          }
        }
      }
      const clearing=zone==='garden'&&typeof record?.action?.id==='string'&&record.action.id.startsWith('clear-field-')?
        FarmTerrain.cells[record.action.id.slice(6)]?.obstacle:null;
      const houseAction=zone==='house'&&Object.hasOwn(choreById,record?.action?.id)?choreById[record.action.id]:null;
      const refill=zone==='garden'&&record?.action?.id===refillTarget.id&&!occupied.has(refillTarget.id)&&
        !Farm.waterStatus(farm).full&&maps.garden.canInteract(position,refillTarget)?refillTarget:null;
      const item=refill??clearing??houseAction;
      const pending=refill|| (clearing?!FarmTerrain.open(farm.terrain,clearing.tile)&&maps.garden.canInteract(position,clearing)&&
        ContextActions.owns(clearing.tool,{tools:maps.garden.tools,hammer:outdoors.hammer}):
        houseAction&&!Housekeeping.cleaned(houseAction,done,housekeeping));
      const remaining=record?.action?.remaining;
      const farmingReduction=Number.isFinite(record?.action?.farmingReduction)?record.action.farmingReduction:0;
      const cost=clearing?CharacterEnergy.farmCost(item.energy,farmingReduction):item?.energy;
      const resume=!sleeping&&!rest&&item&&!['dishes','laundry','cook'].includes(item.id)&&pending&&energy>=cost&&
        Number.isFinite(remaining)&&remaining>=0&&
        (item.id!=='fold'||CarryItems.held(carriedItems,profile.id).some(entry=>entry.kind==='laundry'));
      if(resume&&refill) occupied.add(refillTarget.id);
      const duration=resume&&Number.isFinite(record.action.duration)?Math.max(100,Math.min(30000,record.action.duration)):item?.ms;
      const timeLeft=resume?Math.min(duration,remaining):0;
      const action=resume?{item,pose:item.pose,duration,start:now+timeLeft-duration,end:now+timeLeft,
        farmingReduction,waterLimit:refill?record.action.waterLimit??Farm.watering.capacity:undefined,
        companion:record?.action?.companion===true}:null;
      return {...profile,...position,...stats,...CharacterVisual.freshMotion(),zone,district:savedArea,facing,energy,needs,
        carried:[],action,rest,sleeping};
    });
    if(bathroom.soak) {
      const bather=people.find(person=>person.id===bathroom.soak.owner);
      if(bather?.zone==='house'&&!bather.sleeping&&House.canInteract(bather,Bathroom.bathingSpot)) setBathPose(bather);
      else bathroom.soak=null;
    }
    const [first,second]=people;
    if(sameArea(first,second) && (first.zone!=='road'||district(first)===WorldScenes.areaId()) && !first.rest && !second.rest && !first.sleeping && !second.sleeping && !map(second).canStand(second.x,second.y,first)) {
      const nearby=WorldScenes.restorePoint(second.zone,second,false,first);
      if(nearby) Object.assign(second,nearby);
      else Object.assign(second,starts.find(point=>map(second).canStand(point.x,point.y,first)));
    }
    active=people.find(person=>person.id===stored?.active)??people[0];
    if(!stored) farm.money=Economy.config.startingMoney;
    for(const person of people) {
      const repair=Repair.jobFor(outdoors,person.id);
      if(repair&&person.zone==='garden') setRepairPose(person,...repair);
    }
    fishing=stored?.fishing??Fishing.initial();
    Economy.prepareVillage(economy,savedDay,{fishing});
    Economy.noteCityMilestone(economy,farm.money);
    catchNotice=null;
    dom('catch-result').hidden=true;
    if(fishing.attempt&&!fishing.attempt.suspended&&!people.some(person=>person.id===fishing.attempt.owner&&
      person.zone===(fishing.attempt.zone??'garden')&&maps[person.zone].canInteract(person,fishingSpot(person.zone)))) fishing.attempt.suspended=true;
    plates=stored?.plates??Plates.initial();
    seed=Object.hasOwn(Farm.catalog,stored?.seed)?stored.seed:'chili';
    toolSet=Object.fromEntries(people.map(person=>[person.id,Object.fromEntries(
      Object.entries(maps).map(([zone,{tools}])=>{
        const previous=stored?.toolSet?.[person.id]?.[zone]??stored?.toolSet?.[zone];
        return [zone,tools.some(entry=>entry.id===previous&&ContextActions.canEquip(person.id,previous,!!farm.terrain)&&(entry.id!=='rod'||fishing.rod)&&(entry.id!=='hammer'||outdoors.hammer))?previous:'hands'];
      })
    )]));
    timeState=GameTime.world(stored?.time);
    routine=DailyRoutine.restore(stored?.routine,timeState);
    if(Economy.installed(economy,'chickenCoop')&&!production.coop.lastDay) Production.coopMorning(production,routine.day,true);
    if(production.coop.cleaning) {
      const cleaner=people.find(person=>person.id===production.coop.cleaning.owner);
      if(Economy.installed(economy,'chickenCoop')&&cleaner?.zone==='garden'&&!cleaner.action) setCoopCleaningPose(cleaner);
      else production.coop.cleaning=null;
    }
    plantResources=stored?.plantResources??PlantResources.restore(null,WorldScenes.plants,routine.day);
    relationship=stored?.relationship??Relationships.restore(null,routine.day);
    clothing=stored?.laundryState??Laundry.restore(null,routine.day);
    kitchen=stored?.kitchen??Kitchen.initial();
    refreshOutfits();
    tutorial=stored?.tutorial??Onboarding.initial();
    story={introSeen:true,luckyAdopted:false};
    chapterProgress=stored?.chapterProgress??ChapterStory.initial();
    lucky=stored?.lucky??Lucky.initial();
    if(stored?.version<28&&lucky.activity==='sleep'&&Math.hypot(lucky.x-10.61,lucky.y-16.92)<.3)
      Object.assign(lucky,Lucky.spots.doghouse);
    if(Lucky.visible(lucky)) Object.assign(lucky,FarmLayout.closest(maps.garden,lucky)??Lucky.spots.porch);
    story.luckyAdopted=lucky.stage==='adopted';
    Lucky.scheduleRescue(lucky,routine.day,farm.money);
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
    lighting.reset();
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
      if(person.outfitId) VisualPacks.warmWardrobe();
    }
  }

  function showRoutine() {
    toggleTools(false);
    closeWorldActions();
    stopWalk();
    const dishes=dishBacklog();
    const juju=people[0];
    const route=(task,owner=active)=>()=>{
      household.close();
      if(owner!==active) switchTo(owner.id);
      selectDaily('house',task);
    };
    const plateActions=[];
    if(dishes.table) plateActions.push(['Juju · collect table plates',route(mealDishes,juju)]);
    if(dishes.rack) plateActions.push(['Juju · collect clean plates',route(cleanRack,juju)]);
    if(dishes.cleanJuju) plateActions.push(['Juju · put clean plates away',route(plateCupboard,juju)]);
    household.schedule({state:routine,laundry:Laundry.dirty(clothing).length,bedtime:showBedtime,dishes,minutes:timeState.minutes,
      cupboard:Plates.at(plates,'cupboard').length,owned:plates.items.length,plateActions,canWash:dishes.dirty>0,
      mealStatus:id=>routine.meals[id]?planStatus(id):null,
      skip:kind=>{
        if(!routine.postponed.includes(kind)) routine.postponed.push(kind);
        save(true);
        showRoutine();
      },
      wash:()=>{household.close();openCleaningChoice(choreById.laundry);},
      washDishes:()=>{household.close();openCleaningChoice(choreById.dishes);},
    });
  }

  function openTasks() {
    toggleTools(false);
    closeWorldActions();
    stopWalk();
    taskList.open(active.zone);
  }

  const handItems=(person,items=carriedItems,fish=fishing)=>CarryItems.inHands(items,fish,person.id);
  const handOccupied=person=>handItems(person).length>0||Plates.at(plates,Plates.hand(person.id)).length>0||
    Laundry.held(clothing,person.id).length>0||person.id==='juju'&&kitchen.ready?.place==='hand';
  const partnerAvailable=person=>!person.action&&!person.sleeping&&!person.rest?.remaining&&!liveCast(person)&&
    bathroom.privacy?.owner!==person.id&&!mealBusy()&&!togetherBusy(person)&&!(person.id==='juju'&&(kitchen.gift||kitchen.job||kitchen.ready?.requested||kitchen.ready?.delivery));
  const transferFailure=message=>({ok:false,message});

  function inventory() {
    toggleTools(false);
    closeWorldActions();
    stopWalk();
    showFoodStorage('bag',active);
  }

  function dropShortcut() {
    const inHand=handItems(active)[0];
    if(inHand) dropItem(inHand);
    else speak(active,'Your hands are free.');
  }

  function dropItem(item) {
    if(Kitchen.reservedGift(kitchen,item.id)||!partnerAvailable(active))
      return transferFailure('Finish or cancel the current activity first.');
    const from=standingPoint(active);
    const point=from&&CarryItems.dropPoint(map(),from,collisionPeer(active),CarryItems.onFloor(carriedItems,active.zone,fishing),active.facing);
    if(!point) {
      const message='I need a clearer spot to put this down.';
      speak(active,message);
      return transferFailure(message);
    }
    if(!leaveRest(active,from)) return transferFailure('I need room to stand up.');
    stopWalk();
    const result=commitEconomy(({carriedItems:items,fishing:fish})=>{
      const record=CarryItems.find(items,fish,item.id);
      return record&&CarryItems.drop(items,fish,record,active.id,active.zone,point)?
        {ok:true,message:`${CarryItems.label(record)} is on the ground.`}:transferFailure('This item is already somewhere else.');
    });
    speak(active,result.message,result.ok?null:'puzzled');
    return result;
  }

  function openStorage() {
    showFoodStorage('pantry',active);
  }

  function showPause() {
    closeFarmEdit();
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
    stopBrushGather();
    closeWorldActions();
    closePond();
    active.route=[];
    active.intent=null;
    active.queued=null;
    active.followTask=null;
    active.moving=false;
    active.running=false;
    resetLocomotion(active);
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
    if(open&&(overlayOpen()||mealBusy())) return;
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
    if(item===pickup) return House.project(center.x+.55,center.y+.76,item.bubble);
    if(item===mealDishes) return House.project(center.x+.60,center.y+.38,item.bubble);
    if(item===cleanRack) return House.project(center.x+.95,center.y-.14,item.bubble);
    if(item===plateCupboard) return House.project(center.x+.59,center.y+.53,item.bubble);
    if(item.prop) {
      const prop=House.byId[item.prop];
      return House.project(prop.x+prop.w/2,prop.y+prop.d/2,item.bubble);
    }
    if(item===fishingTarget) return map().project(center.x+.65,center.y+.45,item.bubble);
    if(item.repair==='shed') return map().project(center.x+.79,center.y-.23,item.bubble);
    return map().project(center.x,center.y,item.bubble);
  }
  function setupWorld() {
    map().prepare?.();
    backdropFor(active.zone);
    CharacterPackPoses.warmScene(active.zone);
    const point=map().project(active.x,active.y,20);
    const scene=map();
    if(active.zone==='garden'||active.zone==='road') {
      // Project the walkable tile rectangle independently of the panorama.
      const {minX,minY,width,depth}=scene;
      const north=scene.project(minX,minY);
      const east=scene.project(minX+width,minY);
      const west=scene.project(minX,minY+depth);
      const south=scene.project(minX+width,minY+depth);
      const bounds={x:(east.x+west.x)/2,y:(north.y+south.y)/2,
        width:east.x-west.x,height:south.y-north.y};
      viewport.setView({...scene.view,bounds,overview:bounds,outdoor:true,
        groundBounds:{minX,minY,maxX:minX+width,maxY:minY+depth,
          tileX:(east.x-north.x)/width,tileY:(east.y-north.y)/width}},point);
    } else viewport.setView(scene.view);
    setRoomView();
    closeHouseGuide();
    toggleTools(false);
    houseGuide.hidden=active.zone!=='house';
    const focused=document.activeElement;
    const focusWorld=dom('tools').contains(focused)||dom('markers').contains(focused);
    stage.dataset.zone=active.zone;
    stage.dataset.playArea=active.district??active.zone;
    updateTouchLayout();
    dom('tools').replaceChildren();
    dom('markers').replaceChildren();
    toolButtons.clear();
    markers.clear();
    floorTargets.clear();
    farmTargets.clear();
    setBuildMode(false);
    closeFarmEdit();
    dom('farm-edit').hidden=active.zone!=='garden';
    dom('farm-build').hidden=active.zone!=='garden';
    if(active.zone==='garden') Object.assign(luckyTarget,{x:lucky.x,y:lucky.y});
    currentNearby=null;
    currentRoom=null;
    currentHint=null;
    hoverPlot=null;
    stageHint.innerHTML=`${icon('pointer')}${touchLayout.matches?'Tap the ground to walk':'Click the ground to walk'}`;
    const descriptions={
      house:'Isometric house with a bedroom, living room, kitchen and laundry area',
      garden:'Myanmar homestead with a raised wooden house, expandable farm fields and a lotus pond',
      road:'Walkable Myanmar village with residential lanes, a workshop, tea shop and market',
    };
    const location=WorldScenes.labelFor(active.district??active.zone);
    canvas.setAttribute('aria-label',active.district?location:descriptions[active.zone]);
    dom('markers').setAttribute('aria-label',`${location} interactions`);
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

  function updateFarmMarkers() {
    if(active.zone!=='garden') return;
    const deliveries=Object.values(WorldScenes.stations).filter(item=>FarmLayout.isPending(item,economy)).length;
    dom('farm-edit-count').hidden=!deliveries;
    dom('farm-edit-count').textContent=deliveries;
    const available=new Map();
    for(const cell of Object.values(FarmTerrain.cells)) {
      const record=FarmTerrain.record(farm.terrain,cell.id);
      const item=cell.obstacle&&!record?.cleared?cell.obstacle:record?.plot?cell.target:null;
      if(item) available.set(item.id,item);
    }
    for(const id of farmTargets.keys()) if(!available.has(id)) {
      markers.get(id)?.remove();
      markers.delete(id);
      farmTargets.delete(id);
    }
    for(const [id,item] of available) if(!farmTargets.has(id)) {
      farmTargets.set(id,item);
      addMarker(item);
    }
  }

  function setBuildMode(enabled) {
    buildMode=enabled&&active.zone==='garden';
    farmHover=null;
    stage.dataset.buildMode=String(buildMode);
    markerLayoutKey='';
    dom('farm-build').setAttribute('aria-pressed',String(buildMode));
    dom('farm-build-help').hidden=!buildMode;
  }

  dom('farm-build').addEventListener('click',()=>{
    closeWorldActions();
    closePond();
    toggleTools(false);
    closeFarmEdit();
    setBuildMode(!buildMode);
    canvas.focus({preventScroll:true});
  });

  const editObject=dom('farm-edit-object');
  const editStatus=dom('farm-edit-status');
  const editConfirm=dom('farm-edit-confirm');
  const editUndo=dom('farm-edit-undo');
  dom('farm-edit-symbol').innerHTML=icon('hammer')+icon('pointer');

  function closeFarmEdit() {
    farmEdit=null;
    stage.dataset.farmEdit='false';
    dom('farm-edit').setAttribute('aria-pressed','false');
    dom('farm-edit-controls').hidden=true;
  }

  function farmEditLabel(item) {
    if(item.equipment) return Economy.equipment[item.equipment].name;
    if(item.species) return PlantResources.species[item.species].name;
    if(item.kind==='plot') return 'Cultivated tile';
    const labels={cottage:'Main house',pond:'Fish pond',storage:'Garden storage',doghouse:'Lucky’s doghouse',
      'tool-rack':'Storage shed','farm-market':'Merchant pullout','yard-gate':'Village Road entrance'};
    return labels[item.id]??item.id.replaceAll('-',' ');
  }

  function editChoices() {
    return [...Object.values(WorldScenes.movable).filter(item=>FarmLayout.owns(item,economy)||FarmLayout.isPending(item,economy)),
      WorldScenes.cottage,WorldScenes.pond,maps.garden.byId.storage,maps.garden.byId['tool-rack'],
      ...WorldScenes.portals.garden.filter(item=>item.to==='road'),merchantTarget];
  }

  function refreshEditChoices() {
    editObject.replaceChildren(new Option('Select an object',''));
    for(const item of editChoices()) {
      const suffix=FarmLayout.isPending(item,economy)?' · Delivery':WorldScenes.movable[item.id]?'':' · Fixed';
      editObject.append(new Option(farmEditLabel(item)+suffix,item.id));
    }
  }

  function openFarmEdit() {
    if(active.zone!=='garden'||overlayOpen()||pause||mealBusy(active)||bedtime.day!==null||liveCast(active)) return;
    if(farmEdit) { closeFarmEdit();return; }
    closePond();
    closeWorldActions();
    toggleTools(false);
    stopWalk();
    setBuildMode(false);
    farmEdit={selected:null,preview:null,reason:'',install:false};
    stage.dataset.farmEdit='true';
    dom('farm-edit').setAttribute('aria-pressed','true');
    dom('farm-edit-controls').hidden=false;
    refreshEditChoices();
    updateFarmEdit();
    canvas.focus({preventScroll:true});
  }

  function selectEditItem(item) {
    if(!farmEdit) return;
    const install=FarmLayout.isPending(item,economy);
    Object.assign(farmEdit,{selected:item,preview:null,reason:'',install});
    editObject.value=item?.id??'';
    if(install) previewFarmMove(FarmLayout.snap(item.x+item.w/2,item.y+item.d/2,item));
    else updateFarmEdit();
  }

  function editBusy(item) {
    return people.some(person=>{
      const actions=[person.action?.item,person.intent,person.queued?.item];
      return actions.some(action=>action&&(action.target===item.id||action.plant===item.id));
    })||item.id==='doghouse'&&!!(outdoors.repairs.doghouse||lucky.action)||
      item.equipment==='chickenCoop'&&!!production.coop.cleaning;
  }

  function editProblem(item,point,install,routes=true) {
    return FarmLayout.validate(item.id,point,{positions:farmLayout.positions,economy,
      farm:{terrain:farm.terrain,cleared:outdoors.cleared},people:people.filter(person=>person.zone==='garden'),
      loose:CarryItems.onFloor(carriedItems,'garden',fishing),busy:editBusy(item),install,routes});
  }

  function previewFarmMove(position,routes=true) {
    const {selected,install}=farmEdit;
    if(!selected||!WorldScenes.movable[selected.id]) return;
    if(!routes&&farmEdit.preview?.x===position.x&&farmEdit.preview?.y===position.y) return;
    farmEdit.preview={...selected,...position,blocks:()=>true};
    farmEdit.reason=editProblem(selected,position,install,routes);
    updateFarmEdit();
  }

  function updateFarmEdit() {
    if(!farmEdit) return;
    const {selected,preview,reason,install}=farmEdit;
    const movable=selected&&WorldScenes.movable[selected.id];
    editStatus.textContent=!selected?'Select an object on the farm or choose one above.':
      !movable?`${farmEditLabel(selected)} is fixed.`:reason||(!preview?'Tap a new spot or drag the object.':
        install?'Ready to install.':'Ready to move.');
    editStatus.dataset.invalid=String(!!reason);
    editConfirm.textContent=install?'Install':'Confirm';
    editConfirm.disabled=!preview||!!reason||!install&&selected.x===preview.x&&selected.y===preview.y;
    editUndo.disabled=!farmUndo;
  }

  function commitFarmMove(item,point,install=false,undo=false) {
    const reason=editProblem(item,point,install);
    if(reason) {
      farmEdit.reason=reason;
      if(undo) editStatus.textContent=reason;
      else updateFarmEdit();
      return;
    }
    const previous={x:item.x,y:item.y};
    const layout={positions:{...farmLayout.positions,[item.id]:{x:point.x,y:point.y}}};
    const ledger=install?structuredClone(economy):economy;
    if(install&&!Economy.installEquipment(ledger,item.equipment,routine.day)) return;
    const yard=WorldScenes.farmNavigation(layout.positions,ledger,farm.terrain);
    const moveSleeper=item.id==='doghouse'&&Lucky.insideDoghouse(lucky,Repair.doghouseReady(outdoors));
    const newLucky=structuredClone(lucky);
    if(moveSleeper) Object.assign(newLucky,WorldScenes.doghouseFoot({...item,...point}));
    else if(Lucky.visible(lucky)) Object.assign(newLucky,FarmLayout.closest(yard,lucky)??Lucky.spots.porch);
    const nextProduction=install&&item.equipment==='chickenCoop'?structuredClone(production):production;
    if(nextProduction!==production) Production.coopMorning(nextProduction,routine.day,true);
    if(!save(false,{farmLayout:layout,economy:ledger,lucky:newLucky,production:nextProduction})) {
      editStatus.textContent='The layout could not be saved. Your original position is safe.';
      return;
    }
    farmLayout=layout;
    economy=ledger;
    production=nextProduction;
    WorldScenes.setEquipment(economy);
    WorldScenes.setFarmLayout(layout.positions);
    HouseArt.refreshGardenDepth();
    markerLayoutKey='';
    lucky=newLucky;
    luckyNavigation=Lucky.navigation();
    for(const person of people.filter(entry=>entry.zone==='garden')) {
      person.route=[];
      person.quickTrip=null;
      person.householdTrip=null;
      if(!person.action) {person.intent=null;person.queued=null;}
    }
    if(!install) farmUndo=undo?null:{item,point:previous};
    refreshEditChoices();
    selectEditItem(item);
    refresh();
    save();
    editStatus.textContent=install?`${farmEditLabel(item)} installed.`:undo?'Previous position restored.':`${farmEditLabel(item)} moved.`;
    chime();
  }

  dom('farm-edit').addEventListener('click',openFarmEdit);
  dom('farm-edit-cancel').addEventListener('click',()=>{closeFarmEdit();canvas.focus({preventScroll:true});});
  editObject.addEventListener('change',()=>selectEditItem(editChoices().find(item=>item.id===editObject.value)??null));
  editConfirm.addEventListener('click',()=>{
    if(farmEdit&&!editConfirm.disabled) commitFarmMove(farmEdit.selected,farmEdit.preview,farmEdit.install);
  });
  editUndo.addEventListener('click',()=>{if(farmEdit&&farmUndo) commitFarmMove(farmUndo.item,farmUndo.point,false,true);});

  const editArt=event=>viewport.toArt(event.clientX,event.clientY);
  function hitFarmEdit(art) {
    const choices=editChoices().filter(item=>!FarmLayout.isPending(item,economy));
    const hit=WorldTargets.objectAt(art,maps.garden,choices.map(item=>({
      id:item.id,target:maps.garden.byId[item.id]?item.id:undefined,x:item.x,y:item.y,
    })))[0];
    if(hit) return choices.find(item=>item.id===hit.id);
    if(WorldScenes.isPondPoint(art)) return WorldScenes.pond;
    const {x,y}=maps.garden.unproject(art.x,art.y);
    const cell=FarmTerrain.targetAt(x,y);
    return cell&&FarmTerrain.record(farm.terrain,cell.id)?.plot?{...cell,kind:'plot'}:null;
  }

  function farmEditClick(event) {
    const art=editArt(event);
    const item=hitFarmEdit(art);
    const {selected}=farmEdit;
    if(!selected||!WorldScenes.movable[selected.id]||item===selected) {
      if(item) selectEditItem(item);
      return;
    }
    const {x,y}=maps.garden.unproject(art.x,art.y);
    previewFarmMove(FarmLayout.snap(x,y,selected));
  }

  function beginFarmDrag(event) {
    if(!farmEdit||event.target!==canvas||event.altKey) return null;
    const edit=farmEdit;
    const {selected,preview,reason}=edit;
    if(!WorldScenes.movable[selected?.id]) return null;
    const art=editArt(event);
    const overPreview=preview&&WorldTargets.inFootprint(art,maps.garden.project,{
      ...preview,z:WorldTargets.heights[preview.type]??35,
    });
    if(!overPreview&&hitFarmEdit(art)!==selected) return null;
    const target=overPreview?preview:selected;
    const start=maps.garden.unproject(art.x,art.y);
    const offset={x:target.x+target.w/2-start.x,y:target.y+target.d/2-start.y};
    let moved=false;
    return {
      move(pointer) {
        if(farmEdit!==edit||edit.selected!==selected) return;
        const at=editArt(pointer);
        const {x,y}=maps.garden.unproject(at.x,at.y);
        moved=true;
        previewFarmMove(FarmLayout.snap(x+offset.x,y+offset.y,selected),false);
      },
      finish(cancelled) {
        if(!moved||farmEdit!==edit||edit.selected!==selected) return;
        if(cancelled) {
          Object.assign(edit,{preview,reason});
          updateFarmEdit();
        } else if(edit.preview) previewFarmMove(edit.preview);
      },
    };
  }

  function selectFieldTile(cell) {
    if(cell&&FarmLayout.coversCell(cell,farmLayout.positions,economy)) {
      speak(active,'Move the object off this tile in Edit Farm first.','puzzled');
      return;
    }
    if(!cell) {
      speak(active,'Choose a marked field tile. Paths, buildings and water are protected.','puzzled');
      return;
    }
    if(!FarmTerrain.open(farm.terrain,cell.id)) {
      requestInteraction(cell.obstacle);
      return;
    }
    const plot=FarmTerrain.record(farm.terrain,cell.id)?.plot;
    if(!plot) {
      approach(cell.target);
      return;
    }
    if(plot.crop) {
      requestInteraction(contextAction(cell.target)?cell.target:{...cell.target,inspectPlot:true});
      return;
    }
    showChoices(Farm.name(cell.id),[
      {label:'Plant a seed',icon:'seed',run:()=>requestInteraction(cell.target)},
      {label:'Remove empty plot',icon:'hoe',run:()=>showChoices('Return this empty plot to grass?',[
        {label:'Keep plot',run:()=>{}},
        {label:'Remove plot',run:()=>{
          if(people.some(person=>person.intent?.id===cell.id||person.queued?.item.id===cell.id)||actionInUse(cell.target)) {
            speak(active,'Someone is still working on this tile.','puzzled');
            return;
          }
          const result=commitEconomy(({farm:yard})=>({ok:FarmTerrain.remove(yard.terrain,cell.id)}));
          speak(active,result.ok?'This tile is grass again.':result.message??'Only empty plots can be removed.',result.ok?'happy':'puzzled');
        }},
      ])},
    ]);
  }

  function positionMarker(button,item) {
    const point=markerPoint(item);
    const {width,height}=map().view;
    button.style.left=`${point.x/width*100}%`;
    button.style.top=`${point.y/height*100}%`;
  }

  function addMarker(item) {
    const button=document.createElement('button');
    button.className='marker';
    if(['plot','terrain-obstacle'].includes(item.kind)) button.classList.add('field-marker');
    button.dataset.target=item.id;
    button.type='button';
    positionMarker(button,item);
    button.setAttribute('aria-label',item.label);
    if(active.zone==='house') {
      const room=House.roomAt(House.center(item));
      if(room) button.dataset.room=room.id;

    }
    if(item.kind==='plot') {
      const index=item.id;
      button.classList.add('is-plot');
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
    const floor=active.district?[]:CarryItems.onFloor(carriedItems,active.zone,fishing);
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
      !currentNearby && !active.rest && CharacterEnergy.low(active.energy,CharacterEnergy.maxFor(active)) ? 'I could use a seat or a nap.' : '';
    const speech=dom('speech');
    if(speech.textContent!==text) speech.textContent=text;
    dom('speech-row').hidden=!text;
    if(text) {
      const expression=active.notice?.until>now&&active.notice.mood?active.notice.mood:Feelings.get(active,now);
      const voice=active.notice?.until>now?active.notice.voice:active.id;
      setImage(dom('speech-portrait'),Feelings.portrait(voice??active.id,expression));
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
      const location=WorldScenes.labelFor(person.district??person.zone);
      button.title=selected?`${person.name} · Playing · ${location}`:`Play as ${person.name} · ${location} (Q)`;
    }
  }

  function overlayOpen() {
    return travelLoading.open||dishDialog.open||panels.dialog.open||taskList.dialog.open||front.dialog.open||household.dialog.open;
  }

  const contextAction=item=>ContextActions.resolve(item,farm);
  const contextProblem=(person,action)=>ContextActions.blocked(action,
    {person,tools:map(person).tools,rod:fishing.rod,hammer:outdoors.hammer,farm,hasSeeds:()=>ContextActions.stockedSeeds(seedView(person)).length>0});

  function isAvailable(item,person=active,action=contextAction(item)) {
    if(!WorldScenes.portalEnabled(item)) return false;
    if(ContextActions.plateAction(item)&&item.id!=='dishes'&&!Plates.canHandle(person.id)) return false;
    if(item.kind==='plot') return !!action&&FarmTerrain.open(farm.terrain,item.id);
    if(item.kind==='terrain-obstacle') return !FarmTerrain.open(farm.terrain,item.tile);
    if(item.kind==='production') return Economy.installed(economy,item.equipment);
    if(item.kind==='merchant') return routine.merchant;
    if(item.kind==='village-customer') return !!morningCustomer();
    if(item.kind==='resident'&&morningCustomer()===item.resident) return false;
    if(item.kind==='plant-resource') return plantResources.entries[item.plant].phase===item.mode;
    if(item===fishingTarget) return !fishBlockReason(person);
    if(item===luckyTarget) return Lucky.visible(lucky)&&!lucky.indoor;
    if(item===indoorLucky) return lucky.stage==='adopted'&&lucky.indoor;
    if(item.kind==='seed-discovery') return !farm.discovered&&WorldScenes.debris.some(entry=>entry.type==='weeds'&&outdoors.cleared.includes(entry.id));
    if(item.kind==='debris') return !outdoors.cleared.includes(item.id);
    if(item.kind==='repair') return item.repair==='doghouse'||!outdoors.repaired[item.repair];
    if(item.id==='dishes') return dishBacklog().dirty>0;
    if(item===collectClothes) return clothing.items.some(entry=>entry.location==='dirty-basket');
    if(item===bringMeal) return !!kitchen.ready&&!kitchen.ready.delivery;
    if(item.id==='cook') return true;
    if(item.id==='laundry') return Laundry.available(clothing).length>0||clothing.items.some(entry=>entry.location==='washed-basket');
    if(item===wardrobe) return Laundry.held(clothing,person.id).some(entry=>entry.phase==='dry');
    if(item===Housekeeping.bin) return Housekeeping.held(housekeeping,person.id).length>0;
    if(item.kind==='meal-dishes') return Plates.dirtyAt(plates,'table').length>0;
    if(item===cleanRack) return Plates.at(plates,'rack').length>0;
    if(item===pickup) return CarryItems.laundry(carriedItems)?.place==='tub';
    if(item.kind==='pickup') {
      const carried=CarryItems.find(carriedItems,fishing,item.id);
      return carried?.place==='floor'&&carried.zone===person.zone;
    }
    if(item.category==='trash') return !housekeeping.trash[item.id];
    return !Housekeeping.cleaned(item,done,housekeeping);
  }
  function isLocked(item) { return item.id==='fold' && !done.has('laundry'); }
  function actionInUse(item) {
    return people.some(({action})=>action?.item?.id===item.id||action?.targetId===item.id);
  }
  function canShowAction(item,person,action) {
    if(!isAvailable(item,person,action)||isLocked(item)||actionInUse(item)||
      quickGroup(item)&&QuickHousekeeping.reserved(quick,quickGroup(item))) return false;
    return item.id!=='fold'||CarryItems.held(carriedItems,person.id).some(entry=>entry.kind==='laundry');
  }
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
    updateFarmMarkers();
    for(const item of sceneObjects()) {
      const button=markers.get(item.id);
      const action=contextAction(item);
      const visible=canShowAction(item,active,action);
      button.classList.toggle('is-done',!visible);
      if(!visible) continue;
      const occupant=restBlocker(item,active);
      const repairReason=item.kind==='repair'&&!outdoors.repaired[item.repair]?Repair.gate(outdoors,item.repair):'';
      const blocked=occupant?`In use by ${occupant.name}`:(QuickHousekeeping.task(item.id)?'':contextProblem(active,action))||repairReason;
      const isPond=item===pondInteraction;
      const readyJob=item.kind==='production'&&stationJobs(item.equipment).find(([,job])=>job.remaining===0)?.[1];
      const productsReady=!!readyJob;
      const product=readyJob&&Object.keys(readyJob.outputs)[0];
      const markerCaption=item.kind==='portal'?(item.landing?item.label.replace(/^(Go to |To )/i,''):active.zone==='road'?item.label:names[item.to]):isPond?item.label:item.kind==='supplies'?'Storage shed':item.kind==='production'?(productsReady?(item.equipment==='chickenCoop'?'Egg ready':'Products ready'):Economy.equipment[item.equipment].name):
        item.kind==='merchant'?(routine.merchant?MerchantNPC.name:'Merchant cart'):
        item.kind==='village-stop'?item.label:item.kind==='village-customer'?VillageNPCs.byId[morningCustomer()].name:
        (item===luckyTarget||item===indoorLucky)&&lucky.stage==='adopted'?'Lucky':'';
      const biting=isPond&&liveCast(active)&&fishing.attempt.phase==='bite';
      const label=productsReady?(item.equipment==='chickenCoop'?'Collect an egg':'Collect products'):biting?'Reel in at the pond':
        item.kind==='merchant'?(routine.merchant?'Talk to Uncle Ben':'Check cart hours'):
        item===luckyTarget&&lucky.stage==='adopted'?'Visit Lucky':
        item===plateCupboard&&Plates.cleanHeld(plates,active.id).length?'Put clean plates away':
        item.repair==='doghouse'?(outdoors.repaired.doghouse?'Visit the doghouse':'Repair the doghouse'):action.label;
      const key=item.landing?'gate':item.repair==='doghouse'&&outdoors.repaired.doghouse?'house':isPond?'water':action.icon;
      if(button.dataset.symbol!==key||button.dataset.caption!==markerCaption||button.dataset.product!==(product||'')) {
        button.dataset.product=product||'';
        button.dataset.symbol=key;
        button.dataset.caption=markerCaption;
        button.innerHTML=icon(key)+
          (markerCaption?'<span class="marker-caption" aria-hidden="true"></span>':'')+'<span class="marker-tooltip" aria-hidden="true"></span>';
        if(markerCaption) button.querySelector('.marker-caption').textContent=markerCaption;
        if(product) button.querySelector('svg').replaceWith(ProductionArt.picture(product,'machine-ready-product'));
      }
      button.dataset.markerCategory=action.category;
      button.dataset.action=action.id;
      button.querySelector('.marker-tooltip').textContent=blocked||label;
      const plotLabel=item.kind==='plot'?` · ${Farm.name(item.id)}`:'';
      button.setAttribute('aria-label',(item.landing?item.label:label)+plotLabel+(blocked?` · ${blocked}`:''));
      button.classList.toggle('is-portal',item.kind==='portal');
      button.classList.toggle('is-rest',item.kind==='rest'||item.kind==='night');
      button.classList.toggle('is-locked',!!blocked);
      button.classList.toggle('fish-bite',biting);
    }
    markerLayoutKey='';
    layoutMarkers();
  }
  function layoutMarkers() {
    for(const site of Object.values(WorldScenes.resourceSites[active.zone]??{})) {
      for(const item of [site.ready,site.fallen]) {
        if(!item) continue;
        const button=markers.get(item.id);
        const distant=map().distance(active,item)>2.7;
        if(button&&button.classList.contains('resource-distant')!==distant) {
          button.classList.toggle('resource-distant',distant);
          markerLayoutKey='';
        }
      }
    }

    if(active.zone==='road') for(const item of villageProximityMarkers()) {
      const button=markers.get(item.id);
      const wasDistant=button.classList.contains('resource-distant');
      // A roaming pet can cross the old short marker range during a single stride.
      const range=item.kind==='village-pet'?(wasDistant?4.5:5.25):2.15;
      const distant=map().distance(active,item)>range;
      if(wasDistant!==distant) {
        button.classList.toggle('resource-distant',distant);
        markerLayoutKey='';
      }
    }
    for(const item of farmTargets.values()) {
      if(item.kind!=='terrain-obstacle') continue;
      const button=markers.get(item.id);
      const distant=map().distance(active,item)>2.7;
      if(button.classList.contains('resource-distant')!==distant) {
        button.classList.toggle('resource-distant',distant);
        markerLayoutKey='';
      }
    }
    const scale=viewport.scale();
    const room=stage.dataset.focusRoom;
    const key=`${active.zone}:${room}:${scale}:${touchLayout.matches}`;
    if(key===markerLayoutKey) return;
    markerLayoutKey=key;
    const buttons=[...markers.values()].filter(button=>!button.classList.contains('is-done')&&!button.classList.contains('resource-distant')&&
      (!buildMode||!button.classList.contains('field-marker'))&&(!room||!button.dataset.room||button.dataset.room===room));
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
    for(const person of people) {
      person.carried=CarryItems.held(carriedItems,person.id);
      person.heldFish=Fishing.held(fishing,person.id);
    }
    const inHand=handItems(active)[0];
    dom('bring-shared-meal').hidden=!kitchen.ready?.shared||kitchen.ready.requested||kitchen.ready.delivery||mealBusy();
    drawPortrait();
    dom('wake-character').hidden=!active.sleeping;
    const toDrop=inHand;
    dom('drop-item').hidden=!toDrop||Kitchen.reservedGift(kitchen,toDrop.id);
    dom('drop-label').textContent=toDrop?`Put down ${CarryItems.label(toDrop).toLowerCase()}`:'Put down';
    updateQuickProgress();
    characterHUD.update(people,active,washOwner,now,fishing.attempt);
    const today=Housekeeping.completed(done,housekeeping);
    if(Laundry.dirty(clothing).length) today.delete('laundry');
    if(dishBacklog().total) today.delete('dishes');
    else today.add('dishes');
    taskList.update(active.zone,today,farm.milestones,outdoors,routine.day,active.id);
    const trash=Housekeeping.held(housekeeping,active.id).length;
    dom('trash-readout').hidden=!trash;
    dom('trash-readout').textContent=`Rubbish ${trash} / ${Housekeeping.capacity}`;
    const plots=Farm.entries(farm).map(([,plot])=>plot).filter(plot=>plot.crop).map(Farm.describe);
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
    dom('money').textContent=MarketUI.coins(farm.money);
    updateSavingsHUD();
    updateUpgradeHUD();
    updateTools();
    updateMarkers();
    updateGardenReadout();
    drawDialogue();
  }
  function updateTools() {
    const tool=selectedTool();
    toolsToggle.title=`Equipment · ${map().tools.find(entry=>entry.id===tool)?.label??'Hands'} (T)`;
    for(const [key,button] of toolButtons) {
      button.hidden=!ContextActions.owns(key,{tools:map().tools,rod:fishing.rod,hammer:outdoors.hammer})||!ContextActions.canEquip(active.id,key,!!farm.terrain);
      button.setAttribute('aria-pressed',String(key===tool));
    }
    const water=Farm.waterStatus(farm);
    const onFarm=active.zone==='garden';
    const count=`${water.remaining}/${water.capacity}`;
    const warning=water.remaining?'Low water':'Empty';
    const state=water.low?` · ${warning}`:'';
    refillControl.hidden=!onFarm||tool!=='water';
    if(onFarm) {
      const can=toolButtons.get('water');
      can.title=`Watering can (4) · ${count}${state}`;
      can.setAttribute('aria-label',`Watering can, ${count}${state}`);
      waterRing.render({fraction:water.fraction,tone:water.low?'low':'water',picture:'water'});
      waterLabel.textContent=count+(water.low?` · ${warning}`:'');
      const reason=refillBlockReason(active);
      refillControl.dataset.low=String(water.low);
      refillControl.title=reason||'Refill at the pond';
      refillControl.setAttribute('aria-label',`Watering can, ${count}${state}. ${reason||'Refill at the pond'}`);
      refillControl.disabled=!!reason;
    }
  }
  function updateGardenReadout() {
    const nearby=currentNearby?.kind==='plot'?currentNearby.id:null;
    const index=hoverPlot??nearby;
    dom('garden-readout').hidden=active.zone!=='garden'||index===null;
    if(active.zone!=='garden'||index===null) return;
    const plot=Farm.plotAt(farm,index);
    if(!plot) return;
    const status=Farm.describe(plot);
    dom('garden-readout').dataset.soil=status.soil;
    dom('plot-summary').textContent=`${Farm.name(index)} · ${status.title}`;
    dom('plot-advice').textContent=status.advice;
    const symbol=dom('garden-readout').querySelector('.plot-readout-icon');
    if(symbol.dataset.icon!==status.symbol) {
      symbol.dataset.icon=status.symbol;
      symbol.innerHTML=icon(status.symbol);
    }
  }

  function speak(person,text,mood=null,lifetime=4600,voice=person) {
    if(mood) Feelings.express(voice.id,mood,now+Math.min(lifetime,2350));
    person.notice={text,until:now+lifetime,mood:mood?Feelings.normalize(mood):null,voice:voice.id};
    if(person===active) drawDialogue();
  }

  function animateGesture(person,pose,duration=680) {
    person.gesture={pose,start:now,until:now+duration};
  }

  function energyNotice(person,text,state,lifetime=4700) {
    person.energyNotice={text,state,until:now+lifetime};
  }

  function needsAfterWork(needs,cost) {
    const next={...needs};
    PersonalNeeds.exert(next,cost);
    return next;
  }
  function spendEnergy(person,cost) {
    PersonalNeeds.exert(person.needs,cost);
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

  function showTravelLoading(zone,resume) {
    dom('travel-place').textContent=WorldScenes.labelFor(zone);
    if(!travelLoading.open) travelLoading.showModal();
    travelTransition={until:performance.now()+1000,resume};
  }

  function changeArea(id,data) {
    if(!WorldScenes.activateArea(id,data)) return;
    villageLife=null;
    residentMotion=null;
    VillageArt.releaseArea(new Set(maps.road.furniture.map(item=>VisualPacks.get(item.asset)).filter(Boolean)));
    HouseArt.refreshRoad();
  }

  async function switchTo(id) {
    const person=people.find(entry=>entry.id===id);
    if(person===active || overlayOpen() || areaLoad) return;
    const changesZone=!sameArea(active,person);
    const destination=person.district??person.zone;
    if(changesZone) {
      showTravelLoading(destination,null);
      travelTransition.until=Infinity;
      try {
        const data=await (areaLoad=WorldScenes.prepareArea(destination,person));
        backdropFor(person.zone);
        changeArea(district(person),data);
      } catch {
        speak(active,'The other area could not load. Try again.','puzzled');
        return;
      } finally {
        areaLoad=null;
        travelTransition=null;
        travelLoading.close();
      }
    }
    closeFarmEdit();
    if(person.id==='juju') stopCompanion();
    dom('companion-reminder').hidden=true;
    if(changesZone) fadeWorld();
    // Field commands with a selected tile resume their approach when switching back.
    const pendingField=[active.intent,active.queued?.item].some(item=>item===refillTarget||['plot','terrain-obstacle'].includes(item?.kind));
    const pending=pendingField?{route:active.route,intent:active.intent,queued:active.queued,followTask:active.followTask}:null;
    stopWalk();
    if(pending) Object.assign(active,pending);
    if(people.some(entry=>entry.rest?.remaining>0)) noteTutorial('rest-switch',false);
    noteTutorial('switch',false);
    active=person;
    ChapterStory.record(chapterProgress,'switch');
    active.switchAt=now;
    if(changesZone) setupWorld();
    if(active.intent===refillTarget||['plot','terrain-obstacle'].includes(active.intent?.kind)) marker=active.route.at(-1)??null;
    renderTutorial(true);
    if(!active.rest&&!active.sleeping&&active.carried.some(item=>item.kind==='laundry')&&!(active.notice?.until>now)) speak(active,'I have the clean laundry. Let’s fold it.',null,3200);
    refresh();
    save();
  }

  function chooseTool(id,person=active,checkpoint=true,quickWork=false) {
    if(!ContextActions.owns(id,{tools:map(person).tools,rod:fishing.rod,hammer:outdoors.hammer})||
      !quickWork&&!ContextActions.canEquip(person.id,id,!!farm.terrain)) return false;
    if(id!=='hands'&&id!=='inspect'&&handItems(person).some(item=>item.kind!=='laundry')) {
      speak(person,'Put the item down or store it before changing equipment.','puzzled',5300);
      return false;
    }
    toolSet[person.id][person.zone]=id;
    if(id==='broom') noteTutorial('tool',false);
    if(person===active) refresh();
    if(checkpoint) save();
    return true;
  }
  function selectDaily(zone,task) {
    closeFarmEdit();
    if(!task.manualClean&&quickInteraction(task)) return;
    if(ContextActions.plateAction(task)&&!Plates.canHandle(active.id)) {
      speak(active,'Switch to Juju to handle the plates.','puzzled');
      return;
    }
    if(task.kind==='repair') {
      if(active.zone===zone) requestInteraction(task);
      else {const portal=WorldScenes.nextPortal(active.zone,zone);if(portal) approach(portal,{zone,task});}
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
        Farm.entries(farm).some(([,plot])=>plot.crop)?'No planted plots need water right now.':'Plant a seed before watering.':
        task.id==='plant'?'Till an empty plot first.':'Select Build farmland to find another clear tile.';
      speak(active,text);
      return;
    }
    if(active.zone!==zone) {
      const portal=WorldScenes.nextPortal(active.zone,zone);
      if(portal) approach(portal,{zone,task});
      return;
    }
    if(task.kind==='rest-task') {
      if(!CharacterEnergy.low(active.energy,CharacterEnergy.maxFor(active))) {
        speak(active,'Use a seat or the bed when your energy is low.');
        return;
      }
      const rest=House.rests.filter(item=>!restBlocker(item,active))
        .sort((a,b)=>House.distance(active,a)-House.distance(active,b))[0];
      approach(rest);
      return;
    }
    approach(plots?plots[0].item:task);
  }

  function nearestTask(person) {
    let nearest;
    let best=Infinity;
    const resting=CharacterEnergy.low(person.energy,CharacterEnergy.maxFor(person));
    for(const item of sceneObjects()) {
      const action=contextAction(item);
      if(!canShowAction(item,person,action)||item===person.rest?.item||restBlocker(item,person)) continue;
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

  function goTo(person,destination,item = null,replanned=false,run=false) {
    const from=standingPoint(person);
    const path=from?map(person).findPath(from,destination,collisionPeer(person),item):null;
    person.intent=null;
    person.route=[];
    person.running=!!path?.length&&run&&CharacterVisual.canRun(person);
    let last=from;
    person.routeDistance=(path??[]).reduce((total,point)=>{
      const distance=Math.hypot(point.x-last.x,point.y-last.y);
      last=point;
      return total+distance;
    },0);
    if(!path?.length) person.motionSpeed=0;
    marker=null;
    if(path===null) {person.moving=false;return false;}
    leaveRest(person,from);
    person.route=path;
    person.intent=item;
    person.replanned=replanned;
    if(path.length) {
      marker=path.at(-1);
      if(person===active&&!replanned) viewport.resumeFollow();
    }
    return true;
  }

  function gate(person,item,action=contextAction(item)) {
    if(!isAvailable(item,person,action)||mealBusy(person)||item.expectedAction&&item.expectedAction!==action?.id) return false;
    const group=quickGroup(item);
    if(group&&QuickHousekeeping.reserved(quick,group)) {
      speak(person,'That chore is already assigned. Open Housekeeping to manage it.','puzzled');
      return false;
    }
    const blocked=item===refillTarget?refillBlockReason(person):action.id==='fish'?fishBlockReason(person,item):contextProblem(person,action);
    if(blocked) {
      speak(person,blocked,'puzzled',5200);
      return false;
    }
    if(person.action) return false;
    if(togetherBusy(person)) return false;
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
      speak(person,'Let’s pick up the clean laundry first.','puzzled');
      return false;
    }
    if(item.category==='trash'&&Housekeeping.held(housekeeping,person.id).length>=Housekeeping.capacity) {
      speak(person,'My rubbish basket is full. Let’s empty it into the kitchen bin.');
      return false;
    }
    const cost=item.kind==='terrain-obstacle'?CharacterEnergy.farmCost(item.energy,person.farmingReduction):item.energy;
    if(!['laundry','cook','dishes'].includes(item.id)&&cost&&!CharacterEnergy.canSpend(person,cost)) {
      tired(person);
      return false;
    }
    return true;
  }

  function begin(person,item) {
    person.intent=null;
    person.route=[];
    person.moving=false;
    person.running=false;
    resetLocomotion(person);
    marker=null;
    const action=contextAction(item);
    if(!gate(person,item,action)) return;
    if(action.tool&&!chooseTool(action.tool,person,false)) return;
    noteTutorial('interact',false);
    ChapterStory.record(chapterProgress,'interact');
    const at=map(person).center(item);
    face(person,at.x-person.x,at.y-person.y);
    if(item.kind==='plant-resource'||item.kind==='terrain-obstacle') {
      const clearing=item.kind==='terrain-obstacle';
      const duration=clearing?Upgrades.duration(item.ms/1000,Upgrades.reduction(upgrades,'hoe'))*1000:item.ms;
      person.action={item,pose:item.pose,start:now,end:now+duration,duration,resourceDay:plantResources.day,
        farmingReduction:clearing?person.farmingReduction:0};
      updateMarkers();
      if(item.kind==='terrain-obstacle') save();
      return;
    }
    if(item===refillTarget) {
      const point=map(person).center(item);
      effects.push({...point,z:2,start:now,zone:'garden',kind:'splash'});
      soundCue('water');
      person.action={item,pose:item.pose,start:now,end:now+item.ms,duration:item.ms,waterLimit:Farm.waterStatus(farm).capacity};
      refresh();
      save();
      return;
    }
    if(item.kind==='bathroom') {
      if(bathroom.soak||bathroom.privacy) return;
      if(item.visit==='bath'&&!bathroom.visits[person.id].bath) {
        const spot=Bathroom.bathingSpot;
        if(!goTo(person,spot,spot)) speak(person,'I can’t reach the bathing basin from here.');
        return;
      }
      if(item.visit==='soak') {
        const result=commitEconomy(({bathroom:care,kitchen:stock,context})=>{
          if(!Bathroom.startSoak(care,person.id)) return transferFailure('The bathing basin is in use.');
          // Use stored water if available. The household tap can also fill the jar directly.
          Kitchen.withdraw(stock,context,'pantry','water',1);
          return {ok:true};
        },person);
        if(!result.ok) {speak(person,result.message);return;}
        setBathPose(person);
        soundCue('water');
        refresh();
        return;
      }
      if(!Bathroom.begin(bathroom,person.id,item.visit)) return;
      House.setPrivacy(true);
      renderBathroom(person);
      save();
      return;
    }
    if(item.kind==='drink') {
      const drank=PersonalNeeds.drink(person.needs,timeState.elapsed??timeState.minutes);
      if(drank) soundCue('water');
      speak(person,drank?'A refreshing cup of water.':'I’ve just had a drink.',drank?'happy':null);
      refresh();
      save();
      return;
    }
    if(item.kind==='brushing') {
      startBrushGather(person);
      return;
    }
    if(item===nightBed) { showBedtime();return; }
    if(item===relaxTogether) { startRelax(person);return; }
    if(item===homeTea) {showHomeTea(person);return;}
    if(item===homeRadio) {
      radioOn=!radioOn;
      speak(person,radioOn?'A quiet tune for the living room.':'The radio is off.');
      return;
    }
    if(item.kind==='rest') {
      person.rest=CharacterEnergy.startRest(item,person.energy,person);
      if(CharacterEnergy.low(person.energy,CharacterEnergy.maxFor(person))) housekeeping.rested=true;
      if(person.rest.remaining) {
        noteTutorial('rest',false);
        energyNotice(person,item.pose==='sleep'?`${person.name} is taking a nap.`:`${person.name} is resting.`,'rest');
      } else speak(person,'My energy is already full.',null,2500);
      refresh();
      save();
      return;
    }
    if(item.kind==='portal') { travel(person,item); return; }
    if(item.kind==='couple') { finishCoupleApproach(person,item);return; }
    if(item===luckyTarget||item===indoorLucky) {
      if(lucky.stage==='rescue'||lucky.stage==='welcome') showLuckyStory();
      else if(lucky.stage==='leading') speak(person,'The little terrier is on his way to the resting spot.');
      else showLuckyMenu(person);
      return;
    }
    if(item.kind==='chest') { openStorage(); return; }
    if(item.id==='laundry') { openLaundry(person); return; }
    if(item===bringMeal) { bringFood(person); return; }
    if(item.id==='cook') { openCooking(person); return; }
    if(item===mealTable) { useDiningTable(person); return; }
    if(item.kind==='meal-dishes') {
      const count=Plates.collectUsed(plates,person.id);
      speak(person,`I’ll take ${Plates.label(count)} to the sink.`);
      refresh();
      save();
      if(item.manualClean) approach(choreById.dishes);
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
        QuickHousekeeping.worked(quick,routine.day);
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
      const result=commitEconomy(({kitchen:food,context,carriedItems:items,fishing:fish})=>{
        const record=item===pickup?CarryItems.laundry(items):CarryItems.find(items,fish,item.id);
        if(item===pickup||record?.kind==='laundry') {
          if(handOccupied(person)||!CarryItems.takePhysical(items,fish,record,person.id,item===pickup?'tub':'floor'))
            return transferFailure('Free your hands before picking up laundry.');
          return {ok:true,message:'I picked up the laundry.'};
        }
        if(record?.place!=='floor') return transferFailure('That item is no longer here.');
        if(CarryItems.specimen(record)) {
          if(!Kitchen.moveFish(food,context,record.id,'floor',person.id)) return transferFailure(BagInventory.full);
        } else {
          const contents=Object.entries(record.kind==='harvest'?record.crops:{[record.stockId]:record.count});
          if(!Kitchen.fitsBatch(food,context,person.id,contents)) return transferFailure(BagInventory.full);
          for(const [id,count] of contents) Kitchen.deposit(food,context,person.id,id,count);
          CarryItems.remove(items,record);
        }
        return {ok:true,message:'Picked up and added to your bag.'};
      });
      speak(person,result.message,result.ok?'happy':'puzzled',3000);
      return;
    }
    if(person.zone!=='house') { outdoorInteraction(person,item); return; }
    if(item.kind==='dispose') {
      const count=Housekeeping.dispose(housekeeping,person.id);
      speak(person,count?`I put ${count} rubbish ${count===1?'item':'items'} in the bin.`:'My rubbish basket is empty.',count?'happy':null);
      if(count) {
        QuickHousekeeping.worked(quick,routine.day);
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
      dishScene.open(plates,person.id);
      save();
      return;
    }
    const duration=item.category||item.id==='fold'?Math.max(100,action.duration*(1-person.houseReduction)):action.duration;
    const remaining=companion.partial[item.id]??duration;
    delete companion.partial[item.id];
    const total=Math.max(duration,remaining);
    person.action={item,pose:action.pose,duration:total,start:now+remaining-total,end:now+remaining};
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
    for(const {label,icon:picture,run,crop} of choices) {
      const button=document.createElement('button');
      button.type='button';
      button.className='header-button';
      if(crop) {
        const illustration=document.createElement('canvas');
        illustration.width=48;
        illustration.height=48;
        illustration.className='seed-choice-icon';
        illustration.setAttribute('aria-hidden','true');
        HouseArt.cropIcon(illustration,crop);
        button.append(illustration);
      } else if(picture) button.insertAdjacentHTML('beforeend',icon(picture));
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
    if(farmEdit) return;
    if(overlayOpen()) return;
    if(!item.manualClean&&quickInteraction(item)) return;
    if(ContextActions.plateAction(item)&&!Plates.canHandle(active.id)) return;
    if(item!==nightBed) pauseQuickForControl(active);
    stopBrushGather();
    closeWorldActions();
    toggleTools(false);
    if(item===bringMeal&&kitchen.ready?.place==='hand') {
      bringFood(active);
      return;
    }
    if(item===nightBed) {showBedtime();return;}
    if(item===relaxTogether&&['relax','sit'].includes(chapterProgress.together?.kind)) {finishTogether();return;}
    if(mealBusy(active)||togetherBusy(active)||bedtime.day!==null) return;
    if(active.id==='juju'&&kitchen.gift) cancelGiftErrand();
    if(item.kind==='repair'&&!liveCast(active)&&!active.action) {
      const reason=contextProblem(active,contextAction(item));
      if(reason) { speak(active,reason,'puzzled');return; }
      closePond();
      const ready=item.repair==='doghouse'&&!Repair.inspect(outdoors,item.repair,active,materialStock(active)).reason;
      if(ready) approach({...item,startRepair:true});
      else showRepair(item);
      return;
    }
    if(item!==pondInteraction) {
      closePond();
      approach(item);
      return;
    }
    if(liveCast(active)) {
      pondHUD.focusReel();
      return;
    }
    if(selectedTool()==='water'&&!refillBlockReason(active)) {
      choosePondAction('water');
      return;
    }
    stopWalk();
    pondHUD.show(fishBlockReason(active),fishing.attempt?.suspended&&fishing.attempt.owner===active.id,refillBlockReason(active));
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
    if(pause||overlayOpen()||active.zone!=='garden') return;
    closePond();
    canvas.focus({preventScroll:true});
    if(action==='water') {
      const reason=refillBlockReason(active);
      if(reason) {speak(active,reason);return;}
      pauseQuickForControl(active);
      approach(refillTarget);
    } else approach({...pondInteraction,pondAction:action});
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
    const ownPlotPose=item.kind==='plot'&&active.action?.targetId===item.id;
    if(actionInUse(item)&&!ownPlotPose) return;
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

  async function travel(person,item) {
    if(!WorldScenes.portalEnabled(item)) return;
    if(item.landing) {
      if(areaLoad||person!==active||!map(person).canInteract(person,item)) return;
      const isDistrict=WorldScenes.worldArea(item.to);
      const zone=isDistrict?'road':item.to;
      const nextArea=isDistrict?item.to:'road';
      showTravelLoading(item.to,null);
      travelTransition.until=Infinity;
      try {
        const prepared=await (areaLoad=WorldScenes.prepareArea(item.to,item.landing));
        backdropFor(zone);
        const target=prepared?.road??(zone==='road'?WorldScenes.baseRoad():maps[zone]);
        const other=pickOther(person);
        const peer=other.zone===zone&&district(other)===nextArea?other:null;
        const {x,y,facing}=item.landing;
        const landing=target.canStand(x,y,peer)?{x,y}:target.nearbyStanding({x,y},peer,1);
        if(!landing) throw Error('The paired arrival is blocked.');

        stopWalk();
        changeArea(nextArea,prepared);
        Object.assign(person,{...landing,facing,zone,district:isDistrict?item.to:undefined});
        setupWorld();
        renderTutorial(true);
        refresh();
        save();
        travelTransition.until=performance.now()+120;
      } catch(error) {
        travelTransition=null;
        travelLoading.close();
        speak(person,error.message,'puzzled');
      } finally {areaLoad=null;}
      return;
    }
    const zone=item.to;
    const other=pickOther(person);
    const arrival=WorldScenes.arrival(zone,item.arrival,other.zone===zone&&!other.rest&&!other.sleeping?other:null);
    const next=person.followTask;
    person.followTask=null;
    if(!arrival) {
      speak(person,'The path is blocked.','puzzled');
      return;
    }
    stopWalk();
    if(zone===person.zone) {
      Object.assign(person,arrival);
      if(person===active) viewport.focus(map().project(person.x,person.y,20));
      refresh();
      save();
      return;
    }
    if(areaLoad) return;
    showTravelLoading(zone,next?()=>selectDaily(next.zone,next.task):null);
    const until=travelTransition.until;
    travelTransition.until=Infinity;
    try {
      await (areaLoad=WorldScenes.prepareArea(zone,arrival));
      backdropFor(zone);
    } catch(error) {
      travelTransition=null;
      travelLoading.close();
      speak(person,error.message,'puzzled');
      return;
    } finally {areaLoad=null;}
    travelTransition.until=Math.max(performance.now()+120,until);
    changeArea('road');
    Object.assign(person,arrival,{zone,district:undefined});
    if(zone==='garden') noteTutorial('yard',false);
    if(zone==='garden') ChapterStory.record(chapterProgress,'garden');
    setupWorld();
    renderTutorial(true);
    speak(person,zone==='garden'?'Out in the farmyard.':zone==='road'?'We’re on the Village Road.':'Back inside.',null,2000);
    refresh();
    save();
  }

  function eligiblePlots(task) {
    if(!Farm.chores.some(chores=>chores.id===task.id)) return null;
    const eligible=task.id==='till'?Object.values(FarmTerrain.cells)
      .filter(cell=>FarmTerrain.open(farm.terrain,cell.id)&&!FarmTerrain.record(farm.terrain,cell.id)?.plot)
      .map(cell=>({item:cell.target})):Farm.entries(farm).filter(([,plot])=>Farm.plotAction(plot)?.id===task.id)
      .map(([id])=>({item:Farm.target(id)}));
    if(active.zone==='garden') {
      const distance=entry=>maps.garden.distance(active,entry.item);
      eligible.sort((a,b)=>distance(a)-distance(b));
    }
    return eligible;
  }

  function openSeedShed() {
    stopWalk();
    const person=active;
    panels.seedShed(seedView(person),materialStock(person),outdoors.shed.restocked,()=>{
      const result=commitEconomy(({farm:yard,outdoors:outside,kitchen:food,context})=>{
        if(!yard.discovered) return transferFailure('Find the seed pouch first.');
        const entries=Object.keys(Farm.crops).map(id=>[`seed-${id}`,4-Kitchen.recipeStock(food,context,`seed-${id}`)]).filter(([,count])=>count>0);
        if(!Kitchen.fitsBatch(food,context,person.id,entries)) return transferFailure(BagInventory.full);
        for(const [id,count] of entries) Kitchen.deposit(food,context,person.id,id,count);
        outside.shed.restocked=true;
        return {ok:true};
      });
      if(!result.ok) {panels.message(result.message);return;}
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
    }},()=>{
      panels.close();
      openStorage();
    },{
      taken:outdoors.shed.starterKit,hammer:outdoors.hammer,
      take:()=>{
        const result=commitEconomy(({outdoors:yard,kitchen:food,context})=>{
          if(yard.shed.starterKit) return transferFailure('The kit has already been collected.');
          if(!Kitchen.deposit(food,context,person.id,'nails',Repair.starterNails)) return transferFailure(BagInventory.full);
          yard.shed.starterKit=true;
          yard.hammer=true;
          return {ok:true};
        });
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

  function fishBlockReason(person,item=person.zone==='road'?riverFishing:fishingTarget) {
    const blocked=contextProblem(person,contextAction(item));
    if(blocked) return blocked;
    if(Fishing.pending(fishing,person.id)) return 'Collect your waiting fish from Inventory before casting again.';
    if(handOccupied(person)) return 'Free your hands before casting again.';
    if(fishing.attempt?.suspended&&fishing.attempt.owner===person.id) {
      const zone=fishing.attempt.zone??'garden';
      if(zone===person.zone) return '';
      return zone==='road'?'Your line is still at the river dock.':'Your line is still at the farm pond.';
    }
    if(fishing.attempt) return 'The line is already in the water.';
    if(!CharacterEnergy.canSpend(person,CharacterEnergy.costs.fish)) return 'Fishing takes 5 energy. Head inside to rest.';
    return '';
  }

  function refillBlockReason(person) {
    if(people.some(who=>who.action?.item===refillTarget)) return 'The watering can is being refilled.';
    if(Farm.waterStatus(farm).full) return 'The watering can is already full.';
    if(liveCast(person)) return 'Finish this cast before refilling.';
    return '';
  }

  function finishRefill(person,limit) {
    const result=commitEconomy(({farm:field,chapterProgress:chapter,outdoors:yard})=>{
      if(!Farm.refillWater(field,limit)) return {ok:false,message:'The watering can is already full.'};
      OutdoorProgress.visit(yard,pondInteraction.id);
      ChapterStory.record(chapter,'waterFill');
      return {ok:true};
    });
    if(!result.ok) {speak(person,result.message,'puzzled');refresh();return;}
    person.workCheckUntil=now+900;
    speak(person,Farm.waterStatus(farm).full?'The watering can is full.':'Water added. Refill again to use the new capacity.','happy');
    chime();
  }

  function usePond(person,action) {
    if(action!=='fish') return;
    const reason=fishBlockReason(person);
    if(reason) { speak(person,reason,'puzzled');return; }
    if(fishing.attempt?.suspended&&fishing.attempt.owner===person.id) {
      fishing.attempt.suspended=false;
      speak(person,'Back to the bobber.');
      return;
    }
    if(!Fishing.start(fishing,person.id,Math.random,Upgrades.reduction(upgrades,'rod'),person.zone)) return;
    if(person.zone==='road') {
      const water=VillageLayout.fishingWater;
      face(person,water.x-person.x,water.y-person.y);
    }
    spendEnergy(person,CharacterEnergy.costs.fish);
    person.castAt=now;
    speak(person,'There goes the line. Watch the bobber.',null,2200);
  }

  function reelFish(person) {
    if(!liveCast(person)||pause||overlayOpen()||mealBusy()||handOccupied(person)) return;
    const destination=BagInventory.room(kitchen,foodContext(undefined,person.id),person.id)?person.id:'pending';
    const result=commitEconomy(({fishing:catches})=>{
      const pulled=Fishing.reel(catches,person.id,routine.day,timeState.minutes,destination);
      return pulled?{...pulled,ok:true}:transferFailure('Wait for a bite before reeling.');
    });
    if(!result.ok) return;
    person.reelAt=now;
    const point=person.zone==='road'?VillageLayout.fishingWater:maps.garden.center({target:'pond'});
    effects.push({...point,z:1,start:now,zone:person.zone,kind:'splash',fish:result.item&&Fishing.color(result.item)});
    if(result.item) {
      person.action={pose:'reel',start:now,end:now+530};
      catchNotice={owner:person.id,item:result.item,until:now+2000};
      speak(person,destination==='pending'?'Great catch! Your fish is waiting in Inventory until there’s space.':
        `Great catch! ${Fishing.describe(result.item)} is in your bag.`,'happy',4500);
      chime();
      refresh();
    } else soundCue('water');
  }

  function tickFishing(seconds) {
    const owner=people.find(person=>person.id===fishing.attempt?.owner);
    if(!owner) return;
    const change=Fishing.tick(fishing,seconds);
    if(!change) return;
    if(change==='bite') {
      speak(owner,'Something is biting! Reel it in.','surprised',4800);
      if(owner===active) soundCue('bite');
    } else speak(owner,'Nothing bit this time. Try another cast.',null,3300);
    refresh();
    save();
  }

  function clearBathroomDoor(person) {
    House.setPrivacy(false);
    if(!person||person.zone!=='house') return;
    const peer=collisionPeer(person);
    for(const point of [{x:12.88,y:10.46},{x:14.86,y:10.57}]) {
      if(!House.clearSegment(person,point,peer)) continue;
      Object.assign(person,point);
      break;
    }
  }

  function renderBathroom(person) {
    BathroomUI.visit(household,bathroom,person,stage=>{
      const session=Bathroom.session(bathroom);
      const sound=session&&Bathroom.current(session).sound;
      if(!Bathroom.step(bathroom,person.id,stage,person.needs,timeState.elapsed)) return;
      if(sound) soundCue(sound);
      if(bathroom.privacy) renderBathroom(person);
      else {
        clearBathroomDoor(person);
        household.close();
        speak(person,'All fresh and ready.', 'happy');
        refresh();
      }
      save();
    });
  }

  function setBathPose(person) {
    person.action={pose:'bath',start:now,end:Infinity};
    face(person,House.center(House.byId['bath-bucket']).x-person.x,0);
  }

  function tickBathroom(seconds) {
    const soak=bathroom.soak;
    if(soak) {
      const person=people.find(({id})=>id===soak.owner);
      if(person?.action?.pose==='bath') {
        const interval=1.6;
        const pulse=Math.floor(soak.remaining/interval)!==Math.floor((soak.remaining-seconds)/interval);
        if(pulse&&settings.animations&&!reduced()) {
          effects.push({x:person.x-.1,y:person.y,z:22,start:now,duration:670,zone:'house',kind:'splash'});
        }
        if(Bathroom.tickSoak(bathroom,seconds,person.needs,timeState.elapsed)) {
          person.action=null;
          person.workCheckUntil=now+950;
          Housekeeping.soilAfterUse(housekeeping,'stain-bathroom',routine.day);
          speak(person,'All fresh and ready.');
          refresh();
          save();
        }
      }
    }
    if(!bathroom.privacy||!household.dialog.open||household.dialog.dataset.mode!=='bathroom') return;
    if(Bathroom.advance(bathroom,seconds)) {
      renderBathroom(household.owner());
      save();
    } else {
      const progress=dom('bathroom-progress');
      if(progress) progress.value=Bathroom.session(bathroom).elapsed;
    }
  }

  function dishBacklog() {
    return Plates.backlog(plates);
  }

  function canWashDishes(person) {
    return Plates.canHandle(person.id)&&(Plates.at(plates,'sink').length>0||Plates.dirtyAt(plates,Plates.hand(person.id)).length>0);
  }

  function bedtimeStatus() {
    const ready=timeState.phase==='night';
    return {ready,steps:ready?[]:[{id:'night',label:'Sleep together once you start Night.'}]};
  }

  function showBedtime() {
    stopWalk();
    const plan=bedtimeStatus();
    const actions=[];
    if(bedtime.day!==null) actions.push({label:'Cancel bedtime',run:()=>{household.close();cancelBedtime();}});
    BathroomUI.bedtime(household,plan,actions,()=>{
      household.close();
      startBedtime();
    },bedtime.day!==null);
  }

  function startBedtime() {
    if(!Bedtime.begin(bedtime,routine.day,bedtimeStatus().ready)) return false;
    for(const person of people) releaseQuickPose(person);
    stopWalk();
    if(chapterProgress.together) finishTogether();
    for(const person of people) {
      person.route=[];
      person.intent=null;
      person.queued=null;
      person.householdTrip=null;
    }
    speak(active,'We’ll go to bed together when we’re both free.');
    refresh();
    save();
    return true;
  }

  function cancelBedtime(message='We can go to bed later.') {
    if(bedtime.day===null) return;
    bedtime=Bedtime.initial();
    for(const person of people) {
      person.sleeping=false;
      person.householdTrip=null;
      person.moving=false;
    }
    speak(active,message);
    refresh();
    save();
  }

  function tickBedtime(seconds,dt) {
    if(bedtime.day===null||overlayOpen()||mealBusy()) return false;
    if(!bedtimeStatus().ready) {cancelBedtime();return false;}
    const waiting=people.find(person=>!bedtime.occupants.includes(person.id)&&person.action);
    if(waiting) {
      active.activity=`Bedtime · waiting for ${waiting.name}`;
      return false;
    }
    Fishing.suspend(fishing);
    const next=people.find(person=>!bedtime.occupants.includes(person.id));
    if(next) {
      next.activity='Walking to bed';
      if(!autoWalk(next,House.sleepPlaces[next.id],'house',dt)) {
        if((next.householdTrip?.failed??0)>12) cancelBedtime('The way to bed is blocked. Try again from a clearer spot.');
        return false;
      }
      if(Bedtime.occupy(bedtime,next.id,true)) {
        next.sleeping=true;
        next.facing='se';
        refresh();
        save();
      }
      return false;
    }
    if(Bedtime.settle(bedtime,routine.day,seconds)) {
      startOvernight(routine.day);
      return true;
    }
    return false;
  }

  function stopBrushGather() {
    if(!brushGather) return;
    brushGather=null;
    for(const person of people) {
      person.householdTrip=null;
      person.moving=false;
    }
  }

  function startBrushGather(person) {
    if(companion.mode==='clean'||companion.mode==='dishes') stopCompanion(true);
    if(people.some(other=>other.sleeping||other.action||committed(other))) {
      speak(person,'Let’s meet at the mirror when we’re both awake and free.', 'puzzled');
      return;
    }
    stopWalk();
    Fishing.suspend(fishing);
    brushGather={order:[person,pickOther(person)]};
    speak(person,'Let’s meet at the bathroom mirror.');
  }

  function tickBrushGather(dt) {
    if(!brushGather||overlayOpen()) return;
    const next=brushGather.order[0];
    next.activity='Walking to the bathroom mirror';
    if(!autoWalk(next,Bathroom.stands[next.id],'house',dt)) {
      if(next.householdTrip?.failed>3) {
        stopBrushGather();
        speak(active,'The way to the mirror is blocked. Let’s try again.', 'puzzled');
      }
      return;
    }
    next.facing='sw';
    brushGather.order.shift();
    if(brushGather.order.length) return;
    stopBrushGather();
    brushOpened=timeState.elapsed;
    showBrushing();
  }

  function showBrushing() {
    paintBrushing=BathroomUI.brushing(household,bathroom,people,person=>Bedtime.brushed(routine,bathroom,person.id,timeState.elapsed),brushOpened,(person,action,amount)=>{
      if(household.dialog.dataset.mode!=='brushing'||!household.dialog.open) return;
      if(action==='checkpoint') {save();return;}
      const before=bathroom.brushes[person.id].phase;
      if(!Bathroom.brush(bathroom,person.id,action,person.needs,timeState.elapsed,amount,routine.day)) return;
      if(action==='stroke'&&bathroom.brushes[person.id].phase===before) return;
      if(action==='paste') soundCue('soap');
      if(action==='rinse') soundCue('water');
      if(action==='return') { Feelings.express(person.id,'happy',now+2500);chime(); }
      showBrushing();
      save();
    },()=>showBedtime());
  }

  const mealBusy=(person=null)=>!!routine.dining&&routine.dining.phase!=='served'&&(!person||routine.dining.actors.includes(person.id));
  const mealForCooking=(preferred=null)=>DailyRoutine.mealFor(routine,timeState.minutes,preferred);

  function planStatus(id) {
    if(routine.dining?.id===id) return routine.dining.phase==='eat'?'Eating':'Served';
    const batch=Kitchen.readyBatches(kitchen).find(food=>food.meal===id);
    if(batch) return batch.place==='hand'?'Carrying':'Food Ready';
    if(Kitchen.jobs(kitchen).some(job=>job.meal===id)) return 'Cooking';
    return routine.meals[id].status;
  }

  function useDiningTable(person) {
    const served=routine.dining;
    if(served?.phase==='served') {
      const meal=routine.meals[served.id];
      const available=people.filter(who=>!meal.attendance.includes(who.id));
      const choices=[];
      if(available.includes(person)) choices.push({label:`Eat ${served.id}`,icon:'pot',run:()=>joinMeal([person.id])});
      if(available.length===2&&meal.portions===2) choices.push({label:'Eat together',icon:'heart',run:()=>joinMeal(available.map(who=>who.id))});
      if(choices.length) showChoices(`Served ${served.id}`,choices);
      else speak(person,`The last portion is for ${available[0]?.name??'your partner'}.`);
      return;
    }
    if(kitchen.ready?.place==='hand'&&person.id==='juju') {
      bringFood(person);
      return;
    }
    if(kitchen.ready) {
      speak(person,'Food is ready at the stove. Have Juju choose Bring.');
      return;
    }
    if(kitchen.job) {
      speak(person,'The meal is cooking.');
      return;
    }
    if(!mealForCooking()) {
      speak(person,'The family meals are done for today.');
      return;
    }
    speak(person,'Have Juju choose a recipe at the stove.');
    if(person.id==='juju') approach(choreById.cook);
  }

  function startCooking(person,recipe,fishId,gift=null) {
    if(!CharacterEnergy.canSpend(person,Kitchen.config.energy)) { tired(person);return false; }
    const result=commitEconomy(({kitchen:food,context,carriedItems:items,fishing:fish})=>{
      const ingredient=gift?CarryItems.find(items,fish,gift.id):null;
      const ok=Kitchen.start(food,context,recipe,person.id,mealForCooking(),fishId,ingredient);
      return {ok,energy:Kitchen.config.energy,message:ok?'':'Ingredients are no longer available.'};
    },person);
    return result.ok;
  }

  function finishCooking(jobId) {
    const result=commitEconomy(({kitchen:food,context})=>{
      const batch=Kitchen.finish(food,context,jobId);
      return {ok:!!batch,batch};
    });
    if(!result.ok) return;
    const {batch}=result;
    if(batch.shared&&companion.mode==='cook') Companion.stop(companion);
    done.add('cook');
    Housekeeping.soilAfterUse(housekeeping,'wipe-stove',routine.day);
    const juju=people[0];
    speak(juju,`Food Ready · ${Kitchen.mealName(batch.recipe)}. Choose Bring at the stove.`,'happy',5700);
    if(batch.shared&&active!==juju) speak(active,`Food Ready · ${Kitchen.mealName(batch.recipe)}. Choose Bring our meal.`,'happy',6200);
    chime();
    refresh();
    save(true);
    if(household.dialog.open&&household.dialog.dataset.mode==='cook') openCooking(juju);
  }

  function openCooking(person) {
    if(!ContextActions.allowed(person.id,'cook')) return;
    if(kitchen.job?.paused) {
      kitchen.job.paused=false;
      kitchen.job.autonomous=false;
      save();
    }
    stopWalk();
    household.cooking({kitchen,context:foodContext(undefined,person.id),person,hints:ingredientHints,start:(recipe,fishId)=>{
      if(startCooking(person,recipe,fishId)) openCooking(person);
      else return transferFailure('Cooking could not start. Check the ingredients and Juju’s energy.');
    },storeRice:()=>{
      const result=commitEconomy(({kitchen:food,context})=>({ok:Kitchen.storeCookedRice(food,context)}));
      if(result.ok) openCooking(person);
      else return 'Make room in the refrigerator for two portions of cooked rice.';
    },bring:id=>{
      if(!Kitchen.selectReady(kitchen,id)) return;
      household.close();
      bringFood(person);
    },storeMeal:id=>{
      const result=commitEconomy(({kitchen:food,context})=>({ok:Kitchen.storeMeal(food,context,id)}));
      if(result.ok) openCooking(person);
      else return 'Make room in the refrigerator for the portions.';
    },stored:(id,count)=>{
      const meal=mealForCooking();
      if(!meal) return 'The dining table is ready for the next meal time.';
      const result=commitEconomy(({kitchen:food})=>({ok:Kitchen.fromFridge(food,meal,id,count)}));
      if(!result.ok) return 'That portion is no longer available.';
      openCooking(person);
    },fillWater:()=>{
      const result=commitEconomy(({kitchen:food,context})=>({ok:Kitchen.fillCookingWater(food,context)}));
      if(!result.ok) return 'Main Storage is full or the cooking water is already stocked.';
      openCooking(person);
    },cancel:jobId=>{
      if(!commitEconomy(({kitchen:food,context})=>({ok:!!Kitchen.cancel(food,context,person.id,jobId)})).ok) return;
      speak(person,'Cooking cancelled. The ingredients are still here.');
      refresh();
      save(true);
      openCooking(person);
    }});
  }

  function bringFood(person) {
    if(!ContextActions.allowed(person.id,'cook')) {
      speak(person,'Juju can bring the food to the table.');
      return;
    }
    if(!kitchen.ready||mealBusy()||!mealForCooking(kitchen.ready.meal)) {
      speak(person,'We can keep the food for our next meal.');
      return;
    }
    if(!Plates.ready(plates,Kitchen.portionCount(kitchen.ready.portions))) {
      speak(person,'Put a clean plate in the cupboard for each portion.');
      return;
    }
    if(kitchen.ready.place==='stove'&&(person.zone!=='house'||!House.canInteract(person,bringMeal))) {
      approach(bringMeal);
      return;
    }
    if(!Kitchen.collect(kitchen,person.id)) return;
    stopWalk();
    speak(person,'Carrying food to the dining table.');
    refresh();
    save();
  }

  function seedView(person) {
    const context=foodContext(undefined,person.id);
    const seeds=Object.fromEntries(Object.keys(Farm.catalog).map(id=>[id,Kitchen.recipeStock(kitchen,context,`seed-${id}`)]));
    return {...farm,seeds};
  }

  function foodContext(source={farm,fishing,outdoors,carriedItems,upgrades,kitchen},owner=active?.id??'juju') {
    return {owner,farm:source.farm,fishing:source.fishing,carriedItems:source.carriedItems,upgrades:source.upgrades,connected:true,
      addHammer:count=>OutdoorProgress.addHammer(source.outdoors,count),hasHammer:()=>source.outdoors.hammer};
  }

  function commitEconomy(apply,payer=null) {
    const changes=structuredClone({economy,production,upgrades,farm,kitchen,fishing,outdoors,carriedItems,story,lucky,chapterProgress,plantResources,relationship,bathroom,villagePets});
    const context=foodContext(changes,payer?.id??active.id);
    const result=apply({...changes,context,day:routine.day,minutes:timeState.minutes,phase:timeState.phase});
    if(!result.ok) return result;
    Lucky.scheduleRescue(changes.lucky,routine.day,changes.farm.money);
    Economy.noteCityMilestone(changes.economy,changes.farm.money);
    const charge=payer&&result.energy?{person:payer,cost:result.energy}:null;
    if(!save(false,changes,{charge,needs:result.needs})) {
      return {ok:false,message:'The change could not be saved. If another tab is playing this slot, reload here first.'};
    }
    ({economy,production,upgrades,farm,kitchen,fishing,outdoors,carriedItems,story,lucky,chapterProgress,plantResources,relationship,bathroom,villagePets}=changes);
    Farm.setField(farm);
    WorldScenes.setEquipment(economy);
    farm.waterCapacity=Upgrades.value(upgrades,'watering');
    for(const person of people) Object.assign(person,Upgrades.character(upgrades,person.id));
    if(charge) spendEnergy(payer,charge.cost);
    if(result.needs) for(const person of people) if(result.needs[person.id]) person.needs=result.needs[person.id];
    refresh();
    return result;
  }

  function materialStock(person) {
    const context=foodContext(undefined,person.id);
    return Object.fromEntries(['wood','stone','nails'].map(id=>[id,Kitchen.recipeStock(kitchen,context,id)]));
  }

  function showRepair(item) {
    stopWalk();
    const details=Repair.inspect(outdoors,item.repair,active,materialStock(active));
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
    if(!ContextActions.allowed(person.id,'repair')) return;
    const id=item.repair;
    const result=commitEconomy(({outdoors:yard,kitchen:food,context})=>Repair.start(yard,food.stock.pantry,id,person,{kitchen:food,context}),person);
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
    if(person.zone!=='garden'||!maps.garden.canInteract(person,merchantTarget)||!routine.merchant) {
      speak(person,'Uncle Ben visits the farm in the afternoon.');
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
      goal:()=>Economy.savings(economy,farm.money,upgrades),
      offers:kind=>Economy.offers(economy,kitchen,foodContext(undefined,person.id),story.luckyAdopted,kind),
      saleRisksMeal:(offer,count)=>Economy.saleRisksMeal(kitchen,foodContext(),routine,offer,count),
      trade:command=>{
        const before=Economy.savings(economy,farm.money,upgrades);
        const result=commitEconomy(state=>Economy.trade({...state,context:{...state.context,owner:person.id}},command));
        if(result.ok&&command.kind==='sell') {
          const greeting=command.specimenId?'That’s a fine fish!':MerchantNPC.sales[saleIndex++%MerchantNPC.sales.length];
          result.message=`${greeting} ${result.message}`;
          const after=Economy.savings(economy,farm.money,upgrades);
          if(before?.remaining>0&&after?.remaining===0) result.message+=` You can now afford your ${after.name}!`;
          else if(after?.remaining>0) result.message+=` ${MarketUI.coins(after.remaining)} to your ${after.name}.`;
          if(!reduced()) dom('coin-mark').animate([{transform:'scale(1)'},{transform:'scale(1.35)'},{transform:'scale(1)'}],{duration:420});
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
    if(active.zone!=='garden'||!routine.merchant||overlayOpen()||mealBusy()||active.intent||
      economy.greeted.includes(active.id)||(active.notice?.until??0)>now) return;
    if(maps.garden.distance(active,merchantTarget)>1.95) return;
    economy.greeted.push(active.id);
    merchantWaveUntil=now+1800;
    speak(active,`Uncle Ben: ${MerchantNPC.greeting(routine.day,timeState.minutes-(routine.day-1)*1440)}`,'happy',3800);
    save();
  }

  function showLuckyStory() {
    luckySceneShown=lucky.stage;
    stopWalk();
    LuckyUI.dialogue(household,lucky,routine.day,skip=>{
      const result=commitEconomy(({lucky:pet,story:chapter,chapterProgress:progress})=>{
        const ready=Repair.doghouseReady(outdoors);
        if(!(skip?Lucky.adopt(pet,ready):Lucky.nextLine(pet,ready))) return {ok:false,message:'This part of the story is already complete.'};
        chapter.luckyAdopted=pet.stage==='adopted';
        if(chapter.luckyAdopted) {
          ChapterStory.record(progress,'rescue');
          ChapterStory.record(progress,'lucky');
        }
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
    const context=foodContext(undefined,person.id);
    const sources=Kitchen.connectedSources(context);
    const carriedFood=CarryItems.held(carriedItems,person.id).find(item=>item.kind==='goods'&&item.stockId==='dog-food');
    const food=[];
    if(carriedFood) food.push({id:carriedFood.id,label:`Dog food · in hand · ${carriedFood.count}`});
    for(const place of sources) {
      const stock=Kitchen.amount(kitchen,context,place,'dog-food');
      if(stock) food.push({id:place,label:`Dog food · ${Kitchen.locations[place]} · ${stock}`});
      for(const item of Fishing.at(fishing,place)) food.push({id:item.id,label:`${Fishing.describe(item)} · ${Kitchen.locations[place]}`});
    }
    LuckyUI.menu(household,{state:lucky,food,water:farm.water>0,ready:Repair.doghouseReady(outdoors),run:(command,selected)=>{
      const result=commitEconomy(({lucky:pet,kitchen:foodStock,farm:field,fishing:catches,context:ledger,carriedItems:items})=>{
        const portion=()=>{
          if(!food.some(item=>item.id===selected)) return false;
          const fish=Fishing.find(catches,selected);
          if(fish) return sources.includes(fish.place)&&Fishing.move(catches,fish.id,fish.place,'consumed')&&fish.id;
          if(selected===carriedFood?.id) return CarryItems.spendGoods(items,CarryItems.get(items,selected),1)&&'dog-food';
          return Kitchen.withdraw(foodStock,ledger,selected,'dog-food',1)&&'dog-food';
        };
        const message=Lucky.interact(pet,command,{person:person.id,food:portion,
          water:()=>{if(!field.water) return false;field.water--;return true;},
        });
        return {ok:!!message,message:message||Lucky.careProblem(pet,command)||'That action is unavailable right now.'};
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
    const angler=people.find(person=>person.zone==='garden'&&liveCast(person))??null;
    const action=lucky.action;
    const changed=Lucky.tick(lucky,luckyNavigation,{dt,seconds,minute:GameTime.minuteOfDay(timeState.minutes),
      ready:Repair.doghouseReady(outdoors),people,fishing:angler,held:active.intent===luckyTarget||active.queued?.item===luckyTarget||chapterProgress.together?.kind==='pet'});
    syncLuckyMarker();
    if(action?.command&&!lucky.action) {
      if(['feed','play'].includes(action.command)) ChapterStory.record(chapterProgress,'petCare');
      const zone=lucky.indoor?'house':'garden';
      const {x,y}=lucky.indoor?Lucky.spots.livingRoom:lucky;
      for(const [dx,delay] of [[-9,0],[8,220],[0,440]]) {
        effects.push({x,y,dx,z:40,start:now+delay,duration:1140,kind:'heart',zone});
      }
      if(active.zone===zone) chime();
    }
    if(changed) save();
    LuckyUI.refresh(household,lucky);
  }

  function presentLuckyEvents() {
    if(front.screen()!=='game'||overlayOpen()||mealBusy()||bedtime.day!==null) return;
    if(lucky.stage==='queued'&&!active.action&&!liveCast(active)&&!active.activity) {
      Lucky.startRescue(lucky);
      save();
      refresh();
      soundCue('bark');
      showLuckyStory();
    } else if((lucky.stage==='rescue'||lucky.stage==='welcome')&&luckySceneShown!==lucky.stage&&!active.action&&!active.route.length) {
      showLuckyStory();
    }
  }

  function updateSavingsHUD() {
    const control=dom('savings-hud');
    const goal=Economy.savings(economy,farm.money,upgrades);
    control.hidden=!goal;
    if(!goal) return;
    const title=control.querySelector('.savings-hud-label');
    const mark=control.querySelector('.savings-hud-icon');
    if(mark.dataset.icon!==goal.icon) {
      mark.dataset.icon=goal.icon;
      mark.innerHTML=icon(goal.icon);
    }
    title.textContent=`${goal.name} · ${MarketUI.goalStatus(goal)}`;
    control.style.setProperty('--goal-progress',goal.fraction);
  }

  const workshopTarget=WorldScenes.maps.road.objects.find(item=>item.building==='carpenter-workshop');
  const villageResidents=()=>WorldScenes.maps.road.objects.filter(item=>item.kind==='resident');
  const villagePetSites=()=>WorldScenes.animals.filter(site=>site.pet);
  const villageProximityMarkers=()=>[...villageResidents(),...villagePetSites().map(site=>site.target)];
  const carpenter=()=>villageResidents().find(item=>item.resident==='ko_phone');

  function equipmentModel(seller=null,back=null,shop=null) {
    const localWorkshop=shop==='workshop';
    return {icon,shop,data:()=>({economy,farm,upgrades,day:routine.day}),
      chooseGoal:id=>commitEconomy(({economy:ledger})=>Economy.selectGoal(ledger,id)),
      order:id=>{
        if(!Economy.atWorkshop(id)||!localWorkshop||seller!==active||seller.zone!=='road'||!VillageNPCs.canUseService(maps.road,seller,workshopTarget,carpenter()))
          return transferFailure('Order at Ko Phone’s village workshop.');
        return commitEconomy(state=>Economy.orderEquipment(state,id),seller);
      },
      visit:()=>{
        household.close();
        selectDaily('road',workshopTarget);
      },back,
    };
  }

  function showUpgradeCenter(message='') {
    UpgradeUI.show(household,{
      context:()=>({upgrades,economy,fishing,farm}),
      buy:(id,level)=>commitEconomy(state=>Upgrades.start(state.upgrades,id,level,state)),
      icon,
    },message);
  }

  function updateUpgradeHUD() {
    const count=Upgrades.offers(upgrades,{economy,farm,fishing}).filter(offer=>offer.affordable).length;
    const button=dom('upgrade-button');
    const badge=dom('upgrade-badge');
    const activeJobs=Object.keys(upgrades.jobs).length;
    button.dataset.upgrading=String(activeJobs>0);
    button.title=`Upgrade Center · ${count} affordable · ${activeJobs} active`;
    button.setAttribute('aria-description',`${count} affordable upgrades, ${activeJobs} in progress`);
    badge.hidden=!count;
    badge.textContent=count;
  }

  function tickUpgrades(seconds) {
    if(Upgrades.elapse(upgrades,seconds)) {
      const result=commitEconomy(({upgrades:progress})=>{
        const completed=Upgrades.complete(progress);
        return {ok:!!completed.length,completed};
      });
      if(result.ok) {
        const message=`${result.completed.map(id=>Upgrades.catalog[id].name).join(' and ')} upgraded.`;
        const notice=dom('upgrade-notice');
        notice.textContent=message;
        notice.hidden=false;
        upgradeNoticeUntil=now+4800;
        chime();
        if(household.dialog.open&&household.dialog.dataset.mode==='upgrades') showUpgradeCenter(message);
      }
    }
    UpgradeUI.update(household,upgrades);
    if(now>=upgradeNoticeUntil) dom('upgrade-notice').hidden=true;
  }

  function showFinances() {
    if(mealBusy()||overlayOpen()) return;
    stopWalk();
    MarketUI.finances(household,equipmentModel());
  }

  const ingredientHints={
    water:'Fill cooking water from the kitchen jar.',
    paddy:'Collect paddy from the farm. Uncle Ben sells seeds after Rice Mill delivery.',
    chickpea:'Grow chickpeas from Uncle Ben’s seeds after Bean and Oil Machine delivery.',
    peanut:'Grow peanuts after Bean and Oil Machine delivery.',
    sesame:'Grow sesame after Bean and Oil Machine delivery.',
    rice:'Mill paddy or buy rice from Uncle Ben.',
    fish:'Fish at the pond or visit Uncle Ben.',
    onion:'Grow onions from Uncle Ben’s seeds.',
    oil:'Buy cooking oil from Uncle Ben or use pressed oil.',
    'chickpea-flour':'Grind chickpeas or buy flour from Uncle Ben.',
    'rice-flour':'Use a delivered Rice Flour Grinder.',
    'rice-noodles':'Use a delivered Noodle Press.',
    'cooked-rice':'Cook Steamed Rice and choose Store cooked rice.',
    egg:'Feed a chicken at the coop and collect the egg.',
  };

  function stationJobs(equipment) {
    if(equipment==='chickenCoop') return Economy.hens(economy).map(hen=>[hen.id,production.jobs[hen.id]]).filter(([,job])=>job);
    return Production.atStation(production,equipment);
  }

  function useStation(person,item) {
    const key=stationJobs(item.equipment).find(([,job])=>job.remaining===0)?.[0];
    if(key) {
      const result=collectProduct(key);
      if(result.ok) {speak(person,result.message,'happy');return;}
      showStation(person,item,result.message);
    } else showStation(person,item);
  }

  function collectProduct(key) {
    return commitEconomy(state=>Production.collect(state.production,key,state));
  }

  function setCoopCleaningPose(person) {
    const job=production.coop.cleaning;
    person.action={coopClean:true,pose:'sweep',start:now-(job.total-job.remaining)*1000,end:Infinity};
  }

  function beginCoopCleaning(person,item) {
    if(person!==active||person.zone!=='garden'||!map(person).canInteract(person,item)||person.action||
        handOccupied(person)||!CharacterEnergy.canSpend(person,Production.coopCare.energy)) {
      return transferFailure('Give the cleaner free hands and enough energy to sweep.');
    }
    const result=commitEconomy(({production:work})=>Production.cleanCoop(work,person.id)?
      {ok:true,energy:Production.coopCare.energy}:transferFailure('The coop is already clean or being swept.'),person);
    if(result.ok) {
      setCoopCleaningPose(person);
      household.close();
      canvas.focus({preventScroll:true});
    }
    return result;
  }

  function showStation(person,item,message='') {
    if(!Economy.installed(economy,item.equipment)) return;
    stopWalk();
    openStation={person,item};
    const {node,button}=HouseholdUI;
    const title=Economy.equipment[item.equipment].name;
    const content=node('div','','production-panel');
    const start=(key,id)=>{
      const result=commitEconomy(state=>Production.start(state.production,key,id,state),person);
      if(result.ok) showStation(person,item,result.message);
      return result;
    };
    const appendJob=(target,job,key)=>{
      if(job.remaining>0) target.append(ProductionUI.progressBar(job,key));
      else target.append(button(key.startsWith('hen-')?'Collect Egg':'Collect Products',()=>{
        const result=collectProduct(key);
        showStation(person,item,result.message);
      },{primary:true}));
    };
    if(item.equipment==='chickenCoop') {
      const flock=Economy.hens(economy);
      const stock=Production.stock(kitchen,foodContext(undefined,person.id),'broken-rice');
      const need=Production.machines.eggs.needs['broken-rice'];
      const coop=production.coop;
      const header=node('div','','coop-summary');
      const stats=node('div');
      const feed=node('span',`${stock} Broken Rice · ${need} per chicken`,'coop-feed');
      feed.dataset.stock=stock>=need?'enough':'missing';
      feed.prepend(ProductionArt.picture('broken-rice','machine-product'));
      const meter=node('progress');
      meter.max=100;
      meter.value=coop.cleanliness;
      meter.setAttribute('aria-label','Coop cleanliness');
      stats.append(node('strong',`${flock.length} / ${Economy.coopCapacity(upgrades)} chickens`),feed,
        node('span',`Cleanliness ${coop.cleanliness}%`),meter,
        button(coop.cleaning?'Cleaning in progress':`Clean coop · ${Production.coopCare.seconds}s`,()=>{
          const result=beginCoopCleaning(person,item);
          if(!result.ok) showStation(person,item,result.message);
        },{disabled:coop.cleanliness===100||!!coop.cleaning}));
      if(coop.cleaning) stats.append(ProductionUI.progressBar(coop.cleaning,'coop-clean'));
      header.append(ProductionArt.picture('chickenCoop'),stats);
      content.append(header);
      if(!flock.length) content.append(node('p','Order chickens from Ko Phone. They arrive the following morning.'));
      for(const [index,hen] of flock.entries()) {
        const row=node('div','','production-hen');
        const color=Production.henColor(hen.id);
        const job=production.jobs[hen.id];
        const info=node('div','','coop-hen-info');
        info.append(node('strong',`Chicken ${index+1}`),
          node('small',job?job.remaining>0?'Fed · egg developing':'Egg ready':stock>=need?'Ready to feed':'Needs Broken Rice'));
        const controls=node('div','','coop-hen-info');
        controls.append(ProductionUI.outputList(Production.machines.eggs.outputs,true));
        if(job) appendJob(controls,job,hen.id);
        else controls.append(button('Feed',()=>{
          const result=start(hen.id,'eggs');
          if(!result.ok) showStation(person,item,result.message);
        },{disabled:stock<need}));
        row.append(ProductionArt.picture(color+'Hen'),info,controls);
        content.append(row);
      }
    } else {
      const jobs=Production.atStation(production,item.equipment);
      const slots=Production.slotLimit(upgrades,item.equipment);
      const phase=jobs.some(([,job])=>job.remaining===0)?'completed':jobs.length?'processing':'idle';
      const header=node('div','','machine-header');
      header.append(ProductionArt.picture(ProductionArt.machineArt(item.equipment,phase)),
        node('p',`${jobs.length}/${slots} slots occupied · Main Storage`));
      content.append(header);
      for(const [key,job] of jobs) {
        const spec=Production.machines[job.id];
        const card=node('section','','production-hen');
        card.append(ProductionArt.picture(spec.art),node('strong',spec.name));
        const status=node('div');
        status.append(ProductionUI.outputList(job.outputs,true));
        appendJob(status,job,key);
        card.append(status);
        content.append(card);
      }
      if(jobs.length<slots) content.append(ProductionUI.recipeBook({
        recipes:Production.recipesFor(item.equipment).map(([id,spec])=>[id,{...spec,seconds:Upgrades.machineSeconds(upgrades,spec)}]),
        stock:id=>Production.stock(kitchen,foodContext(undefined,person.id),id),run:id=>start(item.equipment,id),hints:ingredientHints,machine:true,
      }));
    }
    const status=node('p',message,'recipe-status');
    status.setAttribute('role','status');
    content.append(status);
    household.render('production',title,'Farmyard',content,person);
  }

  function canSpendTime(person,target) {
    return person.zone===target.zone&&!mealBusy()&&!chapterProgress.together&&
      ![person,target].some(who=>who.sleeping||who.action||who.rest?.remaining||liveCast(who));
  }

  function giveItem(person,target,id) {
    if(!canSpendTime(person,target)||!partnerAvailable(target)||Math.hypot(person.x-target.x,person.y-target.y)>1.22) {
      speak(person,`${target.name} is busy. The item is still with you.`,'puzzled');
      return;
    }
    const item=CarryItems.find(carriedItems,fishing,id);
    if(!item||Kitchen.reservedGift(kitchen,id)||handOccupied(target)) {
      speak(person,`${target.name} needs free hands to take this.`,'puzzled');
      return;
    }
    const result=commitEconomy(({carriedItems:items,fishing:fish})=>{
      const record=CarryItems.find(items,fish,id);
      return record&&CarryItems.give(items,fish,record,person.id,target.id)?
        {ok:true,message:`Thanks for the ${CarryItems.label(record).toLowerCase()}!`}:transferFailure('This item is no longer in your hands.');
    });
    if(!result.ok) {speak(person,result.message,'puzzled');return;}
    chooseTool('hands',target);
    face(target,person.x-target.x,person.y-target.y);
    speak(target,result.message,'happy',4600);
    const edible=target.id==='juju'&&CarryItems.edible(item);
    ChapterUI.gift(household,{target,message:result.message,cook:edible?()=>queueGiftCooking(target,id):null,
      detail:edible&&!Kitchen.giftRecipe(kitchen,foodContext(undefined,'juju'),item)?'We can keep this for a recipe once the other ingredients are ready.':''});
  }

  function queueGiftCooking(juju,id) {
    const item=CarryItems.find(carriedItems,fishing,id);
    if(juju.id!=='juju'||!CarryItems.isHeld(item,juju.id)||!CarryItems.edible(item))
      return 'That ingredient is no longer with Juju.';
    if(!partnerAvailable(juju)) return 'Juju is busy. The ingredient is safe with her.';
    if(kitchen.ready) return 'There is already a meal ready at the stove. Juju will keep this ingredient.';
    if(!mealForCooking()) return 'Both meals are finished today. Juju will keep the ingredient.';
    if(!Kitchen.giftRecipe(kitchen,foodContext(undefined,'juju'),item)) return 'No recipe uses this ingredient with what we have. It will stay in Juju’s hands.';
    if(!CharacterEnergy.canSpend(juju,Kitchen.config.energy)) return 'Juju needs a rest before cooking. The ingredient stays with her.';
    const result=commitEconomy(({kitchen:food})=>{
      food.gift=id;
      return {ok:true};
    });
    if(!result.ok) return result.message;
    household.close();
    stopWalk();
    juju.route=[];
    juju.intent=null;
    juju.householdTrip=null;
    speak(active,'Juju is taking the ingredient to the kitchen.');
  }

  function cancelGiftErrand(message=null) {
    const juju=people[0];
    kitchen.gift=null;
    juju.householdTrip=null;
    juju.activity=null;
    if(message) speak(active,message,'puzzled');
    refresh();
    save();
  }

  function tickGiftErrand(dt) {
    if(!kitchen.gift||overlayOpen()) return;
    const juju=people[0];
    if(juju.sleeping||juju.action||juju.rest?.remaining||togetherBusy(juju)) return;
    const item=CarryItems.find(carriedItems,fishing,kitchen.gift);
    if(!CarryItems.isHeld(item,juju.id)) {cancelGiftErrand('That ingredient is no longer with Juju.');return;}
    juju.activity='Taking an ingredient to the kitchen';
    if(!autoWalk(juju,House.cookStand,'house',dt)) {
      if((juju.householdTrip?.failed??0)>10) cancelGiftErrand('The kitchen path is blocked. The ingredient is still with Juju.');
      return;
    }
    const recipe=Kitchen.giftRecipe(kitchen,foodContext(undefined,'juju'),item);
    if(!recipe||!startCooking(juju,recipe,null,item))
      cancelGiftErrand('Juju could not cook here just now. She kept the ingredient.');
    else speak(active,`Juju is cooking ${Kitchen.recipes[recipe].name.toLowerCase()}.`);
  }

  function showCompanionCommands() {
    if(overlayOpen()) return;
    closeWorldActions();
    const choices=[
      {label:'Come to Dinner',icon:'heart',run:askForDinner},
      {label:'Come to Bed',icon:'sleep',run:showBedtime},
      {label:'Relax Together',icon:'sit',run:()=>startRelax(active)},
    ];
    choices.unshift({label:'Quick Housekeeping',icon:'broom',run:()=>showQuickHousekeeping()});
    if(active.id==='thithi') choices.push({label:'Cook a Meal',icon:'pot',run:showCompanionRecipes});
    if(companion.mode||bedtime.day!==null||chapterProgress.together) choices.push({label:'Stop Current Task',run:()=>{
      if(companion.mode) stopCompanion(true);
      else if(bedtime.day!==null) cancelBedtime();
      else finishTogether();
    }});
    if(kitchen.ready?.shared&&!kitchen.ready.delivery&&!kitchen.ready.requested) choices.push({label:'Bring our meal',icon:'pot',run:requestSharedMeal});
    if(chapterProgress.together?.kind==='relax'&&chapterProgress.together.phase==='perform') choices.push({
      label:'Talk on the sofa',run:()=>speak(active,'It’s nice to sit here together.','happy'),
    });
    showChoices(active.id==='thithi'?'Juju’s tasks':'Together',choices);
  }

  function showCompanionRecipes() {
    const recipes=Object.entries(Production.meals).filter(([id])=>Kitchen.canCook(kitchen,foodContext(undefined,'juju'),id));
    if(!recipes.length&&!kitchen.job?.paused) {speak(active,'Juju doesn’t have the ingredients for a recipe yet.');return;}
    const choices=recipes.map(([id,item])=>({label:item.name,icon:'pot',run:()=>assignCompanion('cook',id)}));
    if(kitchen.job?.paused) choices.unshift({label:`Resume ${Kitchen.mealName(kitchen.job.recipe)}`,icon:'pot',run:()=>assignCompanion('cook',kitchen.job.recipe)});
    showChoices('Choose a meal for Juju',choices);
  }

  function assignCompanion(mode,recipe=null) {
    if(active.id!=='thithi'||bedtime.day!==null||mealBusy()) return;
    if(mode==='cook'&&(kitchen.ready||kitchen.gift||kitchen.job&&!kitchen.job.paused)) {
      speak(active,'The stove already has a meal.');return;
    }
    stopCompanion();
    Companion.assign(companion,mode,done,housekeeping,recipe);
    dom('companion-reminder').hidden=true;
    speak(active,{clean:'Juju will work through the household chores.',dishes:'Juju will wash and put away the plates.',
      cook:'Juju will head to the kitchen to cook.'}[mode]);
    save();
  }

  function stopCompanion(notify=false) {
    const juju=people[0];
    if(!Companion.suspend(companion,juju.action,now,kitchen)) return;
    if(juju.action?.companion) juju.action=null;
    juju.householdTrip=null;
    juju.activity=null;
    juju.moving=false;
    if(notify) {
      speak(active,'Juju stopped. Unfinished work is still there.');
      refresh();
      save();
    }
  }

  const quickWorld=()=>({done,housekeeping,plates,clothing});

  function quickGroup(item) {
    if(ContextActions.plateAction(item)) return 'plates';
    return QuickHousekeeping.task(item.id)?.group??
      (['wardrobe','clothesline'].includes(item.kind)?'laundry':null);
  }

  function manualBusy(group) {
    return group==='plates'?dishDialog.open:
      group==='laundry'&&household.dialog.open&&['laundry','line','wardrobe'].includes(household.dialog.dataset.mode);
  }

  function quickInteraction(item) {
    const task=QuickHousekeeping.task(item.id);
    if(!task) return false;
    if(['dishes','laundry'].includes(task.kind)) openCleaningChoice(item);
    else assignQuick(item.id,active);
    return true;
  }

  function openCleaningChoice(item) {
    const task=QuickHousekeeping.task(item.id);
    showChoices(task.label,[
      {label:'Quick Clean',icon:task.kind==='dishes'?'sponge':'soap',run:()=>assignQuick(task.id,active,{washAfter:true})},
      {label:'Manual Clean',icon:'hands',run:()=>startManualCleaning(task.id)},
    ]);
  }

  function startManualCleaning(id) {
    const task=QuickHousekeeping.task(id);
    const juju=people[0];
    const reserved=QuickHousekeeping.reserved(quick,task.group);
    if(reserved||quick.jobs.juju&&!quick.jobs.juju.paused) {
      speak(active,reserved?'Finish or cancel the assigned chore before using the manual station.':
        'Pause Juju’s current assignment in Housekeeping before cleaning manually.','puzzled');
      return;
    }
    if(juju!==active) switchTo(juju.id);
    if(id==='dishes'&&!canWashDishes(juju)&&!dishBacklog().table) {
      speak(active,'The sink is empty. Check the table or drying rack.');
      return;
    }
    const station=id==='dishes'&&!canWashDishes(juju)?mealDishes:choreById[id];
    const target={...station,manualClean:true};
    if(juju.zone==='house') approach(target);
    else {const portal=WorldScenes.nextPortal(juju.zone,'house');if(portal) approach(portal,{zone:'house',task:target});}
  }

  function showQuickHousekeeping(person=active) {
    closeWorldActions();
    toggleTools(false);
    stopWalk();
    const {node,button}=HouseholdUI;
    const content=node('div','','quick-housekeeping');
    const selectors=node('div','','routine-actions');
    selectors.setAttribute('aria-label','Assign housekeeping to');
    for(const who of people) {
      const select=button(who.name,()=>showQuickHousekeeping(who),{primary:who===person});
      select.setAttribute('aria-pressed',String(who===person));
      selectors.append(select);
    }
    content.append(selectors);
    for(const who of people) {
      const job=quick.jobs[who.id];
      if(!job) continue;
      const task=QuickHousekeeping.task(job.task);
      const row=node('div','','quick-job');
      row.append(node('strong',`${who.name} · ${task.label}`));
      const progress=node('progress');
      progress.dataset.quickProgress=who.id;
      progress.max=job.total;
      progress.value=progress.max-job.remaining;
      progress.setAttribute('aria-label',`${who.name} · ${task.label} progress`);
      const status=node('small');
      status.dataset.quickStatus=who.id;
      row.append(progress,status,button(job.paused?'Resume':'Pause',()=>{
        job.paused=!job.paused;
        releaseQuickPose(who);
        save();
        if(job.paused) showQuickHousekeeping(person);
        else household.close();
      }),button('Cancel',()=>{
        delete quick.jobs[who.id];
        releaseQuickPose(who);
        refresh();
        save();
        showQuickHousekeeping(person);
      }));
      content.append(row);
    }
    const list=node('ul','','quick-task-list');
    const collection=QuickHousekeeping.task('collect-clothes');
    const dirty=QuickHousekeeping.candidates(collection,person.id,quickWorld()).length;
    for(const task of QuickHousekeeping.tasks()) {
      const available=QuickHousekeeping.candidates(task,person.id,quickWorld()).length;
      const pickup=task.kind==='laundry'&&dirty>0;
      if(!available&&!pickup) continue;
      const row=node('li');
      const seconds=entry=>Number(QuickHousekeeping.seconds(entry,person.houseReduction).toFixed(1));
      const duration=pickup?`${seconds(collection)}s pickup + ${seconds(task)}s`:`${seconds(task)}s`;
      const energy=QuickHousekeeping.cost(task,available+(pickup?dirty:0))+(pickup?QuickHousekeeping.cost(collection,dirty):0);
      row.append(node('strong',task.label),node('small',`${duration} · ${energy} energy`),
        button(task.kind==='dishes'||task.kind==='laundry'?'Quick Clean':'Assign',()=>assignQuick(task.id,person,{washAfter:pickup}),{
          primary:true,disabled:!!quick.jobs[person.id]||QuickHousekeeping.reserved(quick,task.group),
        }));
      row.lastElementChild.setAttribute('aria-label',`Assign ${task.label.toLowerCase()} to ${person.name}`);
      if(['dishes','laundry'].includes(task.kind)) row.append(button('Manual Clean',()=>{
        household.close();
        startManualCleaning(task.id);
      },{disabled:QuickHousekeeping.reserved(quick,task.group)}));
      list.append(row);
    }
    if(list.childElementCount) content.append(list);
    else content.append(node('p','There’s no housekeeping waiting for this character.'));
    household.render('quick-housekeeping','Housekeeping','Choose who does the work',content,person);
    updateQuickProgress();
  }

  function assignQuick(id,person,{washAfter=false}={}) {
    const task=QuickHousekeeping.task(id);
    const autoCollect=task.kind==='laundry'&&washAfter&&clothing.items.some(entry=>entry.location==='dirty-basket');
    const target=autoCollect?QuickHousekeeping.task('collect-clothes'):task;
    const message=manualBusy(task.group)?'Finish or close the manual activity first.':
      quick.jobs[person.id]?`${person.name} already has an assignment. Open Housekeeping to manage it.`:
      QuickHousekeeping.reserved(quick,task.group)?'That chore is already assigned.':
      !QuickHousekeeping.candidates(target,person.id,quickWorld()).length?'There’s nothing to do there right now.':'';
    if(message) {
      if(household.dialog.open) household.close();
      speak(active,message,'puzzled');
      return false;
    }
    if(person.id==='juju'&&['clean','dishes'].includes(companion.mode)) stopCompanion();
    if(!QuickHousekeeping.assign(quick,person.id,target.id,{washAfter:autoCollect,reduction:person.houseReduction})) return false;
    if(household.dialog.open) household.close();
    if(person===active) stopWalk();
    else {
      person.route=[];
      person.intent=null;
      person.queued=null;
    }
    dom('companion-reminder').hidden=true;
    speak(active,person===active?`I’ll get to work. ${target.label}.`:`${person.name} will get to work. ${target.label}.`);
    refresh();
    save();
    return true;
  }

  function releaseQuickPose(person) {
    if(person.action?.quick) person.action=null;
    if(person.quickTrip&&person.householdTrip===person.quickTrip) {
      person.householdTrip=null;
      person.moving=false;
    }
    person.quickTrip=null;
  }

  function pauseQuickForControl(person) {
    const job=quick.jobs[person.id];
    if(!job||job.paused) return;
    job.paused=true;
    releaseQuickPose(person);
    refresh();
    save();
  }

  function quickConflict(person,item) {
    return bedtime.day!==null||brushGather||togetherBusy(person)||person.sleeping||
      person.rest?.remaining||liveCast(person)||mealBusy(person)||
      bathroom.privacy?.owner===person.id||manualBusy(item.group)||
      washOwner===person||household.manual()&&household.owner()===person||
      person.id==='juju'&&(companion.mode==='cook'||kitchen.gift||kitchen.job&&!kitchen.job.paused||
        kitchen.ready?.delivery||kitchen.ready?.requested);
  }

  function suspendConflictingQuickWork() {
    for(const person of people) {
      const job=quick.jobs[person.id];
      if(job&&quickConflict(person,QuickHousekeeping.task(job.task))) releaseQuickPose(person);
    }
  }

  function hasHousekeepingBacklog() {
    return !!(Companion.waiting(done,housekeeping).length||Laundry.dirty(clothing).length||
      dishBacklog().total||people.some(person=>Housekeeping.held(housekeeping,person.id).length));
  }

  function offerQuickReminder() {
    if(overlayOpen()||mealBusy()||bedtime.day!==null||liveCast(active)||active.action||
      (active.notice?.until??0)>now) return;
    if(!QuickHousekeeping.reminder(quick,hasHousekeepingBacklog())) return;
    dom('companion-reminder').hidden=false;
    speak(active,'A few chores have piled up. We can do one together whenever there’s time.','happy',6000,pickOther());
    save();
  }

  function updateQuickProgress() {
    for(const person of people) {
      const job=quick.jobs[person.id];
      const action=person.action;
      const item=action?.item;
      const refill=item===refillTarget;
      const timed=refill||item?.category||item?.id==='fold';
      if(action?.pose==='bath'&&bathroom.soak?.owner===person.id) {
        const total=Bathroom.config.soakSeconds;
        person.workProgress={total,elapsed:total-bathroom.soak.remaining,label:'Bathing',status:`${Math.ceil(bathroom.soak.remaining)}s left`,active:true,picture:'water',tone:'water'};
      } else if(action?.coopClean&&production.coop.cleaning?.owner===person.id) {
        const {total,remaining}=production.coop.cleaning;
        person.workProgress={total,elapsed:total-remaining,label:'Cleaning the coop',status:`${Math.ceil(remaining)}s left`,
          active:true,picture:'broom',tone:'work'};
      } else if(!action?.quick&&timed) {
        const total=(action.duration??item.ms)/1000;
        const remaining=Math.max(0,(action.end-now)/1000);
        person.workProgress={total,elapsed:total-remaining,label:item.label,status:`${Math.ceil(remaining)}s left`,
          active:true,picture:refill?'water':contextAction(item).icon,tone:refill?'water':'work'};
      } else if(job) {
        const task=QuickHousekeeping.task(job.task);
        const total=job.total;
        const working=action?.quick===true;
        const status=job.paused?'Paused':working?`${Math.ceil(job.remaining)}s left`:person.quickTrip?'Walking':'Waiting';
        const picture={collect:'basket',dishes:'sponge',laundry:'soap',hang:'cloth'}[task.kind]??contextAction(task).icon;
        person.workProgress={total,elapsed:total-job.remaining,label:task.label,status,active:working,picture,tone:'work'};
      } else person.workProgress=null;
      if(!job||!household.dialog.open||household.dialog.dataset.mode!=='quick-housekeeping') continue;
      const bar=document.querySelector(`[data-quick-progress="${person.id}"]`);
      if(bar) bar.value=job.total-job.remaining;
      const text=document.querySelector(`[data-quick-status="${person.id}"]`);
      if(text&&text.textContent!==person.workProgress.status) text.textContent=person.workProgress.status;
    }
  }

  function drawWorkIndicators() {
    const visible=[];
    const width=canvas.clientWidth,height=canvas.clientHeight;
    for(const person of people) {
      const view=activityRings[person.id];
      const work=person.workProgress;
      const complete=(person.workCheckUntil??0)>now;
      const show=(work?.active||complete)&&person.zone===active.zone&&bathroom.privacy?.owner!==person.id;
      view.element.hidden=!show;
      if(!show) continue;
      const anchor=characterAnchor(person);
      const point=viewport.toScreen(map().project(anchor.x,anchor.y,64));
      point.y-=29;
      if(point.x<0||point.x>width||point.y>height||point.y< -35) {
        view.element.hidden=true;
        continue;
      }
      point.y=Math.max(22,point.y);
      const detail=complete?{fraction:1,tone:'complete',picture:'check'}:{fraction:work.elapsed/work.total,
        tone:work.tone,picture:work.picture,text:`${Math.ceil(Math.max(0,work.total-work.elapsed))}s`};
      view.render(detail);
      visible.push({point,view,complete});
    }
    const repair=outdoors.repairs.doghouse;
    const pet=lucky.action?.command?lucky.action:null;
    for(const [id,job,pos,z,picture] of [
      ['doghouse',repair,maps.garden.center(Repair.facilities.doghouse),75,'hammer'],
      ['lucky',pet,lucky.indoor?Lucky.spots.livingRoom:lucky,48,'paw'],
      ...Object.entries(WorldScenes.stations).map(([id,station])=>[
        id,stationJobs(id).map(([,job])=>job).find(job=>job.remaining>0),
        {x:station.x+station.w/2,y:station.y+station.d/2},95,id==='chickenCoop'?'egg':'mill',
      ]),
    ]) {
      const view=worldActivityRings[id];
      view.element.hidden=true;
      const zone=id==='lucky'&&lucky.indoor?'house':'garden';
      if(active.zone!==zone||!job) continue;
      const point=viewport.toScreen(map().project(pos.x,pos.y,z));
      if(point.x<0||point.x>width||point.y>height||point.y< -35) continue;
      view.element.hidden=false;
      view.render({fraction:1-job.remaining/(job.duration??job.total),tone:'work',picture,text:`${Math.ceil(job.remaining)}s`});
      visible.push({point,view,complete:false});
    }
    const offsets=WorldTargets.spaceMarkers(visible.map(entry=>entry.point),41);
    for(const [index,{point,view,complete}] of visible.entries()) {
      const offset=offsets[index];
      view.element.style.transform=`translate3d(${point.x+offset.x}px,${Math.max(20,point.y+offset.y)}px,0) translate(-50%,-50%)`;
      view.element.classList.toggle('is-complete',complete);
    }
  }

  function finishQuick(person,item) {
    const draft=structuredClone({quick,housekeeping,routine,done,chapterProgress});
    // Open manual mini-games keep references to their inventory and selected items.
    draft.plates=item.kind==='dishes'?structuredClone(plates):plates;
    draft.clothing=item.group==='laundry'?structuredClone(clothing):clothing;
    const result=QuickHousekeeping.finish(draft.quick,person.id,draft,routine.day,person.energy,person.houseReduction);
    if(!result) {
      pauseQuickForControl(person);
      speak(person,'This job needs room, supplies, or more energy.','puzzled');
      return;
    }
    if(!Plates.backlog(draft.plates).total) {
      draft.done.add('dishes');
      draft.routine.dishSkips=0;
    }
    if(!Laundry.dirty(draft.clothing).length) {
      draft.done.add('laundry');
      draft.routine.laundrySkips=0;
    }
    if(result.kind==='collect') ChapterStory.record(draft.chapterProgress,'laundryStart');
    const saved=save(false,{quick:draft.quick,plates:draft.plates,laundryState:draft.clothing,
      housekeeping:draft.housekeeping,routine:draft.routine,done:[...draft.done],chapterProgress:draft.chapterProgress},
      {charge:{person,cost:result.charge}});
    if(!saved) {
      quick.jobs[person.id].paused=true;
      releaseQuickPose(person);
      speak(person,'The job is paused because the game could not save.','puzzled');
      refresh();
      return;
    }
    ({quick,plates,clothing,housekeeping,routine,done,chapterProgress}=draft);
    releaseQuickPose(person);
    person.workCheckUntil=now+1050;
    spendEnergy(person,result.charge);
    if(item.kind==='sweep') noteTutorial('clean',false);
    const pos=map(person).center(item);
    effects.push({...pos,z:item.target?35:9,start:now,zone:item.zone});
    const message={dishes:'The clean plates are on the drying rack.',laundry:'The washed clothes are ready to hang.',
      collect:'The dirty outfits are at the basin.',hang:'The clothes are drying on the line.'}[result.kind]??'All tidy.';
    speak(person,message,'happy');
    chime();
    refresh();
    if(household.dialog.open&&household.dialog.dataset.mode==='quick-housekeeping') showQuickHousekeeping(household.owner());
  }

  function tickQuick(seconds,dt) {
    for(const person of people) {
      const job=quick.jobs[person.id];
      if(!job||job.paused||person.action&&!person.action.quick) continue;
      const item=QuickHousekeeping.task(job.task);
      if(quickConflict(person,item)) continue;
      if(overlayOpen()&&person===active&&!person.action?.quick) continue;
      const entries=QuickHousekeeping.current(item,person.id,quickWorld(),job);
      if(!entries.length) {
        delete quick.jobs[person.id];
        releaseQuickPose(person);
        speak(person,item.kind==='hang'?'There is no room for damp clothes on the line.':'That chore is already done.');
        refresh();
        save();
        continue;
      }
      if(!CharacterEnergy.canSpend(person,QuickHousekeeping.cost(item,entries.length))) {
        pauseQuickForControl(person);
        tired(person);
        continue;
      }
      const fetch=item.kind==='hang'&&entries.some(entry=>entry.location==='washed-basket');
      const target=fetch?QuickHousekeeping.task('laundry'):item;
      if(!autoWalk(person,target,target.zone,dt)) {
        person.quickTrip=person.householdTrip;
        person.activity=fetch?'Fetching damp clothes':`Heading to ${item.label.toLowerCase()}`;
        if((person.householdTrip?.failed??0)>12) {
          pauseQuickForControl(person);
          speak(person,'The path to the chore is blocked. Resume it when the way is clear.','puzzled');
        }
        continue;
      }
      if(fetch) {
        Laundry.take(clothing,person.id,entries.map(entry=>entry.id));
        save();
        continue;
      }
      if(!person.action?.quick) {
        if(!chooseTool(item.tool,person,false,true)) {pauseQuickForControl(person);continue;}
        if(job.items===null) job.items=entries.map(entry=>entry.id);
        const at=map(person).center(item);
        face(person,at.x-person.x,at.y-person.y);
        const duration=job.total*1000;
        person.action={item,quick:true,pose:item.pose,duration,start:now-duration+job.remaining*1000,end:Infinity};
        refresh();
        save();
        continue;
      }
      if(QuickHousekeeping.advance(job,seconds)) finishQuick(person,item);
      else {
        person.action.start=now-person.action.duration+job.remaining*1000;
        person.activity=`${item.label} · ${Math.ceil(job.remaining)}s`;
      }
    }
  }

  function nextDishTask() {
    const remaining=dishBacklog();
    if(remaining.cleanJuju) return plateCupboard;
    if(remaining.juju) return choreById.dishes;
    if(remaining.table) return mealDishes;
    if(remaining.sink) return choreById.dishes;
    if(remaining.rack) return cleanRack;
    return null;
  }

  function doCompanionDishes(juju,item,seconds) {
    if(item===mealDishes) Plates.collectUsed(plates,juju.id);
    else if(item===cleanRack) Plates.collectClean(plates,juju.id);
    else if(item===plateCupboard) Plates.store(plates,juju.id);
    else {
      if(!chooseTool('sponge',juju,false)) return false;
      const unloaded=Plates.unload(plates,juju.id);
      const plate=Plates.at(plates,'sink')[0];
      if(!plate) return true;
      juju.householdPose='dishes';
      if(!CharacterEnergy.canSpend(juju,CharacterEnergy.costs.house.dishes)) return false;
      const step=Companion.wash(companion,plates,plate,juju.id,seconds,juju.houseReduction);
      if(step==='clean') {
        spendEnergy(juju,CharacterEnergy.costs.house.dishes);
        QuickHousekeeping.worked(quick,routine.day);
      }
      if(!step&&!unloaded) return true;
    }
    if(!dishBacklog().total) {
      done.add('dishes');
      routine.dishSkips=0;
    }
    refresh();
    save();
    return true;
  }

  function tickCompanion(seconds,dt) {
    const juju=people[0];
    if(!companion.mode||active.id!=='thithi'||quick.jobs.juju&&companion.mode!=='cook'||mealBusy()||bedtime.day!==null||brushGather||
      togetherBusy(juju)||kitchen.gift||kitchen.ready?.delivery||kitchen.ready?.requested) return;
    if(juju.sleeping||juju.action||juju.rest?.remaining) return;
    if(companion.mode==='cook'&&kitchen.job&&!kitchen.job.paused) return;
    const complete=message=>{
      stopCompanion();
      if(message) speak(active,message);
      refresh();
      save();
    };
    if(companion.mode==='cook') {
      if(!autoWalk(juju,House.cookStand,'house',dt)) {
        juju.activity='Walking to the stove';
        if((juju.householdTrip?.failed??0)>12) complete('Juju couldn’t reach the stove.');
        return;
      }
      if(kitchen.job?.paused&&kitchen.job.recipe===companion.recipe) {
        kitchen.job.paused=false;
        kitchen.job.autonomous=true;
      } else {
        if(!startCooking(juju,companion.recipe)) {complete('Juju needs ingredients or energy to cook.');return;}
        kitchen.job.autonomous=true;
      }
      save();
      return;
    }

    const dishTask=nextDishTask();
    while(companion.queue.length&&!isAvailable(choreById[companion.queue[0]],juju)) companion.queue.shift();
    const item=companion.mode==='dishes'?dishTask:
      companion.queue.length?choreById[companion.queue[0]]:
      Housekeeping.held(housekeeping,juju.id).length?Housekeeping.bin:dishTask;
    if(!item) {complete('Juju finished the assigned chores.');return;}
    if(quickGroup(item)&&QuickHousekeeping.reserved(quick,quickGroup(item))) return;
    if(item.tool&&item.tool!=='hands'&&handItems(juju).some(held=>held.kind!=='laundry')) {
      complete('Juju needs to put away the item she is holding before cleaning.');
      return;
    }
    if(item.energy&&!CharacterEnergy.canSpend(juju,item.energy)) {complete('Juju needs a rest before more housework.');return;}
    juju.activity=item.label;
    if(!autoWalk(juju,item,'house',dt)) {
      if((juju.householdTrip?.failed??0)>12) {
        if(companion.queue[0]===item.id) {companion.queue.shift();juju.householdTrip=null;save();}
        else complete('Juju couldn’t reach that chore. The work is still waiting.');
      }
      return;
    }
    if(item===dishTask) {
      if(!doCompanionDishes(juju,item,seconds)) complete('Juju needs free hands and energy to finish the plates.');
      return;
    }
    begin(juju,item);
    if(juju.action) {
      juju.action.companion=true;
      save();
    } else if(companion.queue[0]===item.id) {
      companion.queue.shift();
      save();
    }
  }

  function showHomeTea(person) {
    const {node,button}=HouseholdUI;
    const context=foodContext(undefined,person.id);
    const count=Kitchen.teaStock(kitchen,context);
    const snacks=Kitchen.teaStock(kitchen,context,Kitchen.tea.snack);
    const content=node('div');
    content.append(ProductionArt.picture(Kitchen.tea.drink),ProductionArt.picture(Kitchen.tea.snack),
      node('p',`${count} milk tea · ${snacks} steamed beans in your bag and Main Storage`));
    const addSnack=node('input');
    addSnack.type='checkbox';
    addSnack.disabled=!snacks;
    const option=node('label');
    option.append(addSnack,' Serve steamed beans with the tea');
    content.append(option);
    const actions=node('div','','routine-actions');
    for(const [servings,label] of [[1,'Tea for one'],[2,'Tea together']]) {
      actions.append(button(label,()=>{
        const participants=servings===1?[person]:people;
        if(chapterProgress.together||bedtime.day!==null||participants.some(actor=>actor.zone!=='house'||actor.sleeping||actor.action||mealBusy(actor))) {
          speak(person,'Let’s make tea when everyone joining is free and at home.');
          household.close();
          return;
        }
        if(addSnack.checked&&snacks<servings) {
          status.textContent='There aren’t enough servings of steamed beans.';
          return;
        }
        chapterProgress.together={kind:'tea',owner:person.id,shared:servings===2,snack:addSnack.checked,zone:'house',phase:'gather',remaining:30};
        household.close();
        canvas.focus({preventScroll:true});
        save();
      },{primary:servings===1,disabled:count<servings||servings===2&&pickOther(person).zone!=='house'}));
    }
    const status=node('p',count?'':'Pick up milk tea at Ko Ye’s Tea Shop.');
    status.setAttribute('role','status');
    content.append(actions,status);
    household.render('home-tea','Tea at home','Living room',content,person);
  }

  function togetherBusy(person) {
    const pair=chapterProgress.together;
    return !!pair&&togetherPeople(pair).includes(person);
  }

  function togetherPeople(pair) {
    return pair.kind==='tea'&&!pair.shared?people.filter(person=>person.id===pair.owner):people;
  }

  function startRelax(person) {
    if(mealBusy()||bedtime.day!==null||chapterProgress.together) return;
    stopWalk();
    chapterProgress.together={kind:'relax',owner:person.id,zone:'house',phase:'gather',remaining:30};
    speak(person,'Let’s meet at the living room sofa.');
    save();
  }

  function askForDinner() {
    if(mealBusy()) return;
    if(kitchen.ready&&!kitchen.ready.delivery) {
      if(routine.meals.dinner.status!=='completed') kitchen.ready.meal='dinner';
      kitchen.ready.shared=true;
      requestSharedMeal();
      return;
    }
    speak(active,kitchen.job?'Dinner is still cooking.':'Choose a recipe at the stove to prepare dinner.');
  }

  function requestSharedMeal() {
    const batch=kitchen.ready;
    if(!batch?.shared||batch.requested||batch.delivery||mealBusy()) return;
    if(!mealForCooking(batch.meal)) {speak(active,'The meal will keep until tomorrow.');return;}
    if(!Plates.ready(plates,Kitchen.config.portions)) {speak(active,'Put two clean plates in the cupboard first.');return;}
    if(batch.place==='hand') {bringFood(people[0]);return;}
    batch.requested=true;
    const juju=people[0];
    juju.route=[];
    juju.intent=null;
    juju.householdTrip=null;
    speak(active,'Juju will bring the food to the table when she’s free.');
    refresh();
    save();
  }

  const partnerAction=dom('partner-action');
  partnerAction.addEventListener('click',()=>showCoupleMenu(pickOther()));

  function nearPartner(person,target,reach=.94) {
    return person.zone===target.zone&&map(person).canInteract(person,{x:target.x,y:target.y,reach});
  }

  function giftAccess(person) {
    const places=[person.id];
    if(person.zone==='house') {
      if(House.canInteract(person,chest)||House.canInteract(person,fridge)) places.push('pantry');
    }
    return places;
  }

  function canGiveGift(person,target) {
    return person===active&&bedtime.day===null&&!brushGather&&bathroom.privacy?.owner!==person.id&&
      !target.rest&&!target.moving&&nearPartner(person,target)&&canSpendTime(person,target)&&partnerAvailable(target);
  }

  function showGiftPicker(person,target,selection=null) {
    if(!canGiveGift(person,target)) {
      speak(person,`Let’s give ${target.name} a gift when we’re both free.`,'puzzled');
      return;
    }
    const used=Relationships.receivedToday(relationship,target.id,routine.day);
    const offers=used?[]:Relationships.offerings(person.id,kitchen,foodContext(),giftAccess(person));
    ChapterUI.giftPicker(household,{
      target,offers,selection,points:relationship.points,
      notice:used?`${target.name} already received a gift today.`:
        offers.length?'':'Find some flowers or fruit for your bag, or choose a gift near Main Storage.',
      select:offer=>showGiftPicker(person,target,offer),
      confirm:offer=>giveRelationshipGift(person,target,offer),
      back:()=>showGiftPicker(person,target),
    });
  }

  function giveRelationshipGift(person,target,gift) {
    if(!canGiveGift(person,target)) return `${target.name} is busy or too far away. Your gift is safe.`;
    const places=giftAccess(person);
    const result=commitEconomy(({relationship:bond,kitchen:food,context,day})=>{
      const needs={...target.needs};
      const outcome=Relationships.give(bond,{giver:person.id,recipient:target.id,day,gift,needs,kitchen:food,context,places});
      return outcome.ok?{...outcome,needs:{[target.id]:needs}}:outcome;
    });
    if(!result.ok) return result.message;
    household.close();
    canvas.focus({preventScroll:true});
    const direction=map(person).project(target.x,target.y).x-map(person).project(person.x,person.y).x;
    for(const who of [person,target]) {
      const other=who===person?target:person;
      face(who,other.x-who.x,other.y-who.y);
      const handing=who===person;
      who.action={pose:handing?'give-gift':'receive-gift',start:now,end:now+1060,gift:gift.id,
        visualFacing:(direction>=0)===handing?'right':'left'};
    }
    soundCue('gift');
    for(const [dx,delay] of [[0,150],[-12,310],[12,470]]) {
      effects.push({x:target.x,y:target.y,dx,z:60,start:now+delay,duration:1270,kind:'heart',zone:target.zone});
    }
    const gain=Math.round(result.happiness*10)/10;
    const happiness=gain>0?`+${gain} happiness`:'Happiness at 100';
    const reward=`${happiness} · +${result.points} relationship points`;
    effects.push({x:target.x,y:target.y,z:110,start:now+490,duration:2240,label:reward,kind:'gift-reward',zone:target.zone});
    const reaction=Relationships.reaction(gift.id);
    speak(target,reaction,'happy');
    speak(person,`${target.name}: “${reaction}” · ${reward}`,'happy',5300,target);
  }

  function showCoupleMenu(target) {
    if(!target||overlayOpen()||mealBusy()) return;
    stopWalk();
    const unavailable=!canSpendTime(active,target);
    const actions=[
      ['talk','Talk',false],['gift','Give Gift',false],['hug','Hug',false],['hands','Hold hands',false],
      ['relax','Relax together',active.zone!=='house'],['sit','Sit together',active.zone!=='house'],
      ['eat','Eat together',active.zone!=='house'],['cook','Cook together',active.zone!=='house'],
    ];
    const gift=handItems(active)[0];
    const giftable=!!gift&&!Kitchen.reservedGift(kitchen,gift.id);
    const canReceive=partnerAvailable(target)&&!handOccupied(target);
    if(giftable) actions.unshift([`give:${gift.id}`,gift.kind==='goods'&&Object.hasOwn(Relationships.rewards,gift.stockId)?
      `Hand ${CarryItems.label(gift).toLowerCase()} to ${target.name}`:`Give to ${target.name}`,!canReceive]);
    const ingredient=target.id==='juju'?handItems(target).find(CarryItems.edible):null;
    if(ingredient&&!Kitchen.reservedGift(kitchen,ingredient.id)) actions.unshift([`recipe:${ingredient.id}`,'Cook for Us',!partnerAvailable(target)]);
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
    if(kind==='gift') {showGiftPicker(person,target);return;}
    if(kind.startsWith('give:')) {giveItem(person,target,kind.slice(5));return;}
    if(kind.startsWith('recipe:')) {
      const message=queueGiftCooking(target,kind.slice(7));
      if(message) speak(person,message,'puzzled');
      return;
    }
    if(kind==='talk') {
      const lines=ChapterStory.dialogue(chapterProgress,routine.day,{
        tired:[person,target].some(who=>CharacterEnergy.low(who.energy)),
        harvest:farm.milestones.includes('harvest'),clean:Housekeeping.progress(done,housekeeping).basic>=55,
        dinner:routine.meals.dinner.status==='completed',garden:person.zone!=='house',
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
    if(kind==='eat') {
      if(routine.dining?.phase==='served'&&routine.meals[routine.dining.id].portions===2) joinMeal(people.map(who=>who.id));
      else useDiningTable(person);
      return;
    }
    if(kind==='cook') {
      const juju=people[0];
      if(active!==juju) switchTo(juju.id);
      approach(choreById.cook);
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
    if(!chapterProgress.together) return;
    const participants=togetherPeople(chapterProgress.together);
    chapterProgress.together=null;
    for(const person of participants) {
      person.householdTrip=null;
      person.activity=null;
      person.householdPose=null;
      person.moving=false;
    }
    refresh();
    save();
  }

  function tickTogether(seconds,dt) {
    let pair=chapterProgress.together;
    const participants=togetherPeople(pair);
    pair.remaining-=seconds;
    if(pair.remaining<=0) {
      if(pair.phase==='gather') speak(active,'Let’s try again from a spot with a little more room.');
      else if(pair.kind==='tea') {
        for(const person of participants) PersonalNeeds.rewardHappiness(person.needs,Kitchen.tea.happiness);
        speak(participants[0],pair.shared?'That was a lovely tea break together.':'That was a lovely tea break.');
      }
      finishTogether();
      return;
    }
    const labels={hug:'Hugging',hands:'Holding hands',relax:'Relaxing together',sit:'Sitting together',pet:'Playing with Lucky',tea:'Drinking tea'};
    if(pair.phase==='gather') {
      const arrived=participants.map(person=>{
        person.activity=labels[pair.kind];
        if(pair.kind==='pet'&&!pair.goal) return false;
        if(person.action||person.sleeping) return false;
        const goal=pair.kind==='pet'?{id:'play-with-lucky',...pair.goal,reach:1.25}:House.relaxSeats[person.id];
        return autoWalk(person,goal,pair.zone,dt);
      }).every(Boolean);
      if(!arrived) return;
      if(pair.kind==='pet') {
        if(!Lucky.interact(lucky,'play',{person:pair.owner})) {
          speak(active,Lucky.careProblem(lucky,'play')||'Lucky is taking a break.');
          finishTogether();
          return;
        }
      }
      if(pair.kind==='tea') {
        const owner=people.find(person=>person.id===pair.owner);
        const result=commitEconomy(({chapterProgress:chapter,kitchen:stock,context})=>{
          if(!Kitchen.serveTea(stock,context,participants.length,pair.snack)) return transferFailure('There aren’t enough servings for this tea break.');
          Object.assign(chapter.together,{phase:'perform',remaining:Kitchen.tea.seconds});
          return {ok:true};
        },owner);
        if(!result.ok) {speak(owner,result.message);finishTogether();return;}
        pair=chapterProgress.together;
      } else {
        pair.phase='perform';
        pair.remaining=pair.kind==='relax'?Companion.config.relaxSeconds:pair.kind==='pet'?Lucky.careActions.play.seconds:3.2;
        heartEffect(...people);
        save();
      }
    }
    const poses={hug:'embrace',hands:'linked',sit:'sit',relax:'sit',pet:'linked',tea:'tea'};
    for(const person of participants) {
      person.activity=labels[pair.kind];
      person.householdPose=poses[pair.kind];
      if(['relax','tea'].includes(pair.kind)) Companion.relax(person,seconds);
    }
  }

  function showFoodStorage(mode,person,notice='',view={place:mode==='bag'?person.id:'pantry',category:'All',selected:null}) {
    stopWalk();
    const context=foodContext(undefined,person.id);
    const filter=id=>mode!=='fridge'||Kitchen.items[id]?.fridge===true;
    const redraw=(patch={},message='')=>{
      const control=document.activeElement;
      showFoodStorage(mode,person,message,{...view,...patch});
      for(const key of ['inventoryTab','inventoryCategory','inventoryItem']) {
        if(!control?.dataset[key]) continue;
        [...household.dialog.querySelectorAll('button')].find(node=>node.dataset[key]===control.dataset[key])?.focus({preventScroll:true});
        break;
      }
    };
    const move=(from,to,id,count,fishId)=>{
      const result=commitEconomy(({kitchen:food,context:ledger,fishing:catches,chapterProgress:chapter})=>{
        if(mode==='bag'||!filter(id)) return transferFailure('Visit Main Storage to transfer this item.');
        if(!Number.isSafeInteger(count)||count<1) return transferFailure('Choose a whole quantity.');
        if(count>BagInventory.room(food,ledger,to)) return transferFailure(BagInventory.noRoom(to));
        const fish=fishId&&Fishing.find(catches,fishId);
        const ok=fishId?fish?.species===id&&count===1&&Kitchen.moveFish(food,ledger,fishId,from,to):
          Kitchen.transfer(food,ledger,from,to,id,count);
        if(!ok) return transferFailure('That quantity is no longer available.');
        if(to==='pantry') {
          ChapterStory.record(chapter,'storage');
          if(Object.hasOwn(Farm.catalog,id)) ChapterStory.record(chapter,'stockProduce');
        }
        return {ok:true,message:to==='pantry'?'Deposited in Main Storage.':'Added to your bag.'};
      });
      redraw({},result.message);
    };
    const depositAll=()=>{
      const result=commitEconomy(({kitchen:food,context:ledger,chapterProgress:chapter})=>{
        if(mode==='bag') return transferFailure('Visit Main Storage to deposit items.');
        if(!BagInventory.room(food,ledger,'pantry')) return transferFailure(BagInventory.noRoom('pantry'));
        const hasProduce=Object.fromEntries(Object.keys(Farm.catalog).map(id=>[id,Kitchen.amount(food,ledger,person.id,id)]));
        const moved=BagInventory.transferAll(food,ledger,person.id,filter);
        if(!moved) return transferFailure('There’s nothing to deposit here.');
        ChapterStory.record(chapter,'storage');
        if(Object.entries(hasProduce).some(([id,count])=>Kitchen.amount(food,ledger,person.id,id)<count))
          ChapterStory.record(chapter,'stockProduce');
        const remaining=BagInventory.room(food,ledger,'pantry')?'':' Remaining items stay in your bag.';
        return {ok:true,message:`Deposited ${moved} ${moved===1?'item':'items'}.${remaining}`};
      });
      redraw({},result.message);
    };
    const pending=Fishing.pending(fishing,person.id);
    const claim=()=>{
      const result=commitEconomy(({kitchen:food,context:ledger,fishing:catches})=>{
        const catchItem=Fishing.pending(catches,person.id);
        if(!catchItem) return transferFailure('This fish has already been collected.');
        return Kitchen.moveFish(food,ledger,catchItem.id,'pending',person.id)?
          {ok:true,message:`${Fishing.describe(catchItem)} is in your bag.`}:transferFailure(BagInventory.full);
      });
      if(result.ok) soundCue('gather');
      redraw({},result.message);
    };
    const hold=(id,fishId)=>{
      const result=commitEconomy(({carriedItems:items,kitchen:food,context:ledger,fishing:catches})=>{
        if(handOccupied(person)||!partnerAvailable(person)) return transferFailure('Free your hands and finish the current activity first.');
        const specimen=fishId&&Fishing.find(catches,fishId);
        if(fishId&&specimen?.species!==id||!CarryItems.takeStock(items,food,ledger,person.id,person.id,fishId??id))
          return transferFailure('That item is no longer available.');
        return {ok:true,message:'Ready to give or put down.'};
      });
      redraw({},result.message);
    };
    const held=handItems(person).map(item=>{
      const choices=[];
      if(!Kitchen.reservedGift(kitchen,item.id)) {
        if(item.kind!=='laundry') choices.push(['Put away',()=>{
          const result=commitEconomy(({carriedItems:items,kitchen:food,context:ledger})=>
            CarryItems.store(items,food,ledger,person.id,person.id,item.id)?
              {ok:true,message:'Added to your bag.'}:transferFailure(BagInventory.full));
          redraw({},result.message);
        }]);
        else if(mode==='pantry') choices.push(['Store clean laundry',()=>{
          const result=commitEconomy(({carriedItems:items})=>{
            const record=CarryItems.get(items,item.id);
            if(!CarryItems.isHeld(record,person.id)) return transferFailure('This laundry has been moved.');
            CarryItems.move(items,record,{place:person.zone==='house'?'chest':'garden-cache'});
            return {ok:true,message:'Laundry put away.'};
          });
          redraw({},result.message);
        }]);
        choices.push(['Put down',()=>redraw({},dropItem(item).message)]);
      } else if(kitchen.gift===item.id) choices.push(['Cancel cooking errand',()=>{
        cancelGiftErrand();
        redraw({},'Cooking errand cancelled. The ingredient stays in hand.');
      }]);
      return {text:`In hand · ${CarryItems.label(item)}`,actions:choices};
    });
    if(mode==='pantry') {
      const source=person.zone==='house'?'chest':'garden-cache';
      for(const item of CarryItems.at(carriedItems,source)) held.push({text:CarryItems.label(item),actions:[
        ['Take laundry',()=>{
          const result=commitEconomy(({carriedItems:items,fishing:catches})=>
            !handOccupied(person)&&CarryItems.takePhysical(items,catches,CarryItems.get(items,item.id),person.id,source)?
              {ok:true,message:'Laundry picked up.'}:transferFailure('Free your hands first.'));
          redraw({},result.message);
        }],
      ]});
    }
    InventoryUI.show(household,{person,kitchen,context,mode,view,filter,transfer:move,depositAll,pending,claim,held,hold,icon,redraw,notice});
  }

  function openLaundry(person) {
    stopWalk();
    household.washLaundry({state:clothing,person,save:()=>save(),act:(item,action)=>{
      const result=Laundry.step(clothing,item,action,person.energy);
      if(!result) { tired(person); return false; }
      if(action==='collect') ChapterStory.record(chapterProgress,'laundryStart');
      if(action==='collect'||action==='squeeze') QuickHousekeeping.worked(quick,routine.day);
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
      household.close();
      assignQuick('hang-clothes',person);
    },{primary:true,disabled:!damp||slots.length>=Laundry.config.lineCapacity||QuickHousekeeping.reserved(quick,'laundry')}),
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
      if(Laundry.store(clothing,person.id)) QuickHousekeeping.worked(quick,routine.day);
      if(!Laundry.dirty(clothing).length&&!Laundry.line(clothing).length) done.add('fold');
      refresh();
      save(true);
      openWardrobe(person);
    },{primary:true,disabled:!dry}));
    household.render('wardrobe','Wardrobe','Bedroom',content);
  }

  function discoverSeeds(yard,food,context,owner) {
    if(yard.discovered) return false;
    const entries=Object.entries(Farm.starter).map(([id,count])=>[`seed-${id}`,count]);
    if(!Kitchen.fitsBatch(food,context,owner,entries)) return false;
    for(const [id,count] of entries) Kitchen.deposit(food,context,owner,id,count);
    yard.discovered=true;
    return true;
  }

  function showResident(person,resident) {
    const {node,button}=HouseholdUI;
    const content=node('div','','village-resident');
    const portrait=VillageArt.picture(null,resident.asset);
    const conversation=node('div','','resident-conversation');
    conversation.append(node('p',VillageNPCs.line(resident,routine.day)));
    const service=Economy.shopForNpc(resident.id);
    const action=VillageNPCs.serviceActions[service]??(service==='construction'?'Open Upgrade Center':service?'Trade and orders':null);
    if(action) conversation.append(button(action,()=>{
      if(service==='construction') showUpgradeCenter();
      else showVillageService(person,service,resident);
    },{primary:true}));
    conversation.append(button('Close',household.close));
    content.append(portrait,conversation);
    household.render('resident',resident.name,resident.role,content,person);

  }

  function showVillagePet(person,site,feedback='') {
    const {target,pet,artItem}=site;
    if(person!==active||person.zone!=='road'||!maps.road.canInteract(person,target)) return;
    const {node,button}=HouseholdUI;
    const content=node('div','','village-resident village-pet');
    const actor=villageLife?.roamers.find(actor=>actor.site.id===site.id);
    let portrait;
    if(site.roam) {
      portrait=node('canvas','','village-place-art');
      portrait.width=116;
      portrait.height=116;
      portrait.setAttribute('aria-hidden','true');
      const frame=VillageLife.frameFor(actor??{site,direction:'se',phase:0});
      VisualPacks.draw(portrait.getContext('2d'),frame,58,106,{scale:frame.scale*2.6});
    } else portrait=VillageArt.picture(null,artItem.asset);
    const care=node('div','','resident-conversation');
    const actions=node('div','','village-pet-actions');
    const food=VillageLife.settings.food[pet.kind];
    const foodName=food&&Kitchen.items[food]?.name;
    const canFeed=VillageLife.foodPortion({kitchen,fishing,context:foodContext(undefined,person.id)},person.id,pet.kind);
    const {friendship}=VillageLife.progress(villagePets,site.id);
    const {maximum,rewards}=VillageLife.settings;
    const meter=node('progress');
    meter.max=maximum;
    meter.value=friendship;
    meter.setAttribute('aria-label','Friendship');
    care.append(node('p',`Friendship · ${friendship}/${maximum}`),meter);
    for(const [action,gain] of Object.entries(rewards)) {
      const issue=VillageLife.problem(villagePets,site.id,action,routine.day);
      const label=action[0].toUpperCase()+action.slice(1);
      actions.append(button(issue==='Already done today.'?`${label} · Done today`:`${label} · +${gain}`,()=>{
        if(person!==active||person.zone!=='road'||!maps.road.canInteract(person,target)) return;
        const result=commitEconomy(source=>VillageLife.reward(source.villagePets,site.id,action,source.day,
          ()=>VillageLife.foodPortion(source,person.id,pet.kind)?.()));
        if(result.ok) {
          chime();
          effects.push({...maps.road.center(target),z:target.bubble,start:now,duration:1100,kind:'heart',zone:'road'});
        }
        showVillagePet(person,site,result.message);
      },{disabled:!!issue||action==='feed'&&!canFeed}));
    }
    care.append(actions,node('p',foodName?(canFeed?`Feed uses 1 ${foodName.toLowerCase()} from your bag.`:
      `Bring ${foodName.toLowerCase()} in your bag to feed ${pet.name}.`):'No suitable food is available.'));
    const status=node('p',feedback,'village-pet-feedback');
    status.setAttribute('role','status');
    care.append(status,button('Close',household.close));
    content.append(portrait,care);
    villageCareId=site.id;
    household.render('village-pet',pet.name,'Village companion',content,person);
  }

  function villageServiceReach(person,id,npc) {
    if(person!==active||person.zone!=='road') return false;
    const site=maps.road.objects.find(item=>item.building===id);
    const resident=villageResidents().find(item=>item.resident===npc);
    return VillageNPCs.canUseService(maps.road,person,site,resident);
  }

  function villageCommerceModel(person,npc) {
    return {person,name:npc.name,role:npc.role,portrait:()=>VillageArt.picture(null,npc.asset),
      day:()=>routine.day,balance:()=>farm.money,revision:()=>Economy.villageQuote(economy)};
  }

  function orderQuote(person,entry) {
    return entry?Economy.orderDetails({economy,kitchen,context:foodContext(undefined,person.id)},entry):null;
  }

  function showFarmCustomer(person) {
    const npc=VillageNPCs.byId[morningCustomer()];
    if(!npc||person!==active||person.zone!=='garden'||!maps.garden.canInteract(person,customerTarget)) return;
    MarketUI.villageOrders(household,{...villageCommerceModel(person,npc),gate:true,back:household.close,
      order:()=>orderQuote(person,economy.village.gate),
      change:(id,action,revision)=>{
        if(person!==active||person.zone!=='garden'||!maps.garden.canInteract(person,customerTarget)||morningCustomer()!==npc.id) {
          return transferFailure('Visit the customer at the farm gate this morning.');
        }
        return commitEconomy(state=>Economy.changeVillageOrder(state,'gate',id,action,revision),person);
      },
    });
  }

  function showVillageService(person,buildingId,resident=null) {
    const back=resident?()=>showResident(person,resident):household.close;
    const building=maps.road.byId[buildingId];
    const shop=Economy.villageShops[buildingId];
    const {node,button}=HouseholdUI;
    if(shop) {
      if(!villageServiceReach(person,buildingId,shop.npc)) return;
      const npc=VillageNPCs.byId[shop.npc];
      const issue=Economy.villageShopIssue(economy,buildingId,routine.day,timeState.phase);
      if(issue) {
        const content=node('div','','village-place');
        content.append(VillageArt.picture(null,npc.asset),node('p',issue),button('Back',back));
        household.render('village-place',shop.name,shop.my,content,person);
        return;
      }
      const model={...villageCommerceModel(person,npc),title:shop.name,kicker:shop.my,back,
        sides:[...(Object.keys(shop.buy).length?['buy']:[]),...(shop.sell.length?['sell']:[])],
        offers:kind=>Economy.villageOffers({economy,kitchen,context:foodContext(undefined,person.id),story},buildingId,kind),
        empty:kind=>kind==='sell'?'Bring suitable products from your bag or Main Storage.':'There are no products available today.',
        canFit:(offer,count)=>Kitchen.canDeposit(kitchen,foodContext(undefined,person.id),person.id,offer.id,count),
        saleRisksMeal:(offer,count)=>Economy.saleRisksMeal(kitchen,foodContext(undefined,person.id),routine,offer,count),
        trade:(command,revision)=>villageServiceReach(person,buildingId,shop.npc)?
          commitEconomy(state=>Economy.villageTrade(state,buildingId,command,revision),person):
          transferFailure('Walk up to the shop before trading.'),
      };
      const open=()=>MarketUI.shop(household,model,model.sides[0]);
      model.orders=()=>MarketUI.villageOrders(household,{...model,back:open,
        order:()=>orderQuote(person,economy.village.orders.find(entry=>Economy.villageOrderCatalog[entry.id].shop===buildingId)),
        change:(id,action,revision)=>villageServiceReach(person,buildingId,shop.npc)&&Economy.villageOrderCatalog[id]?.shop===buildingId?
          commitEconomy(state=>Economy.changeVillageOrder(state,'shop',id,action,revision),person):
          transferFailure('Visit the shop that placed this request.'),
      });
      open();
      return;
    }
    if(building?.art==='workshop') {
      const model=equipmentModel(person,back,'workshop');
      if(resident) model.backLabel='Back to conversation';
      MarketUI.equipmentShop(household,model,{atShop:true});
      return;
    }
    if(!building) return;
    const content=node('div','','village-place');
    content.append(VillageArt.picture(building.art,building.asset),node('p',building.description),
      button(resident?'Back to conversation':'Back to the lane',back));
    household.render('village-place',building.name,WorldScenes.labelFor(person.district??person.zone),content,person);
  }

  function outdoorInteraction(person,item) {
    OutdoorProgress.visit(outdoors,item.id);
    if(item.kind==='clothesline') { laundryLine(person);return; }
    if(item.kind==='pond') {
      usePond(person,item.pondAction);
    } else if(item.kind==='seed-discovery') {
      const result=commitEconomy(({farm:yard,kitchen:food,context})=>
        discoverSeeds(yard,food,context,person.id)?{ok:true}:transferFailure(BagInventory.full));
      speak(person,result.ok?'Eight seeds to start the new field!':result.message,result.ok?'excited':'puzzled');
    } else if(item.kind==='supplies') {
      openSeedShed();
    } else if(item.kind==='storage') {
      openStorage();
    } else if(item.kind==='debris') {
      const cost=item.type==='weeds'?CharacterEnergy.costs.weeds:0;
      if(!CharacterEnergy.canSpend(person,cost)) {
        tired(person);
        return;
      }
      const result=commitEconomy(({outdoors:outside,farm:yard,kitchen:food,context})=>{
        if(outside.cleared.includes(item.id)) return transferFailure('This patch is already clear.');
        if(item.material&&!Kitchen.deposit(food,context,person.id,item.material,item.count)) return transferFailure(BagInventory.full);
        const foundSeeds=item.type==='weeds'&&!yard.discovered;
        if(foundSeeds&&!discoverSeeds(yard,food,context,person.id)) return transferFailure(BagInventory.full);
        outside.cleared.push(item.id);
        return {ok:true,energy:cost,foundSeeds};
      },person);
      if(!result.ok) {speak(person,result.message,'puzzled');return;}
      animateGesture(person,item.type==='weeds'?'clear':'pick');
      speak(person,result.foundSeeds?'I found eight seeds tucked into the weeds!':
        item.material?`+${item.count} ${Kitchen.items[item.material].name} in your bag.`:'That patch is clear.',result.foundSeeds?'excited':'happy');
      const point=map(person).center(item);
      effects.push({...point,z:7,start:now,zone:person.zone});
      chime();
    } else if(item.kind==='repair') {
      if(item.startRepair) startRepair(person,item);
      else showRepair(item);
      return;
    } else if(item.kind==='production') {
      useStation(person,item);
      return;
    } else if(item.kind==='merchant') {
      showMerchant(person);
    } else if(item.kind==='resident') {
      showResident(person,VillageNPCs.byId[item.resident]);
      return;
    } else if(item.kind==='village-customer') {
      showFarmCustomer(person);
      return;
    } else if(item.kind==='village-pet') {
      const site=villagePetSites().find(site=>site.id===item.pet);
      if(site) showVillagePet(person,site);
      return;
    } else if(item.kind==='village-stop') {
      showVillageService(person,item.building);
      return;
    } else if(item.kind==='road-note') {
      const text=item.text??'The road carries on toward the limestone hills.';
      speak(person,text,null,6200);
    } else if(item.kind==='plot') {
      usePlot(person,item);
      return;
    }
    refresh();
    save();
  }

  function usePlot(person,item) {
    const cell=FarmTerrain.cells[item.id];
    if(cell&&FarmLayout.coversCell(cell,farmLayout.positions,economy)) {
      speak(person,'Move the object off this tile in Edit Farm first.','puzzled');
      return;
    }
    const index=item.id;
    if(item.inspectPlot) {
      stopWalk();
      openPlot=index;
      showPlot();
      return;
    }
    const action=contextAction(item);
    if(action?.tool==='seed') {
      const stock=seedView(person);
      showChoices(`Plant in ${Farm.name(index).toLowerCase()}`,ContextActions.stockedSeeds(stock).map(([crop,{name}])=>({
        label:`${name} · Seeds ${stock.seeds[crop]} · Planted ${Farm.planted(farm,crop)}/${Farm.capacity(crop)}`,
        crop,run:()=>performPlot(person,item,crop),
      })));
    } else performPlot(person,item);
  }

  function performPlot(person,item,crop) {
    if(person!==active||person.zone!=='garden'||!map(person).canInteract(person,item)) return null;
    const action=contextAction(item);
    if(!action||!gate(person,item,action)||!chooseTool(action.tool,person,false)) return null;
    if(crop) seed=crop;
    const requires=Farm.special[crop??seed]?.requires;
    if(action.tool==='seed'&&requires&&!Economy.installed(economy,requires)) {
      speak(person,`Install the ${Economy.equipment[requires].name} first.`);
      return null;
    }
    return applyFarm(person,item.id,action.tool,crop??seed);
  }

  function showPlot() {
    const index=openPlot;
    if(index===null) return;
    const item=Farm.target(index);
    const action=contextAction(item);
    panels.plot(index,seedView(active),action&&contextProblem(active,action),crop=>{
      const result=performPlot(active,item,crop);
      if(!result) return;
      showPlot();
      dom('plot-instruction').textContent=result.text;
    });
  }

  function applyFarm(person,index,tool,crop) {
    const harvested=Farm.plotAt(farm,index)?.crop;
    const result=commitEconomy(({farm:yard,kitchen:food,context})=>{
      const change=Farm.apply(yard,index,tool,crop,person.energy,person.id,person.farmingReduction,Kitchen.seeds(food,context));
      if(change.yield) {
        if(!Kitchen.deposit(food,context,person.id,harvested,change.yield)) return transferFailure(BagInventory.full);
        change.text=`${change.yield} × ${Farm.catalog[harvested].name} added to your bag.`;
      }
      return {...change,ok:!!change.milestone,energy:change.cost};
    },person);
    if(result.needsEnergy) return {text:tired(person)};
    if(!result.ok) {
      const text=result.text??result.message;
      speak(person,text,'puzzled');
      return {...result,text};
    }
    const water=result.milestone==='water'?Farm.waterStatus(farm):null;
    const message=water?.low?`${result.text} ${water.remaining?'Water is running low.':'The can is empty.'} Refill at the pond.`:result.text;
    speak(person,message,result.error?'puzzled':result.milestone==='harvest'?'happy':null);
    if(!result.milestone) return result;
    const plot=maps.garden.center(Farm.target(index));
    if(!panels.dialog.open) person.action={
      targetId:index,pose:result.milestone==='harvest'?'celebrate':result.milestone,
      artPose:result.milestone,artCrop:result.yield?harvested:undefined,start:now,end:now+620,
    };
    effects.push({...plot,z:10,start:now,zone:'garden',
      ...(result.yield?{crop:harvested,count:result.yield,duration:1500}:{})});
    if(result.milestone==='harvest') chime();
    refresh();
    save();
    return result;
  }

  function finishPlantCollection(person,item,day) {
    const site=WorldScenes.plants[item.plant];
    const result=commitEconomy(({plantResources:plants,kitchen:food,context})=>
      PlantResources.collect(plants,site,item.mode,day,food,context));
    if(!result.ok) {
      speak(person,result.message,'puzzled',4500);
      updateMarkers();
      return;
    }
    soundCue('gather');
    const summary=result.contents.map(([id,count],index)=>{
      effects.push({x:person.x,y:person.y,z:10+index*32,start:now,duration:1660,zone:person.zone,resource:id,count});
      return `${count} ${(count===1?PlantResources.items[id].name:PlantResources.items[id].plural).toLowerCase()}`;
    });
    speak(person,`In your bag: ${summary.join(' and ')}.`,'happy',2800);
  }

  function finishLandClearing(person,item,reduction) {
    const result=commitEconomy(({farm:yard,kitchen:food,context})=>{
      if(!ContextActions.owns(item.tool,{tools:maps.garden.tools,hammer:outdoors.hammer})) {
        return {ok:false,message:'This tile still needs the right tool.'};
      }
      return FarmTerrain.clear(yard.terrain,item.tile,item.tool,person.energy,
        (material,count)=>Kitchen.deposit(food,context,person.id,material,count),reduction);
    },person);
    if(result.ok) {
      const {count,material}=result;
      const label=`+${count} ${{wood:'Wood',stone:'Stone',grass:'Cut grass'}[material]}`;
      effects.push({x:item.x,y:item.y,z:24,start:now,duration:1500,zone:'garden',kind:'terrain-reward',label});
      speak(person,`Land cleared. ${label} in your bag.`,'happy');
      soundCue('gather');
    } else {
      speak(person,result.message,'puzzled');
      save();
    }
    updateMarkers();
  }

  function finishAction(person) {
    const {item,targetId,resourceDay,waterLimit,farmingReduction}=person.action;
    person.action=null;
    if(item===refillTarget) finishRefill(person,waterLimit);
    else if(item?.kind==='plant-resource') finishPlantCollection(person,item,resourceDay);
    else if(item?.kind==='terrain-obstacle') finishLandClearing(person,item,farmingReduction);
    else if(item) completeHouse(person,item);
    else if(targetId&&person.zone===active.zone) updateMarkers();
  }

  function completeHouse(person,item) {
    if(!Housekeeping.clean(housekeeping,done,item)) return;
    if(item.category||item.id==='fold') person.workCheckUntil=now+1050;
    QuickHousekeeping.worked(quick,routine.day);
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
    return sameArea(companion,person)&&!companion.rest&&!companion.sleeping?companion:null;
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
    if(bedtime.day!==null) {cancelBedtime();return;}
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

  function tuneMovement(person) {
    const area=person.zone==='house'?AreaLayout.areaOf(person.x,person.y)??'house':person.zone;
    if(person.movement&&person.movementArea===area) return person.movement;
    const scene=person.zone==='road'?VillageLayout:areaDocs[person.zone];
    const room=area!==person.zone?areaDocs[area]?.movement:null;
    person.movementArea=area;
    person.movement=MovementSettings.resolve(person.id,scene?.movement,room);
    return person.movement;
  }

  function movementSpeed(person,dx,dy,settings) {
    const facing=CharacterVisual.movementFacing(dx,dy,person.facing);
    const running=person.running&&CharacterVisual.canRun(person)&&CharacterVisual.hasRunArtwork(person.id,facing)&&
      Feelings.get(person,now)==='neutral'&&CharacterAssets.runFrames[person.id].every(VisualPacks.ready);
    const carrying=person.carried.length||person.mealCarry||person.heldFish||person.dampCarry||person.plateCarry?.length;
    return {running,speed:MovementSettings.pace(settings,person.zone,running,carrying)};
  }

  function resetLocomotion(person) {
    person.motionSpeed=0;
    person.keyHeading=null;
    person.locomotion='idle';
  }

  function steer(person,dx,dy,budget,slide=false) {
    const length=Math.hypot(dx,dy);
    if(!length||budget<=0) return 0;
    const amount=Math.min(length,budget);
    const moveX=dx/length*amount,moveY=dy/length*amount;
    const {x,y}=person;
    const other=collisionPeer(person);
    const navigation=map(person);
    if(navigation.clearSegment(person,{x:x+moveX,y:y+moveY},other)) {
      person.x+=moveX;
      person.y+=moveY;
    } else if(slide) {
      if(moveX&&navigation.clearSegment(person,{x:x+moveX,y},other)) person.x+=moveX;
      if(moveY&&navigation.clearSegment(person,{x:person.x,y:y+moveY},other)) person.y+=moveY;
    }
    const moved=Math.hypot(person.x-x,person.y-y);
    if(moved>.0001) {
      person.moving=true;
      person.stride+=moved;
      const actualX=person.x-x,actualY=person.y-y;
      const tuning=person.movement??tuneMovement(person);
      const {running,speed}=movementSpeed(person,actualX,actualY,tuning);
      const facing=CharacterVisual.movementFacing(actualX,actualY,person.facing);
      person.gaitPhase+=moved/speed*(running?tuning.runFPS/8:tuning.walkFPS/6);
      person.locomotion=facing!==person.facing?'turning':running?'running':'walking';
      person.facing=facing;
      noteTutorial('move');
      ChapterStory.record(chapterProgress,'move');
    }
    return moved;
  }

  function move(person,dt) {
    person.moving=false;
    if(person.action||liveCast(person)) {
      resetLocomotion(person);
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
    const tuning=tuneMovement(person);
    if(dx || dy) {
      person.queued=null;
      person.running=CharacterVisual.canRun(person);
      person.keyHeading=[Math.sign(dx),Math.sign(dy)];
      if(!leaveRest(person,standingPoint(person))) return;
      person.route=[];
      person.intent=null;
      person.followTask=null;
      marker=null;
      viewport.resumeFollow();
      const target=movementSpeed(person,dx,dy,tuning).speed;
      const motion=MovementSettings.advance(person.motionSpeed,target,Infinity,tuning,dt);
      person.motionSpeed=steer(person,Math.sign(dx)*2,Math.sign(dy)*2,motion.distance,true)?motion.speed:0;
      return;
    }
    if(person.route.length) {
      person.keyHeading=null;
      const next=person.route[0];
      const target=movementSpeed(person,next.x-person.x,next.y-person.y,tuning).speed;
      const motion=MovementSettings.advance(person.motionSpeed,target,person.routeDistance,tuning,dt);
      person.motionSpeed=motion.speed;
      let budget=motion.distance;
      while(person.route.length&&budget>.0001) {
        const next=person.route[0];
        const dx=next.x-person.x,dy=next.y-person.y;
        if(Math.hypot(dx,dy)<.001) {
          person.route.shift();
          continue;
        }
        const moved=steer(person,dx,dy,budget);
        if(moved<=.0001) {
          const goal=person.intent;
          const destination=goal?map(person).center(goal):person.route.at(-1);
          if(!person.replanned&&goTo(person,destination,goal,true,person.running)) return;
          person.running=false;
          resetLocomotion(person);
          person.route=[];
          person.intent=null;
          person.followTask=null;
          marker=null;
          speak(person,'There’s something in the way.','puzzled',2800);
          return;
        }
        budget-=moved;
        person.routeDistance=Math.max(0,person.routeDistance-moved);
        if(Math.hypot(next.x-person.x,next.y-person.y)<.001) person.route.shift();
      }
      if(!person.route.length) {
        person.moving=false;
        person.running=false;
        resetLocomotion(person);
        if(person.intent&&map(person).canInteract(person,person.intent)) begin(person,person.intent);
        else if(marker) marker={...marker,until:now+340};
      }
      else if(person.locomotion!=='turning'&&motion.speed<target&&person.routeDistance<target*target/(2*tuning.deceleration)) person.locomotion='stopping';
    } else if(person.intent) {
      resetLocomotion(person);
      const item=person.intent;
      if(map(person).canInteract(person,item)) begin(person,item);
      else if(!goTo(person,map(person).center(item),item)) person.followTask=null;
    } else {
      if(person.keyHeading&&person.motionSpeed>0) {
        const [dx,dy]=person.keyHeading;
        const effectiveDt=Math.min(dt,person.motionSpeed/tuning.deceleration);
        const motion=MovementSettings.advance(person.motionSpeed,0,Infinity,tuning,effectiveDt);
        if(steer(person,dx,dy,motion.distance,true)&&motion.speed>.01) {
          person.motionSpeed=motion.speed;
          person.locomotion='stopping';
          return;
        }
      }
      person.running=false;
      resetLocomotion(person);
      if(!marker?.until||now>=marker.until) marker=null;
    }
  }

  function interactionLabel(item) {
    return markers.get(item.id)?.getAttribute('aria-label')?.split(' · ')[0]??item.label;
  }

  function hint() {
    const partner=pickOther();
    const nearby=nearPartner(active,partner,1.4)&&canSpendTime(active,partner)&&bedtime.day===null;
    if(partnerAction.hidden===nearby) partnerAction.hidden=!nearby;
    if(nearby&&partnerAction.dataset.partner!==partner.id) {
      partnerAction.dataset.partner=partner.id;
      partnerAction.textContent=`With ${partner.name}`;
      partnerAction.setAttribute('aria-label',`Interact with ${partner.name}`);
    }
    const room=active.zone==='house'?House.roomAt(active)?.name??names.house:WorldScenes.labelFor(active.district??active.zone);
    if(room!==currentRoom) {
      currentRoom=room;
      dom('current-room').textContent=room;
    }
    const closeTo=active.sleeping?null:nearestTask(active);
    if(closeTo?.id!==currentNearby?.id) {
      if(currentNearby) markers.get(currentNearby.id)?.classList.remove('is-near');
      if(closeTo) markers.get(closeTo.id)?.classList.add('is-near');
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
    const pair=chapterProgress.together;
    if(['sit','relax','tea'].includes(pair?.kind)&&pair.phase==='perform'&&person.zone==='house'&&togetherPeople(pair).includes(person)) {
      const sofa=House.byId.sofa;
      const [u,v]=House.relaxSeats[person.id].seat;
      return {x:sofa.x+sofa.w*u,y:sofa.y+sofa.d*v,on:'sofa',pose:'sit',seatHeight:21};
    }
    if(routine.dining?.phase==='eat'&&routine.dining.actors.includes(person.id)&&person.zone==='house') {
      const seat=House.diningSeats[person.id];
      return {...House.center(seat),on:seat.target,pose:'sit',floorSeat:true,seatHeight:0};
    }
    if(person.sleeping) {
      const box=House.byId.bed;
      return {x:box.x+box.w*(person.id==='juju'?.61:.37),y:box.y+box.d*(person.id==='juju'?.52:.69),on:box.id,pose:'sleep'};
    }
    if(person.rest) {
      const {item}=person.rest;
      const [u,v]=item.seat;
      const box=House.byId[item.target];
      return {x:box.x+box.w*u,y:box.y+box.d*v,on:box.id,pose:item.pose,floorSeat:box.type==='floor-seat',
        seatHeight:box.type==='floor-seat'?0:box.type==='sofa'?21:13};
    }
    return {x:person.x,y:person.y};
  }

  function actors(worldFrame) {
    const drawables=people.filter(person=>sameArea(person,active)&&bathroom.privacy?.owner!==person.id).map(person => {
      person.dampCarry=Laundry.held(clothing,person.id).length;
      const householdPose=household.owner()===person&&household.dialog.open?
        ({laundry:'wash',cook:kitchen.job?cookingPose(kitchen.job):null})[household.dialog.dataset.mode]:null;
      person.plateCarry=Plates.canHandle(person.id)?Plates.at(plates,Plates.hand(person.id)):[];
      person.mealCarry=person.id==='juju'&&kitchen.ready?.place==='hand';
      const pose=person===washOwner&&dishDialog.open?'dishes':householdPose;
      const anchor=characterAnchor(person);
      const tension=liveCast(person)&&fishing.attempt.phase==='bite'?1.15:0;
      return {id:person.id,...anchor,
        draw:(ctx,point,pillow)=>PeopleArt.draw(ctx,point,person,now,person===active,liveCast(person),
          {pose,floorSeat:anchor.floorSeat,seatHeight:anchor.seatHeight,pillow,tension,
            reduceMotion:!settings.animations||reduced(),
            mood:anchor.floorSeat&&person.householdPose==='eat'?'neutral':undefined,
            wearBag:person.zone!=='house',clock:ambientTime,
            worldScale:person.zone==='road'?VillageLayout.worldScale?.[person.id]:1})};
    });
    if(active.zone==='house'&&lucky.indoor&&lucky.stage==='adopted') {
      drawables.push({id:'lucky',...Lucky.spots.livingRoom,
        draw:(ctx,point)=>LuckyArt.dog(ctx,point,lucky,settings.animations&&!reduced()?ambientTime:0)});
    }
    if(active.zone==='house'&&chapterProgress.together?.kind==='tea'&&chapterProgress.together.phase==='perform'&&chapterProgress.together.snack) {
      const table=House.byId['tea-table'];
      drawables.push({id:'tea-snacks',x:table.x+table.w*.67,y:table.y+table.d*.68,on:table.id,
        draw:(ctx,point)=>VisualPacks.draw(ctx,VisualPacks.get('farming/food/steamed_beans.png'),point.x+9,point.y-23,{scale:.07})});
    }
    if(active.zone==='road'&&villageLife) {
      drawables.push(...VillageLife.visibleActors(villageLife,settings.animations&&!reduced(),worldFrame));
      if(residentMotion) drawables.push(...ResidentMotion.actors(residentMotion));
    }
    for(const site of Object.values(WorldScenes.resourceSites[active.zone]??{})) {
      const phase=plantResources.entries[site.id].phase;
      if(site.fallen&&['fallen','expired'].includes(phase)) {
        const {x,y}=site.fallen;
        drawables.push({id:site.fallen.id,x,y,draw:(ctx,point)=>{
          if(phase==='fallen') PlantResourceArt.fallen(ctx,point,site.species);
          else PlantResourceArt.expired(ctx,point);
        }});
      }
    }
    for(const item of CarryItems.onFloor(carriedItems,active.zone,fishing)) {
      drawables.push({id:item.id,x:item.x,y:item.y,draw:(_ctx,point)=>HouseArt.looseItem(item,point.x,point.y)});
    }
    if(active.zone==='garden') {
      const customer=morningCustomer();
      if(customer) {
        const {x,y}=customerTarget;
        const at=maps.garden.project(x,y);
        // The visitor's home district can be unloaded while the farm is active.
        const npc=VillageNPCs.byId[customer];
        const sprite=VisualPacks.get(npc.asset);
        const [left,top,right,bottom]=sprite.bounds;
        const art={type:'village-decor',asset:npc.asset,at:[at.x,at.y],
          anchor:[npc.footX??sprite.anchor[0],sprite.anchor[1]],size:npc.height*(right-left)/(bottom-top)};
        art.residentIdle=VillageNPCs.visitorPose(customer);
        if(WorldScenery.intersects(worldFrame,VillageArt.paintedBounds(maps.garden.project,art))) {
          drawables.push({id:customerTarget.id,x,y,draw:ctx=>VillageArt.place(ctx,maps.garden.project,art,0)});
        }
      }
      const visit=MerchantNPC.visit(routine.day,timeState.minutes,timeState.phase);
      if(visit?.zone===active.zone) {
        const {opacity,step,cart,person:seller}=visit;
        const draw=(art,arg)=> (ctx,point)=>{
          ctx.save();
          ctx.globalAlpha=opacity;
          art(ctx,point,arg);
          ctx.restore();
        };
        drawables.push({id:'merchant-cart',...cart,draw:draw(HouseArt.merchantCart,step)});
        drawables.push({id:'uncle-ben',...seller,draw:draw(MerchantArt.person,{...visit,
          activity:now<merchantWaveUntil&&visit.phase==='open'?'wave':visit.activity,clock:settings.animations&&!reduced()?ambientTime:0})});
      }
    }
    if(active.zone==='garden'&&Economy.installed(economy,'chickenCoop')) {
      const coop=WorldScenes.stations.chickenCoop;
      const {x,y,w,d}=coop;
      for(const [id,dx,dy,size] of [['feedTrough',w+.55,.52,36],['waterer',w+.72,1.29,28]]) {
        drawables.push({id,x:x+dx,y:y+d+dy,draw:(ctx,point)=>ProductionArt.draw(ctx,id,point.x,point.y,size)});
      }
      const flock=Economy.hens(economy);
      for(const [index,hen] of flock.entries()) {
        const state=Production.henState(coop,index,flock.length,production.jobs[hen.id],ambientTime,
          timeState.phase==='night',settings.animations&&!reduced());
        const art=Production.henColor(hen.id)+state.cel;
        drawables.push({id:hen.id,x:state.x,y:state.y,
          draw:(ctx,point)=>ProductionArt.drawHen(ctx,art,point.x,point.y,state.flip)});
      }
      if(stationJobs('chickenCoop').some(([,job])=>job.remaining===0))
        drawables.push({id:'eggBasket',x:x+w*.54,y:y+d+.45,draw:(ctx,point)=>ProductionArt.draw(ctx,'eggBasket',point.x,point.y,27)});
    }
    if(active.zone==='garden'&&Lucky.visible(lucky)) {
      if(lucky.stage==='adopted'||lucky.stage==='welcome') {
        const bed=Lucky.home(Repair.doghouseReady(outdoors));
        for(const [index,kind] of ['food','water'].entries()) drawables.push({
          id:`lucky-${kind}-bowl`,x:bed.x+.51+index*.34,y:bed.y+.35,
          draw:(ctx,point)=>LuckyArt.bowl(ctx,point,kind,lucky.bowls[kind]||!lucky.action?.command&&lucky.activity===(kind==='food'?'eat':'drink')),
        });
      }
      if(!lucky.indoor&&!Lucky.insideDoghouse(lucky,Repair.doghouseReady(outdoors))) drawables.push({id:'lucky',x:lucky.x,y:lucky.y,
        draw:(ctx,point)=>LuckyArt.dog(ctx,point,lucky,settings.animations&&!reduced()?ambientTime:0)});
    }
    return drawables;
  }

  function updateClock() {
    const {minutes}=timeState;
    const next=GameTime.lightAt(minutes);
    const phase=GameTime.phaseOf(timeState.phase);
    if(light?.id!==next.id||light?.phase!==phase.id) {
      document.querySelector('.sun-mark').innerHTML=icon(next.id);
      dom('period-label').textContent=phase.label;
    }
    light={...next,phase:phase.id};
    dom('next-phase').textContent=phase.action;
    dom('clock').textContent=`Day ${routine.day} · ${GameTime.format(minutes)}`;
  }

  function requestPhaseAdvance() {
    if(farmEdit) return;
    if(pause||overlayOpen()||bedtime.day!==null) return;
    const phase=timeState.phase;
    const moveOn=()=>{
      household.close();
      if(timeState.phase!==phase) return;
      if(phase==='night') { startBedtime();return; }
      if(!GameTime.step(timeState,phase)) return;
      DailyRoutine.enterPhase(routine,timeState);
      updateClock();
      refresh();
      save();
    };
    const closesCart=routine.merchant&&!Economy.config.daytimeTrading.includes(GameTime.phases[GameTime.phases.findIndex(item=>item.id===phase)+1]?.id);
    const pendingRescue=phase==='night'&&['queued','rescue','care','leading','welcome'].includes(lucky.stage);
    if(!closesCart&&!pendingRescue) {moveOn();return;}
    const {node,button}=HouseholdUI;
    const content=node('div','','chapter-dialogue');
    const message=closesCart?'Uncle Ben will close his cart until the next afternoon. Finish trading before moving on if you have more to sell.':
      'The puppy’s rescue will still be waiting tomorrow. Sleep until morning?';
    content.append(node('p',message),button(GameTime.phaseOf(phase).action,moveOn,{primary:true}),button('Stay in this phase',household.close));
    household.render('chapter-dialogue','Advance the day?',GameTime.phaseOf(phase).label,content);
  }

  function startOvernight(completedDay) {
    if(front.screen()!=='game'||timeState.lastOvernight!==completedDay||bedtime.day!==completedDay||!people.every(person=>person.sleeping&&bedtime.occupants.includes(person.id))) return;
    completingDay=true;
    const sleepers=people.filter(person=>person.sleeping);
    stopWalk();
    if(dishDialog.open) dishScene.interrupt();
    if(taskList.dialog.open) taskList.dialog.close();
    if(panels.dialog.open) panels.close();
    Bathroom.leave(bathroom);
    House.setPrivacy(false);
    if(household.dialog.open) household.close();
    closeHouseGuide();
    Fishing.suspend(fishing);
    Plates.returnSetting(plates);
    chapterProgress.together=null;
    openPlot=null;
    washOwner=null;
    pause=false;
    effects=[];
    Feelings.clear();
    front.overnight(completedDay,()=>{
      front.game();
      canvas.focus({preventScroll:true});
      if(!saved) save(true);
      speak(active,`Day ${routine.day} · Good morning.`,null,4200);
    });

    QuickHousekeeping.morning(quick,completedDay+1,hasHousekeepingBacklog());
    GameTime.overnight(timeState,farm,people,completedDay);
    bedtime=Bedtime.initial();
    routine=DailyRoutine.morning(routine,Laundry.dirty(clothing).length,dishBacklog().total);
    PlantResources.morning(plantResources,routine.day);
    Economy.advanceDay(economy,routine.day,true);
    Economy.prepareVillage(economy,routine.day,{fishing});
    Production.coopMorning(production,routine.day,Economy.installed(economy,'chickenCoop'));
    Lucky.worldMorning(lucky,routine.day);
    for(const job of Kitchen.jobs(kitchen)) job.meal=null;
    for(const batch of Kitchen.readyBatches(kitchen)) {
      batch.meal=null;
      batch.delivery=false;
      batch.requested=false;
    }
    for(const meal of Object.values(routine.meals)) if(meal.portions) {
      Kitchen.recoverPortions(kitchen,meal.recipe,null,meal.portions);
      meal.portions=0;
    }
    Laundry.change(clothing,routine.day);
    Housekeeping.morning(housekeeping,routine.day);
    refreshOutfits();
    // Keep interrupted work at its saved location and separate manual sleepers at the shared bed.
    for(const person of sleepers) {
      Object.assign(person,CharacterVisual.freshMotion());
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
    return togetherBusy(person)||person.action||(person===active&&(person.route.length||person.intent))||
      (dishDialog.open&&washOwner===person)||(household.manual()&&household.owner()===person);
  }

  function autoWalk(person,target,zone,dt) {
    if(person.district||person.zone==='road'&&WorldScenes.areaId()!=='road'||travelLoading.open) return false;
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
        showTravelLoading(destination,null);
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
    resetLocomotion(person);
    person.running=false;
    const dx=next.x-person.x,dy=next.y-person.y;
    const {speed}=movementSpeed(person,dx,dy,tuneMovement(person));
    steer(person,dx,dy,speed*dt,true);
    if(Math.hypot(next.x-person.x,next.y-person.y)<.01) trip.path.shift();
    else if(!person.moving) trip.path=[];
    return false;
  }

  function pauseDelivery() {
    kitchen.ready.delivery=false;
    people[0].householdTrip=null;
    refresh();
    save();
  }

  const cookingPose=job=>job.progress<Math.min(4,job.duration*.15)?'prep':'cook';

  function tickCookingBatches(seconds) {
    const juju=people[0];
    const jobs=Kitchen.jobs(kitchen).filter(job=>!job.paused);
    for(const job of jobs) {
      Kitchen.progress(job,seconds);
      const bar=document.getElementById(job.id);
      if(bar) bar.value=job.progress;
    }
    if(jobs.length&&juju.zone==='house'&&!juju.action&&!juju.moving&&!juju.rest?.remaining&&!juju.sleeping&&
      House.canInteract(juju,bringMeal)) {
      juju.householdPose=cookingPose(jobs[0]);
    }
    for(const job of jobs.filter(Kitchen.finished)) finishCooking(job.id);
  }

  function tickKitchen(dt) {
    tickGiftErrand(dt);
    if(!kitchen.ready||overlayOpen()) return;
    const juju=people[0];
    if(kitchen.ready.requested) {
      if(juju.sleeping||juju.action||juju.rest?.remaining||togetherBusy(juju)) return;
      juju.activity='Collecting the meal';
      if(autoWalk(juju,bringMeal,'house',dt)) {
        Kitchen.collect(kitchen,juju.id);
        refresh();
        save();
      } else if((juju.householdTrip?.failed??0)>10) {
        kitchen.ready.requested=false;
        juju.householdTrip=null;
        speak(active,'The stove path is blocked. The meal is still ready to bring.');
        refresh();
        save();
      }
    }
    if(!kitchen.ready.delivery) return;
    juju.activity='Carrying a meal';
    if(!autoWalk(juju,mealTable,'house',dt)) {
      if((juju.householdTrip?.failed??0)>10) {
        kitchen.ready.delivery=false;
        juju.householdTrip=null;
        speak(juju,'The path to the table is blocked. Choose Bring to try again.');
        refresh();
        save();
      }
      return;
    }
    const id=mealForCooking(kitchen.ready.meal);
    if(!Kitchen.serve(kitchen,routine,plates,id,juju.id)) {
      kitchen.ready.delivery=false;
      speak(juju,'Make room at the table and put away a clean plate for each portion.');
    } else speak(active,'Food is served. Use the dining table when you’re ready to eat.','happy');
    refresh();
    save();
  }

  function joinMeal(actors) {
    const dining=routine.dining;
    if(dining?.phase!=='served'||bedtime.day!==null) return false;
    const meal=routine.meals[dining.id];
    if(!actors.length||actors.length>meal.portions||actors.some(id=>meal.attendance.includes(id))) return false;
    if(actors.some(id=>togetherBusy(people.find(person=>person.id===id)))) finishTogether();
    stopWalk();
    Object.assign(dining,{actors,phase:'gather',remaining:Kitchen.config.diningSeconds});
    refresh();
    save();
    return true;
  }

  function tickMeals(dt) {
    const dining=routine.dining;
    if(overlayOpen()||dining?.phase!=='gather') return;
    const diners=people.filter(person=>dining.actors.includes(person.id));
    const waiting=diners.find(person=>person.action||person.sleeping||person.rest?.remaining);
    if(waiting) {
      if(waiting!==active) active.activity=`Served · waiting for ${waiting.name}`;
      return;
    }
    if(diners.some(person=>liveCast(person))) Fishing.suspend(fishing);
    for(const person of diners) {
      person.route=[];
      person.intent=null;
      person.queued=null;
    }
    const arrived=diners.filter(person=>{
      person.activity='Coming to the table';
      return autoWalk(person,House.diningSeats[person.id],'house',dt);
    });
    if(diners.some(person=>(person.householdTrip?.failed??0)>10)) {
      for(const person of diners) person.householdTrip=null;
      if(!dining.pathNotice) speak(active,'The path is blocked. The served meal will wait.',null,4500);
      dining.pathNotice=true;
    }
    if(arrived.length!==diners.length) return;
    dining.phase='eat';
    for(const person of diners) person.facing=House.byId[House.diningSeats[person.id].target].facing;
    speak(active,`Eating ${dining.id}${diners.length>1?' together':''}.`,null,4100);
    save();
  }

  function tickEating(seconds) {
    const dining=routine.dining;
    if(dining?.phase!=='eat'||overlayOpen()||pause) return;
    const diners=people.filter(person=>dining.actors.includes(person.id));
    for(const person of diners) {
      person.activity=`Eating ${dining.id}`;
      person.householdPose='eat';
    }
    dining.remaining-=seconds;
    if(dining.remaining>0) return;
    const meal=routine.meals[dining.id];
    if(Plates.setting(plates).length===meal.portions&&Kitchen.completeMeal(routine,dining.id,diners,timeState.elapsed)) {
      Plates.leaveUsed(plates,diners.length);
      Housekeeping.soilAfterUse(housekeeping,'wipe-dining',routine.day);
      speak(active,meal.portions?'A portion is still on the table.':'The used plates are on the table.','happy',4200);
      chime();
    } else Plates.returnSetting(plates);
    routine.dining=meal.portions&&Plates.setting(plates).length?{id:dining.id,phase:'served',remaining:Kitchen.config.diningSeconds}:null;
    for(const person of diners) {
      person.activity=null;
      person.householdPose=null;
    }
    refresh();
    save(true);
  }

  function nextMealHint() {
    const id=mealForCooking();
    return id?`Optional ${id}`:'';
  }

  function showRoutineNotice() {
    if(mealBusy()||overlayOpen()) return;
    const isMarket=id=>Object.hasOwn(Economy.marketNotices,id);
    if(now>=marketNoticeUntil) {
      const delivery=Economy.takeDeliveryNotice(economy);
      const marketIndex=routine.notices.findIndex(isMarket);
      const message=delivery||(marketIndex<0?'':Economy.marketNotices[routine.notices.splice(marketIndex,1)[0]]);
      if(message) {
        marketNotice.hidden=false;
        marketNotice.textContent=message;
        marketNoticeUntil=now+5800;
        save();
      }
    }
    if(active.action||(active.notice?.until??0)>now) return;
    const choreIndex=routine.notices.findIndex(id=>!isMarket(id));
    if(choreIndex<0) return;
    const [event]=routine.notices.splice(choreIndex,1);
    const text={
      prepLunch:routine.meals.lunch.status==='queued'&&!kitchen.job&&!kitchen.ready?'Juju can start lunch at the stove.':'',
      prepDinner:routine.meals.dinner.status==='queued'&&!kitchen.job&&!kitchen.ready?'Juju can start dinner at the stove.':'',
      lunch:routine.meals.lunch.status==='available'?'It’s lunchtime.':'',
      dinner:routine.meals.dinner.status==='available'?'Dinner time.':'',
    }[event];
    if(text) speak(active,text,null,4900);
    save();
  }

  function animate(time) {
    now=time;
    const elapsed=Math.max(0,time-previous);
    previous=time;
    if(travelTransition&&!document.hidden&&time>=travelTransition.until) {
      const {resume}=travelTransition;
      travelTransition=null;
      travelLoading.close();
      canvas.focus({preventScroll:true});
      resume?.();
    }
    const dt=Math.min(.05,elapsed/1000);
    const screen=front.screen();
    const animated=settings.animations&&!reduced();
    if(animated&&!document.hidden&&(screen!=='game'||!pause)) ambientTime+=dt*1000;
    audio.tick(screen==='game'?active.zone:'cover',screen==='game'?light.id:screen==='overnight'?'night':'sun',screen==='game'&&!pause&&active.zone==='house'&&radioOn);
    VisualPacks.setSceneryActive(screen==='game'&&!document.hidden&&!travelLoading.open&&active.zone!=='house');
    front.tick(time,animated?ambientTime:0);
    if(screen!=='game'||document.hidden) {
      freezeWork(elapsed);
      requestAnimationFrame(animate);
      return;
    }
    LuckyUI.tick(animated?time:0);
    ChapterUI.tick(animated?ambientTime:0);
    for(const person of people) {
      person.activity=null;
      person.householdPose=null;
      if(!pause) person.moving=false;
    }
    suspendConflictingQuickWork();
    tickEating(elapsed/1000);
    const diningPhase=mealBusy(active)?routine.dining.phase:'';
    if(stage.dataset.meal!==diningPhase) stage.dataset.meal=diningPhase;
    const scheduledActivity=routine.dining?`${routine.dining.phase==='eat'?'Eating':'Served'} · ${routine.dining.id}`:
      kitchen.ready?(kitchen.ready.place==='hand'?'Carrying':'Food Ready'):
      kitchen.job?(kitchen.job.paused?'Cooking paused':'Cooking'):kitchen.gift?'Juju is heading to the kitchen':
      pause?'Paused':
      nextMealHint();
    const clockNotice=dom('clock-mode');
    if(clockNotice.textContent!==scheduledActivity) clockNotice.textContent=scheduledActivity;
    if(!pause) {
      const seconds=elapsed/1000;
      if(active.zone==='road'&&!travelLoading.open) {
        villageLife??=VillageLife.create(WorldScenes.animals,maps.road,frame=>VisualPacks.ready(frame));
        const heldPets=new Set(people.map(person=>(person.intent??person.queued?.item)?.pet).filter(Boolean));
        const careOpen=household.dialog.open&&household.dialog.dataset.mode==='village-pet'?villageCareId:null;
        if(VillageLife.tick(villageLife,timeState.phase,dt,{heldPets,careOpen,peer:active,motion:settings.animations&&!reduced()})) {
          for(const {site:{target}} of villageLife.roamers) {
            const button=target&&markers.get(target.id);
            if(button) positionMarker(button,target);
          }
          markerLayoutKey='';
        }
        residentMotion??=ResidentMotion.create(WorldScenes.residents,maps.road, {
          bridges:VillageLayout.bridges,portals:maps.road.objects.filter(item=>item.kind==='portal'),
        },frame=>VisualPacks.ready(frame));
        const interacting=(active.intent??active.queued?.item)?.resident;
        if(!household.dialog.open) ResidentMotion.tick(residentMotion,{phase:timeState.phase,day:routine.day,dt,peer:active,
          holdId:interacting,awayId:morningCustomer()});
        if(residentMotion.actors.some(actor=>actor.status==='walking')) markerLayoutKey='';

      }
      tickUpgrades(seconds);
      const passed=GameTime.activityMinutes(seconds);
      timeState.elapsed+=passed;
      for(const person of people) PersonalNeeds.advance(person.needs,passed);
      Lucky.advanceNeeds(lucky,passed);
      const dried=Laundry.tickPhase(clothing,passed,timeState.phase);
      dishScene.tick(seconds);
      tickBathroom(seconds);
      tickFishing(seconds);
      tickRepairs(seconds);
      tickLucky(dt,seconds);
      const cleaner=production.coop.cleaning?.owner;
      if(Production.tick(production,seconds)) {
        if(cleaner&&!production.coop.cleaning) {
          const person=people.find(entry=>entry.id===cleaner);
          if(person.action?.coopClean) person.action=null;
          person.workCheckUntil=now+1100;
          speak(person,'The coop is clean.','happy');
          chime();
        }
        updateMarkers();
        save();
        if(household.dialog.open&&household.dialog.dataset.mode==='production'&&openStation) showStation(openStation.person,openStation.item);
      }
      if(household.dialog.dataset.mode==='production'&&household.dialog.open) ProductionUI.update(production);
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
      if(tickBedtime(seconds,dt)) {
        requestAnimationFrame(animate);
        return;
      }
      if(bedtime.day===null) {
        tickCookingBatches(seconds);
        if(brushGather) tickBrushGather(dt);
        if(chapterProgress.together&&!togetherPeople(chapterProgress.together).some(mealBusy)) tickTogether(seconds,dt);
        if(!mealBusy()&&!brushGather&&!bathroom.privacy&&
          !(household.dialog.open&&household.dialog.dataset.mode==='brushing')) tickKitchen(dt);
        if(!brushGather) tickMeals(dt);
        tickCompanion(seconds,dt);
        tickQuick(seconds,dt);
        offerQuickReminder();
        if(dried) speak(active,`${dried} ${dried===1?'outfit is':'outfits are'} dry at the clothesline.`,null,4200);
        if(recovered||dried) save();
        showRoutineNotice();
        greetFromCart();
        presentLuckyEvents();
        if(!brushGather&&!overlayOpen()&&!mealBusy(active)&&!active.activity&&!(kitchen.ready?.delivery&&active.id==='juju')&&front.screen()==='game') move(active,dt);
      }
      if(time-showClockAt>180) {
        showClockAt=time;
        updateClock();
        const growth=dom('info-body').querySelector('progress');
        if(openPlot!==null&&panels.dialog.open&&growth) growth.value=Farm.plotAt(farm,openPlot)?.growth??0;
      }
      if(front.screen()==='game'&&time-savedAt>=30000) save(true);
    } else freezeWork(elapsed);
    if(!pause&&Farm.tick(farm,elapsed/1000)) {
      if(openPlot!==null&&panels.dialog.open&&panels.dialog.dataset.panel==='plot') showPlot();
      refresh();
      save();
    }
    if(active.zone==='garden'&&(hoverPlot!==null||currentNearby?.kind==='plot')) updateGardenReadout();
    if(openPlot!==null&&panels.dialog.open&&panels.dialog.dataset.panel==='plot') {
      const plot=Farm.plotAt(farm,openPlot);
      const progress=dom('info-body').querySelector('progress');
      const instruction=dom('plot-instruction');
      if(progress&&plot) progress.value=plot.growth;
      const status=plot&&Farm.describe(plot);
    if(instruction&&status?.remaining!=null&&instruction.textContent!==status.advice) instruction.textContent=status.advice;
    }
    if(catchNotice&&now>=catchNotice.until) catchNotice=null;
    pondHUD.renderCatch(catchNotice?.owner===active.id&&active.zone!=='house'&&!pause?catchNotice.item:null);
    if(!saveNotice.hidden&&time>=saveNoticeUntil) saveNotice.hidden=true;
    if(!marketNotice.hidden&&time>=marketNoticeUntil) marketNotice.hidden=true;
    effects=effects.filter(effect=>time-effect.start<(effect.duration??790));
    if(active.moving&&!farmEdit&&!pause&&!overlayOpen()) viewport.follow(map().project(active.x,active.y,22),.24);
    layoutMarkers();
    viewport.startFrame(context);
    const worldFrame=viewport.worldFrame();
    const sceneDoc=active.zone==='road'?VillageLayout:areaDocs[active.zone];
    HouseArt.frameBase(context,active.zone,worldFrame,backdropFor(active.zone),sceneDoc?.background,sceneDoc?.forest);
    const draft=globalThis.SweetHomeDraftPlaytest===true;
    const environment=EnvironmentPreview.resolve(active.zone,draft,sceneDoc?.visuals,settings.environmentStyle);
    const room=active.zone==='house'?AreaLayout.areaOf(active.x,active.y):null;
    const draftLight=draft?(room?areaDocs[room]?.visuals?.previewMinute??areaDocs.house?.visuals?.previewMinute:environment?.previewMinute):undefined;
    const sampledLook=lighting.update(draftLight??timeState.minutes,time,animated&&!pause);
    const lightScale=sceneDoc?.light??1;
    const look=lightScale===1&&active.zone!=='house'?sampledLook:{...sampledLook,lamps:sampledLook.lamps*lightScale,roomLamps};
    const washing=people.filter(person=>['dust','stain'].includes(person.action?.item?.category));
    const portalArea=active.zone==='road'?WorldScenes.areaId():active.zone;
    for(const portal of WorldScenes.portals[portalArea]??[]) if(portal.portalArt) {
      const art=VisualPacks.get(portal.portalArt),at=map().project(portal.x,portal.y);
      if(art) VisualPacks.draw(context,art,at.x,at.y,{scale:68/(art.bounds[2]-art.bounds[0])});
    }
    HouseArt.dynamic(context,{done:Housekeeping.completed(done,housekeeping),dirt:housekeeping.dirt,carriedItems,farm,outdoors,plantResources,fishing,people,washing,plates,clothing,kitchen,ambientTime,meal:routine.dining,mealRecord:routine.meals[routine.dining?.id],lamps:look.lamps>.37,merchant:routine.merchant,bathroom,buildMode,farmHover,lucky,production,upgrades,farmEdit,active,worldFrame,lighting:look,environment,environmentGlobal:true,waterSettings:sceneDoc?.waterSettings??sceneDoc?.water,visualFocus:currentNearby?.kind==='resident'?{id:'resident-'+currentNearby.resident}:null,awayResident:active.zone==='road'?'resident-'+morningCustomer():null},actors(worldFrame),marker,
      effects.filter(effect=>effect.zone===active.zone),time,active.zone,look.lamps,animated?ambientTime:0);
    hint();
    const cast=liveCast(active)?fishing.attempt:null;
    pondHUD.renderCast(cast,now-active.castAt<450);
    updateQuickProgress();
    drawWorkIndicators();
    characterHUD.update(people,active,washOwner,now,fishing.attempt);
    if(household.dialog.open&&household.dialog.dataset.mode==='brushing') paintBrushing?.(animated?time:0);
    drawDialogue();
    requestAnimationFrame(animate);
  }

  function invokeNearby() {
    if(bedtime.day!==null) { showBedtime();return; }
    if(active.sleeping) { wake(active);return; }
    if(mealBusy(active)) return;
    if(liveCast(active)) { reelFish(active); return; }
    const item=nearestTask(active);
    if(item) requestInteraction(item);
    else if(!active.action) speak(active,'Walk closer or choose an object’s marker.',null,2800);
  }

  window.addEventListener('keydown',event => {
    if(farmEdit&&!overlayOpen()) {
      if(event.code==='Escape'&&event.target.tagName!=='SELECT') {
        event.preventDefault();
        closeFarmEdit();
        canvas.focus({preventScroll:true});
        return;
      }
      if(event.target!==canvas) return;
      if(event.code==='Enter') {event.preventDefault();editConfirm.click();return;}
      if(!['Equal','Minus','Digit0','Numpad0','NumpadAdd','NumpadSubtract','KeyQ'].includes(event.code)) return;
    }
    if(travelLoading.open) return;
    if(household.dialog.open&&household.dialog.dataset.mode==='inventory'&&event.code==='KeyI'&&!event.repeat) {
      event.preventDefault();
      household.close();
      return;
    }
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
      if(bedtime.day!==null) cancelBedtime();
      if(togetherBusy(active)&&['relax','sit','tea'].includes(chapterProgress.together.kind)) finishTogether();
      if(kitchen.gift&&active.id==='juju') cancelGiftErrand();
      if(kitchen.ready?.delivery&&active.id==='juju') pauseDelivery();
      stopBrushGather();
      if(event.target?.tagName==='SELECT') return;
      event.preventDefault();
      if(heldOnHandoff.has(event.code)) return;
      pauseQuickForControl(active);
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
    else if(/^Digit[1-9]$/.test(event.code)) {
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
      else if(buildMode) setBuildMode(false);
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
  canvas.addEventListener('pointermove',event=>{
    if(active.zone!=='garden'||event.pointerType==='touch'||event.buttons||overlayOpen()) return;
    const art=viewport.toArt(event.clientX,event.clientY);
    const {x,y}=map().unproject(art.x,art.y);
    const hit=FarmTerrain.targetAt(x,y);
    farmHover=buildMode?{x,y}:null;
    hoverPlot=hit&&FarmTerrain.record(farm.terrain,hit.id)?.plot?hit.id:null;
    updateGardenReadout();
  });
  canvas.addEventListener('pointerleave',()=>{
    hoverPlot=null;
    farmHover=null;
    if(active.zone==='garden') updateGardenReadout();
  });
  canvas.addEventListener('click',event => {
    if(pause||overlayOpen()) return;
    if(farmEdit) {
      farmEditClick(event);
      return;
    }
    stopBrushGather();
    toggleTools(false);
    closeHouseGuide();
    const art=viewport.toArt(event.clientX,event.clientY);
    const touch=touchLayout.matches||event.pointerType==='touch'||event.pointerType==='pen';
    const characters=people.filter(person=>sameArea(person,active)).map(person=>({id:person.id,...characterAnchor(person)}));
    const id=WorldTargets.characterAt(art,map().project,characters);
    if(id&&id!==active.id) {
      closeWorldActions();
      showCoupleMenu(people.find(person=>person.id===id));
      return;
    }
    if(touch&&id===active.id&&!liveCast(active)&&!buildMode) return;
    if(mealBusy(active)) return;
    if(bedtime.day!==null) cancelBedtime();
    if(togetherBusy(active)&&['relax','sit','tea'].includes(chapterProgress.together.kind)) finishTogether();
    if(kitchen.gift&&active.id==='juju') cancelGiftErrand();
    if(kitchen.ready?.delivery&&active.id==='juju') pauseDelivery();
    closeWorldActions();
    if(liveCast(active)) {
      if(fishing.attempt.phase==='bite') pondHUD.focusReel();
      return;
    }
    if(buildMode&&active.zone==='garden') {
      pauseQuickForControl(active);
      const {x,y}=map().unproject(art.x,art.y);
      selectFieldTile(FarmTerrain.targetAt(x,y));
      return;
    }
    if(active.zone==='garden'&&morningCustomer()) {
      const feet=map().project(customerTarget.x,customerTarget.y);
      if(Math.abs(art.x-feet.x)<22&&art.y>=feet.y-66&&art.y<=feet.y+4) {
        requestInteraction(customerTarget);
        return;
      }
    }
    if(active.zone==='garden'&&routine.merchant) {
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
    const petTarget=active.zone==='house'&&lucky.indoor?indoorLucky:active.zone==='garden'&&!lucky.indoor?luckyTarget:null;
    if(petTarget&&Lucky.visible(lucky)) {
      const {x,y}=lucky.indoor?Lucky.spots.livingRoom:lucky;
      const dog=map().project(x,y);
      if(Math.abs(art.x-dog.x)<23&&art.y<=dog.y+4&&art.y>=dog.y-40) {
        requestInteraction(petTarget);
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
    pauseQuickForControl(active);
    if(active.action && active.action.pose!=='celebrate') return;
    const ground=active.zone==='road'?VillageLayout.bridgeGround(art):art;
    const position=map().unproject(ground.x,ground.y);
    const world=map(),peer=collisionPeer(active);
    const valid=world.inBounds(position.x,position.y);
    const onFoot=valid&&world.canStand(position.x,position.y,peer);
    const waterBlocked=active.zone==='road'&&VillageLayout.blocksGroundTap(ground);
    const destination=!onFoot&&active.zone==='road'&&valid&&!waterBlocked?
      world.nearbyStanding(position,peer,.75):position;
    active.queued=null;
    active.followTask=null;
    const run=CharacterVisual.canRun(active);
    if(waterBlocked||!goTo(active,destination??position,null,false,run&&onFoot)) {
      marker=null;
      speak(active,'That spot is blocked. Try an open part of the floor.','puzzled',3000);
    } else {
      if(marker) marker={...marker,until:now+1050};
    }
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
