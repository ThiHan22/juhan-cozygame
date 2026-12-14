'use strict';

// Set STUDIO_BROWSER_URL to the running Studio and make Playwright resolvable
// through NODE_PATH. Optional STUDIO_BROWSER_EXECUTABLE selects installed Chrome.
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');

const origin=process.env.STUDIO_BROWSER_URL;
const fixture=process.env.STUDIO_BROWSER_FIXTURE_URL;
const artifacts=process.env.STUDIO_BROWSER_ARTIFACT_DIR;
const wait=12000;
const areas=[
  ['road','Village Road','village-house-a'],['garden','Farmyard','shady-tree'],
  ['house','My Home','sofa'],['living','Living Room','tea-table'],
  ['bedroom','Bedroom','bed'],['kitchen','Kitchen','stove'],
  ['laundry','Laundry','wash-tub'],['bathroom','Bathroom','bathroom-toilet'],
];
const id=(page,name)=>page.locator('#'+name);
const exact=(page,name)=>page.getByText(name,{exact:true});

async function chrome(t) {
  const {chromium}=require('playwright');
  const browser=await chromium.launch({executablePath:process.env.STUDIO_BROWSER_EXECUTABLE,headless:true});
  t.after(()=>browser.close());
  return browser;
}

async function loaded(page,area='road') {
  await page.waitForFunction(area=>{
    const picker=document.querySelector('#area');
    const find=document.querySelector('#find');
    const metrics=globalThis.worldStudioMetrics;
    if(picker?.value!==area||picker.disabled||picker.options.length!==8||find.options.length<2||
       typeof metrics!=='function'||!metrics().draw.length) return false;
    const canvas=document.querySelector('#world');
    const {width,height}=canvas;
    if(width<100||height<100) return false;
    const pixels=canvas.getContext('2d').getImageData(0,0,width,height).data;
    const colors=new Set();
    for(let y=32;y<height;y+=51) for(let x=32;x<width;x+=53) {
      const i=4*(y*width+x);
      if(pixels[i+3]) colors.add(pixels[i]*65536+pixels[i+1]*256+pixels[i+2]);
    }
    return colors.size>16;
  },area,{timeout:wait});
}

async function shot(page,name) {
  if(!artifacts) return;
  fs.mkdirSync(artifacts,{recursive:true});
  await page.screenshot({path:path.join(artifacts,name+'.png')});
}

async function inspect(page,[area,label,object]) {
  if(await id(page,'area').inputValue()!==area) await id(page,'area').selectOption(area);
  await loaded(page,area);
  assert.equal(await id(page,'stage-name').textContent(),label);
  await id(page,'find').selectOption(object);
  const inspectorId=area==='road'?await page.evaluate(id=>WorldScenes.maps.road.byId[id].asset??id,object):object;
  assert((await id(page,'selection').innerText()).includes(inspectorId));
  if(area==='road'||area==='garden') {
    await page.waitForFunction(()=>[...document.querySelectorAll('#assets img')].some(image=>image.complete&&image.naturalWidth>0),null,{timeout:wait});
  } else if(area!=='house') {
    assert(await page.locator('#assets button.asset').count()>0);
  }
  await shot(page,area);
}

test('permanent Studio boots after a cache-bypassing reload, paints each area and reports a missing startup dependency',
  {skip:!origin,timeout:120000},async t=>{
    const browser=await chrome(t);
    const context=await browser.newContext({viewport:{width:1500,height:960}});
    const page=await context.newPage(),issues=[];
    context.on('page',tab=>tab.on('pageerror',error=>issues.push(error.message)));
    page.on('pageerror',error=>issues.push(error.message));
    context.on('response',response=>{
      if(response.status()>=400) issues.push(response.status()+' '+response.url());
    });
    context.on('requestfailed',request=>{
      if(request.resourceType()==='script') issues.push(request.url()+' '+request.failure()?.errorText);
    });
    await page.goto(origin);
    await loaded(page);
    const devtools=await context.newCDPSession(page);
    await devtools.send('Network.enable');
    await devtools.send('Network.setCacheDisabled',{cacheDisabled:true});
    await Promise.all([page.waitForEvent('load'),devtools.send('Page.reload',{ignoreCache:true})]);
    await loaded(page);
    assert.deepEqual(await id(page,'area').locator('option').evaluateAll(options=>options.map(o=>[o.value,o.textContent])),
      areas.map(([name,label])=>[name,label]));
    for(const item of areas) await inspect(page,item);

    await inspect(page,areas[0]);
    const apply=page.getByRole('button',{name:'Apply properties',exact:true});
    const scale=page.locator('#selection input[type=number][name=scale]');
    for(const [area,object] of [['road','village-house-a'],['garden','shady-tree']]) {
      await id(page,'area').selectOption(area);
      await loaded(page,area);
      await id(page,'find').selectOption(object);
      const before=Number(await scale.inputValue()),next=before>=2.8?1.4:Math.round((before+.12)*100)/100;
      await scale.fill(String(next));
      await apply.click();
      assert.equal(Number(await scale.inputValue()),next);
      await id(page,'undo').click();
      assert.equal(Number(await scale.inputValue()),before);
      await id(page,'redo').click();
      assert.equal(Number(await scale.inputValue()),next);
      await id(page,'undo').click();
      assert.equal(Number(await scale.inputValue()),before);
    }

    await id(page,'area').selectOption('road');
    await loaded(page);
    await id(page,'visual-environment').locator('summary').first().click();
    const mode=id(page,'visual-mode'),previous=await mode.inputValue();
    const changed=previous==='enhanced'?'original':'enhanced';
    await mode.selectOption(changed);
    assert.equal(await mode.inputValue(),changed);
    await id(page,'undo').click();
    assert.equal(await mode.inputValue(),previous);
    await id(page,'background-panel').locator('summary').first().click();
    await page.waitForFunction(()=>document.querySelector('#background-preview').naturalWidth>0);
    await shot(page,'visual-controls');
    assert.deepEqual(issues,[]);
    await context.close();

    const broken=await browser.newContext();
    await broken.route('**/area-editor.js',route=>route.fulfill({status:404,body:'Missing dependency fixture'}));
    const missing=await broken.newPage();
    await missing.goto(origin);
    await exact(missing,'World Studio could not load area-editor.js.').waitFor();
    assert.equal(await id(missing,'area').locator('option').count(),0);
    assert.equal(await id(missing,'map-size').textContent(),'Studio startup failed');
    await broken.close();
  });

test('Studio saves and reloads visual and movement settings and passes them to Play Draft',
  {skip:!fixture,timeout:120000},async t=>{
    // Keep behavioral write checks away from the permanent URL.
    assert(fixture!==origin&&new URL(fixture).port!=='4431');
    const browser=await chrome(t);
    const page=await browser.newPage();
    await page.goto(fixture);
    await loaded(page);
    const info=await page.evaluate(()=>fetch('/studio/session').then(r=>r.json()));
    assert.equal(info.draft,null);
    assert.equal(info.current,'approved');
    await id(page,'visual-environment').locator('summary').first().click();
    await id(page,'visual-mode').selectOption('original');
    await id(page,'save').click();
    await exact(page,'Draft saved locally.').waitFor();
    await page.reload();
    await loaded(page);
    assert.equal(await id(page,'visual-mode').inputValue(),'original');
    await id(page,'movement-panel').locator('summary').click();
    await id(page,'movement-character').selectOption('thithi');
    await id(page,'movement-preset').selectOption('actor');
    await id(page,'movement-pose').selectOption('run');
    await id(page,'movement-direction').selectOption('nw');
    await page.waitForFunction(()=>document.querySelector('#movement-frame').value.includes('Walking fallback'));
    const speed=id(page,'movement-outdoorRun');
    const setSpeed=value=>speed.evaluate((input,value)=>{
      input.value=value;
      input.dispatchEvent(new Event('input'));
      input.dispatchEvent(new Event('change'));
    },value);
    await setSpeed('3.35');
    await id(page,'undo').click();
    assert.equal(await speed.inputValue(),'3.2');
    await id(page,'redo').click();
    assert.equal(await speed.inputValue(),'3.35');
    await id(page,'save').click();
    await exact(page,'Draft saved locally.').waitFor();
    await page.reload();
    await loaded(page);
    await id(page,'movement-panel').locator('summary').click();
    await id(page,'movement-character').selectOption('thithi');
    await id(page,'movement-preset').selectOption('actor');
    assert.equal(await speed.inputValue(),'3.35');
    const save=()=>id(page,'save').click();
    const savedNotice=()=>exact(page,'Draft saved locally.').waitFor();
    const property=name=>page.locator('#selection input[name="'+name+'"]');
    await id(page,'find').selectOption('village-house-a');
    await page.getByRole('button',{name:'Flip Horizontal',exact:true}).click();
    const x=Number(await property('x').inputValue())+0.5;
    await property('x').fill(String(x));
    await property('scale').fill('1.25');
    await save();
    await savedNotice();
    await id(page,'find').selectOption('npc:ko_phone');
    await id(page,'npc-routine-panel').locator('summary').click();
    await property('npc-speed').fill('1.7');
    await id(page,'npc-phase-morning').selectOption('walk');
    await save();
    await savedNotice();
    await id(page,'find').selectOption('animal:garden-cat');
    await id(page,'patch-enabled').check();
    await property('patch-speed').fill('1.25');

    // A dropped connection leaves the edit in memory and never reports success.
    const saveURL='**/studio/save';
    await page.route(saveURL,route=>route.abort());
    await save();
    await page.waitForFunction(()=>/Draft save failed.*local Studio server.*edits are still in this tab/.test(document.querySelector('#workflow-next').textContent));
    assert.equal(await property('patch-speed').inputValue(),'1.25');
    await page.unroute(saveURL);
    await save();
    await savedNotice();

    await page.reload();
    await loaded(page);
    await id(page,'find').selectOption('village-house-a');
    assert.equal(await property('x').inputValue(),String(x));
    assert.equal(await property('scale').inputValue(),'1.25');
    const document=await page.evaluate(()=>fetch('/studio/session').then(r=>r.json()).then(session=>session.draft));
    assert.equal(document.objects['village-house-a'].flipX,true);
    assert.equal(document.visuals.mode,'original');
    assert.equal(document.residents.ko_phone.motion.speed,1.7);
    assert.equal(document.residents.ko_phone.motion.schedule.morning,'walk');
    assert.equal(document.animals['garden-cat'].roam.speed,1.25);
    await id(page,'movement-panel').locator('summary').click();
    await id(page,'movement-character').selectOption('thithi');
    await id(page,'movement-preset').selectOption('actor');
    const [play]=await Promise.all([page.waitForEvent('popup'),id(page,'open-preview').click()]);
    await play.waitForFunction(()=>typeof VillageLayout!=='undefined'&&VillageLayout.movement?.thithi?.outdoorRun===3.35);
    await play.waitForFunction(()=>typeof LocalGame!=='undefined'&&LocalGame.list()[0].valid,null,{timeout:wait});
    await play.getByRole('button',{name:'Load Game',exact:true}).click();
    await play.getByRole('button',{name:'Load Slot 1',exact:true}).click();
    await play.locator('#house').waitFor({state:'visible'});
    await shot(play,'play-draft');
    await play.close();
    await setSpeed('3.55');
    await id(page,'versions').click();
    page.once('dialog',dialog=>dialog.accept());
    await id(page,'load').click();
    await exact(page,'Saved draft loaded.').waitFor();
    assert.equal(await speed.inputValue(),'3.35');
    const saved=await page.evaluate(()=>fetch('/studio/session').then(r=>r.json()));
    assert.equal(saved.draft.visuals.mode,'original');
    assert.equal(saved.current,'approved');

    await id(page,'area').selectOption('garden');
    await loaded(page,'garden');
    await id(page,'find').selectOption('shady-tree');
    await property('scale').fill('1.4');
    await save();
    await savedNotice();
    await page.reload();
    await loaded(page);
    await id(page,'area').selectOption('garden');
    await loaded(page,'garden');
    await id(page,'find').selectOption('shady-tree');
    assert.equal(await property('scale').inputValue(),'1.4');
  });


for(const [device,viewport] of [['desktop',{width:1440,height:920}],['ipad',{width:820,height:1180}]]) {
  test('Guided publishing on '+device+' saves, validates, previews and waits for WRITE MAP',
    {skip:!fixture,timeout:120000},async t=>{
    assert(fixture!==origin&&new URL(fixture).port!=='4431');
    const browser=await chrome(t);
    const page=await browser.newPage({viewport,hasTouch:device==='ipad'});
    let requests=[],failure=null,writes=0;
    // Supply the main launcher's UI capability without connecting this fixture to repository writes.
    await page.route('**/studio/session',async route=>{
      const response=await route.fetch();
      const session=await response.json();
      await route.fulfill({response,json:{...session,git:{revision:'browser-fixture'}}});
    });
    await page.route('**/studio/publish-repository',async route=>{writes++;await route.abort();});
    for(const step of ['save','validate','preview']) await page.route('**/studio/'+step,async route=>{
      requests.push(step);
      if(failure===step) {
        failure=null;
        await route.fulfill(step==='save'?
          {status:507,json:{error:'Free disk space, then try again.'}}:
          {status:200,json:{ok:false,checks:[],errors:['Blocked crossing.'],warnings:[],issues:[{
            severity:'error',reason:'Blocked crossing.',suggestion:'Clear the crossing near the building.',
            location:'village-house-a',name:'U Htun’s home',
          }]}});
      } else await route.continue();
    });
    await page.goto(fixture);
    await loaded(page);
    const active=step=>page.waitForFunction(step=>document.querySelector('#'+step)?.getAttribute('aria-current')==='step',step);
    const state=(step,expected)=>page.waitForFunction(([step,expected])=>document.querySelector('#'+step)?.dataset.state===expected,[step,expected]);
    await id(page,'find').selectOption('village-house-a');
    const scale=page.locator('#selection [name=scale]');
    const edit=async()=>{
      const value=Number(await scale.inputValue());
      await scale.fill(String(value>2.8?1.1:Math.round((value+.1)*100)/100));
    };
    await edit();
    await active('save');
    assert.equal(await id(page,'workflow-last-save').locator('time').count(),1);
    const saveTime=id(page,'workflow-last-save').locator('time');
    const button=step=>id(page,step).click();
    await shot(page,'workflow-'+device+'-save');
    requests=[];
    await button('save');
    await state('save','success');
    await active('validate');
    assert.deepEqual(requests,['save']);
    assert(await saveTime.getAttribute('datetime'));
    await button('validate');
    await state('validate','success');
    await active('open-preview');
    requests=[];
    const [preview]=await Promise.all([page.waitForEvent('popup'),button('open-preview')]);
    await preview.waitForURL(/\/draft\//);
    await state('open-preview','success');
    await active('publish-repository');
    assert.deepEqual(requests,['save','preview']);
    await preview.close();
    await shot(page,'workflow-'+device+'-publish');
    const toolbar=await page.locator('.workflow').boundingBox();
    assert(toolbar.y>=0&&toolbar.y+toolbar.height<viewport.height/2);
    assert(await id(page,'publish-repository').isVisible());
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),viewport.width);

    await edit();
    await active('save');
    await state('validate','pending');
    await state('open-preview','pending');
    await button('versions');
    page.once('dialog',dialog=>dialog.dismiss());
    const unsaved=await scale.inputValue();
    await button('load');
    assert.equal(await scale.inputValue(),unsaved);
    await page.getByRole('button',{name:'Close versions'}).click();

    if(device==='desktop') {
      failure='save';requests=[];
      await button('publish-repository');
      await state('save','error');
      assert.deepEqual(requests,['save']);
      await page.getByText(/Draft save failed.*Free disk space/).first().waitFor();
      assert.equal(await id(page,'confirm-dialog').evaluate(dialog=>dialog.open),false);
      failure='validate';requests=[];
      await button('publish-repository');
      await state('validate','error');
      const report=id(page,'workflow-validation');
      await report.getByText('Blocked crossing.',{exact:true}).waitFor();
      await report.getByText('Clear the crossing near the building.',{exact:true}).waitFor();
      assert.match(await id(page,'validation-summary').textContent(),/Validation failed.*elapsed/);
      await id(page,'find').selectOption('village-house-b');
      await report.getByRole('button',{name:'Locate Object'}).click();
      assert.equal(await id(page,'find').inputValue(),'village-house-a');
      await shot(page,'validation-errors');
      assert.deepEqual(requests,['save','validate']);
      assert.equal(await id(page,'confirm-dialog').evaluate(dialog=>dialog.open),false);
    }
    requests=[];
    await button('publish-repository');
    const confirmation=id(page,'confirm-dialog');
    await confirmation.getByText(/Type WRITE MAP/).waitFor();
    assert.deepEqual(requests,['save','validate']);
    assert(await id(page,'confirm-submit').isDisabled());
    await id(page,'confirm-input').fill('WRITE MAP');
    assert(await id(page,'confirm-submit').isEnabled());
    await shot(page,'workflow-'+device+'-confirmation');
    await confirmation.getByRole('button',{name:'Cancel',exact:true}).click();
    assert.equal(writes,0);
    await page.reload();
    await loaded(page);
    assert(await saveTime.getAttribute('datetime'));
  });
}


const actualDraft=process.env.STUDIO_BROWSER_ACTUAL_DRAFT_URL;
test('latest Village Road snapshot saves, validates and opens Play Draft without changing the map',
  {skip:!actualDraft,timeout:120000},async t=>{
    assert(actualDraft!==origin&&new URL(actualDraft).port!=='4431');
    const browser=await chrome(t);
    const page=await browser.newPage({viewport:{width:1440,height:970}});
    await page.goto(actualDraft);
    await loaded(page);
    const readDraft=()=>page.evaluate(()=>fetch('/studio/session').then(response=>response.json()));
    const before=await readDraft();
    assert(before.draft);
    assert.equal(Object.values(before.draft.residents).filter(resident=>resident.motion?.mode==='animated').length,13);
    assert.equal(Object.values(before.draft.animals).filter(animal=>animal.roam).length,3);
    await id(page,'save').click();
    await exact(page,'Draft saved locally.').waitFor();
    await id(page,'validate').click();
    await id(page,'validation-progress').waitFor({state:'visible'});
    await page.waitForFunction(()=>document.querySelector('#validation-summary').textContent.startsWith('Validation passed'),null,{timeout:25000});
    assert.match(await id(page,'validation-summary').textContent(),/0 errors.*elapsed/);
    assert.equal(await id(page,'open-preview').getAttribute('aria-current'),'step');
    await shot(page,'actual-draft-validation');
    const [play]=await Promise.all([page.waitForEvent('popup'),id(page,'open-preview').click()]);
    await play.waitForURL(/\/draft\//);
    await play.waitForFunction(()=>typeof LocalGame!=='undefined'&&LocalGame.list()[0].valid,null,{timeout:wait});
    await play.getByRole('button',{name:'Load Game',exact:true}).click();
    await play.getByRole('button',{name:'Load Slot 1',exact:true}).click();
    await play.locator('#house').waitFor({state:'visible'});
    const school=await play.evaluate(()=>{
      const road=WorldScenes.maps.road;
      const portal=road.objects.find(item=>item.id==='village-portal-school');
      const arrival=WorldScenes.arrival('road','school');
      return !!arrival&&road.clearSegment(portal,arrival);
    });
    assert(school);
    assert.deepEqual((await readDraft()).draft,before.draft);
    await shot(play,'actual-draft-play');
  });

const dogPilots=[
  ['Tamarind','tamarind','lane-dog',process.env.STUDIO_BROWSER_TAMARIND_URL,{speed:1.18,radius:1.4,rest:2.5}],
  ['Pip','pip','veranda-dog',process.env.STUDIO_BROWSER_PIP_URL,{speed:1.15,radius:1.15,rest:2.45}],
];
for(const [name,key,petId,pilotUrl,roam] of dogPilots) {
  test(name+' is opt-in, uses all four walking directions, and keeps care progress in Play Draft',
  {skip:!pilotUrl,timeout:240000},async t=>{
    assert(pilotUrl!==origin&&new URL(pilotUrl).port!=='4431');
    const browser=await chrome(t);
    const page=await browser.newPage({viewport:{width:1080,height:780}});
    page.setDefaultTimeout(60000);
    const failures=[];
    page.context().on('response',response=>{
      if(response.status()>=400&&response.url().includes('/'+key+'/')) failures.push(response.url());
    });
    await page.goto(pilotUrl);
    await page.waitForFunction(petId=>document.querySelector('#find option[value="animal:'+petId+'"]'),petId,{timeout:60000});
    const read=()=>page.evaluate(()=>fetch('/studio/session').then(response=>response.json()).then(session=>session.draft));
    const before=await read();
    await id(page,'find').selectOption('animal:'+petId);
    await id(page,key+'-enabled').check();
    await id(page,key+'-anchor-overlay').press('Space');
    const direction=id(page,key+'-direction');
    for(const heading of ['se','sw','ne','nw']) await direction.selectOption(heading);
    await id(page,key+'-pose').selectOption('stand');
    await page.waitForFunction(key=>{
      const ctx=document.getElementById(key+'-preview').getContext('2d');
      return ctx.getImageData(110,55,1,1).data[3]>0;
    },key);
    await shot(page,key+'-inspector');
    await id(page,'save').click();
    await exact(page,'Draft saved locally.').waitFor();
    const saved=await read();
    const beforeDog=before.animals[petId]??{};
    assert.deepEqual(saved,{...before,animals:{...before.animals,[petId]:{...beforeDog,roam}}});
    assert.equal(Object.values(saved.residents).filter(resident=>resident.motion?.mode==='animated').length,13);
    if(key==='pip') {
      assert(saved.animals['lane-dog'].roam);
      assert.equal(Object.values(saved.animals).filter(animal=>animal.roam).length,5);
    }
    const [play]=await Promise.all([page.waitForEvent('popup'),id(page,'open-preview').click()]);
    await play.waitForURL(/\/draft\//);
    await play.waitForFunction(()=>typeof LocalGame!=='undefined'&&LocalGame.list()[0].valid,null,{timeout:60000});
    const seeded=await play.evaluate(petId=>{
      const raw=JSON.parse(LocalGame.exportSlot(0)).data;
      const game=LocalGame.read(0),road=WorldScenes.maps.road;
      const pet=road.objects.find(item=>item.id==='village-pet-'+petId);
      const seat=[[2.15,0],[0,2.15],[-2.15,0],[0,-2.15]]
        .map(([dx,dy])=>({x:pet.x+dx,y:pet.y+dy}))
        .find(point=>road.canStand(point.x,point.y)&&road.clearSegment(point,pet));
      if(!seat||!Kitchen.deposit(game.kitchen,{owner:'juju',farm:game.farm,fishing:game.fishing,upgrades:game.upgrades,carriedItems:game.carriedItems},'juju','dog-food',2)) return false;
      raw.people.juju={...raw.people.juju,...seat};
      raw.kitchen=game.kitchen;
      const telemetry=window.dogTelemetry={headings:new Set(),poses:new Set(),point:null,invalidStep:false,tamarindWalking:false};
      const tick=VillageLife.tick;
      VillageLife.tick=(state,...args)=>{
        const actor=state.roamers.find(actor=>actor.site.id===petId),previous=actor?.point;
        const changed=tick(state,...args);
        if(state.roamers.some(actor=>actor.site.id==='lane-dog'&&actor.pose==='walk')) telemetry.tamarindWalking=true;
        if(actor) {
          telemetry.point=actor.point;
          telemetry.poses.add(actor.pose);
          if(actor.pose==='walk'&&actor.point!==previous) {
            telemetry.headings.add(actor.direction);
            if(!state.map.clearSegment(previous,actor.point)) telemetry.invalidStep=true;
          }
        }
        return changed;
      };
      return LocalGame.importSlot(0,raw);
    },petId);
    assert(seeded);
    async function loadGame() {
      await play.getByRole('button',{name:'Load Game',exact:true}).click();
      await play.getByRole('button',{name:'Load Slot 1',exact:true}).click();
      await play.locator('#house').waitFor({state:'visible'});
    }
    await loadGame();
    await play.waitForFunction(testTogether=>dogTelemetry.headings.size===4&&dogTelemetry.poses.has('stand')&&(!testTogether||dogTelemetry.tamarindWalking),key==='pip',{timeout:60000});
    assert.equal(await play.evaluate(()=>dogTelemetry.invalidStep),false);
    await shot(play,key+'-play-draft');
    const marker=play.locator('button[data-target="village-pet-'+petId+'"]');
    await marker.click();
    const panel=play.locator('dialog[data-mode="village-pet"]');
    await panel.waitFor({state:'visible'});
    for(const action of ['Pet','Feed','Play']) await panel.getByRole('button',{name:new RegExp('^'+action+' · \\+')}).click();
    await panel.getByText('Friendship · 10/100',{exact:true}).waitFor();
    const paused=await play.evaluate(()=>({...dogTelemetry.point}));
    await shot(play,key+'-care');
    assert.deepEqual(await play.evaluate(()=>dogTelemetry.point),paused);
    await panel.getByRole('button',{name:'Close',exact:true}).click();
    await play.waitForFunction(({x,y})=>dogTelemetry.point.x!==x||dogTelemetry.point.y!==y,paused,{timeout:20000});
    await play.reload();
    await loadGame();
    const persisted=await play.evaluate(petId=>{
      const data=LocalGame.read(0);
      return {friendship:VillageLife.progress(data.villagePets,petId).friendship,
        food:Kitchen.amount(data.kitchen,{owner:'juju',farm:data.farm,fishing:data.fishing,upgrades:data.upgrades,carriedItems:data.carriedItems},'juju','dog-food')};
    },petId);
    assert.deepEqual(persisted,{friendship:10,food:1});
    assert.deepEqual(failures,[]);
  });
}
