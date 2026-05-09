const axios = require('axios');

async function scan() {
  try {
    const url = 'https://movies.123movies.hk/';
    console.log(`Fetching ${url}...`);
    const resp = await axios.get(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
      }
    });
    const html = resp.data;

    console.log('--- SCANNING FOR SCRIPTS ---');
    const scriptRegex = /<script\s+[^>]*src=["']([^"']+)["'][^>]*>/gi;
    let match;
    while ((match = scriptRegex.exec(html)) !== null) {
      console.log('Script:', match[1]);
    }

    console.log('\n--- SCANNING FOR WASM ---');
    if (html.includes('.wasm')) {
      console.log('Found WASM reference in HTML!');
    } else {
      console.log('No WASM found in main HTML.');
    }

    // Check for common signature patterns in HTML
    if (html.includes('signature') || html.includes('sign:')) {
      console.log('Found "signature" keyword in HTML!');
    }

  } catch (e) {
    console.error('Scan failed:', e.message);
  }
}

scan();
