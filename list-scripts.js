const axios = require('axios');

async function getAllScripts() {
  try {
    const url = 'https://movies.123movies.hk/';
    const resp = await axios.get(url);
    const html = resp.data;

    const scriptRegex = /["']([^"']+\/_nuxt\/[^"']+\.js)["']/gi;
    let match;
    const scripts = new Set();
    while ((match = scriptRegex.exec(html)) !== null) {
      scripts.add(match[1]);
    }

    console.log('--- ALL NUXT SCRIPTS FOUND ---');
    scripts.forEach(s => console.log(s));

  } catch (e) {
    console.error('Failed:', e.message);
  }
}

getAllScripts();
