"use strict";

// 同一份快照保存採買、庫存與帳本，避免結帳後只寫入其中一項。
const bookKey = "foodcurl.household.v1";
let storageWarning = "";

function readBook() {
  const empty = { nextId: 1, entries: [], budgets: {}, stock: null, meals: [], shopping: [],
    tools: [], saved: [], online: [] };
  try {
    return { ...empty, ...JSON.parse(localStorage.getItem(bookKey)) };
  } catch {
    storageWarning = "無法讀取本機手帳，這次的變更只會保留到關閉或重新整理網頁。";
    return empty;
  }
}

const book = readBook();

const esc = value => String(value).replaceAll("&", "&amp;").replaceAll("<", "&lt;")
  .replaceAll(">", "&gt;").replaceAll('"', "&quot;");

function saveBook() {
  if (storageWarning) return;
  try {
    localStorage.setItem(bookKey, JSON.stringify(book));
  } catch {
    storageWarning = "瀏覽器無法儲存手帳，這次的變更只會保留到關閉或重新整理網頁。";
  }
}

// 以裝置的當地日期計算週一與到期日，避免 UTC 換日造成誤差。
function localDay(date = new Date()) {
  const pad = n => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

function shiftDay(day, offset) {
  const date = new Date(`${day}T12:00`);
  date.setDate(date.getDate() + offset);
  return localDay(date);
}

function mondayOf(day) {
  return shiftDay(day, -(new Date(`${day}T12:00`).getDay() + 6) % 7);
}

function monthlyReport(month) {
  const entries = book.entries.filter(row => row.date.startsWith(month))
    .sort((a, b) => b.date.localeCompare(a.date) || b.id - a.id);
  const groups = new Map();
  let income = 0, spent = 0;
  for (const entry of entries) {
    if (entry.income) income += entry.amount;
    else {
      spent += entry.amount;
      groups.set(entry.category, (groups.get(entry.category) || 0) + entry.amount);
    }
  }
  const eaten = book.meals.filter(meal => meal.cost != null && meal.date.startsWith(month));
  const foodCost = eaten.reduce((sum, meal) => sum + meal.cost, 0);
  return { entries, income, spent, groups, eaten, foodCost, limit: book.budgets[month] };
}

function stockByExpiry() {
  return [...(book.stock ?? [])].sort((a, b) => (a.expiry || "9999").localeCompare(b.expiry || "9999"));
}

function usableFoods() {
  const today = localDay();
  return new Set((book.stock ?? []).filter(row => !row.expiry || row.expiry >= today).map(row => row.name));
}

function plannedDishes(meal) {
  return meal.dishes.map(id => recipes.find(dish => dish.id === id));
}

function mealPrice(meal) {
  return meal.party * plannedDishes(meal).reduce((sum, dish) => sum + dish.cost, meal.rice ? rice.cost : 0);
}

function mealTitle(meal) {
  return plannedDishes(meal).map(dish => dish.name).concat(meal.rice ? ["白飯"] : []).join("、");
}

const roundQty = n => Math.round(n * 100) / 100;
const sameFood = (a, b) => a.name === b.name && a.unit === b.unit;

function mealIngredients(meal) {
  // 線上食譜由使用者核對原始份量，僅本機菜單依人數換算。
  if (meal.items) return meal.items;
  const dishes = plannedDishes(meal);
  if (meal.rice) dishes.push(rice);
  return dishes.flatMap(dish => Object.entries(dish.ingredients).map(([name, [portion, unit]]) =>
    ({ name, unit, qty: portion * meal.party })));
}

// 在副本中按用餐順序試扣，先用快到期的批次。只有確認用餐才真的扣庫存。
function allocateIngredients(meals) {
  const today = localDay();
  const stock = stockByExpiry().map(item => ({ ...item }));
  const missing = [];
  for (const meal of [...meals].sort((a, b) => a.date.localeCompare(b.date))) {
    const day = meal.date > today ? meal.date : today;
    for (const food of mealIngredients(meal)) {
      if (food.name === "水") continue;
      let needed = food.qty;
      for (const item of stock) {
        if (!sameFood(item, food) || (item.expiry && item.expiry < day)) continue;
        const taken = Math.min(needed, item.qty);
        item.qty = roundQty(item.qty - taken);
        needed = roundQty(needed - taken);
        if (!needed) break;
      }
      if (needed) {
        const row = missing.find(item => sameFood(item, food));
        if (row) row.qty = roundQty(row.qty + needed);
        else missing.push({ ...food, qty: needed });
      }
    }
  }
  return { stock: stock.filter(item => item.qty > 0), missing };
}

function addShortages(meals) {
  const { missing } = allocateIngredients(meals);
  let added = 0;
  for (const need of missing) {
    const listed = book.shopping.filter(item => sameFood(item, need));
    const diff = roundQty(need.qty - listed.reduce((sum, item) => sum + item.qty, 0));
    if (diff <= 0) continue;
    const pending = listed.find(item => !item.checked);
    if (pending) pending.qty = roundQty(pending.qty + diff);
    else book.shopping.push({ id: book.nextId++, ...need, qty: diff, checked: false });
    added++;
  }
  return added;
}

function buyChecked(amount) {
  const items = book.shopping.filter(item => item.checked);
  if (!items.length) return;
  book.stock ??= [];
  for (const { id, name, qty, unit } of items) book.stock.push({ id, name, qty, unit, expiry: "" });
  if (amount > 0) {
    book.entries.push({ id: book.nextId++, date: localDay(), income: false, category: "食材採買",
      note: items.map(item => item.name).join("、"), amount });
  }
  book.shopping = book.shopping.filter(item => !item.checked);
}
