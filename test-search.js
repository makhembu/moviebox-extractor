const axios = require('axios');
require('dotenv').config();

const API_BASE = 'https://h5-api.aoneroom.com/wefeed-h5api-bff';
const token = process.env.AUTH_TOKEN;

async function testSearch(query) {
  try {
    console.log(`Searching for "${query}"...`);
    const response = await axios.get(`${API_BASE}/subject/search`, {
      params: { 
        keywords: query,
        page: 1,
        perPage: 20
      },
      headers: {
        'Authorization': `Bearer ${token}`,
        'Referer': 'https://movies.123movies.hk/',
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
      }
    });

    if (response.data && response.data.data) {
      const list = response.data.data.subjectList || response.data.data.list || [];
      console.log(`  Found ${list.length} search results for "${query}"`);
      if (list.length > 0) {
        console.log(`  Example: ${list[0].title} (${list[0].countryName})`);
      }
    } else {
      console.log(`  No search results for "${query}"`);
    }
  } catch (error) {
    console.error(`  Error for "${query}":`, error.message);
  }
}

async function runAll() {
  await testSearch('Kenya');
  await testSearch('Egypt');
  await testSearch('Morocco');
  await testSearch('Ghana');
  await testSearch('African Movie');
}

runAll();
