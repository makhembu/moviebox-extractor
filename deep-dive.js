const { chromium } = require('playwright');
const fs = require('fs');

(async () => {
  console.log('Starting Deep Dive Capture...');
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({
    userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
  });
  const page = await context.newPage();

  // Capture all headers for requests to wefeed-h5api-bff
  page.on('request', request => {
    if (request.url().includes('subject/play')) {
      const data = {
        url: request.url(),
        method: request.method(),
        headers: request.headers(),
        payload: request.postData()
      };
      fs.writeFileSync('play_request.json', JSON.stringify(data, null, 2));
      console.log('Play request captured in play_request.json');
    }
  });

  page.on('response', async response => {
    if (response.url().includes('subject/play')) {
      try {
        const body = await response.json();
        fs.writeFileSync('play_response.json', JSON.stringify(body, null, 2));
        console.log('Play response captured in play_response.json');
      } catch (e) {}
    }
  });

  try {
    const targetUrl = 'https://movies.123movies.hk/detail/youngins-qPxHkRMGbB6?id=5539220821668940352&scene=&page_from=rank_detail&type=/movie/detail';
    console.log(`Navigating to ${targetUrl}...`);
    await page.goto(targetUrl, { waitUntil: 'networkidle', timeout: 60000 });

    console.log('Clicking "Watch Free" button...');
    await page.click('text="Watch Free"');
    
    console.log('Waiting for playback...');
    await page.waitForTimeout(20000); 
    
    console.log('Capture complete.');

  } catch (err) {
    console.error('Deep dive failed:', err.message);
  } finally {
    await browser.close();
  }
})();
