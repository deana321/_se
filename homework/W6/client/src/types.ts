export const categories = {
  top: '上衣', bottom: '下身', outer: '外套', shoes: '鞋履', bag: '包款', accessory: '配件',
};
export type Category = keyof typeof categories;
export const slots = Object.keys(categories) as Category[];
export const palette: Record<string, string> = {
  黑: '#202020', 白: '#fff', 灰: '#a7a7a7', 米: '#e2d3bb', 棕: '#906142', 藍: '#597593',
  紅: '#a23c3e', 黃: '#e3ba54', 綠: '#708469', 紫: '#9b87a9', 粉: '#e9afba', 銀: '#ccd1d6',
};
export const seasons = ['四季', '春夏', '秋冬'];
export type Item = { id: number; category: Category; name: string; image: string; color: string; season: string };
export type Look = { id: number; name: string; items: number[] };
export type Plan = { day: string; look_id: number; worn: boolean };
export type Wardrobe = { items: Item[]; looks: Look[]; calendar: Plan[] };
export type Stats = {
  days: number; colors: [string, number][]; ranking: { id: number; wears: number }[]; unworn: number[];
};
export type Draft = { name: string; items: number[] };
export function today() {
  return new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Taipei' }).format(new Date());
}
export const pad = (n: number) => String(n).padStart(2, '0');
