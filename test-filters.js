const axios = require('axios');
require('dotenv').config();

const API_BASE = 'https://h5-api.aoneroom.com/wefeed-h5api-bff';
const token = process.env.AUTH_TOKEN;

async function testFilter(country) {
  try {
    console.log(`Filtering for ${country}...`);
    const response = await axios.post(`${API_BASE}/subject/filter`, {
      country: country,
      page: 1,
      perPage: 20,
      subjectType: 0 // All? 1 is Movie, 2 is TV
    }, {
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json',
        'Referer': 'https://movies.123movies.hk/',
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
      }
    });

    if (response.data && response.data.data) {
      const list = response.data.data.subjectList || response.data.data.list || [];
      console.log(`  Found ${list.length} movies for ${country}`);
      if (list.length > 0) {
        console.log(`  Example: ${list[0].title}`);
      }
    } else {
      console.log(`  No results for ${country}`);
    }
  } catch (error) {
    console.error(`  Error for ${country}:`, error.message);
  }
}

async function runAll() {
  await testFilter('Kenya');
  await testFilter('Egypt');
  await testFilter('Morocco');
  await testFilter('Ghana');
  await testFilter('South Africa');
}

runAll();
