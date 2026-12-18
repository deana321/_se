"use strict";

// 本機樣稿：成本與食材量以一人份計，時間是含備料的示範值。
const recipes = [
  {
    id: "wings", name: "紅燒雞翅", type: "main", cost: 41, minutes: 25, tool: "平底鍋",
    ingredients: { 雞翅: [3, "支"], 薑: [2, "片"], 醬油: [15, "毫升"], 糖: [5, "克"], 水: [90, "毫升"], 白芝麻: [1, "克"] },
    steps: [
      "將{雞翅}擦乾，在肉厚處劃刀。備好{薑}，約 5 分鐘。",
      "雞皮朝下放進平底鍋，加入薑片，中火煎約 5 分鐘，兩面都煎上色。",
      "倒入{醬油}、{糖}與{水}，煮滾後加蓋，小火燜約 12 分鐘。",
      "確認雞翅中心熟透，轉中大火收汁約 3 分鐘，起鍋撒上{白芝麻}。"
    ]
  },
  {
    id: "kungpao", name: "宮保雞丁", type: "main", cost: 36, minutes: 20, tool: "炒鍋",
    ingredients: { 雞腿肉: [120, "克"], 醬油: [10, "毫升"], 乾辣椒: [2, "根"], 油: [5, "毫升"], 醋: [5, "毫升"], 熟花生: [15, "克"] },
    steps: [
      "將{雞腿肉}切成小丁，用{醬油}拌勻，靜置約 8 分鐘。",
      "炒鍋加{油}，小火炒香{乾辣椒}約 1 分鐘。",
      "下雞丁，中大火翻炒約 9 分鐘至熟透，再拌入{醋}與{熟花生}，拌炒 2 分鐘。"
    ]
  },
  {
    id: "tofu", name: "香蔥煎豆腐", type: "main", cost: 18, minutes: 15, tool: "平底鍋",
    ingredients: { 板豆腐: [150, "克"], 青蔥: [1, "支"], 油: [5, "毫升"], 醬油: [10, "毫升"], 水: [20, "毫升"] },
    steps: [
      "{板豆腐}切厚片、擦乾，將{青蔥}切成蔥花，約 5 分鐘。",
      "平底鍋中火熱{油}，豆腐兩面各煎約 4 分鐘。",
      "加入{醬油}及{水}，小火燒 2 分鐘，撒上蔥花。"
    ]
  },
  {
    id: "broccoli", name: "蒜香花椰菜", type: "side", cost: 16, minutes: 10, tool: "炒鍋",
    ingredients: { 花椰菜: [150, "克"], 蒜頭: [2, "瓣"], 油: [5, "毫升"], 水: [30, "毫升"], 鹽: [1, "克"] },
    steps: [
      "把{花椰菜}洗淨切成小朵，將{蒜頭}切末，約 4 分鐘。",
      "炒鍋中放{油}，小火炒香蒜末約 1 分鐘。",
      "放入花椰菜，淋入{水}，中火加蓋燜約 4 分鐘。加{鹽}，轉大火拌炒 1 分鐘。"
    ]
  },
  {
    id: "tomato", name: "番茄炒蛋", type: "side", cost: 19, minutes: 12, tool: "平底鍋",
    ingredients: { 番茄: [1, "顆"], 雞蛋: [1, "顆"], 油: [5, "毫升"], 鹽: [1, "克"], 青蔥: [0.5, "支"] },
    steps: [
      "{番茄}洗淨切塊，{青蔥}切末，{雞蛋}打散，約 4 分鐘。",
      "平底鍋加{油}，中火炒蛋約 2 分鐘至凝固後盛起。",
      "原鍋中火將番茄炒出汁，約 4 分鐘。放回炒蛋，加{鹽}及蔥花拌炒約 2 分鐘。"
    ]
  },
  {
    id: "greens", name: "清炒青江菜", type: "side", cost: 12, minutes: 8, tool: "炒鍋",
    ingredients: { 青江菜: [150, "克"], 蒜頭: [1, "瓣"], 油: [5, "毫升"], 鹽: [1, "克"] },
    steps: [
      "{青江菜}洗淨，菜梗、菜葉分開，將{蒜頭}拍碎，約 4 分鐘。",
      "炒鍋加{油}，中火爆香蒜頭約 1 分鐘。",
      "放入菜梗，大火炒 2 分鐘，再加菜葉和{鹽}拌炒約 1 分鐘。"
    ]
  },
  {
    id: "cucumber", name: "涼拌小黃瓜", type: "side", cost: 10, minutes: 10, tool: "",
    ingredients: { 小黃瓜: [1, "條"], 蒜頭: [1, "瓣"], 鹽: [1, "克"], 醋: [5, "毫升"], 香油: [2, "毫升"] },
    steps: [
      "{小黃瓜}洗淨拍裂、切段，將{蒜頭}切末，約 4 分鐘。",
      "黃瓜拌入{鹽}，靜置 5 分鐘後倒去滲出的水。",
      "加入蒜末、{醋}和{香油}，拌勻約 1 分鐘即可，不需開火。"
    ]
  },
  {
    id: "corn", name: "玉米排骨湯", type: "soup", cost: 30, minutes: 40, tool: "湯鍋",
    ingredients: { 排骨: [120, "克"], 玉米: [0.5, "根"], 紅蘿蔔: [50, "克"], 薑: [2, "片"], 水: [450, "毫升"], 鹽: [1, "克"] },
    steps: [
      "將{玉米}與{紅蘿蔔}洗淨切塊，備好{薑}，約 5 分鐘。",
      "{排骨}冷水下鍋，大火煮滾汆燙，撈出洗去浮沫，約 5 分鐘。",
      "排骨、薑片、玉米和紅蘿蔔放回湯鍋，另加{水}。大火煮滾後轉小火燉煮，共約 30 分鐘。",
      "確認排骨熟透，加入{鹽}調味，熄火盛碗。"
    ]
  },
  {
    id: "enoki", name: "金針菇蛋花湯", type: "soup", cost: 15, minutes: 15, tool: "湯鍋",
    ingredients: { 金針菇: [75, "克"], 雞蛋: [1, "顆"], 水: [300, "毫升"], 鹽: [1, "克"], 香油: [1, "毫升"] },
    steps: [
      "{金針菇}去根、洗淨切段，將{雞蛋}打散，約 4 分鐘。",
      "湯鍋放{水}，大火煮滾，下金針菇轉中火煮熟，共約 9 分鐘。",
      "繞圈倒入蛋液，煮約 2 分鐘至全熟，加{鹽}、{香油}。"
    ]
  },
  {
    id: "seaweed", name: "紫菜鮮蝦蛋湯", type: "soup", cost: 24, minutes: 12, tool: "湯鍋",
    ingredients: { 紫菜: [3, "克"], 蝦仁: [40, "克"], 雞蛋: [1, "顆"], 水: [300, "毫升"], 鹽: [1, "克"] },
    steps: [
      "{蝦仁}去腸泥洗淨，{雞蛋}打散，約 3 分鐘。",
      "大火煮滾{水}，下{紫菜}與蝦仁，轉中火煮到蝦仁熟透，共約 7 分鐘。",
      "繞圈淋入蛋液，煮約 2 分鐘至蛋熟，加入{鹽}調味。"
    ]
  },
  {
    id: "beef", name: "青椒炒牛肉", type: "main", cost: 56, minutes: 15, tool: "炒鍋",
    ingredients: { 牛肉: [120, "克"], 青椒: [0.5, "顆"], 蒜頭: [1, "瓣"], 醬油: [10, "毫升"], 油: [5, "毫升"] },
    steps: [
      "將{牛肉}逆紋切薄片，用{醬油}拌勻。將{青椒}切條、{蒜頭}切末，約 7 分鐘。",
      "炒鍋中大火熱{油}，牛肉炒至變色，約 3 分鐘，先盛起。",
      "原鍋炒香蒜末，加入青椒炒 3 分鐘，放回牛肉翻炒約 2 分鐘至熟。"
    ]
  },
  {
    id: "pork", name: "洋蔥炒豬肉", type: "main", cost: 35, minutes: 15, tool: "平底鍋",
    ingredients: { 豬肉: [120, "克"], 洋蔥: [0.5, "顆"], 油: [5, "毫升"], 醬油: [10, "毫升"], 青蔥: [0.5, "支"] },
    steps: [
      "{豬肉}切薄片、{洋蔥}切絲、{青蔥}切末，約 5 分鐘。",
      "平底鍋加{油}，中火炒洋蔥約 4 分鐘至半透明。",
      "加入豬肉片和{醬油}，轉中大火翻炒約 6 分鐘，確認肉片熟透再撒蔥花。"
    ]
  },
  {
    id: "chicken", name: "香菇滑雞", type: "main", cost: 39, minutes: 20, tool: "平底鍋",
    ingredients: { 雞胸肉: [130, "克"], 香菇: [3, "朵"], 薑: [2, "片"], 太白粉: [3, "克"], 醬油: [10, "毫升"], 油: [5, "毫升"], 水: [50, "毫升"] },
    steps: [
      "將{雞胸肉}切小塊，拌入{太白粉}和{醬油}。{香菇}切半，備好{薑}，約 7 分鐘。",
      "平底鍋中火加{油}，炒香薑片和香菇，放入雞肉翻炒約 5 分鐘。",
      "加{水}燒開，蓋鍋轉小火煮約 8 分鐘，確認雞肉中心熟透。"
    ]
  },
  {
    id: "potato", name: "馬鈴薯炒肉片", type: "main", cost: 34, minutes: 20, tool: "炒鍋",
    ingredients: { 馬鈴薯: [150, "克"], 豬肉: [100, "克"], 青蔥: [1, "支"], 醬油: [10, "毫升"], 油: [5, "毫升"], 水: [50, "毫升"] },
    steps: [
      "{馬鈴薯}去皮切薄片、{豬肉}切薄片、{青蔥}切段，約 6 分鐘。",
      "炒鍋中火加{油}，豬肉炒約 4 分鐘，放入馬鈴薯拌炒。",
      "加{水}和{醬油}，加蓋中小火燜 8 分鐘，再放入蔥段大火炒 2 分鐘至肉熟、薯片軟透。"
    ]
  },
  {
    id: "shrimp", name: "薑蔥白灼蝦", type: "main", cost: 52, minutes: 12, tool: "湯鍋",
    ingredients: { 白蝦: [150, "克"], 青蔥: [1, "支"], 薑: [2, "片"], 醬油: [5, "毫升"], 水: [500, "毫升"] },
    steps: [
      "將{白蝦}洗淨挑去腸泥，{青蔥}切段，備好{薑}，約 5 分鐘。",
      "湯鍋放入{水}、蔥段、薑片，大火煮滾約 4 分鐘。",
      "下蝦後中大火煮約 3 分鐘至蝦肉完全不透明，撈起瀝乾，搭配{醬油}。"
    ]
  },
  {
    id: "cabbage", name: "高麗菜炒冬粉", type: "side", cost: 24, minutes: 15, tool: "炒鍋",
    ingredients: { 高麗菜: [120, "克"], 冬粉: [30, "克"], 雞蛋: [1, "顆"], 紅蘿蔔: [20, "克"], 油: [5, "毫升"], 醬油: [8, "毫升"], 水: [60, "毫升"] },
    steps: [
      "{冬粉}泡軟瀝乾，{高麗菜}和{紅蘿蔔}切絲、{雞蛋}打散，約 6 分鐘。",
      "炒鍋中火熱{油}，先炒蛋約 2 分鐘，再放菜絲炒約 3 分鐘。",
      "加入冬粉、{水}和{醬油}，中火拌炒約 4 分鐘至冬粉吸飽湯汁、蛋熟透。"
    ]
  },
  {
    id: "eggplant", name: "紅燒茄子", type: "side", cost: 21, minutes: 15, tool: "炒鍋",
    ingredients: { 茄子: [150, "克"], 番茄: [0.5, "顆"], 蒜頭: [1, "瓣"], 油: [10, "毫升"], 醬油: [10, "毫升"], 水: [50, "毫升"] },
    steps: [
      "{茄子}切滾刀塊，{番茄}切丁，{蒜頭}切末，約 5 分鐘。",
      "炒鍋中火熱{油}，下蒜末和茄子炒約 4 分鐘。",
      "加入番茄、{醬油}和{水}，加蓋中小火燜約 6 分鐘至茄子軟透。"
    ]
  },
  {
    id: "spinach", name: "菠菜炒蛋", type: "side", cost: 19, minutes: 10, tool: "平底鍋",
    ingredients: { 菠菜: [100, "克"], 雞蛋: [1, "顆"], 鹽: [1, "克"], 油: [5, "毫升"] },
    steps: [
      "{菠菜}洗淨切段，{雞蛋}打散，約 4 分鐘。",
      "平底鍋中火熱{油}，倒入蛋液翻炒約 2 分鐘後盛出。",
      "先下菠菜梗再下葉，中大火炒約 3 分鐘，放回蛋加{鹽}，再炒 1 分鐘至全熟。"
    ]
  },
  {
    id: "pumpkin", name: "清蒸南瓜", type: "side", cost: 14, minutes: 25, tool: "電鍋",
    ingredients: { 南瓜: [180, "克"], 水: [180, "毫升"] },
    steps: [
      "{南瓜}洗淨、去籽、切成約 2 公分厚的塊狀，放入耐熱盤，約 5 分鐘。",
      "外鍋加{水}，放蒸架和南瓜盤，按下電鍋開關蒸約 20 分鐘，至筷子能輕易穿透。"
    ]
  },
  {
    id: "mushroom", name: "奶油蘑菇湯", type: "soup", cost: 32, minutes: 20, tool: "湯鍋",
    ingredients: { 蘑菇: [80, "克"], 洋蔥: [0.25, "顆"], 奶油: [8, "克"], 麵粉: [8, "克"], 牛奶: [150, "毫升"], 水: [120, "毫升"], 鹽: [1, "克"] },
    steps: [
      "{蘑菇}切片、{洋蔥}切丁，約 5 分鐘。",
      "湯鍋小火融化{奶油}，下洋蔥與蘑菇中火炒 5 分鐘，加入{麵粉}小火拌炒 2 分鐘。",
      "分次拌入{水}及{牛奶}，小火攪煮約 8 分鐘至濃稠，加{鹽}調味。"
    ]
  }
];

const $ = selector => document.querySelector(selector);
const icon = id => `<svg class="icon" aria-hidden="true"><use href="#${id}"/></svg>`;
const localPreview = location.protocol === "file:" || location.origin === "http://127.0.0.1:8791";
const dishImage = id => localPreview ? `assets/${id}.webp` : `assets/dishes.svg#${id}`;
// 從 GitHub 下載的副本沒有本機預覽照片，改用同一道菜的插圖。
if (localPreview) {
  document.addEventListener("error", ({ target }) => {
    if (!(target instanceof HTMLImageElement)) return;
    const photo = target.getAttribute("src")?.match(/^assets\/(\w+)\.webp$/);
    if (photo) target.src = `assets/dishes.svg#${photo[1]}`;
  }, true);
}
const money = n => `NT$ ${n.toLocaleString("zh-TW")}`;
const categories = { main: "主菜", side: "配菜", soup: "湯品" };
const rice = { cost: 6, minutes: 30, tool: "電鍋", ingredients: { 白米: [75, "克"] } };
const defaultIngredients = ["雞翅", "花椰菜", "蒜頭", "玉米", "排骨"];
const toolIcons = { 平底鍋: "skillet", 炒鍋: "wok", 湯鍋: "stockpot", 電鍋: "cooker" };
const choices = {
  ingredients: [...pantry.category.keys()],
  tools: Object.keys(toolIcons)
};
const saved = new Set(book.saved);
const panel = $("#panel");
const quiz = $("#quiz");
const questions = [
  { key: "party", label: "用餐人數", title: "今天有幾個人吃飯？", hint: "選好人數，就會進到下一題。",
    values: [1, 2, 3, 4, 5, 6, 7, 8], format: n => `${n} 人` },
  { key: "tools", label: "可用廚具", title: "你家有什麼廚具？", hint: "可複選，請勾選至少一種今天能用的廚具。" },
  { key: "minutes", label: "備料到上桌", title: "想在多久內開飯？", hint: "從洗菜、切菜開始，算到整餐上桌。",
    values: [15, 30, 45, 60, 90], format: n => `${n} 分鐘`, icon: "clock" },
  { key: "budget", label: "整餐預算", title: "這一餐的預算是多少？", hint: "選一個金額，或自己輸入整餐的預算。",
    values: [150, 200, 250, 300], format: money, icon: "wallet" },
  { key: "count", label: "菜色數量", title: "今天想做幾道菜？", hint: "湯算一道，白飯另外算。",
    values: [1, 2, 3, 4], format: n => `${n} 道`, icon: "dish" },
  { key: "soup", label: "湯品", title: "要留一道給湯品嗎？", hint: "選擇包含湯品，就會把其中一道菜換成湯。",
    values: [true, false], format: yes => yes ? "包含湯品" : "不煮湯", icon: "pot" },
  { key: "rice", label: "白飯", title: "要另外煮白飯嗎？", hint: "電鍋煮飯約 30 分鐘，每人估算 NT$ 6。",
    values: [true, false], format: yes => yes ? "另煮白飯" : "不用白飯", icon: "rice-bowl" },
  { key: "ingredients", label: "冰箱食材", title: "冰箱裡有哪些食材？", hint: "可複選。已帶入示範食材，配菜會優先使用你選的食材。" }
];
let answers, step, menu;
const skipped = new Set();
let confirmedId;
let toastTimer;

function toast(message) {
  clearTimeout(toastTimer);
  $("#toast").textContent = message;
  $("#toast").classList.add("show");
  toastTimer = setTimeout(() => $("#toast").classList.remove("show"), 2200);
}

function toggleCover(visible) {
  document.body.classList.toggle("on-cover", visible);
  if (visible) {
    $("#toast").classList.remove("show");
    $("#start span").textContent = quiz.hidden ? "查看菜單" : step || answers.party ? "繼續配菜" : "開始配菜";
    $("#start").focus({ preventScroll: true });
  } else {
    $(quiz.hidden ? "#menu-heading" : "#question").focus({ preventScroll: true });
  }
  window.scrollTo(0, 0);
}

function resetPlan(initial = false) {
  skipped.clear();
  confirmedId = null;
  $("#cook-slot").value = "晚餐";
  answers = { ingredients: fridgeSelection(), tools: new Set(book.tools) };
  menu = [];
  showQuestion(0, initial);
}

function fridgeSelection() {
  if (book.stock === null) return new Set(defaultIngredients);
  return new Set([...usableFoods()].map(pantry.canonical));
}

function refreshFridge() {
  answers.ingredients = fridgeSelection();
  if (!quiz.hidden && questions[step].key === "ingredients") showQuestion(step, true);
}

function bowlGroup(n) {
  const bowls = '<svg class="sticker"><use href="#rice-bowl"/></svg>'.repeat(n);
  return `<span class="bowls bowls-${n}" aria-hidden="true">${bowls}</span>`;
}

function optionsHTML(key) {
  if (key === "tools") {
    return `<div class="tool-grid">${choices.tools.map(tool => `
      <button data-option="${tool}" aria-pressed="${answers.tools.has(tool)}">
        <svg class="sticker" aria-hidden="true"><use href="#${toolIcons[tool]}"/></svg>
        ${tool}<span class="tick">${icon("check")}</span>
      </button>`).join("")}</div>`;
  }
  return pantry.picker(answers.ingredients);
}

function selection(container) {
  const buttons = container.querySelectorAll('[data-option][aria-pressed="true"]');
  const picked = new Set(Array.from(buttons, button => button.dataset.option));
  const other = container.querySelector(".food-picker .other-food input");
  if (other?.value) pantry.recognize(other.value).forEach((group, name) => picked.add(name));
  return picked;
}

function updateToolControls(container) {
  const count = selection(container).size;
  container.querySelector("[data-next], [data-apply]").disabled = count === 0;
  const toggle = container.querySelector("[data-all-tools]");
  if (toggle) toggle.textContent = count === choices.tools.length ? "全部取消" : "全選";
}

function answerControls(q) {
  const editing = menu.length > 0;
  if (!q.values) {
    const next = editing ? "套用修改" : step === questions.length - 1 ? `${icon("wand")}幫我配菜` : `下一題${icon("chevron")}`;
    const toggle = q.key === "tools" ? '<button data-all-tools>全選</button>' : '<button data-clear>全部取消</button>';
    return `${optionsHTML(q.key)}<div class="multi-actions">
      ${toggle}<button class="primary" data-next>${next}</button>
    </div>`;
  }

  const picks = q.values.map((value, index) => {
    let art = "";
    if (q.key === "party" && value <= 4) art = bowlGroup(value);
    if (q.icon) art = icon(value === false ? "close" : q.icon);
    return `<button data-pick="${index}" aria-pressed="${answers[q.key] === value}">
      ${art}<span>${q.format(value)}</span></button>`;
  });
  let html = `<div class="picks">${picks.join("")}</div>`;
  if (q.key === "budget") {
    const custom = q.values.includes(answers.budget) ? "" : answers.budget ?? "";
    html += `<form id="custom-budget">
      <label>NT$ <input id="budget" type="number" min="0" max="99999" required inputmode="numeric"
        placeholder="自訂金額" aria-label="自訂整餐預算（元）" value="${custom}"></label>
      <button class="primary" type="submit">${editing ? "套用修改" : "下一題"}${icon("chevron")}</button>
    </form>`;
  }
  return html;
}

function showQuestion(index, initial = false) {
  step = index;
  const q = questions[step];
  const editing = menu.length > 0;
  $(".menu").hidden = true;
  quiz.hidden = false;
  quiz.dataset.key = q.key;
  $("#back span").textContent = editing ? "取消" : step === 0 ? "回封面" : "上一題";
  $("#restart").disabled = !editing && step === 0 && !answers.party;
  $("#position").textContent = editing ? `修改${q.label}` : `第 ${step + 1} / ${questions.length} 題`;
  $("#segments").hidden = editing;
  $("#segments").innerHTML = questions.map((_, i) => `<i class="${i <= step ? "filled" : ""}"></i>`).join("");
  $("#question").textContent = q.title;
  $("#hint").textContent = editing && q.values ? "選好新的答案就會回到菜單。" : q.hint;
  if (q.key === "ingredients" && book.stock !== null) $("#hint").textContent = "已帶入智慧冰箱中未過期的食材。可自由調整這餐優先使用的食材。";
  if (q.key === "soup" && !answers.tools.has("湯鍋")) $("#hint").textContent = "你還沒選湯鍋，示範湯品都需要用到湯鍋。";
  if (q.key === "rice" && !answers.tools.has(rice.tool)) $("#hint").textContent = "你還沒選電鍋，這份菜單用電鍋煮白飯。";
  $("#answers").innerHTML = answerControls(q);
  if (q.key === "tools") updateToolControls(quiz);
  if (q.key === "ingredients") pantry.mount(quiz);
  if (!initial) {
    $("#question").focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }
}

function answer(value) {
  const key = questions[step].key;
  answers[key] = value;
  if (menu.length) {
    // 修改人數、金額等條件時保留已換好的菜。更換食材或廚具才重新配菜。
    if (choices[key]) plan(false);
    else fitCourses();
  } else if (step === questions.length - 1) {
    plan(false);
  } else {
    showQuestion(step + 1);
  }
}

function reviewAnswers() {
  const rows = questions.map((q, index) => {
    const value = answers[q.key];
    const summary = q.key === "tools" ? [...value].join("、") : q.values ? q.format(value) : `${value.size} 種`;
    return `<button class="review-row" data-edit="${index}">${q.label}<span>${summary}</span>${icon("chevron")}</button>`;
  });
  showPanel("修改條件", rows.join(""));
}

// 湯佔一個位置；調整道數時先保留已選好的菜，白飯獨立計算。
function courses() {
  const { count, soup } = answers;
  const dishes = count - Number(soup);
  const types = Array.from({ length: dishes }, (_, i) => i === 0 ? "main" : "side");
  if (dishes < count) types.push("soup");
  return types;
}

function hasTool(dish) {
  return !dish.tool || answers.tools.has(dish.tool);
}

function fitsCourse(dish, type) {
  return dish.type === type || (answers.count === 1 && !answers.soup && dish.type !== "soup");
}

function fitCourses() {
  const next = [];
  for (const type of courses()) {
    const fits = dish => fitsCourse(dish, type) && !next.includes(dish);
    next.push(menu.find(fits) || recipes.find(dish => fits(dish) && hasTool(dish)) || recipes.find(fits));
  }
  menu = next;
  render();
}

function estimate(dishes) {
  const withRice = answers.rice && dishes.length > 0;
  const items = withRice ? [...dishes, rice] : dishes;
  const perPerson = items.reduce((sum, item) => sum + item.cost, 0);
  const total = perPerson * answers.party;
  const missing = new Set(items.map(item => item.tool).filter(tool => tool && !answers.tools.has(tool)));
  // 同一口鍋要依序使用；其他炒煎備料可與煮湯或煮飯並行。
  const prep = dishes.filter(d => d.type !== "soup").reduce((sum, d) => sum + d.minutes, 0);
  const toolTime = tool => items.reduce((sum, d) => sum + (d.tool === tool ? d.minutes : 0), 0);
  const minutes = Math.max(prep, toolTime("湯鍋"), toolTime("電鍋"));
  return { total, perPerson, minutes, missing, balance: answers.budget - total, overtime: minutes - answers.minutes };
}

// 優先符合廚具、時間與金額。使用者補選的食材優先於初次進站的示範食材。
function plan(shuffle) {
  let combinations = [[]];
  for (const type of courses()) {
    const pool = recipes.filter(d => fitsCourse(d, type));
    combinations = combinations.flatMap(list => pool
      .filter(d => !list.includes(d))
      .map(d => [...list, d]));
  }
  let bestScore = Infinity;
  let best;
  const weights = new Map(recipes.map(d => {
    const hits = [...answers.ingredients].filter(name => pantry.uses(d, name));
    const score = hits.reduce((n, food) => n + (book.stock === null && defaultIngredients.includes(food) ? 0.1 : 1), 0);
    return [d, score];
  }));
  for (const list of combinations) {
    const shared = list.filter(d => menu.includes(d)).length;
    if (shuffle && shared === menu.length) continue;
    const { missing, balance, overtime } = estimate(list);
    const matches = list.reduce((n, d) => n + weights.get(d), 0);
    const score = missing.size * 10000 + Math.max(0, overtime) * 100 + Math.max(0, -balance) * 10
      + (shuffle ? shared * 4 + Math.random() : -matches);
    if (score < bestScore) {
      bestScore = score;
      best = list;
    }
  }
  menu = best;
  skipped.clear();
  render();
  if ($("#notice").textContent) toast("這組菜單有條件未符合，請查看小收據");
  else if (shuffle) toast("已重新搭配今天的菜單");
}

function swap(index) {
  const old = menu[index];
  const pool = recipes.filter(d => fitsCourse(d, old.type) && (d === old || (!menu.includes(d) && hasTool(d))));
  if (pool.length === 1) return toast("目前的廚具沒有其他可換的同類料理");
  const next = pool[(pool.indexOf(old) + 1) % pool.length];
  skipped.delete(old.id);
  skipped.delete(next.id);
  menu[index] = next;
  const card = $("#cards").children[index];
  card.outerHTML = recipeCard(next, index);
  $(`[data-swap="${index}"]`).focus({ preventScroll: true });
  renderReceipt();
  toast(`已換成${next.name}，整餐 ${money(estimate(selectedMenu()).total)}`);
}

function recipeCard(dish, index) {
  const { id, name, type, minutes, cost } = dish;
  return `<article class="card">
    <button class="photo" data-recipe="${id}" aria-label="查看${name}食譜">
      <img src="${dishImage(id)}" alt="${name}" width="900" height="620">
    </button>
    <button class="favorite" aria-label="收藏${name}" aria-pressed="${saved.has(id)}" data-favorite="${id}">${icon("heart")}</button>
    <label class="cook-pick"><input type="checkbox" data-cook="${id}" aria-label="選擇${name}" ${skipped.has(id) ? "" : "checked"}>要煮這道</label>
    <div class="details">
      <div class="line"><h3>${name}</h3><span class="kind ${type}">${categories[type]}</span></div>
      <div class="meta"><span>${icon("clock")}${minutes} 分鐘</span><span>${icon("coin")}${money(cost * answers.party)}</span></div>
      <div class="actions">
        <button data-recipe="${id}">${icon("book")}查看食譜</button>
        <button data-swap="${index}" aria-label="${name}換一道">${icon("swap")}換一道</button>
      </div>
    </div>
  </article>`;
}

function selectedMenu() {
  return menu.filter(dish => !skipped.has(dish.id));
}

function currentMeal() {
  return { date: localDay(), slot: $("#cook-slot").value, party: answers.party,
    dishes: selectedMenu().map(dish => dish.id), rice: answers.rice };
}

function matchingMeal(choice) {
  return book.meals.find(meal => meal.date === choice.date && meal.slot === choice.slot && meal.party === choice.party
    && meal.rice === choice.rice && meal.dishes.length === choice.dishes.length && meal.dishes.every(id => choice.dishes.includes(id)));
}

function editableMeal(choice) {
  return book.meals.find(meal => meal.id === confirmedId && meal.date === choice.date && meal.slot === choice.slot && meal.cost == null);
}

function updateConfirmation() {
  const choice = currentMeal();
  const count = choice.dishes.length;
  const confirmed = matchingMeal(choice);
  $("#cook-summary").textContent = !count ? "請至少勾選一道要煮的料理。" :
    `${confirmed ? `已加入今天的${choice.slot}` : `已選 ${count} 道`}：${mealTitle(choice)}`;
  $("#confirm-cook").disabled = !count || !!confirmed;
  $("#confirm-cook span").textContent = confirmed ? "已確認" : editableMeal(choice) ? "確認更新菜單" : "確認要煮";
  $("#confirmed-link").hidden = !confirmed;
  document.querySelectorAll(".menu-actions button").forEach(btn => btn.disabled = !count);
}

function confirmCooking() {
  const choice = currentMeal();
  if (!choice.dishes.length || matchingMeal(choice)) return;
  const previous = editableMeal(choice);
  if (previous) Object.assign(previous, choice);
  else {
    confirmedId = book.nextId++;
    book.meals.push({ id: confirmedId, ...choice });
  }
  saveBook();
  updateConfirmation();
  toast(storageWarning || `已確認今天的${choice.slot}，可到今日菜單查看`);
  $("#confirmed-link").focus({ preventScroll: true });
}

function renderReceipt() {
  const dishes = selectedMenu();
  const { total, perPerson, balance, minutes, overtime, missing } = estimate(dishes);
  const soups = dishes.filter(d => d.type === "soup").length;
  const sides = dishes.length - soups;
  const summary = [sides && `${sides} 菜`, soups && `${soups} 湯`].filter(Boolean).join(" ");
  $("#menu-summary").textContent = dishes.length ? summary + (answers.rice ? "，另附白飯" : "") : "尚未選擇料理";
  const unused = [...answers.ingredients].filter(food => !dishes.some(d => pantry.uses(d, food)) && !(food === "白米" && answers.rice));
  $("#unused-food").hidden = !unused.length || !dishes.length;
  $("#unused-food").innerHTML = `沒用到的食材，點一下找線上食譜：${unused.map(food =>
    `<button data-lookup="${esc(food)}">${esc(food)}${icon("compass")}</button>`).join("")}`;
  updateConfirmation();
  const warnings = [];
  if (balance < 0) warnings.push(`超出預算 ${money(-balance)}`);
  if (overtime > 0) warnings.push(`超出時間 ${overtime} 分鐘`);
  if (missing.size) warnings.push(`還需要${[...missing].join("、")}`);

  const price = n => `<small>NT$</small> ${n.toLocaleString("zh-TW")}`;
  $("#total").innerHTML = price(total);
  $("#per-person").innerHTML = price(perPerson);
  $("#balance").innerHTML = price(balance);
  $("#balance").classList.toggle("over", balance < 0);
  $("#duration").innerHTML = `<small>約</small> ${minutes} <small>分鐘</small>`;
  $("#duration").classList.toggle("over", overtime > 0);
  $("#rice-info").textContent = answers.rice && dishes.length ? `已含白飯 ${money(answers.party * rice.cost)}` : "";
  $("#notice").textContent = warnings.join("，");
}

function render() {
  const { count, party, minutes, budget } = answers;
  const entering = !quiz.hidden;
  quiz.hidden = true;
  $(".menu").hidden = false;
  $("#conditions-summary").textContent = `${party} 人・${minutes} 分鐘・${money(budget)}`;
  $("#cards").dataset.count = count;
  $("#cards").innerHTML = menu.map(recipeCard).join("");
  renderReceipt();
  if (entering) {
    $("#menu-heading").focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }
}

function showPanel(title, content, wide = false) {
  panel.classList.toggle("journal", wide);
  $("#panel-title").textContent = title;
  $("#panel-body").innerHTML = content;
  if (!panel.open) panel.showModal();
  panel.scrollTop = 0;
  $("#dismiss").focus({ preventScroll: true });
}

function recipeActions(id, party) {
  return `<form class="cook-controls" data-form="cook-one" data-dish="${id}" data-party="${party}">
    <label>今天<select name="slot" aria-label="用餐時段"><option>早餐</option><option>午餐</option><option selected>晚餐</option></select></label>
    <button class="primary">${icon("check")}確認煮這道</button>
    </form><div class="journal-actions">
    <button class="outline" data-act="schedule-recipe" data-dish="${id}" data-party="${party}">${icon("calendar")}加入每週菜單</button>
    <button class="outline" data-act="shop-recipe" data-dish="${id}" data-party="${party}">${icon("basket")}加入購物清單</button></div>`;
}

function showRecipe(id, party = answers.party ?? 2, actions = "") {
  const dish = recipes.find(d => d.id === id);
  function amount(key) {
    const [quantity, unit] = dish.ingredients[key];
    return `${key} ${quantity * party} ${unit}`;
  }
  const steps = dish.steps.map(step => step.replace(/\{(.+?)\}/g, (_, key) => amount(key)));
  showPanel(dish.name, `
    <img class="recipe-photo" src="${dishImage(id)}" alt="${dish.name}">
    <div class="recipe-stats"><span>${party} 人份</span><span>約 ${dish.minutes} 分鐘</span><span>${money(party * dish.cost)}</span><span>${dish.tool || "免開火"}</span></div>
    <h3>準備食材</h3>
    <ul class="ingredient-list">${Object.keys(dish.ingredients).map(k => `<li>${amount(k)}</li>`).join("")}</ul>
    <h3>烹飪步驟</h3>
    <ol class="steps">${steps.map(step => `<li>${step}</li>`).join("")}</ol>
    <p>示範食譜，時間與成本為估算值。請依份量及實際熟度調整烹調時間。</p>
    ${actions || recipeActions(id, party) + (panel.open ? '<button class="secondary" data-panel="saved">回到我的收藏</button>' : "")}`);
}

function showSaved() {
  const list = recipes.filter(d => saved.has(d.id));
  const count = list.length + book.online.length;
  showPanel("我的收藏", `<p>${storageWarning || (count ? `收藏了 ${count} 道料理，點菜名查看做法。` : "按料理照片右上角的愛心，就能把食譜收進來。")}</p>
    ${list.map(d => `<div class="saved-item">
      <button data-recipe="${d.id}"><img src="${dishImage(d.id)}" alt="">${d.name}</button>
      <button data-favorite="${d.id}" aria-label="取消收藏${d.name}">${icon("heart")}</button></div>`).join("")
    }${book.online.map((row, i) => `<div class="saved-item">
      <button data-saved-online="${i}">${esc(row.title)}</button>
      <button data-remove-online="${i}" aria-label="取消收藏${esc(row.title)}">${icon("heart")}</button></div>`).join("")}
    <button class="secondary" data-panel="explore">${icon("compass")}探索食譜</button>`);
}

function choose(key) {
  const isFood = key === "ingredients";
  const hint = isFood ? "配菜會優先使用勾選的食材。家中已有的食材也會計入本餐成本。" : "請勾選至少一種可用廚具。湯品需要湯鍋，另煮白飯需要電鍋。";
  showPanel(isFood ? "冰箱食材" : "可用廚具", `
    <p>${hint}</p>
    ${optionsHTML(key)}
    ${isFood ? '<button class="secondary" data-clear>全部取消</button>' : '<label class="remember"><input type="checkbox" id="remember-tools" checked>下次配菜沿用這組廚具</label>'}
    <button class="primary" data-apply="${key}">套用條件</button>`);
  if (isFood) pantry.mount(panel);
  else updateToolControls(panel);
}

function openSection(key) {
  switch (key) {
    case "edit": return reviewAnswers();
    case "ingredients": case "tools": return choose(key);
    case "saved": return showSaved();
    case "more": return showPanel("更多功能", `<div class="more-links">${$("#nav").innerHTML}${$(".curl").outerHTML}</div>`);
    case "kitchen":
      return showPanel("我的廚房", `<p>${storageWarning || "管理冰箱庫存，或調整這一餐的配菜條件。"}</p>
        <button class="preview-link" data-panel="fridge">${icon("fridge")}智慧冰箱（${usableFoods().size} 種可用）${icon("chevron")}</button>
        <button class="preview-link" data-panel="shopping">${icon("basket")}購物清單（${book.shopping.length} 項）${icon("chevron")}</button>
        <button class="preview-link" data-panel="market">${icon("chart")}農產品行情${icon("chevron")}</button>
        <button class="preview-link" data-panel="ingredients">${icon("dish")}優先食材（${answers.ingredients.size} 種）${icon("chevron")}</button>
        <button class="preview-link" data-panel="tools">${icon("pot")}可用廚具（${answers.tools.size} 種）${icon("chevron")}</button>`);
    case "curl": case "market": case "online": case "world": case "quote": return showCurl(key);
    default: return openJournal(key);
  }
}

function navigation(open) {
  $("#nav").classList.toggle("open", open);
  $("#nav-toggle").setAttribute("aria-expanded", open);
}

$("#start").addEventListener("click", () => toggleCover(false));
$("#home").addEventListener("click", () => toggleCover(true));
quiz.addEventListener("submit", event => {
  event.preventDefault();
  answer($("#budget").valueAsNumber);
});
$("#back").addEventListener("click", () => {
  if (menu.length) return render();
  if (step === 0) return toggleCover(true);
  const { key } = questions[step];
  if (choices[key]) answers[key] = selection(quiz);
  showQuestion(step - 1);
});
$("#restart").addEventListener("click", () => resetPlan());
$("#new-plan").addEventListener("click", () => resetPlan());
$("#shuffle-all").addEventListener("click", () => plan(true));
$("#cards").addEventListener("change", event => {
  const id = event.target.dataset.cook;
  if (!id) return;
  if (event.target.checked) skipped.delete(id);
  else skipped.add(id);
  renderReceipt();
});
$("#cook-slot").addEventListener("change", updateConfirmation);
$("#confirm-cook").addEventListener("click", confirmCooking);
panel.addEventListener("close", () => {
  if (quiz.hidden) updateConfirmation();
});
$("#dismiss").addEventListener("click", () => panel.close());
panel.addEventListener("click", event => {
  if (event.target === panel) panel.close();
});
// 手機沒有滑鼠移入事件；從觸碰開始，放開後仍讓短動畫播完。
document.addEventListener("pointerdown", event => {
  if (event.pointerType === "mouse" || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  event.target.closest("button:enabled:not(.photo)")?.classList.add("tapped");
});
function finishTap(event) {
  if (event.animationName === "button-wiggle") event.target.classList.remove("tapped");
}
document.addEventListener("animationend", finishTap);
document.addEventListener("animationcancel", finishTap);
document.addEventListener("keydown", event => {
  if (event.key === "Escape" && $("#nav").classList.contains("open")) {
    navigation(false);
    $("#nav-toggle").focus();
  }
});
document.addEventListener("click", event => {
  const button = event.target.closest("button");
  if (button?.id === "nav-toggle") return navigation(!$("#nav").classList.contains("open"));
  if ($("#nav").classList.contains("open")) {
    if (button?.closest("nav")) $("#nav-toggle").focus();
    navigation(false);
  }
  if (!button) return;
  const data = button.dataset;
  if (data.pick !== undefined) answer(questions[step].values[data.pick]);
  if (data.next !== undefined) answer(selection(quiz));
  if (data.edit !== undefined) {
    panel.close();
    showQuestion(Number(data.edit));
  }
  if (data.swap !== undefined) swap(Number(data.swap));
  if (data.recipe) showRecipe(data.recipe);
  if (data.lookup) showCurl("online", data.lookup);
  if (data.panel) openSection(data.panel);
  if (data.favorite) {
    const id = data.favorite;
    if (saved.has(id)) saved.delete(id);
    else saved.add(id);
    book.saved = [...saved];
    saveBook();
    document.querySelectorAll(`[data-favorite="${id}"]`).forEach(btn => btn.setAttribute("aria-pressed", saved.has(id)));
    if (button.closest(".saved-item")) showSaved();
    else if (!panel.open) toast(storageWarning || (saved.has(id) ? "已加入我的收藏" : "已取消收藏"));
  }
  if (data.allTools !== undefined) {
    const selectAll = selection(quiz).size < choices.tools.length;
    quiz.querySelectorAll("[data-option]").forEach(option => option.setAttribute("aria-pressed", selectAll));
    updateToolControls(quiz);
  }
  if (data.option && button.closest(".tool-grid")) {
    button.setAttribute("aria-pressed", button.getAttribute("aria-pressed") !== "true");
    updateToolControls(panel.open ? panel : quiz);
  }
  if (data.apply) {
    answers[data.apply] = selection(panel);
    if (data.apply === "tools") {
      book.tools = $("#remember-tools").checked ? [...answers.tools] : [];
      saveBook();
    }
    panel.close();
    if (quiz.hidden) plan(false);
    else if (questions[step].key === data.apply) showQuestion(step, true);
    toast(storageWarning || "已更新廚房條件");
  }
});

resetPlan(true);
