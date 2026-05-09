const axios = require('axios');

async function scanScripts() {
  const scripts = [
    'https://h5-static.aoneroom.com/ssrStatic/123movies/public/_nuxt/vqzQaGvo.js',
    'https://h5-static.aoneroom.com/ssrStatic/123movies/public/_nuxt/D8qXTW_i.js'
  ];

  for (const url of scripts) {
    try {
      console.log(`Checking ${url}...`);
      const resp = await axios.get(url);
      const js = resp.data;
      
      if (js.includes('guest') || js.includes('token') || js.includes('JWT') || js.includes('play')) {
        console.log(`  MATCH FOUND in ${url.split('/').pop()}`);
        // Log some context
        ['guest', 'token', 'play'].forEach(kw => {
          const idx = js.indexOf(kw);
          if (idx !== -1) console.log(`    Context (${kw}): ${js.substring(idx, idx + 100)}...`);
        });
      }
    } catch (e) {
      console.error(`  Failed ${url}:`, e.message);
    }
  }
}

scanScripts();
