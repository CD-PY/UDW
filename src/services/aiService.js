const AI_PROXY_URL = import.meta.env.VITE_AI_PROXY_URL || '/api/ai-assistant';
const CLIENT_TIMEOUT_MS = 8000;

const DRINK_CATEGORIES = new Set(['coffee', 'milk-tea', 'fruit-tea', 'blended', 'tea']);
const FOOD_CATEGORIES = new Set(['dimsum', 'food', 'dessert', 'combo']);

function normalizeText(value = '') {
  return String(value)
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
}

function containsAllergy(item, allergies = []) {
  if (!allergies.length) return false;
  const haystack = normalizeText(`${item.name} ${item.description || ''}`);
  return allergies.some((a) => {
    const token = normalizeText(a);
    return token && haystack.includes(token);
  });
}

/**
 * Bộ máy gợi ý dự phòng theo luật tất định (Rule-Based Fallback — NFR-06).
 * Luôn chạy an toàn khi không có AI Proxy, timeout > 8s hoặc lỗi mạng.
 */
export function buildRuleBasedRecommendations({
  availableMenu = [],
  preferences = {},
  currentSessionItems = [],
}) {
  const tasteTokens = normalizeText(preferences.taste || '')
    .split(/[\s,;]+/)
    .filter((t) => t.length >= 2);
  const allergies = Array.isArray(preferences.allergies) ? preferences.allergies : [];
  const maxBudget = Number(preferences.maxBudget || 0);

  const safeMenu = availableMenu.filter((item) => {
    const isAvail = item.isAvailable ?? item.available ?? true;
    if (!isAvail) return false;
    if (containsAllergy(item, allergies)) return false;
    if (maxBudget > 0 && Number(item.price || 0) > maxBudget) return false;
    return true;
  });

  if (safeMenu.length === 0) {
    return {
      source: 'rule_fallback',
      recommendations: [],
      upsell: [],
      message:
        'Không tìm thấy món phù hợp trong tầm ngân sách/khẩu vị — Vui lòng tăng ngân sách hoặc xem toàn bộ thực đơn.',
    };
  }

  const scored = safeMenu
    .map((item) => {
      const hay = normalizeText(`${item.name} ${item.description || ''} ${item.category || ''}`);
      let score = 0;
      const matchedReasons = [];

      for (const tok of tasteTokens) {
        if (hay.includes(tok)) {
          score += 3;
          matchedReasons.push(`hợp khẩu vị "${tok}"`);
        }
      }
      if (item.isBestSeller || item.bestSeller) {
        score += 2;
        matchedReasons.push('món bán chạy');
      }
      if (item.isNew) {
        score += 1;
        matchedReasons.push('món mới');
      }
      const ratingAvg = Number(item.ratingAvg || 4.5);
      score += ratingAvg;

      const reason =
        matchedReasons.length > 0
          ? `Gợi ý nổi bật: ${matchedReasons.slice(0, 2).join(', ')}${
              maxBudget > 0 ? `, vừa tầm ${maxBudget.toLocaleString('vi-VN')}đ` : ''
            }.`
          : `Được khách yêu thích (${ratingAvg.toFixed(1)}★), phù hợp thưởng thức ngay.`;

      return { item, score, reason };
    })
    .sort((a, b) => b.score - a.score);

  const recommendations = scored.slice(0, 3).map(({ item, reason }) => ({
    itemId: item.id,
    reason,
  }));

  // Upsell bổ trợ danh mục dựa trên món đang có trong phiên bàn
  const orderedIds = new Set(currentSessionItems.map((i) => i.menuItemId || i.itemId || i.id));
  const orderedCats = new Set(
    currentSessionItems.map((i) => i.category || i.categoryId || '').filter(Boolean)
  );
  const hasDrink = Array.from(orderedCats).some((c) => DRINK_CATEGORIES.has(c));
  const hasFood = Array.from(orderedCats).some((c) => FOOD_CATEGORIES.has(c));

  const upsellCandidates = scored.filter(({ item }) => {
    if (orderedIds.has(item.id)) return false;
    const cat = item.category || item.categoryId || '';
    if (hasDrink && !hasFood) return FOOD_CATEGORIES.has(cat);
    if (hasFood && !hasDrink) return DRINK_CATEGORIES.has(cat);
    return !recommendations.some((r) => r.itemId === item.id);
  });

  const upsell = upsellCandidates.slice(0, 2).map(({ item }) => ({
    itemId: item.id,
    reason:
      hasDrink && !hasFood
        ? 'Món ăn nhẹ/combo dùng kèm rất hợp với đồ uống bàn bạn đang gọi.'
        : hasFood && !hasDrink
        ? 'Đồ uống thanh mát giúp cân bằng vị khi dùng kèm đồ ăn của bàn.'
        : 'Gợi ý gọi kèm để trải nghiệm trọn vẹn hơn.',
  }));

  return {
    source: 'rule_fallback',
    recommendations,
    upsell,
  };
}

function postValidateResponse(data, { availableMenu, preferences }) {
  const validMap = new Map(
    availableMenu
      .filter((m) => (m.isAvailable ?? m.available ?? true))
      .map((m) => [m.id, m])
  );
  const allergies = Array.isArray(preferences.allergies) ? preferences.allergies : [];
  const maxBudget = Number(preferences.maxBudget || 0);

  const filterList = (list) =>
    (Array.isArray(list) ? list : []).filter((rec) => {
      const item = validMap.get(rec?.itemId);
      if (!item) return false;
      if (containsAllergy(item, allergies)) return false;
      if (maxBudget > 0 && Number(item.price || 0) > maxBudget) return false;
      return true;
    });

  const recommendations = filterList(data?.recommendations);
  const upsell = filterList(data?.upsell);

  if (recommendations.length === 0) return null;
  return {
    source: data?.source === 'ai' ? 'ai' : 'rule_fallback',
    recommendations: recommendations.slice(0, 3),
    upsell: upsell.slice(0, 2),
  };
}

/**
 * Gọi Serverless AI Proxy (/api/ai-assistant) với timeout 8s, hậu kiểm tất định
 * và tự động fallback về bộ máy luật nếu lỗi/timeout.
 */
export async function getDishRecommendations({
  tableId,
  sessionId,
  preferences,
  currentSessionItems = [],
  availableMenu = [],
}) {
  const compactMenu = availableMenu
    .filter((m) => (m.isAvailable ?? m.available ?? true))
    .slice(0, 60)
    .map((m) => ({
      id: m.id,
      name: String(m.name || '').slice(0, 100),
      category: m.category || m.categoryId || '',
      price: Number(m.price || 0),
      isBestSeller: Boolean(m.isBestSeller ?? m.bestSeller),
      ratingAvg: Number(m.ratingAvg || 4.5),
      description: String(m.description || '').slice(0, 250),
    }));

  const payload = {
    tableId: String(tableId || ''),
    sessionId: String(sessionId || ''),
    preferences: {
      taste: String(preferences?.taste || '').slice(0, 200),
      allergies: (preferences?.allergies || []).slice(0, 10).map((a) => String(a).slice(0, 50)),
      maxBudget: Number(preferences?.maxBudget || 0),
    },
    currentSessionItems: currentSessionItems.slice(0, 30).map((i) => ({
      itemId: i.menuItemId || i.id,
      name: i.name,
      category: i.category || i.categoryId || '',
      quantity: Number(i.qty ?? i.quantity ?? 1),
    })),
    availableMenu: compactMenu,
  };

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), CLIENT_TIMEOUT_MS);

  try {
    const response = await fetch(AI_PROXY_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });

    if (!response.ok) {
      throw new Error(`AI proxy returned ${response.status}`);
    }

    const json = await response.json();
    const validated = postValidateResponse(json, {
      availableMenu,
      preferences: payload.preferences,
    });

    if (validated) {
      return validated;
    }
  } catch {
    // Fallback an toàn không làm gián đoạn luồng gọi món
  } finally {
    clearTimeout(timer);
  }

  return buildRuleBasedRecommendations({
    availableMenu,
    preferences: payload.preferences,
    currentSessionItems,
  });
}
