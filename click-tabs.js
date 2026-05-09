const { chromium } = require('playwright');

(async () => {
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext();
  const page = await context.newPage();

  console.log('Navigating to Ranking page...');
  await page.goto('https://movies.123movies.hk/ranking-list/eTG1jApZd85?id=4307848214843217008', { waitUntil: 'networkidle' });

  // Wait for the tab bar to appear
  await page.waitForSelector('.van-tabs__nav');

  const tabs = await page.evaluate(() => {
    const tabElements = Array.from(document.querySelectorAll('.van-tab'));
    return tabElements.map(t => t.innerText.trim());
  });

  console.log('Tabs found:', tabs.join(', '));

  const results = [];

  for (const tab of tabs) {
    console.log(`Clicking tab: ${tab}...`);
    try {
      await page.click(`.van-tab:has-text("${tab}")`);
      await page.waitForTimeout(2000); // Wait for URL to update
      const currentUrl = page.url();
      const id = new URL(currentUrl).searchParams.get('id');
      results.push({ label: tab, id: id });
      console.log(`  ID for ${tab}: ${id}`);
    } catch (e) {
      console.error(`  Failed to get ID for ${tab}:`, e.message);
    }
  }

  console.log('\nFinal Results:');
  console.log(JSON.stringify(results, null, 2));

  await browser.close();
})();
