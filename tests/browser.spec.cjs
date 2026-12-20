const {test,expect}=require('@playwright/test');
for(const viewport of [{width:1440,height:900},{width:390,height:844}]){
 test('layout and language '+viewport.width,async({page})=>{
  await page.setViewportSize(viewport);
  await page.route('https://api.github.com/**',route=>route.fulfill({status:503,body:'Unavailable'}));
  await page.goto('http://127.0.0.1:8000/',{waitUntil:'domcontentloaded'});
  await expect(page.locator('h1')).toContainText('Think simply.');
  await expect(page.locator('h1')).toContainText('Build boldly.');
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBeTruthy();
  await page.locator('#language-toggle').click();
  await expect(page.locator('html')).toHaveAttribute('lang','tr');
  await expect(page.locator('h1')).toContainText('Yalın düşün.');
  await expect(page.locator('h1')).toContainText('Cesurca üret.');
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBeTruthy();
  await page.reload({waitUntil:'domcontentloaded'});
  await expect(page.locator('html')).toHaveAttribute('lang','tr');
  await page.locator('#language-toggle').click();
  await expect(page.locator('html')).toHaveAttribute('lang','en');
  await expect(page.locator('#activity-status')).toContainText('unavailable');
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBeTruthy();
 });
}

test('accessibility audit',async({page})=>{
 const {AxeBuilder}=require('@axe-core/playwright');
 await page.goto('http://127.0.0.1:8000/',{waitUntil:'domcontentloaded'});
 const result=await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21aa']).analyze();
 console.log(JSON.stringify(result.violations.map(v=>({id:v.id,impact:v.impact,nodes:v.nodes.map(n=>n.target)}))));
 expect(result.violations.filter(v=>['critical','serious'].includes(v.impact))).toEqual([]);
});

test('developer labs functional checks',async({page})=>{
 await page.setViewportSize({width:390,height:844});
 await page.goto('http://127.0.0.1:8000/labs.html');
 await page.locator('#json-in').fill('{"a":1}');
 await page.locator('#format').click();
 await expect(page.locator('#json-out')).toContainText('"a": 1');
 await page.locator('#json-in').fill('{');
 await page.locator('#format').click();
 await expect(page.locator('#json-out')).toContainText('Invalid JSON');
 await page.locator('.tool-index a[href="#timestamp-tool"]').click();
 await expect(page.locator('#timestamp-tool')).toBeVisible();
 await page.locator('#stamp').fill('0');
 await page.locator('#convert').click();
 await expect(page.locator('#stamp-out')).toHaveText('1970-01-01T00:00:00.000Z');
 await page.locator('.tool-index a[href="#text-tool"]').click();
 await expect(page.locator('#text-tool')).toBeVisible();
 await page.locator('#words').fill('hello world');
 await expect(page.locator('#words-out')).toHaveText('2 words · 11 characters');
 await page.locator('.tool-index a[href="#prompt-tool"]').click();
 await expect(page.locator('#prompt-tool')).toBeVisible();
 await page.locator('#prompt-in').fill('12345678');
 await expect(page.locator('#prompt-out')).toContainText('2 estimated tokens');
 await page.locator('.tool-index a[href="#hash-tool"]').click();
 await expect(page.locator('#hash-tool')).toBeVisible();
 await page.locator('#hash-in').fill('abc');
 await page.locator('#hash').click();
 await expect(page.locator('#hash-out')).toHaveText('ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBeTruthy();
});

test('shared navigation on all pages',async({page})=>{await page.setViewportSize({width:390,height:844});for(const path of ['','radar.html','labs.html','compare.html']){await page.goto('http://127.0.0.1:8000/'+path);await expect(page.locator('header nav')).toHaveCount(1);await expect(page.locator('footer')).toHaveCount(1);await expect(page.locator('#site-nav a')).toHaveCount(5);await page.locator('.menu-toggle').click();await expect(page.locator('#site-nav')).toBeVisible();await page.keyboard.press('Escape');await expect(page.locator('#site-nav')).toBeHidden();expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBeTruthy()}});

test('radar search and category filters',async({page})=>{await page.route('**/data/radar.json',r=>r.fulfill({json:{sources:{github:{items:[{title:'Example repo',detail:'5 stars',url:'https://github.com/example/repo'}]},news:{items:[{title:'Example news',detail:'News',url:'https://news.ycombinator.com/item?id=1'}]}}}}));await page.goto('http://127.0.0.1:8000/radar.html');await expect(page.locator('#radar-count')).toHaveText('2 results');await expect(page.locator('.radar-heading h2')).toHaveText(['Open source','Technology news']);await expect(page.locator('.radar-section[data-category=github] .radar-item')).toHaveAttribute('href','https://github.com/example/repo');await page.locator('#radar-category').selectOption('github');await expect(page.locator('#radar-count')).toHaveText('1 results');await page.locator('#radar-search').fill('missing');await expect(page.locator('#radar-grid')).toContainText('No matching discoveries')});

test('comparison public metadata and failure state',async({page})=>{await page.route('https://api.github.com/repos/**',r=>r.fulfill({json:{private:false,full_name:r.request().url().split('/repos/')[1],stargazers_count:10,forks_count:2,open_issues_count:1,language:'Python',license:{spdx_id:'MIT'},archived:false}}));await page.goto('http://127.0.0.1:8000/compare.html');await expect(page.locator('#compare-result')).toBeHidden();await page.locator('#repo-a').fill('example/one');await page.locator('#repo-b').fill('example/two');await page.locator('#compare button').click();await expect(page.locator('.compare-table')).toContainText('example/one');await expect(page.locator('.repository-card')).toHaveCount(2);await expect(page.locator('.comparison-bar-row')).toHaveCount(4);await expect(page.locator('.repository-card').first()).toContainText('10');await page.locator('#repo-a').fill('invalid');await page.locator('#compare button').click();await expect(page.locator('#compare-status')).toContainText('owner/repository');await expect(page.locator('#compare-result')).toBeHidden()});

test('responsive shell and persistent navigation language',async({page})=>{await page.route('https://api.github.com/**',r=>r.fulfill({status:503}));for(const width of [320,390,768,1024,1440,1920]){await page.setViewportSize({width,height:900});for(const path of ['','radar.html','labs.html','compare.html']){await page.goto('http://127.0.0.1:8000/'+path,{waitUntil:'domcontentloaded'});await expect(page.locator('#language-toggle')).toBeVisible();expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBeTruthy();if(width<=760){await page.locator('.menu-toggle').click();await expect(page.locator('#site-nav')).toBeVisible();await page.keyboard.press('Escape')}else await expect(page.locator('#site-nav')).toBeVisible()}}await page.locator('#language-toggle').click();await page.goto('http://127.0.0.1:8000/radar.html');await expect(page.locator('html')).toHaveAttribute('lang','tr');await expect(page.locator('h1')).toContainText('Günlük');await page.locator('#language-toggle').click();await expect(page.locator('html')).toHaveAttribute('lang','en')});

for(const path of ['index.html','radar.html','labs.html','compare.html']){
 test('visual evidence and accessibility '+path,async({page})=>{
  const {AxeBuilder}=require('@axe-core/playwright');
  await page.route('https://api.github.com/**',r=>r.fulfill({status:503}));
  await page.emulateMedia({reducedMotion:'reduce'});
  for(const width of [390,1440]){
   await page.setViewportSize({width,height:900});
   await page.goto('http://127.0.0.1:8000/'+path,{waitUntil:'domcontentloaded'});
   await page.evaluate(()=>document.fonts.ready);
   await page.screenshot({path:'visual-evidence/'+path.replace('.html','')+'-'+width+'.png',fullPage:true,animations:'disabled'});
   const result=await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21aa']).analyze();
   expect.soft(result.violations.filter(v=>['critical','serious'].includes(v.impact)),path+' '+width).toEqual([]);
  }
 });
}

// Verify that deferred 3D does not compromise the static experience.
test('reduced motion avoids downloading Three.js',async({page})=>{
 await page.emulateMedia({reducedMotion:'reduce'});
 const requests=[];page.on('request',r=>{if(r.url().includes('three.module.js'))requests.push(r.url())});
 await page.goto('http://127.0.0.1:8000/',{waitUntil:'load'});
 await expect(page.locator('.orb')).toBeVisible();
 await page.waitForTimeout(2800);
 expect(requests).toEqual([]);
});
test('3D CDN failure retains static fallback',async({page})=>{
 await page.emulateMedia({reducedMotion:'no-preference'});
 await page.route('**/three.module.js',r=>r.abort());
 const request=page.waitForRequest('**/three.module.js',{timeout:15000});
 await page.goto('http://127.0.0.1:8000/',{waitUntil:'load'});
 await request;
 await expect(page.locator('.orb')).toBeVisible();
 await expect(page.locator('.primary-action')).toBeVisible();
});

test('focused labs deep links and navigation',async({page})=>{await page.goto('http://127.0.0.1:8000/labs.html#hash-tool');await expect(page.locator('#hash-tool')).toBeVisible();await expect(page.locator('#json-tool')).toBeHidden();await page.locator('.tool-index a[href="#json-tool"]').click();await expect(page.locator('#json-tool')).toBeVisible();await expect(page.locator('#hash-tool')).toBeHidden();await page.goBack();await expect(page.locator('#hash-tool')).toBeVisible()});

test('populated comparison visual evidence',async({page})=>{
 await page.route('https://api.github.com/repos/**',r=>{const name=r.request().url().split('/repos/')[1],first=name.endsWith('/one');return r.fulfill({json:{private:false,full_name:name,stargazers_count:first?12400:8600,forks_count:first?1280:940,open_issues_count:12,language:'TypeScript',license:{spdx_id:'MIT'},archived:false,pushed_at:'2026-12-19T12:00:00Z'}})});
 await page.emulateMedia({reducedMotion:'reduce'});
 for(const width of [390,1440]){
 await page.setViewportSize({width,height:900});await page.goto('http://127.0.0.1:8000/compare.html');
 await page.locator('#repo-a').fill('example/one');await page.locator('#repo-b').fill('example/two');await page.locator('#compare button').click();
 await expect(page.locator('.repository-card')).toHaveCount(2);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBeTruthy();
 await page.screenshot({path:'visual-evidence/compare-populated-'+width+'.png',fullPage:true,animations:'disabled'});
 }
});
test('normal motion scene evidence',async({page})=>{
 await page.setViewportSize({width:1440,height:900});await page.emulateMedia({reducedMotion:'no-preference'});
 await page.route('https://api.github.com/**',r=>r.fulfill({status:503}));
 await page.goto('http://127.0.0.1:8000/',{waitUntil:'load'});
 try{await page.locator('.scene.ready').waitFor({timeout:15000});console.log('3D evidence: WebGL initialized');await page.screenshot({path:'visual-evidence/home-webgl-1440.png'});}
 catch{console.log('3D evidence: WebGL or CDN unavailable; fallback only');await expect(page.locator('.orb')).toBeVisible();await page.screenshot({path:'visual-evidence/home-normal-fallback-1440.png'});}
});

test('radar compact overview preserves access to all discoveries',async({page})=>{
 await page.route('**/data/radar.json',r=>r.fulfill({json:{sources:{github:{items:Array.from({length:7},(_,i)=>({title:'Project '+i,detail:'Example',url:'https://github.com/example/project-'+i}))}}}}));
 await page.goto('http://127.0.0.1:8000/radar.html');
 await expect(page.locator('.radar-item:visible')).toHaveCount(4);
 await expect(page.locator('#radar-count')).toHaveText('7 results');
 await page.locator('.radar-expand').click();
 await expect(page.locator('.radar-item:visible')).toHaveCount(7);
 await expect(page.locator('.radar-expand')).toHaveAttribute('aria-expanded','true');
 await page.locator('.radar-expand').click();
 await expect(page.locator('.radar-item:visible')).toHaveCount(4);
 await page.locator('#radar-search').fill('Project 6');
 await expect(page.locator('.radar-item:visible')).toHaveCount(1);
 await expect(page.locator('.radar-item:visible')).toContainText('Project 6');
 await page.locator('#radar-search').fill('');
 await page.locator('#radar-category').selectOption('github');
 await expect(page.locator('.radar-item:visible')).toHaveCount(7);
});

test('Turkish interface and live results remain localized across pages',async({page})=>{
 await page.emulateMedia({reducedMotion:'reduce'});
 await page.route('https://api.github.com/repos/**',r=>r.fulfill({json:{private:false,full_name:r.request().url().split('/repos/')[1],stargazers_count:10,forks_count:2,open_issues_count:1,language:'Python',archived:false}}));
 await page.route('**/data/radar.json',r=>r.fulfill({json:{sources:{github:{items:[{title:'Example',detail:'Example',url:'https://github.com/example/one'}]}}}}));
 await page.goto('http://127.0.0.1:8000/');
 await page.locator('#language-toggle').click();
 await expect(page.locator('#first-principles h2')).toHaveText('Ya hiç var olmasaydı?');
 await expect(page.locator('.scene-label')).toContainText('YENİDEN KUR');
 await expect(page.locator('.assembly-fallback .identity-piece')).toHaveCount(9);
 await page.goto('http://127.0.0.1:8000/radar.html');
 await expect(page.locator('#radar-count')).toHaveText('1 sonuç');
 await expect(page.locator('.radar-heading h2')).toHaveText('Açık kaynak');
 await expect(page.locator('#radar-search')).toHaveAttribute('placeholder','Başlık ve konu ara');
 await page.goto('http://127.0.0.1:8000/labs.html');
 await page.locator('#json-in').fill('{');
 await page.locator('#format').click();
 await expect(page.locator('#json-out')).toContainText('Geçersiz JSON');
 await page.locator('.tool-index a[href="#text-tool"]').click();
 await page.locator('#words').fill('merhaba dünya');
 await expect(page.locator('#words-out')).toHaveText('2 kelime · 13 karakter');
 await page.goto('http://127.0.0.1:8000/compare.html');
 await page.locator('#repo-a').fill('example/one');
 await page.locator('#repo-b').fill('example/two');
 await page.locator('#compare button').click();
 await expect(page.locator('.comparison-chart h2')).toHaveText('Popülerlik göstergeleri');
 await page.locator('#language-toggle').click();
 await expect(page.locator('.comparison-chart h2')).toHaveText('Popularity signals');
});

test('Turkish visual evidence and centered identity fallback',async({page})=>{
 await page.emulateMedia({reducedMotion:'reduce'});
 await page.route('https://api.github.com/**',r=>r.fulfill({status:503}));
 await page.addInitScript(()=>localStorage.setItem('site-language','tr'));
 for(const width of [390,1440]){
  await page.setViewportSize({width,height:900});
  for(const path of ['index.html','radar.html','labs.html','compare.html']){
   await page.goto('http://127.0.0.1:8000/'+path);
   await expect(page.locator('html')).toHaveAttribute('lang','tr');
   expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBeTruthy();
   if(path==='index.html'){
    const scene=await page.locator('.scene').boundingBox(),mark=await page.locator('.assembly-fallback').boundingBox();
    expect(Math.abs(mark.x+mark.width/2-scene.x-scene.width/2)).toBeLessThan(12);
    expect(Math.abs(mark.y+mark.height/2-scene.y-scene.height/2)).toBeLessThan(12);
    await expect(page.locator('.brand span')).toHaveCSS('color','rgb(200, 250, 117)');
   }
   await page.screenshot({path:'visual-evidence/tr-'+path.replace('.html','')+'-'+width+'.png',fullPage:true,animations:'disabled'});
  }
 }
});
