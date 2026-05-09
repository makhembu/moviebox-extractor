const express = require('express');
const axios = require('axios');
const cors = require('cors');
require('dotenv').config();

const app = express();
app.use(cors());
app.use(express.json());

const PORT = process.env.PORT || 3001;
const API_BASE = 'https://h5-api.aoneroom.com/wefeed-h5api-bff';
const PLAY_API_BASE = 'https://movies.123movies.hk/wefeed-h5api-bff';

// ── African ranking-list category IDs discovered via browser research ──
// Placeholders marked with ⚠ to be replaced when real IDs are confirmed.
const AFRICAN_CATEGORIES = [
  { id: '4307848214843217008', label: 'SA Drama' },
  { id: '8216283712045280',    label: 'Nollywood (Nigeria)' },
  { id: '2076266324048625696', label: 'Showmax Original' },
  // ⚠ Add more real IDs here as they are confirmed (Kenya, Egypt, etc.)
];

// ── Token Management ──────────────────────────────────────────────────
let tokenCache = { token: null, expiresAt: 0 };

async function captureTokenViaPlaywright() {
  try {
    const { chromium } = require('playwright');
    const browser = await chromium.launch({ headless: true });
    const context = await browser.newContext();
    const page = await context.newPage();
    let found = null;

    page.on('request', req => {
      const auth = req.headers()['authorization'];
      if ((req.url().includes('aoneroom') || req.url().includes('123movies')) && auth && !found) {
        found = auth.replace('Bearer ', '').trim();
      }
    });

    page.on('response', async resp => {
      if (!found && (resp.url().includes('aoneroom') || resp.url().includes('123movies'))) {
        const body = await resp.json().catch(() => null);
        const t = body?.data?.token || body?.token;
        if (t) found = t;
      }
    });

    await page.goto('https://movies.123movies.hk', { waitUntil: 'networkidle', timeout: 30000 });
    await page.waitForTimeout(3000);

    if (!found) {
      const cookies = await context.cookies('https://movies.123movies.hk');
      const c = cookies.find(x => x.name.toLowerCase().includes('token'));
      if (c) found = decodeURIComponent(c.value).replace('Bearer ', '').trim();
    }

    await browser.close();
    return found;
  } catch (e) {
    console.warn('[token] Playwright capture failed:', e.message);
    return null;
  }
}

async function getAuthToken() {
  const now = Date.now();
  if (tokenCache.token && now < tokenCache.expiresAt) return tokenCache.token;

  // 1. Try env var first (fastest)
  const envToken = process.env.AUTH_TOKEN;
  if (envToken) {
    tokenCache = { token: envToken, expiresAt: now + 45 * 60 * 1000 };
    console.log('[token] Using AUTH_TOKEN from environment');
    return envToken;
  }

  // 2. Auto-capture via Playwright (self-healing token)
  console.log('[token] Attempting auto-capture via Playwright...');
  const captured = await captureTokenViaPlaywright();
  if (captured) {
    tokenCache = { token: captured, expiresAt: now + 45 * 60 * 1000 };
    // Save to .env for future restarts
    const fs = require('fs');
    fs.writeFileSync('.env', `AUTH_TOKEN=${captured}\n`);
    console.log('[token] Token captured and saved to .env (expires in 45 min)');
    return captured;
  }

  console.warn('[token] No token available – requests will be unauthenticated');
  return null;
}

// Shared request headers
function makeHeaders(token) {
  const sessionId = Math.random().toString(36).substring(2, 15);
  return {
    'Authorization': token ? `Bearer ${token}` : '',
    'Referer': 'https://movies.123movies.hk/',
    'Origin': 'https://movies.123movies.hk',
    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
    'x-client-info': JSON.stringify({
      os: "web",
      version: "15.0.0",
      channel: "h5",
      lang: "en",
      deviceId: sessionId
    }),
    'x-session-id': sessionId,
    'Accept': 'application/json, text/plain, */*',
    'Accept-Language': 'en-US,en;q=0.9',
  };
}

// ── Routes ────────────────────────────────────────────────────────────

// Health check – confirms server is up and can obtain a token
app.get('/api/health', async (req, res) => {
  const token = await getAuthToken();
  res.json({ success: true, tokenObtained: !!token });
});

// Aggregate all African categories into one list (paginated per category)
app.get('/api/african-movies', async (req, res) => {
  console.log('[api] GET /api/african-movies');
  const token = await getAuthToken();
  const allMovies = [];

  for (const cat of AFRICAN_CATEGORIES) {
    let page = 1;
    while (true) {
      try {
        const resp = await axios.get(`${API_BASE}/ranking-list/content`, {
          params: { id: cat.id, page, perPage: 20 },
          headers: makeHeaders(token),
        });

        const list = resp.data?.data?.subjectList || resp.data?.data?.list || [];
        if (list.length === 0) {
          if (page === 1) console.warn(`[api] No movies for category "${cat.label}" (${cat.id})`);
          break;
        }

        list.forEach(item => { item.originCategory = cat.label; });
        allMovies.push(...list);
        console.log(`[api] Category "${cat.label}" – page ${page}: ${list.length} movies`);

        const hasMore = resp.data?.data?.pager?.hasMore;
        if (!hasMore) break;
        page++;
      } catch (e) {
        console.error(`[api] Error fetching "${cat.label}" page ${page}:`, e.message);
        break;
      }
    }
  }

  res.json({ success: true, count: allMovies.length, data: allMovies });
});

// Listing for a specific category ID (pass any ranking list ID)
app.get('/api/ranking/:id', async (req, res) => {
  const { id } = req.params;
  const { page = 1, perPage = 20 } = req.query;
  console.log(`[api] GET /api/ranking/${id} page=${page}`);
  const token = await getAuthToken();
  try {
    const resp = await axios.get(`${API_BASE}/ranking-list/content`, {
      params: { id, page, perPage },
      headers: makeHeaders(token),
    });
    res.json(resp.data);
  } catch (e) {
    console.error('[api] ranking error:', e.message);
    res.status(500).json({ success: false, error: e.message });
  }
});

// Movie detail by slug
app.get('/api/detail', async (req, res) => {
  const { path } = req.query;
  console.log(`[api] GET /api/detail?path=${path}`);
  const token = await getAuthToken();
  try {
    const resp = await axios.get(`${API_BASE}/detail`, {
      params: { detailPath: path },
      headers: makeHeaders(token),
    });
    res.json(resp.data);
  } catch (e) {
    console.error('[api] detail error:', e.message);
    res.status(500).json({ success: false, error: e.message });
  }
});

// Get signed streaming URL
app.get('/api/stream', async (req, res) => {
  const { id, path, se = '', ep = '' } = req.query;
  console.log(`[api] GET /api/stream id=${id} path=${path} se=${se} ep=${ep}`);
  const token = await getAuthToken();
  const headers = makeHeaders(token);

  try {
    // Try primary base first
    let resp = await axios.get(`${PLAY_API_BASE}/subject/play`, {
      params: { subjectId: id, detailSe: se, detailEp: ep, detailPath: path, lang: 'en' },
      headers,
    });

    if (!resp.data?.data?.hasResource) {
      console.log('[api] No resource on secondary base, trying primary API base...');
      resp = await axios.get(`${API_BASE}/subject/play`, {
        params: { subjectId: id, detailSe: se, detailEp: ep, detailPath: path, lang: 'en' },
        headers: { ...headers, 'Referer': 'https://123movienow.cc/' },
      });
    }

    res.json(resp.data);
  } catch (e) {
    console.error('[api] stream error:', e.message);
    res.status(500).json({ success: false, error: e.message });
  }
});

// Keyword search
app.get('/api/search', async (req, res) => {
  const { q } = req.query;
  const token = await getAuthToken();
  try {
    const resp = await axios.post(`${API_BASE}/subject/search`, { keyword: q, page: 1, perPage: 20 }, {
      headers: makeHeaders(token),
    });
    res.json(resp.data);
  } catch (e) {
    res.status(500).json({ success: false, error: e.message });
  }
});

// ── Start server ──────────────────────────────────────────────────────
app.listen(PORT, async () => {
  console.log(`[server] African Movies Extractor running on http://localhost:${PORT}`);
  // Pre-warm token at startup
  await getAuthToken();
});
