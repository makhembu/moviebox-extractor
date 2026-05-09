const { chromium } = require('playwright');
const fs = require('fs');

(async () => {
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext();
  const page = await context.newPage();

  try {
    const targetUrl = 'https://movies.123movies.hk/detail/youngins-qPxHkRMGbB6?id=5539220821668940352&scene=&page_from=rank_detail&type=/movie/detail';
    console.log(`Navigating to ${targetUrl}...`);
    await page.goto(targetUrl, { waitUntil: 'networkidle' });

    console.log('Clicking "Watch Free"...');
    await page.click('text="Watch Free"');
    await page.waitForTimeout(10000); 

    const cookies = await context.cookies();
    console.log('Captured Cookies:', JSON.stringify(cookies, null, 2));
    fs.writeFileSync('cookies.json', JSON.stringify(cookies, null, 2));

  } catch (err) {
    console.error('Cookie capture failed:', err.message);
  } finally {
    await browser.close();
  }
})();
