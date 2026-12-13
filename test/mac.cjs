const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const path = require('node:path');
const { _electron } = require(process.env.PLAYWRIGHT_MODULE);
(async () => {
  const home = '/private/tmp/fmt-tool-test-projecten-'+require('node:crypto').randomUUID();
  const open = executablePath => _electron.launch({
    executablePath, args:['--test-profile='+home, '--use-mock-keychain'],
    env:{HOME:home, CFFIXED_USER_HOME:home, PATH:'/usr/bin:/bin'}
  });
  let app;
  try {
    await fs.mkdir(home, {recursive:true});
    app = await open(path.resolve(process.argv[2]));
    let page = await app.firstWindow();
    page.setDefaultTimeout(12000);
    await page.locator('button[onclick="newProject()"]').filter({hasText:'Nieuw project'}).first().click();
    await page.locator('#modal input[name=name]').fill('Bestaand project');
    await page.locator('#modal [name=goal]').fill('Bewaard doel');
    await page.locator('#modal .primary').click();
    await page.locator('.projectheader').waitFor();
    await app.close();
    app = await open(path.resolve(process.argv[3]));
    page = await app.firstWindow();
    page.setDefaultTimeout(12000);
    const errors = [];
    page.on('pageerror', e=>errors.push(e.message));
    const click = selector => page.locator(selector).first().click();
    await page.locator('.piece').waitFor();
    assert.match(await page.locator('.piece').innerText(),/Bewaard doel/);
    await page.locator('img[slot=icon]').evaluate(el=>el.decode());
    for (const [button,area] of [['#panel-side','.diary'],['#panel-top','.shelf']]){
      await click(button);
      assert.equal(await page.locator(area).isVisible(),false);
      await page.locator(button).press('Enter');
      assert.equal(await page.locator(area).isVisible(),true);
    }
    const folder=page.locator('#werkmap-home');
    await folder.click();
    const info=page.locator('#werkmap-info');
    await info.waitFor();
    assert.equal(await page.locator('[role=tab][aria-selected=true]').innerText(),'Werkplek');
    assert.equal(await info.locator('bdi').textContent(),'Geen map gekozen');
    const chosen=path.join(home,'Mijn projecten');
    await fs.mkdir(chosen);
    await app.evaluate(({dialog})=>{dialog.showOpenDialog=async()=>({canceled:true,filePaths:[]})});
    await info.getByRole('button',{name:'Kies werkmap'}).click();
    assert.equal(await info.locator('bdi').textContent(),'Geen map gekozen');
    await app.evaluate(({dialog},dir)=>{dialog.showOpenDialog=async()=>({canceled:false,filePaths:[dir]})},chosen);
    await info.getByRole('button',{name:'Kies werkmap'}).click();
    await folder.getByText('Mijn projecten',{exact:true}).waitFor();
    assert.ok((await fs.readFile(path.join(chosen,'projecten.json'),'utf8')).includes('Bewaard doel'));
    await folder.click();
    await info.getByRole('button',{name:'Wissel werkmap'}).waitFor();
    await click('#settings-dialog [data-close]');
    await click('.add-first');
    await page.locator('[name=next]').fill('Teststap');
    await page.locator('[name=day]').fill('2030-01-03');
    await click('#quick .primary');
    await click('.tick');
    await click('.undo');
    await click('.mode');
    await page.locator('.tiles .piece').waitFor();
    await click('.section-top .primary');
    await page.locator('#modal input[name=name]').fill('Nieuw project');
    await click('#modal input[value=Boek]');
    await click('#modal .primary');
    await click('.nextbox button');
    await page.locator('[name=task]').fill('Nieuw werk '+ 'W'.repeat(160));
    await click('.addline button');
    await page.setViewportSize({width:375,height:780});
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth <= innerWidth));
    await page.waitForFunction(()=>document.querySelector("#werkmap-home").slot==="");
    assert.ok(await folder.isVisible());
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth <= innerWidth));
    await page.setViewportSize({width:1280,height:850});
    await click('.route button');
    await page.reload();
    await page.locator('.piece').first().waitFor();
    assert.equal(await page.locator('.piece').count(),2);
    assert.match(await page.locator('#projectlist').innerText(),/Teststap/);
    assert.match(await page.locator('#projectlist').innerText(),/Nieuw werk/);
    await click('.route button:nth-child(2)');
    await page.locator('.planning-toolbar').waitFor();
    await page.getByRole('button',{name:'Instellingen',exact:true}).click();
    for(const name of ['Feedback','Updates'])await page.getByRole('tab',{name,exact:true}).waitFor();
    await page.getByRole('tab',{name:'Updates',exact:true}).click();
    assert.equal(await page.locator('.wi-version').innerText(),'Projecten · '+require('../package.json').version);
    await page.getByRole('button',{name:'Controleer op updates'}).click();
    await page.waitForFunction(()=>{const label=document.querySelector('[data-pane=updates] [role=status]').innerText;return label&&label!=='Controleren…'},null,{timeout:35000});
    assert.equal(await page.locator('[data-pane=updates] [role=status]').innerText(),'Je gebruikt de nieuwste versie van Projecten.');
    assert.deepEqual(errors,[]);
  } finally {
    await app?.close();
    await fs.rm(home,{recursive:true,force:true});
  }
})().catch(err=>{console.error(err);process.exitCode=1});
