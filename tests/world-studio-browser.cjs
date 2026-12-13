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
    const [preview]=await Promise.all([page.waitForEvent('popup'),id(page,'open-preview').click()]);
    await preview.waitForURL(/\/draft\//);
    await preview.waitForFunction(()=>typeof LocalGame!=='undefined'&&LocalGame.list()[0].valid,null,{timeout:wait});
    await preview.getByRole('button',{name:'Load Game',exact:true}).click();
    await preview.getByRole('button',{name:'Load Slot 1',exact:true}).click();
    await preview.locator('#house').waitFor({state:'visible'});
    await shot(preview,'play-draft');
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
  {skip:!fixture,timeout:90000},async t=>{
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
    const [play]=await Promise.all([page.waitForEvent('popup'),id(page,'open-preview').click()]);
    await play.waitForFunction(()=>typeof VillageLayout!=='undefined'&&VillageLayout.movement?.thithi?.outdoorRun===3.35);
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
  });
