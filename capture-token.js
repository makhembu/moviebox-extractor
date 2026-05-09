const { chromium } = require('playwright');
const fs = require('fs');

(async () => {
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext();
  const page = await context.newPage();

  let capturedToken = null;

  page.on('request', req => {
    const auth = req.headers()['authorization'];
    const url = req.url();
    if ((url.includes('aoneroom') || url.includes('123movies')) && auth && !capturedToken) {
      capturedToken = auth.replace('Bearer ', '').trim();
    }
  });

  page.on('response', async resp => {
    const url = resp.url();
    if ((url.includes('aoneroom') || url.includes('123movies')) && !capturedToken) {
      try {
        const body = await resp.json().catch(() => null);
        const token = body?.data?.token || body?.token;
        if (token) capturedToken = token;
      } catch (e) {}
    }
  });

  await page.goto('https://movies.123movies.hk', { waitUntil: 'networkidle', timeout: 40000 });
  await page.waitForTimeout(4000);

  // Check cookies too
  const cookies = await context.cookies('https://movies.123movies.hk');
  if (!capturedToken) {
    const tokenCookie = cookies.find(c => c.name.toLowerCase().includes('token'));
    if (tokenCookie) capturedToken = decodeURIComponent(tokenCookie.value).replace('Bearer ', '').trim();
  }

  await browser.close();

  if (capturedToken) {
    fs.writeFileSync('.env', `AUTH_TOKEN=${capturedToken}\n`);
    console.log('Token saved to .env');
  } else {
    console.log('NO TOKEN FOUND');
  }
})();
