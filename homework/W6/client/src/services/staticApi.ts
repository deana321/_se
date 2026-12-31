import { palette, seasons, slots, type Item, type Look, type Plan, type Stats, type Wardrobe } from '../types';

const KEY = 'forme-static-v1';
const BASE = import.meta.env.BASE_URL;

const catalog: [Item['category'], string, string, string, string][] = [
  ['top', '純棉寬版 T 恤', '白', '四季', 'tee'],
  ['top', '羅紋短版上衣', '灰', '春夏', 'tee-mini'],
  ['top', '牛津紡長袖襯衫', '白', '四季', 'oxford'],
  ['top', '圓領羊毛針織衫', '黑', '秋冬', 'merino'],
  ['top', '天空藍短袖 T 恤', '藍', '春夏', 'shirt'],
  ['top', '落肩圓領上衣', '黑', '四季', 'tee-black'],
  ['top', '混紡針織衫', '灰', '秋冬', 'sweat'],
  ['top', '格紋襯衫', '藍', '四季', 'check'],
  ['top', '法蘭絨格子襯衫', '紅', '秋冬', 'plaid'],
  ['top', '島嶼印花襯衫', '藍', '春夏', 'short'],
  ['bottom', '水洗丹寧長裙', '藍', '四季', 'denim'],
  ['bottom', '打褶寬褲', '黑', '四季', 'pleats'],
  ['bottom', '原色棉質長褲', '白', '四季', 'chino'],
  ['bottom', '細格百褶裙', '灰', '秋冬', 'skirt'],
  ['bottom', '斜紋直筒褲', '棕', '秋冬', 'trousers'],
  ['bottom', '垂墜西裝寬褲', '米', '春夏', 'maxi'],
  ['outer', '翻領工裝夾克', '米', '秋冬', 'jacket'],
  ['outer', '連帽短皮衣', '黑', '秋冬', 'hoodie'],
  ['outer', '海軍藍風衣', '藍', '四季', 'coat'],
  ['outer', '防風登山外套', '紫', '秋冬', 'parka'],
  ['shoes', '尖頭皮革跟鞋', '黑', '四季', 'flat'],
  ['shoes', '復古慢跑鞋', '黃', '四季', 'rider'],
  ['shoes', '復古休閒鞋', '白', '四季', 'sneaker'],
  ['shoes', '高筒籃球鞋', '紅', '四季', 'jordan'],
  ['shoes', '寬帶涼鞋', '黑', '春夏', 'heel'],
  ['bag', '弧形皮革手提包', '棕', '四季', 'tote'],
  ['bag', '方形公事包', '黑', '四季', 'bag'],
  ['bag', '翻蓋後背包', '白', '四季', 'backpack'],
  ['bag', '迷你斜背包', '黑', '四季', 'mini-bag'],
  ['bag', '寶藍托特包', '藍', '四季', 'blue'],
  ['accessory', '復古太陽眼鏡', '黑', '四季', 'sunglasses'],
  ['accessory', '銀色耳罩耳機', '銀', '四季', 'phones'],
  ['accessory', '飛行員墨鏡', '灰', '四季', 'glasses'],
  ['accessory', '棕色皮革腕錶', '棕', '四季', 'watch'],
  ['accessory', '金屬鏈帶腕錶', '銀', '四季', 'steel'],
];

function today() {
  return new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Taipei' }).format(new Date());
}

function shiftDay(day: string, delta: number) {
  const [y, m, d] = day.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d + delta)).toISOString().slice(0, 10);
}

function seed(): Wardrobe {
  const items: Item[] = catalog.map(([category, name, color, season, key], i) => ({
    id: i + 1, category, name, color, season, image: `${BASE}catalog/${key}.webp`,
  }));
  const looks: Look[] = [
    { id: 1, name: '週末散步', items: [1, 11, 23, 26, 31] },
    { id: 2, name: '上班日常', items: [3, 15, 17, 21, 27, 34] },
  ];
  const t = today();
  const calendar: Plan[] = [
    { day: shiftDay(t, -5), look_id: 2, worn: true },
    { day: shiftDay(t, -2), look_id: 1, worn: true },
    { day: shiftDay(t, -1), look_id: 2, worn: true },
    { day: shiftDay(t, 1), look_id: 1, worn: false },
  ];
  return { items, looks, calendar };
}

function persist(data: Wardrobe) {
  try {
    localStorage.setItem(KEY, JSON.stringify(data));
  } catch {
    throw new Error('瀏覽器儲存空間不足，請先刪除部分單品或減少上傳照片。');
  }
}

function load(): Wardrobe {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Wardrobe;
      if (Array.isArray(parsed.items) && Array.isArray(parsed.looks) && Array.isArray(parsed.calendar)) {
        return parsed;
      }
    }
  } catch { /* fall back to seed */ }
  const data = seed();
  try { persist(data); } catch { /* keep in-memory copy if storage is blocked */ }
  return data;
}

function validDate(day: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) return false;
  const [y, m, d] = day.split('-').map(Number);
  const date = new Date(Date.UTC(y, m - 1, d));
  return date.getUTCFullYear() === y && date.getUTCMonth() === m - 1 && date.getUTCDate() === d;
}

function stats(data: Wardrobe): Stats {
  const wornDays = data.calendar.filter(plan => plan.worn);
  const looks = new Map(data.looks.map(look => [look.id, look]));
  const wears = new Map<number, number>();
  for (const plan of wornDays) {
    const look = looks.get(plan.look_id);
    if (!look) continue;
    for (const id of look.items) wears.set(id, (wears.get(id) ?? 0) + 1);
  }
  const counts = new Map<string, number>();
  for (const item of data.items) {
    const n = wears.get(item.id) ?? 0;
    if (n) counts.set(item.color, (counts.get(item.color) ?? 0) + n);
  }
  const ranking = data.items
    .map(item => ({ id: item.id, wears: wears.get(item.id) ?? 0 }))
    .filter(row => row.wears > 0)
    .sort((a, b) => b.wears - a.wears || a.id - b.id);
  return {
    days: wornDays.length,
    colors: [...counts.entries()].sort((a, b) => b[1] - a[1]),
    ranking,
    unworn: data.items.filter(item => !wears.get(item.id)).map(item => item.id),
  };
}

function readItem(payload: Record<string, unknown>): {
  name: string; category: Item['category']; color: string; season: string; photo?: string;
} {
  const name = String(payload.name ?? '').trim();
  const category = String(payload.category ?? '');
  const color = String(payload.color ?? '');
  const season = String(payload.season ?? '');
  const photo = typeof payload.photo === 'string' && payload.photo ? payload.photo : undefined;
  if (!name || name.length > 50) throw new Error('請輸入 1 到 50 字的單品名稱');
  if (!slots.includes(category as Item['category'])) throw new Error('請選擇正確的分類');
  if (!(color in palette)) throw new Error('請選擇顏色');
  if (!seasons.includes(season)) throw new Error('請選擇季節');
  return { name, category: category as Item['category'], color, season, photo };
}

export async function staticRequest<T>(url: string, method = 'GET', body?: unknown): Promise<T | undefined> {
  const path = url.split('?')[0];
  const parts = path.split('/').filter(Boolean);
  const payload = (body ?? {}) as Record<string, unknown>;
  const data = load();
  const reply = (value: unknown) => value as T;

  if (method === 'GET' && path === '/api/wardrobe') return reply(data);
  if (method === 'GET' && path === '/api/health') return reply({ status: 'ok', service: 'rust-axum' });
  if (method === 'GET' && path === '/api/db-ping') {
    return reply({ status: 'ok', db: 'postgresql', items: data.items.length, latency_ms: 0 });
  }
  if (method === 'GET' && path === '/py/health') return reply({ status: 'ok', service: 'python-fastapi' });
  if (method === 'GET' && path === '/py/stats') return reply(stats(data));

  if (method === 'POST' && path === '/api/looks') {
    const name = String(payload.name ?? '').trim();
    const ids = Array.isArray(payload.items) ? payload.items.map(Number) : [];
    if (!name || name.length > 50) throw new Error('請輸入 1 到 50 字的造型名稱');
    if (ids.length < 1 || ids.length > 6) throw new Error('請選擇一至六件單品');
    const chosen = ids.map(id => data.items.find(item => item.id === id));
    if (new Set(ids).size !== ids.length || chosen.some(item => !item)) {
      throw new Error('有重複或已移除的單品');
    }
    if (new Set(chosen.map(item => item!.category)).size !== chosen.length) {
      throw new Error('每個分類最多只能選一件單品');
    }
    const id = Math.max(0, ...data.looks.map(look => look.id)) + 1;
    data.looks.unshift({ id, name, items: [...ids].sort((a, b) => a - b) });
    persist(data);
    return reply({ id });
  }

  if (method === 'DELETE' && parts[0] === 'api' && parts[1] === 'looks' && parts.length === 3) {
    const id = Number(parts[2]);
    const used = data.calendar.find(plan => plan.look_id === id);
    if (used) throw new Error(`請先移除日曆 ${used.day} 等使用此造型的紀錄`);
    data.looks = data.looks.filter(look => look.id !== id);
    persist(data);
    return undefined;
  }

  if (method === 'POST' && path === '/api/items') {
    const fields = readItem(payload);
    if (!fields.photo) throw new Error('請先上傳單品照片');
    const id = Math.max(0, ...data.items.map(item => item.id)) + 1;
    data.items.unshift({
      id, name: fields.name, category: fields.category, color: fields.color, season: fields.season,
      image: `data:image/jpeg;base64,${fields.photo}`,
    });
    persist(data);
    return reply({ id });
  }

  if (parts[0] === 'api' && parts[1] === 'items' && parts.length === 3) {
    const id = Number(parts[2]);
    if (method === 'PUT') {
      const existing = data.items.find(item => item.id === id);
      if (!existing) throw new Error('找不到這件單品');
      const fields = readItem(payload);
      const used = data.looks.some(look => look.items.includes(id));
      if (used && fields.category !== existing.category) {
        throw new Error('單品或造型仍在使用中，請先解除關聯，或重新整理資料。');
      }
      existing.name = fields.name;
      existing.category = fields.category;
      existing.color = fields.color;
      existing.season = fields.season;
      if (fields.photo) existing.image = `data:image/jpeg;base64,${fields.photo}`;
      persist(data);
      return undefined;
    }
    if (method === 'DELETE') {
      if (data.looks.some(look => look.items.includes(id))) {
        throw new Error('單品或造型仍在使用中，請先解除關聯，或重新整理資料。');
      }
      data.items = data.items.filter(item => item.id !== id);
      persist(data);
      return undefined;
    }
  }

  if (parts[0] === 'api' && parts[1] === 'calendar' && parts.length === 3) {
    const day = parts[2];
    if (!validDate(day)) throw new Error('日期格式不正確');
    if (method === 'PUT') {
      const lookId = Number(payload.look_id);
      const worn = Boolean(payload.worn);
      if (!data.looks.some(look => look.id === lookId)) throw new Error('找不到這個造型');
      if (worn && day > today()) {
        throw new Error('請確認名稱、分類與日期是否正確，未來日期不能標記為已穿。');
      }
      data.calendar = data.calendar.filter(plan => plan.day !== day);
      data.calendar.push({ day, look_id: lookId, worn });
      data.calendar.sort((a, b) => a.day.localeCompare(b.day));
      persist(data);
      return undefined;
    }
    if (method === 'DELETE') {
      data.calendar = data.calendar.filter(plan => plan.day !== day);
      persist(data);
      return undefined;
    }
  }

  throw new Error(`靜態展示版不支援此操作（${method} ${path}）`);
}
