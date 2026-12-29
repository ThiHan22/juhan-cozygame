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
    if(picker?.value!==area||picker.disabled||picker.options.length<8||find.options.length<2||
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
  assert.equal(await id(page,'stage-name').textContent(),area==='road'?'Old Village':area==='house'?'Home':label);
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
    assert.deepEqual(await id(page,'area').locator(':scope > option').evaluateAll(options=>options.map(o=>[o.value,o.textContent])),
      areas.map(([name,label])=>[name,name==='road'?'Old Village':name==='house'?'Home':label]));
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
    await property('patch-speed').fill('1.25');
    const territory=await page.evaluate(()=>{
      const road=WorldScenes.maps.road;
      const target=road.objects.find(item=>item.pet==='garden-cat');
      const {x,y}=target;
      const area=[x-1.6,y-1.6,3.2,3.2];
      const destinations=VillageLife.roamingDestinations(road,target,{radius:1.6,territory:area})
        .slice(0,3).map(({x,y})=>[x,y]);
      return {area,destinations};
    });
    assert.equal(territory.destinations.length,3);
    await property('patch-radius').fill('1.6');
    await property('patch-territory').fill(JSON.stringify(territory.area));
    await property('patch-destinations').fill(JSON.stringify(territory.destinations));
    await id(page,'patch-route-overlay').check();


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
    assert.deepEqual(document.animals['garden-cat'].roam,{
      continuous:true,speed:1.25,radius:1.6,territory:territory.area,destinations:territory.destinations,
    });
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

const animalPreviews=[
  ['Pearl','pearl','veranda-cat',process.env.STUDIO_BROWSER_CAT_ROAM_URL],
  ['Ginger','ginger','orchard-cat',process.env.STUDIO_BROWSER_CAT_ROAM_URL],
  ['Patch','patch','garden-cat',process.env.STUDIO_BROWSER_CAT_ROAM_URL],
  ['Tamarind','tamarind','lane-dog',process.env.STUDIO_BROWSER_TAMARIND_URL],
  ['Pip','pip','veranda-dog',process.env.STUDIO_BROWSER_PIP_URL],
];
for(const [name,key,petId,pilotUrl] of animalPreviews) {
  test(name+' keeps walking artwork and care progress in Play Draft',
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
    await id(page,key+'-route-overlay').check();
    await page.waitForFunction(key=>{
      const ctx=document.getElementById(key+'-preview').getContext('2d');
      return ctx.getImageData(110,55,1,1).data[3]>0;
    },key);
    await shot(page,key+'-inspector');
    await id(page,'save').click();
    await exact(page,'Draft saved locally.').waitFor();
    const saved=await read();
    assert.deepEqual(saved,before);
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
      const fed=petId.endsWith('-cat')?Fishing.addLegacy(game.fishing,'common','juju',2):
        Kitchen.deposit(game.kitchen,{owner:'juju',farm:game.farm,fishing:game.fishing,upgrades:game.upgrades,carriedItems:game.carriedItems},'juju','dog-food',2);
      if(!seat||!fed) return false;
      raw.people.juju={...raw.people.juju,...seat};
      raw.kitchen=game.kitchen;
      raw.fishing=game.fishing;
      const telemetry=window.dogTelemetry={headings:new Set(),point:null,invalidStep:false,tamarindWalking:false};
      const tick=VillageLife.tick;
      VillageLife.tick=(state,...args)=>{
        const actor=state.roamers.find(actor=>actor.site.id===petId),previous=actor?.point;
        const changed=tick(state,...args);
        if(state.roamers.some(actor=>actor.site.id==='lane-dog'&&actor.pose==='walk')) telemetry.tamarindWalking=true;
        if(actor) {
          telemetry.point=actor.point;
          telemetry.frame=VillageLife.frameFor(actor);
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
    await play.waitForFunction(testTogether=>dogTelemetry.headings.size>0&&(!testTogether||dogTelemetry.tamarindWalking),key==='pip',{timeout:60000});
    assert.equal(await play.evaluate(()=>dogTelemetry.invalidStep),false);
    await shot(play,key+'-play-draft');
    const marker=play.locator('button[data-target="village-pet-'+petId+'"]');
    await marker.waitFor({state:'visible'});
    await marker.click({force:true});
    const panel=play.locator('dialog[data-mode="village-pet"]');
    await panel.waitFor({state:'visible'});
    const paused=await play.evaluate(()=>({...dogTelemetry.point}));
    const frozen=await play.evaluate(()=>dogTelemetry.frame);
    for(const action of ['Pet','Feed','Play']) await panel.getByRole('button',{name:new RegExp('^'+action+' · \\+')}).click();
    await panel.getByText('Friendship · 10/100',{exact:true}).waitFor();
    assert.equal(await panel.getByRole('button',{name:/Done today/}).count(),3);
    await shot(play,key+'-care');
    assert.deepEqual(await play.evaluate(()=>dogTelemetry.point),paused);
    assert.deepEqual(await play.evaluate(()=>dogTelemetry.frame),frozen);
    assert.match(frozen.path,/_walk_/);
    await panel.getByRole('button',{name:'Close',exact:true}).click();
    await play.waitForFunction(({x,y})=>dogTelemetry.point.x!==x||dogTelemetry.point.y!==y,paused,{timeout:20000});
    await play.reload();
    await loadGame();
    const persisted=await play.evaluate(petId=>{
      const data=LocalGame.read(0);
      return {friendship:VillageLife.progress(data.villagePets,petId).friendship,
        food:petId.endsWith('-cat')?Fishing.at(data.fishing,'juju').length:Kitchen.amount(data.kitchen,{owner:'juju',farm:data.farm,fishing:data.fishing,upgrades:data.upgrades,carriedItems:data.carriedItems},'juju','dog-food')};
    },petId);
    assert.deepEqual(persisted,{friendship:10,food:1});
    assert.deepEqual(failures,[]);
  });
}

const boundsFixture=process.env.STUDIO_BROWSER_BOUNDS_URL;
test('Map Bounds keeps the committed size separate and applies, undoes, saves and reloads expansion',
  {skip:!boundsFixture,timeout:120000},async t=>{
    assert(boundsFixture!==origin&&new URL(boundsFixture).port!=='4431');
    const browser=await chrome(t);
    const page=await browser.newPage({viewport:{width:1440,height:940}});
    const errors=[];
    page.on('pageerror',error=>errors.push(error.message));
    await page.goto(boundsFixture);
    await loaded(page);
    const club=(name)=>page.getByRole('button',{name,exact:true});
    const sizes=()=>id(page,'edges-form').locator('output').textContent();
    const read=()=>page.evaluate(()=>fetch('/studio/session').then(r=>r.json()).then(state=>state.draft));
    const before=await read();
    await page.locator('[data-tool=bounds]').click();
    assert.match(await sizes(),/Current 104 × 94/);
    await club('Preview 1.6×').click();
    assert.match(await sizes(),/Current 104 × 94 · Proposed 166 × 150/);
    assert.match(await id(page,'map-size').textContent(),/^104 × 94.*Preview 166 × 150/);
    await club('Apply edges').click();
    await page.waitForFunction(()=>document.querySelector('#edges-form output').textContent.startsWith('Current 166 × 150'));
    assert.match(await id(page,'map-size').textContent(),/^166 × 150/);
    await id(page,'undo').click();
    assert.match(await sizes(),/Current 104 × 94/);
    await id(page,'redo').click();
    assert.match(await sizes(),/Current 166 × 150/);
    await id(page,'overview').click();
    const wide=await page.evaluate(()=>worldStudioMetrics().frame);
    await page.setViewportSize({width:820,height:1080});
    await page.waitForFunction(wide=>Math.abs(worldStudioMetrics().frame.width-wide)>30,wide.width);
    await id(page,'overview').click();
    const fitted=await page.evaluate(()=>worldStudioMetrics().frame);
    assert(fitted.width>6500&&fitted.height>3200);
    const selection=id(page,'find').locator('option[value^="studio-"]');
    const count=await selection.count();
    await page.locator('[data-asset="village-final/buildings/house_teal_garden"]').click();
    const click=await page.evaluate(()=>{
      const [x,y]=VillageDocument.project({x:-39,y:42});
      const frame=worldStudioMetrics().frame,rect=document.querySelector('#world').getBoundingClientRect();
      return {clientX:rect.x+(x-frame.x)*rect.width/frame.width,clientY:rect.y+(y-frame.y)*rect.height/frame.height};
    });
    await id(page,'world').dispatchEvent('click',click);
    assert.equal(await selection.count(),count+1);
    await id(page,'undo').click();
    assert.equal(await selection.count(),count);
    await id(page,'save').click();
    await exact(page,'Draft saved locally.').waitFor();
    const saved=await read();
    assert.deepEqual(saved.edges,{north:28,south:28,east:31,west:31});
    assert.deepEqual(saved.objects,before.objects);
    assert.deepEqual(saved.residents,before.residents);
    assert.deepEqual(saved.animals,before.animals);
    await page.reload();
    await loaded(page);
    assert.match(await id(page,'map-size').textContent(),/^166 × 150/);
    await shot(page,'applied-map-bounds');
    const [play]=await Promise.all([page.waitForEvent('popup'),id(page,'open-preview').click()]);
    await play.waitForFunction(()=>typeof LocalGame!=='undefined'&&LocalGame.list()[0].valid);
    const result=await play.evaluate(()=>{
      const map=WorldScenes.maps.road,entry=WorldScenes.arrival('road','farmGate');
      const extra={x:-39,y:42};
      return {width:map.width,depth:map.depth,connected:map.canStand(extra.x,extra.y)&&map.findPath(entry,extra)!==null};
    });
    assert.deepEqual(result,{width:166,depth:150,connected:true});
    assert.deepEqual(errors,[]);
  });

const guidedFixture=process.env.STUDIO_BROWSER_GUIDED_URL;
test('Visual map tools guide area, portal, pond, road and bounds edits',
  {skip:!guidedFixture,timeout:120000},async t=>{
    assert.notEqual(new URL(guidedFixture).port,'4431');
    const browser=await chrome(t);
    const page=await browser.newPage({viewport:{width:1520,height:1000}});
    const errors=[];
    page.on('pageerror',error=>errors.push(error.message));
    const button=(name)=>page.getByRole('button',{name,exact:true});
    const tool=(name)=>page.locator('[data-tool='+name+']');
    const screen=(point)=>page.evaluate(([x,y])=>{
      const frame=worldStudioMetrics().frame, rect=document.querySelector('#world').getBoundingClientRect();
      return [rect.x+(x-frame.x)*rect.width/frame.width,rect.y+(y-frame.y)*rect.height/frame.height];
    },point);
    const project=(x,y)=>page.evaluate(([x,y])=>VillageDocument.project({x,y}),[x,y]);
    const click=async point=>page.mouse.click(...await screen(point));
    const drag=async (start,end)=>{
      await page.mouse.move(...await screen(start));
      await page.mouse.down();
      await page.mouse.move(...await screen(end),{steps:8});
      await page.mouse.up();
    };
    await page.goto(guidedFixture);
    await loaded(page);
    const size=await id(page,'map-size').textContent();
    await tool('connections').click();
    await button('Create Area').click();
    await button('Rectangle').click();
    await drag(await project(71,36),await project(88,53));
    await id(page,'connected-area-name').fill('Workshop Test');
    await shot(page,'area-boundary');
    assert.equal(await button('Confirm Area').isEnabled(),true,await id(page,'terrain-controls').innerText());
    await button('Confirm Area').click();
    const area=await id(page,'connected-view').locator('option').filter({hasText:'Workshop Test'}).getAttribute('value');
    await button('Connect Areas').click();
    await button('New Portal').click();
    await id(page,'connected-b-area').selectOption(area);
    await button('Next').click();
    const anchor=await page.evaluate(()=>{
      const {x,y}=WorldScenes.arrival('road','farmGate');
      return VillageDocument.project({x,y});
    });
    await click(anchor);
    assert.equal(await button('Next').isEnabled(),true,await id(page,'canvas-hint').textContent());
    await button('Next').click();
    await click(await project(78,44));
    assert.equal(await button('Preview').isEnabled(),true,await id(page,'canvas-hint').textContent());
    await button('Preview').click();
    await shot(page,'portal-preview');
    await button('Create Portal').click();
    await button('Village Road ↔ Workshop Test').waitFor();

    await tool('water').click();
    await id(page,'overview').click();
    const pond=await page.evaluate(()=>VillageDocument.base.controls.pond);
    const center=[0,1].map(i=>pond.reduce((sum,point)=>sum+point[i],0)/pond.length);
    await click(center);
    assert.equal(await id(page,'terrain-feature').inputValue(),'pond');
    const oldPond=JSON.parse(await id(page,'terrain-nodes').inputValue());
    await drag(oldPond[0],[oldPond[0][0]+55,oldPond[0][1]+40]);
    assert.notDeepEqual(JSON.parse(await id(page,'terrain-nodes').inputValue()),oldPond);
    await button('Preview water').click();
    await shot(page,'water-preview');
    await button('Apply water').click();
    await id(page,'undo').click();

    await tool('roads').click();
    for(const point of [[15,25],[17,26],[19,28]]) await click(await project(...point));
    assert.equal(JSON.parse(await id(page,'terrain-nodes').inputValue()).length,3);
    await button('Preview road').click();
    await button('Finish Road').click();
    assert.match(await id(page,'terrain-feature').inputValue(),/^road-/);
    await id(page,'undo').click();

    // Remove the intentionally nearby test district before expanding the village.
    await id(page,'undo').click();
    await id(page,'undo').click();
    await tool('bounds').click();
    await button('Preview 1.6×').click();
    await button('Apply edges').click();
    assert.match(await id(page,'map-size').textContent(),/^166 × 150/);
    await id(page,'undo').click();
    assert.equal(await id(page,'map-size').textContent(),size);
    await page.setViewportSize({width:1024,height:768});
    await button('Overview').click();
    await shot(page,'tablet-map-bounds');
    const width=(await id(page,'world').boundingBox()).width;
    await id(page,'toggle-library').click();
    assert((await id(page,'world').boundingBox()).width>width+100);
    assert.deepEqual(errors,[]);
  });

const polygonFixture=process.env.STUDIO_BROWSER_POLYGON_URL;
test('Pen Tool splits the monastery, persists the edited polygon and travels in both directions',
  {skip:!polygonFixture,timeout:180000},async t=>{
    assert.notEqual(new URL(polygonFixture).port,'4431');
    const browser=await chrome(t);
    const page=await browser.newPage({viewport:{width:1530,height:1020}});
    const errors=[];
    page.on('pageerror',error=>errors.push(error.message));
    const button=name=>page.getByRole('button',{name,exact:true});
    const read=()=>page.evaluate(()=>fetch('/studio/session').then(r=>r.json()).then(state=>state.draft));
    const screen=point=>page.evaluate(([x,y])=>{
      const [u,v]=VillageDocument.project({x,y});
      const frame=worldStudioMetrics().frame,rect=document.querySelector('#world').getBoundingClientRect();
      return [rect.x+(u-frame.x)*rect.width/frame.width,rect.y+(v-frame.y)*rect.height/frame.height];
    },point);
    const tap=async point=>page.mouse.click(...await screen(point));
    await page.goto(polygonFixture,{waitUntil:'domcontentloaded',timeout:60000});
    await loaded(page);
    const original=await read();
    await page.locator('.workspace-options summary').click();
    await id(page,'snap').check();
    await page.locator('.workspace-options summary').click();
    await page.locator('[data-tool=connections]').click();
    await page.locator('.guided-list').getByRole('button',{name:'Village Road',exact:true}).click();
    await button('Split Area').click();
    const points=[[22,0],[40,0],[43,3],[46,11],[44,19],[39,21],[34,19.5],[28,20],[27.5,15.5],[22,12],[21,6]];
    await tap(points[0]);
    await tap(points[1]);
    await tap([45,-5]);
    await page.getByText('Adjust the red vertices or edges on the map.').waitFor();
    await shot(page,'monastery-invalid-edge');
    await button('Undo point').click();
    for(const point of points.slice(2)) await tap(point);
    await button('Undo point').click();
    await button('Redo point').click();
    await shot(page,'monastery-pen');
    await id(page,'world').focus();
    await page.keyboard.press('Enter');
    await id(page,'connected-area-name').fill('Monastery District');
    const vertices=()=>id(page,'connected-area-vertices').inputValue().then(JSON.parse);
    assert.equal((await vertices()).length,points.length,JSON.stringify(await vertices()));
    assert((await vertices()).slice(0,2).every(([,y])=>y===0));
    const edited=[20.5,8];
    const start=await screen(points.at(-1)),end=await screen(edited);
    await page.mouse.move(...start);await page.mouse.down();
    await page.mouse.move(...end,{steps:8});await page.mouse.up();
    assert(Math.abs((await vertices()).at(-1)[1]-edited[1])<.4);
    const [a,b]=(await vertices()).slice(0,2);
    await tap(a.map((value,i)=>(value+b[i])/2));
    assert.equal((await vertices()).length,points.length+1);
    await button('Delete vertex').click();
    assert.equal((await vertices()).length,points.length);
    const beforeConfirm=await vertices();
    await shot(page,'monastery-review');
    const checked=page.waitForResponse(response=>response.url().endsWith('/studio/validate'),{timeout:45000});
    await button('Confirm Split').click();
    const validation=await (await checked).json();
    assert.deepEqual(validation.errors?.filter(error=>error!=='Monastery District has no connection to Village Road.')??[validation.error],[]);
    const areaOption=id(page,'connected-view').locator('option').filter({hasText:'Monastery District'});
    await areaOption.waitFor({state:'attached',timeout:10000});
    const district=await areaOption.getAttribute('value');
    await id(page,'undo').click();
    assert.equal(await areaOption.count(),0);
    await id(page,'redo').click();
    assert.equal(await areaOption.count(),1);
    await button('Connect Areas').click();await button('New Portal').click();
    await id(page,'connected-b-area').selectOption(district);
    await button('Next').click();
    await tap([47,15]);
    assert(await button('Next').isEnabled(),await id(page,'canvas-hint').textContent());
    await button('Next').click();
    await tap([32,17]);
    assert(await button('Preview').isEnabled(),await id(page,'canvas-hint').textContent());
    await button('Preview').click();
    await shot(page,'monastery-portal');
    await button('Create Portal').click();
    await id(page,'save').click();await exact(page,'Draft saved locally.').waitFor();
    const saved=await read();
    assert.deepEqual(saved.connected.areas[district].polygon,beforeConfirm);
    assert.deepEqual(saved.objects,original.objects);
    assert.deepEqual(saved.residents,original.residents);
    assert.deepEqual(saved.animals,original.animals);
    await page.reload();await loaded(page);
    await id(page,'validate').click();
    await page.waitForFunction(()=>document.querySelector('#validate').dataset.state==='success',null,{timeout:45000});
    const [game]=await Promise.all([page.waitForEvent('popup'),id(page,'open-preview').click()]);
    game.on('pageerror',error=>errors.push(error.message));
    await game.waitForFunction(()=>typeof LocalGame!=='undefined'&&LocalGame.list()[0].valid);
    const load=async()=>{
      await game.getByRole('button',{name:'Load Game',exact:true}).click();
      await game.getByRole('button',{name:'Load Slot 1',exact:true}).click();
      await game.locator('#house').waitFor({state:'visible'});
    };
    const pair=saved.connected.pairs[0],marker=side=>game.locator('[data-target="connection-'+pair.id+'-'+side+'"]');
    async function seed(coords,version) {
      await game.evaluate(({coords,version})=>{
        const value=JSON.parse(LocalGame.exportSlot(0)).data;
        value.version=version;value.active='juju';
        value.people.juju={...value.people.juju,zone:'road',x:coords[0],y:coords[1],district:undefined};
        value.farm.money=738;
        value.villagePets={'veranda-cat':{friendship:9,days:{pet:1}}};
        if(!LocalGame.importSlot(0,value)) throw Error('Could not load test save.');
      },{coords,version});
    }
    await seed(pair.a.at,30);await load();
    const village=await game.evaluate(()=>({
      house:!!WorldScenes.maps.road.byId['west-monastery'],
      restricted:!WorldScenes.maps.road.canStand(32,17),
      continuous:WorldScenes.animals.filter(site=>site.roam?.continuous).length,
    }));
    assert.deepEqual(village,{house:false,restricted:true,continuous:5});
    await marker('a').click();
    await game.waitForFunction(id=>WorldScenes.areaId()===id&&!document.querySelector('#travel-loading').open,district);
    assert.deepEqual(await game.evaluate(()=>{
      const road=WorldScenes.maps.road,save=LocalGame.read(0);
      return {house:!!road.byId['west-monastery'],concavity:!road.canStand(24,17),
        npc:WorldScenes.residents.some(({npc})=>npc.id==='u_zin_paing'&&npc.motion?.mode==='animated'),
        wallet:save.farm.money,friendship:save.villagePets['veranda-cat'].friendship};
    }),{house:true,concavity:true,npc:true,wallet:738,friendship:9});
    await game.waitForFunction(()=>document.querySelector('#current-room').textContent==='Monastery District');
    await shot(game,'monastery-gameplay');
    await game.reload();await game.waitForFunction(()=>typeof LocalGame!=='undefined'&&LocalGame.list()[0].valid);await load();
    await marker('b').click();
    await game.waitForFunction(()=>WorldScenes.areaId()==='road'&&!document.querySelector('#travel-loading').open);
    const returned=await game.evaluate(()=>LocalGame.read(0).people.juju);
    assert.deepEqual([returned.x,returned.y],pair.a.arrival);
    await game.reload();await game.waitForFunction(()=>typeof LocalGame!=='undefined'&&LocalGame.list()[0].valid);
    await seed(pair.b.at,30);await load();
    await game.waitForFunction(id=>WorldScenes.areaId()===id,district);
    assert.deepEqual(errors,[]);
  });

const independentFixture=process.env.STUDIO_BROWSER_INDEPENDENT_URL;
test('eight-map overview edits separate maps and enforces the enabled gameplay network',
  {skip:!independentFixture,timeout:150000},async t=>{
    assert.notEqual(new URL(independentFixture).port,'4431');
    const browser=await chrome(t);
    const page=await browser.newPage({viewport:{width:1440,height:960}});
    const failures=[];
    page.on('pageerror',error=>failures.push(error.message));
    const button=name=>page.getByRole('button',{name,exact:true});
    const read=()=>page.request.get(independentFixture+'/studio/session').then(r=>r.json());
    const original=await read();
    await page.goto(independentFixture);await loaded(page);
    const overview=async()=>{await button('← World Overview').click();await id(page,'map-network-dialog').waitFor();};
    const saveWorld=async()=>{await button('Save World').click();await exact(page,'World draft saved locally.').waitFor();};
    await overview();
    const cards=page.locator('.map-network-card');
    assert.equal(await cards.count(),8);
    assert.equal(await cards.locator('input:checked').count(),2);
    await shot(page,'eight-map-overview');
    const card=button('Open New Village');
    const before=await card.locator('..').getAttribute('style');
    const box=await card.boundingBox();
    await page.mouse.move(box.x+box.width/2,box.y+box.height/2);
    await page.mouse.down();await page.mouse.move(box.x+box.width/2+35,box.y+box.height/2+16,{steps:6});await page.mouse.up();
    assert.notEqual(await card.locator('..').getAttribute('style'),before);
    await saveWorld();
    await button('Open New Village').click();
    await page.waitForFunction(()=>document.querySelector('#stage-name').textContent==='New Village');
    const size=await id(page,'map-size').textContent();
    assert.match(size,/^85 × 77/);
    await page.locator('[data-tool=bounds]').click();
    await page.getByText('Numeric bounds',{exact:true}).click();
    await id(page,'standalone-width').fill('86');
    await button('Apply dimensions').click();
    await page.waitForFunction(()=>document.querySelector('#map-size').textContent.startsWith('86 × 77'));
    await id(page,'save').click();await exact(page,'Draft saved locally.').waitFor();
    await page.reload();await loaded(page);
    await overview();
    assert.match(await card.innerText(),/86 × 77/);
    await page.getByRole('checkbox',{name:'Enable Home',exact:true}).uncheck();
    await saveWorld();
    const play=async()=>{
      const [game]=await Promise.all([page.waitForEvent('popup'),button('Play World').click()]);
      game.on('pageerror',error=>failures.push(error.message));
      await game.waitForFunction(()=>typeof LocalGame!=='undefined'&&LocalGame.list()[0].valid);
      await game.getByRole('button',{name:'Load Game',exact:true}).click();
      await game.getByRole('button',{name:'Load Slot 1',exact:true}).click();
      await game.locator('#house').waitFor({state:'visible'});
      return game;
    };
    const old=await play();
    assert(await old.evaluate(()=>WorldScenes.mapEnabled('road')&&!WorldScenes.mapEnabled('house')&&!WorldScenes.baseRoad().objects.some(o=>o.id==='farm-gate')));
    const token=old.url().split('/').filter(Boolean).at(-1);
    assert.equal((await old.request.get(new URL('/world-version/'+token+'/area-riverside.json',old.url()).href)).status(),404);
    await old.close();
    await page.getByRole('checkbox',{name:'Enable New Village',exact:true}).check();
    await page.getByRole('checkbox',{name:'Enable Map 03',exact:true}).check();
    await id(page,'world-start').selectOption('area-home-grove');
    await id(page,'world-spawn').fill('5, 6');
    await saveWorld();
    await page.locator('.world-inspector summary').filter({hasText:'Move between maps'}).click();
    await id(page,'world-transfer-search').fill('Pearl');
    await id(page,'world-transfer-item').selectOption('veranda-cat');
    await id(page,'world-transfer-at').fill('24, 22');
    await button('Move object').click();
    await id(page,'world-transfer-history').locator('option[value=veranda-cat]').waitFor({state:'attached'});
    assert.equal(await page.locator('.world-connect-handle').count(),8);
    const handle=await button('Connect from New Village').boundingBox();
    const destination=await button('Open Map 03').boundingBox();
    await page.mouse.move(handle.x+handle.width/2,handle.y+handle.height/2);
    await page.mouse.down();
    await page.mouse.move(destination.x+destination.width/2,destination.y+destination.height/2,{steps:12});
    await page.mouse.up();
    const waitForMap=async value=>{
      await page.waitForFunction(value=>document.querySelector('#area').value===value&&
        !document.querySelector('#area').disabled&&document.querySelector('#stage').dataset.tool==='portal',value);
      await id(page,'editor-portals').waitFor();
      await page.waitForFunction(()=>worldStudioMetrics().draw.length>0);
    };
    const screen=coords=>page.evaluate(([x,y])=>{
      const [u,v]=VillageDocument.project({x,y});
      const frame=worldStudioMetrics().frame,rect=document.querySelector('#world').getBoundingClientRect();
      return [rect.x+(u-frame.x)*rect.width/frame.width,rect.y+(v-frame.y)*rect.height/frame.height];
    },coords);
    const tap=async coords=>page.mouse.click(...await screen(coords));
    const confirmPortal=async()=>{
      await button('Confirm connection').click();
      await exact(page,'Two-way portal saved.').waitFor();
    };
    await waitForMap('area-home-grove');
    await tap([5,6]);
    await waitForMap('area-bamboo-yard');
    await tap([6,16]);
    await id(page,'editor-portal-a-art').selectOption('wooden_gate');
    await shot(page,'portal-editor');
    await confirmPortal();
    await id(page,'area').selectOption('area-home-grove');
    await page.locator('[data-tool=portal]').click();
    await waitForMap('area-home-grove');
    await id(page,'editor-portals').selectOption('');
    await tap([12,12]);
    await id(page,'editor-portal-destination').selectOption('area-bamboo-yard');
    await waitForMap('area-bamboo-yard');
    await tap([10,20]);
    await id(page,'editor-portal-b-label').fill('Return via garden road');
    await confirmPortal();
    await overview();
    await shot(page,'portal-overview');
    const game=await play();
    const pairs=await game.evaluate(()=>SweetHomeConnections.pairs);
    assert.equal(pairs.length,2);
    const [pair,second]=pairs;
    assert.equal(pair.a.art,'wooden_gate');
    assert.equal(second.b.label,'Return via garden road');
    const arrival=map=>game.waitForFunction(id=>WorldScenes.areaId()===id&&!document.querySelector('#travel-loading').open,map);
    await arrival('area-home-grove');
    assert(await game.evaluate(()=>WorldScenes.animals.some(site=>site.id==='veranda-cat'&&site.roam.continuous)));
    await game.locator('[data-target="connection-'+pair.id+'-a"]').click();
    await arrival('area-bamboo-yard');
    await shot(game,'eight-map-portal-gameplay');
    await game.reload();await game.waitForFunction(()=>typeof LocalGame!=='undefined'&&LocalGame.list()[0].valid);
    await game.getByRole('button',{name:'Load Game',exact:true}).click();
    await game.getByRole('button',{name:'Load Slot 1',exact:true}).click();
    await arrival('area-bamboo-yard');
    await game.locator('[data-target="connection-'+pair.id+'-b"]').click();
    await arrival('area-home-grove');
    const position=()=>game.evaluate(()=>[LocalGame.read(0).people.juju.x,LocalGame.read(0).people.juju.y]);
    const back=await position();
    // The other character can occupy the first arrival. The game then uses a nearby tile.
    assert(Math.hypot(back[0]-pair.a.arrival[0],back[1]-pair.a.arrival[1])<.55);
    await game.evaluate(at=>{
      const data=JSON.parse(LocalGame.exportSlot(0)).data;
      [data.people.juju.x,data.people.juju.y]=at;
      LocalGame.importSlot(0,data);
    },second.a.at);
    await game.reload();
    await game.waitForFunction(()=>typeof LocalGame!=='undefined'&&LocalGame.list()[0].valid);
    await game.getByRole('button',{name:'Load Game',exact:true}).click();
    await game.getByRole('button',{name:'Load Slot 1',exact:true}).click();
    await game.locator('[data-target="connection-'+second.id+'-a"]').click();
    await arrival('area-bamboo-yard');
    assert.deepEqual(await position(),second.b.arrival);
    await game.locator('[data-target="connection-'+second.id+'-b"]').click();
    await arrival('area-home-grove');
    assert.deepEqual(await position(),second.a.arrival);
    await game.close();
    await page.getByRole('checkbox',{name:'Enable Map 03',exact:true}).uncheck();
    await saveWorld();
    await page.locator('.world-inspector summary').filter({hasText:'Portals'}).click();
    assert.equal(await id(page,'map-network-pairs').locator('option').count(),3);
    const disabled=await play();
    assert.equal(await disabled.evaluate(()=>SweetHomeConnections.pairs.length),0);
    assert.deepEqual((await read()).draft,original.draft);
    assert.deepEqual(failures,[]);
  });


const frameFixture=process.env.STUDIO_BROWSER_FRAME_URL;
test('Map Bounds handles move and resize a standalone map without moving its contents',
  {skip:!frameFixture,timeout:120000},async t=>{
    assert.notEqual(new URL(frameFixture).port,'4431');
    const browser=await chrome(t),page=await browser.newPage({viewport:{width:1440,height:960}});
    const errors=[];
    page.on('pageerror',error=>errors.push(error.message));
    const map='area-home-grove',button=name=>page.getByRole('button',{name,exact:true});
    const session=()=>page.request.get(frameFixture+'/studio/session/'+map).then(response=>response.json());
    const screen=point=>page.evaluate(([x,y])=>{
      const [u,v]=VillageDocument.project({x,y});
      const frame=worldStudioMetrics().frame,rect=document.querySelector('#world').getBoundingClientRect();
      return [rect.x+(u-frame.x)*rect.width/frame.width,rect.y+(v-frame.y)*rect.height/frame.height];
    },point);
    const tap=async point=>page.mouse.click(...await screen(point));
    const drag=async(from,to)=>{
      const start=await screen(from),end=await screen(to);
      await page.mouse.move(...start);await page.mouse.down();
      await page.mouse.move(...end,{steps:12});await page.mouse.up();
    };
    const open=async()=>{
      await id(page,'area').selectOption(map);
      await page.waitForFunction(map=>document.querySelector('#area').value===map&&
        !document.querySelector('#area').disabled&&document.querySelector('#stage-name').textContent==='New Village',map);
    };
    const save=async()=>{await id(page,'save').click();await exact(page,'Draft saved locally.').waitFor();};
    await page.goto(frameFixture);await loaded(page);await open();
    const [w,d]=await page.evaluate(()=>[WorldScenes.maps.road.width,WorldScenes.maps.road.depth]);
    await page.locator('[data-asset="village-final/buildings/house_teal_garden"]').click();
    await tap([10,27]);
    await page.locator('[data-tool=roads]').click();
    await tap([5,22]);await tap([20,22]);
    await button('Finish Road').click();
    await page.locator('[data-tool=water]').click();
    for(const point of [[4,43],[10,40],[13,45],[9,50],[4,48]]) await tap(point);
    await button('Apply water').click();
    await save();
    const initial=(await session()).draft;
    assert.equal(initial.added.length,1);
    assert.equal(Object.keys(initial.roads).length,1);
    assert.equal(Object.keys(initial.waterBodies).length,1);
    assert.equal(await id(page,'find').locator('option[value^="npc:"]').count(),0);
    await page.locator('[data-tool=bounds]').click();
    await drag([0,d/2],[15,d/2]);
    const conflicts=page.locator('.bounds-issues');
    assert.match(await conflicts.innerText(),/Dirt road/);
    assert.match(await conflicts.innerText(),/Pond/);
    assert.equal(await conflicts.locator('li').count(),3);
    assert.equal(await button('Apply dimensions').isDisabled(),true);
    await shot(page,'map-bounds-conflicts');
    await conflicts.getByRole('button',{name:/^Edit Dirt road/}).click();
    assert.equal(await id(page,'terrain-feature').inputValue(),Object.keys(initial.roads)[0]);
    await page.locator('[data-tool=bounds]').click();
    assert.equal(await conflicts.locator('li').count(),3);
    await button('Cancel preview').click();
    await drag([w/2,d/2],[w/2-4,d/2-3]);
    assert.equal(await button('Apply dimensions').isEnabled(),true);
    await drag([w-4,d-3],[w+4,d+6]);
    const size=()=>id(page,'edges-form').locator('output').textContent();
    assert.match(await size(),new RegExp('Proposed '+(w+8)+' × '+(d+9)));
    await shot(page,'map-bounds-frame');
    await button('Apply dimensions').click();
    await page.waitForFunction(size=>document.querySelector('#map-size').textContent.startsWith(size),[w+8,d+9].join(' × '));
    await id(page,'undo').click();
    assert.match(await size(),new RegExp('Current '+w+' × '+d));
    await id(page,'redo').click();
    assert.match(await size(),new RegExp('Current '+(w+8)+' × '+(d+9)));
    await save();
    const resized=(await session()).draft;
    assert.deepEqual(resized.region.bounds,[-4,-3,w+8,d+9]);
    for(const key of ['added','roads','waterBodies','residents','animals']) assert.deepEqual(resized[key],initial[key]);
    await page.reload();await loaded(page);await open();
    assert.match(await id(page,'map-size').textContent(),new RegExp('^'+(w+8)+' × '+(d+9)));
    await button('← World Overview').click();
    await page.getByRole('checkbox',{name:'Enable New Village',exact:true}).check();
    await button('Save World').click();await exact(page,'World draft saved locally.').waitFor();
    await button('Open New Village').click();
    await page.waitForFunction(()=>document.querySelector('#stage-name').textContent==='New Village');
    const [game]=await Promise.all([page.waitForEvent('popup'),id(page,'open-preview').click()]);
    game.on('pageerror',error=>errors.push(error.message));
    await game.waitForFunction(()=>typeof LocalGame!=='undefined'&&LocalGame.list()[0].valid);
    await game.getByRole('button',{name:'Load Game',exact:true}).click();
    await game.getByRole('button',{name:'Load Slot 1',exact:true}).click();
    await game.waitForFunction(map=>WorldScenes.areaId()===map,map);
    assert.deepEqual(await game.evaluate(()=>[WorldScenes.maps.road.minX,WorldScenes.maps.road.minY,
      WorldScenes.maps.road.canStand(-2,-1)]),[-4,-3,true]);
    assert.deepEqual(errors,[]);
  });

const environmentFixture=process.env.STUDIO_BROWSER_ENVIRONMENT_URL;
test('Background and Forest Border edit, persist and publish independent outdoor scenery',
  {skip:!environmentFixture,timeout:150000},async t=>{
    assert.notEqual(new URL(environmentFixture).port,'4431');
    const browser=await chrome(t),page=await browser.newPage({viewport:{width:1440,height:960}});
    const errors=[];
    page.on('pageerror',error=>errors.push(error.message));
    const button=name=>page.getByRole('button',{name,exact:true});
    const read=map=>page.request.get(environmentFixture+'/studio/session/'+map).then(r=>r.json());
    const tool=name=>page.locator('[data-tool='+name+']').click();
    const map03='area-bamboo-yard',riverside='area-riverside';
    const open=async map=>{
      await id(page,'area').selectOption(map);
      await page.waitForFunction(map=>document.querySelector('#area').value===map&&!document.querySelector('#area').disabled,map);
    };
    const save=async()=>{await id(page,'save').click();await exact(page,'Draft saved locally.').waitFor();};
    const drag=async(from,to)=>{
      await page.mouse.move(...from);await page.mouse.down();
      await page.mouse.move(...to,{steps:10});await page.mouse.up();
    };
    await page.goto(environmentFixture);await loaded(page);
    await button('← World Overview').click();
    for(const name of ['Map 03','Riverside']) await page.getByRole('checkbox',{name:'Enable '+name,exact:true}).check();
    await button('Save World').click();await exact(page,'World draft saved locally.').waitFor();
    await button('Open Map 03').click();
    await page.waitForFunction(()=>document.querySelector('#area').value==='area-bamboo-yard'&&!document.querySelector('#area').disabled);
    const original=(await read(map03)).draft;
    await tool('background');
    await page.waitForFunction(()=>document.querySelector('#background-preview').naturalWidth>0);
    await id(page,'background-image').selectOption('tropical');
    await id(page,'background-density').evaluate(field=>{field.value='.72';field.dispatchEvent(new Event('change'));});
    await button('Fill').click();await button('Apply background').click();await save();
    const fitted=(await read(map03)).draft.background;
    assert.equal(fitted.image,'tropical');
    assert.equal(fitted.density,.72);
    const imageHandles=await page.evaluate(config=>{
      const bounds=WorldScenery.backgroundFrame('road',config,HouseArt.borderSite('road')),frame=worldStudioMetrics().frame;
      const rect=document.querySelector('#world').getBoundingClientRect();
      const screen=(x,y)=>[rect.x+(x-frame.x)*rect.width/frame.width,rect.y+(y-frame.y)*rect.height/frame.height];
      const candidates=[screen(bounds.x,bounds.y),screen(bounds.x+bounds.width,bounds.y),
        screen(bounds.x,bounds.y+bounds.height),screen(bounds.x+bounds.width,bounds.y+bounds.height)];
      const visible=point=>document.elementFromPoint(...point)?.id==='world';
      return {corner:candidates.find(visible),center:screen(bounds.x+bounds.width*.4,bounds.y+bounds.height*.62)};
    },fitted);
    assert(imageHandles.corner,'Expected a visible background resize handle.');
    const [cx,cy]=imageHandles.corner,[mx,my]=imageHandles.center;
    await drag([cx,cy],[cx+36,cy+24]);
    await drag([mx,my],[mx+22,my+12]);
    await button('Save background').click();
    await exact(page,'Draft saved locally.').waitFor();
    const positioned=(await read(map03)).draft.background;
    assert.notEqual(positioned.scale,fitted.scale);
    assert.notEqual(positioned.x,fitted.x);
    await button('Reset background').click();
    await button('Cancel background').click();
    const geometry=()=>page.evaluate(config=>{
      const site=HouseArt.borderSite('road');
      return WorldScenery.mountainGroups(config,site,26);
    },positioned);
    const wide=await geometry();
    assert.equal(new Set(wide.map(hill=>hill.side)).size,4);
    await id(page,'zoom-in').click();
    await id(page,'world').hover({position:{x:510,y:240}});
    await page.mouse.wheel(30,22);
    assert.deepEqual(await geometry(),wide);
    await id(page,'overview').click();
    await shot(page,'map03-background');
    await tool('bounds');
    await page.getByText('Numeric bounds',{exact:true}).click();
    const [,,initialWidth]=original.region.bounds;
    await id(page,'standalone-width').fill(String(initialWidth+7));
    await button('Apply dimensions').click();
    await page.waitForFunction(width=>document.querySelector('#map-size').textContent.startsWith(width+' ×'),initialWidth+7);
    assert.notDeepEqual(await geometry(),wide);
    await tool('forest');
    await id(page,'forest-preset').selectOption('bamboo');
    await button('Auto Generate').click();
    const paint=await page.evaluate(()=>{
      const site=HouseArt.borderSite('road'),[x,y,w,d]=site.land,frame=worldStudioMetrics().frame;
      const rect=document.querySelector('#world').getBoundingClientRect();
      for(const depth of [3,5,8]) for(const [a,b] of [[x-depth,y+d*.5],[x+w+depth,y+d*.4],[x+w*.3,y-depth],[x+w*.6,y+d+depth]]) {
        if(!site.allows(a,b,10)) continue;
        const {x:u,y:v}=site.project(a,b);
        const point=[rect.x+(u-frame.x)*rect.width/frame.width,rect.y+(v-frame.y)*rect.height/frame.height];
        if(document.elementFromPoint(...point)?.id==='world') return point;
      }
    });
    assert(paint);
    await page.mouse.click(...paint);await exact(page,'Decorative vegetation placed.').waitFor();
    await button('Eraser').click();await page.mouse.click(...paint);
    await exact(page,'Border vegetation erased.').waitFor();
    await id(page,'undo').click();
    await button('Hide Bounds').click();await save();
    const north=(await read(map03)).draft;
    assert.equal(north.showBounds,false);
    assert.equal(north.forest.preset,'bamboo');
    assert.equal(north.forest.placed.length,1);
    assert.deepEqual(north.added,original.added);
    assert.deepEqual(north.background,positioned);
    await id(page,'forest-visible').uncheck();
    await button('Save forest').click();await exact(page,'Draft saved locally.').waitFor();
    const withoutForest=(await read(map03)).draft;
    assert.equal(withoutForest.forest.visible,false);
    assert.deepEqual(withoutForest.background,positioned);
    await id(page,'forest-visible').check();
    await button('Save forest').click();await exact(page,'Draft saved locally.').waitFor();
    await tool('background');
    await id(page,'background-visible').uncheck();
    await button('Save background').click();await exact(page,'Draft saved locally.').waitFor();
    const withoutHills=(await read(map03)).draft;
    assert.equal(withoutHills.background.visible,false);
    assert.equal(withoutHills.forest.visible,true);
    await id(page,'background-visible').check();
    await button('Save background').click();await exact(page,'Draft saved locally.').waitFor();
    await tool('forest');
    await shot(page,'map03-forest');

    await open(riverside);
    const riverBefore=(await read(riverside)).draft;
    await tool('background');
    await button('Auto Fit').click();await button('Apply background').click();
    await tool('forest');
    await id(page,'forest-preset').selectOption('shoreline');await button('Auto Generate').click();
    await save();
    const river=(await read(riverside)).draft;
    const border=await page.evaluate(data=>{
      const site=HouseArt.borderSite('road'),items=WorldScenery.forestItems(data,site),map=WorldScenes.maps.road;
      return {count:items.length,extended:site.outsideWater.length,
        wet:items.some(item=>[...VillageLayout.waters,...site.outsideWater].some(poly=>VillageLayout.contains(poly,item.x,item.y))),
        accessible:items.some(item=>{const at=map.unproject(item.x,item.y);return map.canStand(at.x,at.y);})};
    },river.forest);
    assert(border.count>10);
    assert(border.extended>0);
    assert.equal(border.wet,false);
    assert.equal(border.accessible,false);
    assert.deepEqual(river.added,riverBefore.added);
    assert.deepEqual(river.waterBodies,riverBefore.waterBodies);
    await shot(page,'riverside-forest');
    await page.reload();await loaded(page);await open(map03);await tool('forest');
    assert.equal(await id(page,'forest-preset').inputValue(),'bamboo');
    assert(await button('Show Bounds').isVisible());
    await open(riverside);await tool('forest');
    assert.equal(await id(page,'forest-preset').inputValue(),'shoreline');
    await button('Versions').click();await button('Publish locally').click();
    await id(page,'confirm-input').fill('PUBLISH');
    await id(page,'confirm-submit').click();
    await exact(page,'Published locally. The previous version is backed up.').waitFor();
    const publication=await read(riverside);
    assert.notEqual(publication.current,'approved');
    assert.deepEqual(publication.draft,river);
    const content=await page.request.get(new URL('/world-version/'+publication.current+'/'+riverside+'.json',publication.published).href);
    assert(content.ok());
    const published=await content.json();
    assert.deepEqual(published.forest,river.forest);
    assert.deepEqual(published.background,river.background);
    const game=await browser.newPage({viewport:{width:1360,height:850}});
    game.on('pageerror',error=>errors.push(error.message));
    await game.goto(publication.published);
    await game.waitForFunction(()=>typeof LocalGame!=='undefined'&&LocalGame.list()[0].valid);
    await game.getByRole('button',{name:'Load Game',exact:true}).click();
    await game.getByRole('button',{name:'Load Slot 1',exact:true}).click();
    await game.waitForFunction(id=>WorldScenes.areaId()===id,riverside);
    await shot(game,'riverside-published');
    assert.deepEqual(errors,[]);
  });

const defaultForestFixture=process.env.STUDIO_BROWSER_DEFAULT_FOREST_URL;
test('all eight maps draw a default forest outside playable ground without saving settings',
  {skip:!defaultForestFixture,timeout:120000},async t=>{
    assert.notEqual(new URL(defaultForestFixture).port,'4431');
    const browser=await chrome(t),page=await browser.newPage({viewport:{width:1600,height:1000}});
    const errors=[];
    page.on('pageerror',error=>errors.push(error.message));
    const button=name=>page.getByRole('button',{name,exact:true});
    await page.goto(defaultForestFixture);
    await loaded(page);
    const maps=await page.evaluate(()=>{
      const draw=WorldScenery.drawForest,observed=new Map();
      WorldScenery.drawForest=(ctx,frame,config,site)=>{
        const picker=document.querySelector('#area'),area=picker.value;
        if(!picker.disabled&&!observed.has(area)) {
          const items=WorldScenery.forestItems(config,site);
          observed.set(area,{count:items.length,preset:config.preset,generate:config.generate});
        }
        return draw(ctx,frame,config,site);
      };
      window.observedForest=observed;
      return ['road','garden',...Object.keys(VillageDocument.independentMaps)];
    });
    for(const map of maps) {
      if(map!=='road') await id(page,'area').selectOption(map);
      await page.waitForFunction(map=>!document.querySelector('#area').disabled&&window.observedForest?.has(map),map);
      const report=await page.evaluate(map=>window.observedForest.get(map),map);
      assert(report.generate&&report.count>130,map+' should draw a dense default forest');
      assert.equal(report.preset,map==='area-riverside'?'shoreline':'tropical');
      if(['road','garden','area-bamboo-yard','area-riverside'].includes(map)) await shot(page,'default-forest-'+map);
    }
    const draft=await page.request.get(defaultForestFixture+'/studio/session/area-riverside').then(result=>result.json());
    assert.equal(draft.draft.forest,undefined);
    await button('← World Overview').click();
    await page.getByRole('checkbox',{name:'Enable Riverside',exact:true}).check();
    await button('Save World').click();
    await exact(page,'World draft saved locally.').waitFor();
    await button('Open Riverside').click();
    await page.waitForFunction(()=>document.querySelector('#area').value==='area-riverside'&&!document.querySelector('#area').disabled);
    const [game]=await Promise.all([page.waitForEvent('popup'),id(page,'open-preview').click()]);
    game.on('pageerror',error=>errors.push(error.message));
    await game.waitForFunction(()=>typeof LocalGame!=='undefined'&&LocalGame.list()[0].valid);
    await game.evaluate(()=>{
      const draw=WorldScenery.drawForest;
      WorldScenery.drawForest=(ctx,frame,config,site)=>{
        window.forestPainted=config?.preset==='shoreline'&&config.generate&&site.outsideWater.length>0;
        return draw(ctx,frame,config,site);
      };
    });
    await game.getByRole('button',{name:'Load Game',exact:true}).click();
    await game.getByRole('button',{name:'Load Slot 1',exact:true}).click();
    await game.waitForFunction(()=>WorldScenes.areaId()==='area-riverside'&&window.forestPainted);
    assert.equal(await game.evaluate(()=>WorldScenes.maps.road.canStand(-4,10)),false);
    await shot(game,'default-forest-riverside-play');
    await id(game,'zoom-overview').click();
    await shot(game,'default-forest-riverside-overview');
    assert.deepEqual(errors,[]);
  });

const hpaAnFixture=process.env.STUDIO_BROWSER_HPA_AN_URL;
for(const [map,mapName] of [['area-home-grove','New Village'],['area-bamboo-yard','Map 03']])
test('Hpa-An original fits '+mapName+', tracks the camera and persists only on the edited map',
  {skip:!hpaAnFixture,timeout:120000},async t=>{
    assert.notEqual(new URL(hpaAnFixture).port,'4431');
    const browser=await chrome(t),page=await browser.newPage({viewport:{width:1650,height:1030}});
    const failures=[];
    page.on('pageerror',error=>failures.push(error.message));
    const button=name=>page.getByRole('button',{name,exact:true});
    const read=area=>page.request.get(hpaAnFixture+'/studio/session/'+area).then(r=>r.json());
    const open=async area=>{
      await id(page,'area').selectOption(area);
      await page.waitForFunction(area=>document.querySelector('#area').value===area&&!document.querySelector('#area').disabled,area);
    };
    await page.goto(hpaAnFixture);await loaded(page);
    await open(map);
    await page.evaluate(()=>{
      window.paintCalls={ring:0,terrain:0,forest:0,png:0};
      for(const [api,method,key] of [[WorldScenery,'drawApprovedRim','ring'],[WorldScenery,'drawForest','forest'],[VillageTerrain,'draw','terrain']]) {
        const draw=api[method];
        api[method]=(...args)=>{window.paintCalls[key]++;return draw(...args);};
      }
      const original=CanvasRenderingContext2D.prototype.drawImage;
      CanvasRenderingContext2D.prototype.drawImage=function(source,...args){
        if(this.canvas.id==='world'&&source.src?.endsWith('/hpa-an.png')) {
          window.paintCalls.png++;
          window.paintCalls.uniform=args.length===4&&Math.abs(args[2]/args[3]-1671/941)<1e-7;
        }
        return original.call(this,source,...args);
      };
    });
    const prefix=mapName.replace(' ','-');
    const original=(await read(map)).draft,other=(await read('area-riverside')).draft;
    await page.locator('[data-tool=background]').click();
    await page.waitForFunction(()=>document.querySelector('#background-preview').naturalWidth===1671);
    assert.equal(await id(page,'background-image').inputValue(),'hpaan');
    await button('Auto Fit').click();await button('View painting').click();
    await button('Apply background').click();await page.locator('[data-tool=select]').click();
    await page.waitForFunction(()=>window.paintCalls.png>1);
    const calls=await page.evaluate(()=>window.paintCalls);
    assert.equal(calls.uniform,true);
    assert.equal(calls.ring+calls.terrain+calls.forest,0);
    await shot(page,prefix+'-original');
    const geometry=()=>page.evaluate(map=>{
      const site=HouseArt.borderSite('road'),frame=worldStudioMetrics().frame;
      const box=WorldScenery.clearingFrame(WorldScenery.resolveBackdrop(map),site);
      return {box,frame,corners:site.boundary};
    },map);
    const originalView=await geometry();
    await id(page,'zoom-in').click();await id(page,'zoom-in').click();
    await id(page,'world').hover({position:{x:430,y:280}});await page.mouse.wheel(74,68);
    await page.waitForFunction(previous=>worldStudioMetrics().frame.width!==previous,originalView.frame.width);
    const moved=await geometry();
    assert.deepEqual(moved.box,originalView.box);assert.deepEqual(moved.corners,originalView.corners);
    await shot(page,prefix+'-zoom');
    await page.locator('[data-tool=background]').click();
    for(const [key,value] of [['scale','1.1'],['x','160'],['y','-90']]) {
      await id(page,'background-'+key).evaluate((input,value)=>{
        input.value=value;input.dispatchEvent(new Event('input'));input.dispatchEvent(new Event('change'));
      },value);
    }
    await button('Save background').click();await exact(page,'Draft saved locally.').waitFor();
    const saved=(await read(map)).draft;
    assert.deepEqual({...saved,background:undefined},{...original,background:undefined});
    assert.deepEqual([saved.background.image,saved.background.scale,saved.background.x,saved.background.y],['hpaan',1.1,160,-90]);
    await page.reload();await loaded(page);
    await open('area-riverside');await page.locator('[data-tool=background]').click();
    assert.equal(await id(page,'background-image').inputValue(),'default');
    assert.deepEqual((await read('area-riverside')).draft,other);
    await open(map);await page.locator('[data-tool=background]').click();
    assert.equal(await id(page,'background-x').inputValue(),'160');
    await id(page,'background-image').selectOption('default');
    await button('Apply background').click();
    await page.locator('[data-tool=select]').click();
    await shot(page,prefix+'-legacy');
    await page.locator('[data-tool=background]').click();
    await id(page,'background-image').selectOption('hpaan');
    await button('Auto Fit').click();await button('Save background').click();
    await exact(page,'Draft saved locally.').waitFor();
    await button('← World Overview').click();
    await page.getByRole('checkbox',{name:'Enable '+mapName,exact:true}).check();
    await button('Save World').click();await exact(page,'World draft saved locally.').waitFor();
    await button('Open '+mapName).click();
    const [game]=await Promise.all([page.waitForEvent('popup'),id(page,'open-preview').click()]);
    game.on('pageerror',error=>failures.push(error.message));
    await game.waitForFunction(()=>typeof LocalGame!=='undefined'&&LocalGame.list()[0].valid);
    await game.getByRole('button',{name:'Load Game',exact:true}).click();
    await game.getByRole('button',{name:'Load Slot 1',exact:true}).click();
    await game.waitForFunction(map=>WorldScenes.areaId()===map&&
      performance.getEntriesByType('resource').some(r=>r.name.includes('hpa-an.png')),map);
    await id(game,'zoom-overview').click();
    assert.equal(await game.evaluate(()=>WorldScenes.maps.road.canStand(-1,5)),false);
    await shot(game,prefix+'-gameplay');
    if(mapName==='Map 03') for(const area of ['garden','road',...await page.evaluate(()=>Object.keys(VillageDocument.independentMaps))]) {
      if(area===map) continue;
      await open(area);
      await page.locator('[data-tool=background]').click();
      await id(page,'background-image').selectOption('hpaan');
      await page.waitForFunction(()=>document.querySelector('#background-preview').naturalWidth===1671);
      await button('Auto Fit').click();await button('View painting').click();
      await page.waitForFunction(()=>document.querySelector('#background-visible').checked);
      if(['garden','road','area-riverside'].includes(area)) await shot(page,'Hpa-An-'+area);
      await button('Cancel background').click();
    }
    assert.deepEqual((await read('area-riverside')).draft,other);
    assert.deepEqual(failures,[]);
  });
