const {test,expect}=require('@playwright/test');
for(const viewport of [{width:1440,height:900},{width:390,height:844}]){
 test('layout and language '+viewport.width,async({page})=>{
  await page.setViewportSize(viewport);
  await page.route('https://api.github.com/**',route=>route.fulfill({status:503,body:'Unavailable'}));
  await page.goto('http://127.0.0.1:8000/',{waitUntil:'domcontentloaded'});
  await expect(page.locator('h1')).toContainText('Ideas into');
  await page.locator('#language-toggle').click();
  await expect(page.locator('html')).toHaveAttribute('lang','tr');
  await expect(page.locator('h1')).toContainText('Fikirden');
  await page.reload({waitUntil:'domcontentloaded'});
  await expect(page.locator('html')).toHaveAttribute('lang','tr');
  await page.locator('#language-toggle').click();
  await expect(page.locator('html')).toHaveAttribute('lang','en');
  await expect(page.locator('#activity-status')).toContainText('unavailable');
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBeTruthy();
 });
}
