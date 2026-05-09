const { chromium } = require('playwright');

(async () => {
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext();
  const page = await context.newPage();

  console.log('Navigating to Explore page...');
  await page.goto('https://movies.123movies.hk/explore', { waitUntil: 'networkidle' });

  // Intercept all requests
  page.on('request', req => {
    if (req.url().includes('subject/filter') || req.url().includes('subject/search')) {
      console.log('\n--- API REQUEST ---');
      console.log('URL:', req.url());
      console.log('Method:', req.method());
      console.log('Payload:', req.postData());
    }
  });

  // Try to find and click the Country filter
  // We need to find the right elements. We'll use a more general approach:
  // List all text on the page to find where the filters are.
  const filters = await page.evaluate(() => {
    return Array.from(document.querySelectorAll('.van-dropdown-menu__title, .van-dropdown-item__option'))
      .map(el => el.innerText.trim());
  });

  console.log('\nFilters/Options found:', filters.join(' | '));

  // Let's try to click one that looks like a country filter
  // Or just wait for the user to select one? No, we are automated.
  // We'll try to find "Area" or "Country" and click it.
  try {
    const areaFilter = await page.locator('text=Area').first();
    if (await areaFilter.isVisible()) {
      await areaFilter.click();
      await page.waitForTimeout(2000);
      
      const options = await page.evaluate(() => {
        return Array.from(document.querySelectorAll('.van-dropdown-item__option'))
          .map(el => el.innerText.trim());
      });
      console.log('\nArea options:', options.join(', '));
      
      // Click "Nigeria" or "South Africa" if found
      const target = options.find(o => o.includes('Nigeria') || o.includes('South Africa') || o.includes('Kenya'));
      if (target) {
        console.log(`Clicking ${target}...`);
        await page.click(`text=${target}`);
        await page.waitForTimeout(3000);
      }
    }
  } catch (e) {
    console.log('Error interacting with filters:', e.message);
  }

  await browser.close();
})();
