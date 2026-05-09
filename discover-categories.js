const { chromium } = require('playwright');

(async () => {
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext();
  const page = await context.newPage();

  console.log('Navigating to Ranking page...');
  await page.goto('https://movies.123movies.hk/ranking-list/eTG1jApZd85?id=4307848214843217008', { waitUntil: 'networkidle' });

  // Find all category tabs
  // Based on the site structure, they are usually in a swiper or a list
  const categoryLinks = await page.evaluate(() => {
    const links = Array.from(document.querySelectorAll('a[href*="id="]'));
    return links.map(a => ({
      label: a.innerText.trim(),
      href: a.href,
      id: new URL(a.href).searchParams.get('id')
    }));
  });

  console.log('\nFound Categories:');
  categoryLinks.forEach(c => {
    if (c.id) {
      console.log(`- ${c.label}: ${c.id}`);
    }
  });

  // Specifically check for 'Nollywood', 'Black Drama', etc.
  const africanKeywords = ['Nollywood', 'SA Drama', 'Black Drama', 'African', 'Kenya', 'Nigeria', 'Egypt', 'Morocco'];
  const relevantCategories = categoryLinks.filter(c => 
    africanKeywords.some(k => c.label.toLowerCase().includes(k.toLowerCase()))
  );

  console.log('\nRelevant African Categories:');
  relevantCategories.forEach(c => console.log(`[${c.label}] ID: ${c.id}`));

  await browser.close();
})();
