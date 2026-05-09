const axios = require('axios');

async function checkJS() {
  try {
    const url = 'https://h5-static.aoneroom.com/ssr/ssrStatic/123movies/public/_nuxt/D8qXTW_i.js';
    console.log(`Fetching JS: ${url}...`);
    const resp = await axios.get(url, { responseType: 'text' });
    const js = resp.data;

    const keywords = ['wasm', 'signature', 'guest', 'token', 'sign:', 'x-signature', 'x-client-info', 'user/guest'];
    
    console.log('\n--- KEYWORD SEARCH ---');
    keywords.forEach(kw => {
      const index = js.indexOf(kw);
      if (index !== -1) {
        console.log(`Found "${kw}" at index ${index}. Context: ${js.substring(index, index + 100)}...`);
      } else {
        console.log(`"${kw}" not found.`);
      }
    });

    // Check for base64 encoded wasm
    if (js.includes('AGFzbQE')) {
      console.log('Found Base64 WASM header!');
    }

  } catch (e) {
    console.error('JS fetch failed:', e.message);
  }
}

checkJS();
