const axios = require('axios');
require('dotenv').config();

const API_BASE = 'https://h5-api.aoneroom.com/wefeed-h5api-bff';
const token = process.env.AUTH_TOKEN;

async function discoverCategories() {
  try {
    console.log('Fetching category list...');
    // The ID 'eTG1jApZd85' was seen in the URL as a path segment
    const response = await axios.get(`${API_BASE}/rank/category-list`, {
      params: { id: 'eTG1jApZd85' },
      headers: {
        'Authorization': token ? `Bearer ${token}` : '',
        'Referer': 'https://movies.123movies.hk/',
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
      }
    });

    if (response.data && response.data.data) {
      console.log('Categories found:');
      const categories = response.data.data;
      categories.forEach(cat => {
        console.log(`- ${cat.title}: ${cat.id}`);
      });
    } else {
      console.log('No categories found in response:', JSON.stringify(response.data).substring(0, 200));
    }
  } catch (error) {
    console.error('Error fetching categories:', error.message);
    if (error.response) {
      console.error('Response data:', JSON.stringify(error.response.data));
    }
  }
}

discoverCategories();
