/* eslint-env node */
/**
 * Serverless AI Proxy (Vercel Function: POST /api/ai-assistant).
 * Giữ kín AI_API_KEY phía server, chống prompt injection, timeout 7s và hậu kiểm JSON.
 */

const SERVER_TIMEOUT_MS = 7000;
const RATE_LIMIT_WINDOW_MS = 60_000;
const RATE_LIMIT_MAX = 15;
const ipHits = new Map();

function sanitizeText(str, maxLen) {
  let out = '';
  const raw = String(str || '');
  for (let i = 0; i < raw.length; i += 1) {
    const code = raw.charCodeAt(i);
    if (code < 32 || code === 127 || raw[i] === '`' || raw[i] === '<' || raw[i] === '>') {
      out += ' ';
    } else {
      out += raw[i];
    }
  }
  return out.replace(/\s+/g, ' ').trim().slice(0, maxLen);
}

function checkRateLimit(ip) {
  const now = Date.now();
  const entries = (ipHits.get(ip) || []).filter((t) => now - t < RATE_LIMIT_WINDOW_MS);
  if (entries.length >= RATE_LIMIT_MAX) {
    ipHits.set(ip, entries);
    return false;
  }
  entries.push(now);
  ipHits.set(ip, entries);
  return true;
}

export default async function handler(req, res) {
  const allowedOrigin = process.env.ALLOWED_ORIGIN;
  if (allowedOrigin && req.headers.origin && req.headers.origin !== allowedOrigin) {
    return res.status(403).json({ error: 'Origin not allowed' });
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const clientIp =
    (req.headers['x-forwarded-for'] || '').split(',')[0].trim() ||
    req.socket?.remoteAddress ||
    'unknown';
  if (!checkRateLimit(clientIp)) {
    return res.status(429).json({ error: 'Too many requests' });
  }

  const apiKey = process.env.AI_API_KEY;
  const model = process.env.AI_MODEL || 'gemini-2.5-flash';
  if (!apiKey) {
    return res.status(503).json({ error: 'AI_API_KEY not configured' });
  }

  const body = req.body || {};
  const availableMenu = (Array.isArray(body.availableMenu) ? body.availableMenu : [])
    .slice(0, 60)
    .map((m) => ({
      id: sanitizeText(m.id, 40),
      name: sanitizeText(m.name, 100),
      category: sanitizeText(m.category, 40),
      price: Number(m.price || 0),
      description: sanitizeText(m.description, 250),
    }));

  if (availableMenu.length === 0) {
    return res.status(400).json({ error: 'Empty menu' });
  }

  const preferences = {
    taste: sanitizeText(body.preferences?.taste, 200),
    allergies: (Array.isArray(body.preferences?.allergies) ? body.preferences.allergies : [])
      .slice(0, 10)
      .map((a) => sanitizeText(a, 50)),
    maxBudget: Number(body.preferences?.maxBudget || 0),
  };

  const currentSessionItems = (
    Array.isArray(body.currentSessionItems) ? body.currentSessionItems : []
  )
    .slice(0, 30)
    .map((i) => ({
      itemId: sanitizeText(i.itemId, 40),
      name: sanitizeText(i.name, 100),
      category: sanitizeText(i.category, 40),
      quantity: Number(i.quantity || 1),
    }));

  const systemPrompt =
    'Bạn là trợ lý gợi ý món ăn cho quán cà phê. Chỉ được chọn itemId có sẵn trong availableMenu, tuyệt đối tránh món chứa từ khóa dị ứng và không vượt maxBudget (nếu > 0). Trả về duy nhất JSON hợp lệ theo dạng {"recommendations":[{"itemId":"...","reason":"..."}],"upsell":[{"itemId":"...","reason":"..."}]}.';

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), SERVER_TIMEOUT_MS);

  try {
    const endpoint =
      process.env.AI_PROVIDER_URL ||
      `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(
        apiKey
      )}`;

    const llmRes = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
      body: JSON.stringify({
        contents: [
          {
            role: 'user',
            parts: [
              {
                text: `${systemPrompt}\n\nINPUT_JSON:\n${JSON.stringify({
                  preferences,
                  currentSessionItems,
                  availableMenu,
                })}`,
              },
            ],
          },
        ],
        generationConfig: {
          temperature: 0.3,
          maxOutputTokens: 450,
          responseMimeType: 'application/json',
        },
      }),
    });

    if (!llmRes.ok) {
      return res.status(502).json({ error: 'Upstream AI error' });
    }

    const llmData = await llmRes.json();
    const rawText = llmData?.candidates?.[0]?.content?.parts?.[0]?.text || '{}';
    const parsed = JSON.parse(rawText);

    return res.status(200).json({
      source: 'ai',
      recommendations: Array.isArray(parsed.recommendations) ? parsed.recommendations : [],
      upsell: Array.isArray(parsed.upsell) ? parsed.upsell : [],
    });
  } catch {
    return res.status(504).json({ error: 'AI timeout or invalid response' });
  } finally {
    clearTimeout(timer);
  }
}
