"use strict";

const openJournal = (() => {
  const body = $("#panel-body");
  const foodUnits = new Map([...recipes, rice].flatMap(dish =>
    Object.entries(dish.ingredients).map(([name, [, unit]]) => [name, unit])));
  foodUnits.delete("水");
  const expenseTypes = ["餐飲", "食材採買", "交通", "日用品", "居住", "娛樂", "醫療", "其他支出"];
  const incomeTypes = ["薪資", "獎金", "其他收入"];
  const slots = ["早餐", "午餐", "晚餐"];
  let month = localDay().slice(0, 7);
  let week = mondayOf(localDay());
  let recipeFilter = "全部";
  let query = "";
  let cookbook = "solo";

  const shortDay = date => date.slice(5).replace("-", "/");
  function shiftMonth(key, offset) {
    const date = new Date(`${key}-01T12:00`);
    date.setMonth(date.getMonth() + offset);
    return localDay(date).slice(0, 7);
  }
  const foodText = row => `${esc(row.name)} ${row.qty} ${esc(row.unit)}`;
  const empty = text => `<p class="journal-empty">${text}</p>`;
  const options = (list, value) => list.map(item => `<option ${item === value ? "selected" : ""}>${item}</option>`).join("");
  const amountField = (label, amount = "", min = 0) => `<label>${label}（元）
    <input required name="amount" type="number" inputmode="numeric" min="${min}" max="999999999" value="${amount}" placeholder="0"></label>`;
  const saveControls = (text, id) => `<button class="primary">${text}</button>
    ${id ? `<button type="button" class="secondary" data-act="remove">${icon("close")}刪除這筆</button>` : ""}`;

  function page(key, html, message = "", title = "") {
    const link = $(`#shortcuts [data-panel="${key}"]`);
    showPanel(title || link.textContent, `
      ${storageWarning ? `<p class="journal-alert">${storageWarning}</p>` : ""}
      ${message ? `<p class="journal-success" role="status">${message}</p>` : ""}${html}`, true);
    if (link) $("#panel-title").prepend(link.querySelector("svg").cloneNode(true));
    $("#journal-home").hidden = key === "journal";
  }

  function home() {
    page("journal", `<div class="shortcuts">${$("#shortcuts").innerHTML}</div>
      <p class="journal-note">手帳資料保存在目前的瀏覽器。</p>`, "", "生活手帳");
  }

  function periodBar(type, label) {
    const unit = type === "week" ? "週" : "個月";
    return `<div class="period-bar">
      <button data-act="${type}" data-offset="-1" aria-label="上一${unit}">${icon("chevron")}</button>
      <button data-act="${type}" data-offset="0" title="回到本${type === "week" ? "週" : "月"}">${label}</button>
      <button data-act="${type}" data-offset="1" aria-label="下一${unit}">${icon("chevron")}</button></div>`;
  }

  function reportHeader(key, report) {
    const { limit, spent } = report;
    const [year, number] = month.split("-");
    const over = limit != null && spent > limit;
    const balance = limit == null ? "尚未設定預算" : `${over ? "超出" : "剩餘"} ${money(Math.abs(limit - spent))}`;
    return `${periodBar(key, `${year} 年 ${Number(number)} 月`)}
      <div class="balance-card ${over ? "exceeded" : ""}">
        <div class="line"><span>當月支出</span><strong>${balance}</strong></div>
        <div class="line"><b>${money(spent)}</b>${limit != null ? `預算 ${money(limit)}` : ""}</div>
        ${limit != null ? `<progress aria-label="預算使用量" max="${limit || 1}" value="${Math.min(limit || 1, spent)}"></progress>` : ""}
      </div>`;
  }

  function ledger(message) {
    const report = monthlyReport(month);
    const { entries, income, spent, eaten } = report;
    const rows = entries.map(row => `<button class="journal-row" data-act="entry" data-id="${row.id}">
      <small>${shortDay(row.date)}</small><span>${esc(row.category)}<small>${esc(row.note)}</small></span>
      <strong class="${row.income ? "positive" : "negative"}">${row.income ? "+" : "−"}${money(row.amount)}</strong>${icon("chevron")}</button>`);
    page("ledger", `${reportHeader("ledger", report)}
      <div class="line ledger-totals"><span>收入 ${money(income)}</span><span>收支結餘 ${money(income - spent)}</span></div>
      <div class="journal-actions"><button class="primary" data-act="entry">${icon("pencil")}記一筆</button>
        <button class="outline" data-act="budgeting">${icon("chart")}預算管理</button></div>
      <h3>收支明細</h3>${rows.join("") || empty("這個月還沒有收支紀錄。")}
      ${eaten.length ? `<h3>用餐紀錄</h3><p class="journal-note">食材成本另列，不重複計入支出。</p>
        ${eaten.map(meal => `<div class="journal-row"><small>${shortDay(meal.date)}</small>
          <span>${mealTitle(meal)}<small>${meal.slot}・${meal.party} 人</small></span><strong>${money(meal.cost)}</strong></div>`).join("")}` : ""}`, message);
  }

  function entryForm(row) {
    const date = row?.date ?? (localDay().startsWith(month) ? localDay() : `${month}-01`);
    page("ledger", `<form data-form="entries" data-id="${row?.id || ""}">
      <div class="fields">
        <label>收支類別<select name="category">
          <optgroup label="支出">${options(expenseTypes, row?.category)}</optgroup>
          <optgroup label="收入">${options(incomeTypes, row?.category)}</optgroup>
        </select></label>${amountField("金額", row?.amount, 1)}
        <label class="full">日期<input name="date" required type="date" value="${date}"></label>
        <label class="full">備註（選填）<input name="note" maxlength="100" placeholder="例如：午餐" value="${esc(row?.note || "")}"></label>
      </div>${row?.category === "食材採買" ? '<p class="journal-note">修改或刪除帳目不會變更冰箱庫存。</p>' : ""}
      ${saveControls("儲存帳目", row?.id)}</form>
      <button class="secondary" data-act="ledger">回生活記帳</button>`, "", row ? "編輯帳目" : "記一筆");
  }

  function budgeting(message) {
    const report = monthlyReport(month);
    const { limit, groups, eaten, foodCost } = report;
    const rows = [...groups].sort((a, b) => b[1] - a[1]).map(([name, amount]) =>
      `<div class="journal-row"><span>${esc(name)}</span><strong>${money(amount)}</strong></div>`);
    page("budgeting", `${reportHeader("budgeting", report)}
      <form data-form="budget" class="budget-form">${amountField("當月支出預算", limit)}
        <button class="primary">儲存預算</button></form>
      <p class="journal-note">按實際支出計算，包含食材採買。收入與用餐成本不扣預算。</p>
      <h3>支出分類</h3>${rows.join("") || empty("這個月還沒有支出。")}
      <h3>用餐成本</h3>${eaten.length ? `<p>${eaten.length} 餐共 ${money(foodCost)}，平均每餐 ${money(Math.round(foodCost / eaten.length))}。</p>`
        : empty("在每週菜單確認用餐後，就能看到平均餐費。")}
      <button class="secondary" data-act="spending">${icon("chart")}開銷統計</button>
      <button class="secondary" data-act="ledger">${icon("book")}查看生活記帳</button>`, message);
  }

  function spending() {
    const report = monthlyReport(month);
    const { spent, groups, eaten, foodCost } = report;
    const months = Array.from({ length: 6 }, (_, i) => {
      const key = shiftMonth(month, i - 5);
      return { label: key.replace("-", "/"), amount: monthlyReport(key).spent };
    });
    const diff = spent - months[4].amount;
    const comparison = diff === 0 ? "與上月相同" : `比上月${diff > 0 ? "多" : "少"} ${money(Math.abs(diff))}`;
    const peak = Math.max(1, ...months.map(row => row.amount));
    const bars = (label, amount, max) => `<div class="expense-bar"><span>${esc(label)}</span>
      <progress aria-label="${esc(label)}" value="${amount}" max="${max}"></progress><strong>${money(amount)}</strong></div>`;
    const breakdown = [...groups].sort((a, b) => b[1] - a[1]).map(([name, amount]) => bars(name, amount, spent));
    page("spending", `${reportHeader("spending", report)}<p class="journal-note">${comparison}。依實際支出統計，用餐成本另列。</p>
      <h3>支出分布</h3>${breakdown.join("") || empty("當月還沒有支出。")}
      <h3>近六個月</h3>${months.map(row => bars(row.label, row.amount, peak)).join("")}
      <h3>用餐成本</h3><p>${eaten.length} 餐・共 ${money(foodCost)}${eaten.length ? `・平均 ${money(Math.round(foodCost / eaten.length))}／餐` : ""}</p>
      <div class="journal-actions"><button class="outline" data-act="ledger">${icon("book")}生活記帳</button>
        <button class="outline" data-act="budgeting">${icon("wallet")}預算管理</button></div>`, "", "開銷統計");
  }

  function fridge(message) {
    const today = localDay();
    const soon = shiftDay(today, 3);
    const stock = stockByExpiry();
    const expired = stock.filter(item => item.expiry && item.expiry < today).length;
    const urgent = stock.filter(item => item.expiry >= today && item.expiry <= soon).length;
    const rows = stock.map(item => {
      const status = !item.expiry ? "" : item.expiry < today ? "已過期" : item.expiry === today ? "今天到期" : item.expiry <= soon ? "即將到期" : "";
      return `<button class="journal-row" data-act="stock" data-id="${item.id}">
        <span>${esc(item.name)}<small>${item.expiry ? `${item.expiry} 到期` : "未設到期日"}</small></span>
        ${status ? `<small class="expiry">${status}</small>` : ""}<strong>${item.qty} ${esc(item.unit)}</strong>${icon("chevron")}</button>`;
    });
    page("fridge", `<div class="stock-summary">庫存 ${stock.length} 筆<span>3 天內到期 ${urgent}</span><span>已過期 ${expired}</span></div>
      <div class="journal-actions"><button class="primary" data-act="stock">${icon("plus")}新增食材</button>
        <button class="outline" data-panel="shopping">${icon("basket")}購物清單</button></div>
      <h3>冰箱庫存</h3>${rows.join("") || empty("冰箱還是空的。新增食材，或從購物清單結帳入庫。")}
      <p class="journal-note">點食材可修改數量與到期日。配菜優先使用未過期的食材；購物和用餐依同名、同單位計算。</p>
      <button class="secondary" data-panel="solo">${icon("dish")}看看一人料理</button>`, message);
  }

  function foodForm(type, item) {
    const stock = type === "stock";
    const units = [...new Set([...foodUnits.values(), "公斤", "公升", "包", "盒", "瓶", "個"])];
    page(stock ? "fridge" : "shopping", `<form data-form="${type}" data-id="${item?.id || ""}">
      <div class="fields">
        <label class="full">品名<input name="food" list="food-names" required pattern=".*\\S.*" maxlength="40" placeholder="例如：雞蛋" value="${esc(item?.name || "")}"></label>
        <datalist id="food-names">${options(choices.ingredients)}</datalist>
        <small class="full" role="status" id="food-type" hidden></small>
        <label>數量<input name="qty" type="number" required min="0.01" step="0.01" max="9999999" inputmode="decimal" value="${item?.qty ?? 1}"></label>
        <label>單位<input name="unit" list="food-units" required pattern=".*\\S.*" maxlength="8" placeholder="例如：顆" value="${esc(item?.unit || "")}"></label>
        <datalist id="food-units">${options(units)}</datalist>
        ${stock ? `<label class="full">到期日（選填）<input type="date" name="expiry" value="${item?.expiry || ""}"></label>` : ""}
      </div>${saveControls(stock ? "儲存食材" : "儲存品項", item?.id)}</form>
      <button class="secondary" data-panel="${stock ? "fridge" : "shopping"}">回${stock ? "智慧冰箱" : "購物清單"}</button>`,
    "", `${item ? "編輯" : "新增"}${stock ? "食材" : "購物品項"}`);
    const fields = body.querySelector("form").elements;
    fields.food.addEventListener("input", () => {
      const name = pantry.canonical(fields.food.value);
      $("#food-type").hidden = !name;
      $("#food-type").textContent = `辨識結果：${name}（${pantry.classify(name)}）`;
      const unit = foodUnits.get(name);
      if (unit) fields.unit.value = unit;
    });
  }

  function recipeList(key) {
    cookbook = key;
    const solo = key === "solo";
    const party = solo ? 1 : answers.party ?? 2;
    const foods = usableFoods();
    const today = localDay();
    const soon = shiftDay(today, 3);
    const expiring = stockByExpiry().filter(row => row.expiry >= today && row.expiry <= soon);
    const filters = ["全部", "15 分鐘內", ...Object.values(categories)];
    const cards = recipes.filter(dish => recipeFilter === "全部" || recipeFilter === categories[dish.type]
      || (recipeFilter === "15 分鐘內" && dish.minutes <= 15))
      .map(dish => {
        const names = Object.keys(dish.ingredients);
        const first = expiring.find(row => names.includes(row.name));
        return { dish, first, matches: names.filter(name => foods.has(name)).length };
      })
      .sort((a, b) => (a.first?.expiry || "9999").localeCompare(b.first?.expiry || "9999")
        || b.matches - a.matches || a.dish.minutes - b.dish.minutes)
      .map(({ dish, matches, first }) => `<article class="cook-item" data-search="${[dish.name, dish.tool, ...Object.keys(dish.ingredients)].join(" ")}">
        <button class="cook-card" data-act="recipe" data-dish="${dish.id}" data-party="${party}">
        <img src="${dishImage(dish.id)}" alt=""><span>${dish.name}
        <small>${dish.minutes} 分鐘・${money(dish.cost * party)}</small>
        ${first ? `<small class="negative">先用${esc(first.name)}・${shortDay(first.expiry)} 到期</small>`
          : matches ? `<small class="positive">冰箱有 ${matches} 種食材</small>` : ""}</span></button>
        <button class="favorite" data-favorite="${dish.id}" aria-label="收藏${dish.name}" aria-pressed="${saved.has(dish.id)}">${icon("heart")}</button></article>`);
    page(key, `<p>${party} 人份・點料理看做法、排餐或採買。</p>
      <div class="search-row"><input type="search" id="recipe-search" value="${esc(query)}" aria-label="搜尋食譜" placeholder="菜名、食材或廚具"></div>
      ${solo ? "" : `<div class="journal-actions"><button class="outline" data-panel="online">${icon("book")}繁中食譜</button>
        <button class="outline" data-panel="world">${icon("compass")}世界料理</button></div>`}
      <div class="recipe-filters">${filters.map(label => `<button data-act="filter" aria-pressed="${recipeFilter === label}">${label}</button>`).join("")}</div>
      <div class="cook-grid">${cards.join("")}</div><p class="journal-empty" id="no-recipes" hidden>沒有符合的料理，換個關鍵字或類別試試。</p>
      <button class="secondary" data-panel="saved">${icon("heart")}我的收藏</button>`, "", solo ? "一人料理" : "探索食譜");
    function search() {
      query = $("#recipe-search").value;
      const words = query.trim().split(/\s+/).map(pantry.canonical);
      const cards = body.querySelectorAll("[data-search]");
      cards.forEach(card => card.hidden = !words.every(word => card.dataset.search.includes(word)));
      $("#no-recipes").hidden = !!body.querySelector("[data-search]:not([hidden])");
    }
    $("#recipe-search").addEventListener("input", search);
    search();
  }

  function recipeDetail(id, party) {
    showRecipe(id, party, `${recipeActions(id, party)}
      <button class="secondary" data-act="${cookbook}">回${cookbook === "solo" ? "一人料理" : "探索食譜"}</button>`);
  }

  function todayMenu(message) {
    const today = localDay();
    const rows = weekMeals().filter(meal => meal.date === today).map(meal =>
      `<button class="journal-row" data-act="meal" data-id="${meal.id}"><strong>${meal.slot}</strong>
        <span>${mealTitle(meal)}<small>${meal.party} 人・${money(meal.cost ?? mealPrice(meal))}${meal.cost != null ? "・已用餐" : ""}</small></span>${icon("chevron")}</button>`);
    page("today", `<p>${today}・已安排 ${rows.length} 餐</p>
      ${rows.join("") || empty("今天還沒安排餐點，可以先配菜，或直接選食譜。")}
      ${quiz.hidden && selectedMenu().length && !matchingMeal(currentMeal()) ? `<h3>尚未確認</h3><p>${mealTitle(currentMeal())}</p>` : ""}
      <div class="journal-actions"><button class="primary" data-act="planner">${icon("wand")}${quiz.hidden ? "查看菜單" : step ? "繼續配菜" : "開始配菜"}</button>
        <button class="outline" data-act="add-meal" data-date="${today}">${icon("plus")}安排餐點</button></div>
      <button class="secondary" data-act="week">${icon("calendar")}看每週菜單</button>`, message, "今日菜單");
  }

  function weekMeals() {
    const end = shiftDay(week, 7);
    return book.meals.filter(meal => meal.date >= week && meal.date < end)
      .sort((a, b) => a.date.localeCompare(b.date) || slots.indexOf(a.slot) - slots.indexOf(b.slot));
  }

  function weekly(message) {
    const meals = weekMeals();
    const total = meals.reduce((sum, meal) => sum + (meal.cost ?? mealPrice(meal)), 0);
    const days = [..."一二三四五六日"].map((weekday, index) => {
      const date = shiftDay(week, index);
      const today = date === localDay();
      const planned = meals.filter(meal => meal.date === date).map(meal => `
        <button class="week-meal" data-act="meal" data-id="${meal.id}">
          <span>${mealTitle(meal)}<small>${meal.slot}・${meal.party} 人・${money(meal.cost ?? mealPrice(meal))}
          ${meal.cost != null ? '<b class="positive">已用餐</b>' : ""}</small></span>${icon("chevron")}</button>`);
      return `<div class="week-row ${today ? "today" : ""}">
        <div class="weekday">${today ? "今天" : `週${weekday}`}<small>${shortDay(date)}</small></div>
        <div>${planned.join("") || `<button class="blank-meal" data-act="add-meal" data-date="${date}">安排餐點</button>`}</div>
        <button class="add-meal" data-act="add-meal" data-date="${date}" aria-label="${shortDay(date)} 新增餐點">${icon("plus")}</button></div>`;
    });
    const dinnerDays = new Set(meals.filter(meal => meal.slot === "晚餐").map(meal => meal.date));
    page("week", `${periodBar("week", `${shortDay(week)} – ${shortDay(shiftDay(week, 6))}`)}
      <div class="line"><strong>${week.slice(0, 4)} 年・${meals.length} 餐</strong><span>整週約 ${money(total)}</span></div>
      <div class="journal-actions weekly-actions">
        <button class="outline" data-act="fill-week" ${dinnerDays.size === 7 ? "disabled" : ""}>${icon("wand")}排一週晚餐</button>
        <button class="primary" data-act="shop-week" ${meals.some(meal => meal.cost == null) ? "" : "disabled"}>${icon("basket")}加入購物清單</button>
      </div><div class="week-list">${days.join("")}</div>
      <p class="journal-note">點日期旁的＋選餐。點已安排的餐點可看食譜、修改或確認用餐。價格為估算值。</p>`, message);
  }

  function fillWeek() {
    page("week", `<form data-form="dinners"><p>為 ${shortDay(week)} 至 ${shortDay(shiftDay(week, 6))} 的空白晚餐搭配家常菜和白飯，保留已安排的餐點。</p>
      <h3>每餐人數</h3><select aria-label="每餐人數" name="party">${options(questions[0].values, answers.party ?? 1)}</select>
      ${saveControls("排入晚餐")}</form><button class="secondary" data-act="week">回每週菜單</button>`, "", "排一週晚餐");
  }

  function addDinners(party) {
    const dinners = [["tofu", "greens"], ["kungpao", "cucumber"], ["tomato", "corn"], ["wings", "broccoli"],
      ["tofu", "seaweed"], ["kungpao", "greens"], ["wings", "enoki"]];
    const existing = weekMeals().filter(meal => meal.slot === "晚餐");
    dinners.forEach((dishes, i) => {
      const date = shiftDay(week, i);
      if (!existing.some(meal => meal.date === date)) {
        book.meals.push({ id: book.nextId++, date, slot: "晚餐", party, dishes, rice: true });
      }
    });
    saveBook();
    weekly("已填入空白晚餐");
  }

  function mealForm(meal) {
    page("week", `<form data-form="meals" data-id="${meal.id || ""}">
      <div class="fields">
        <label class="full">用餐日期<input type="date" name="date" required value="${meal.date}"></label>
        <label>餐次<select name="slot">${options(slots, meal.slot || "晚餐")}</select></label>
        <label>人數<select name="party">${options(questions[0].values, meal.party || 1)}</select></label>
      </div><h3>選擇菜色</h3>
      <div class="dish-checks">${recipes.map(dish => `<label><input type="checkbox" name="dishes" value="${dish.id}"
        ${meal.dishes?.includes(dish.id) ? "checked" : ""}>${dish.name}</label>`).join("")}
        <label><input type="checkbox" name="rice" ${meal.rice ? "checked" : ""}>另煮白飯</label>
      </div><p class="journal-note" role="status" id="meal-preview"></p>
      ${saveControls("儲存餐點", meal.id)}</form><button class="secondary" data-act="week">回每週菜單</button>`,
    "", meal.id ? "編輯餐點" : "加入每週菜單");
    const form = body.querySelector("form");
    function recalculate() {
      const row = readMeal(new FormData(form));
      const valid = row.dishes.length > 0;
      form.querySelector(".primary").disabled = !valid;
      $("#meal-preview").textContent = valid ? `整餐約 ${money(mealPrice(row))}` : "請至少選一道料理。";
    }
    form.addEventListener("change", recalculate);
    recalculate();
  }

  function readMeal(data) {
    return { date: data.get("date"), slot: data.get("slot"), party: Number(data.get("party")),
      dishes: data.getAll("dishes"), rice: data.has("rice") };
  }

  function mealDetail(meal) {
    const done = meal.cost != null;
    const rows = plannedDishes(meal).map(dish => `<button class="journal-row" data-act="meal-recipe" data-id="${meal.id}" data-dish="${dish.id}">
      <img src="${dishImage(dish.id)}" alt=""><span>${dish.name}<small>${dish.minutes} 分鐘・${dish.tool || "免開火"}</small></span>${icon("book")}</button>`);
    page("week", `<p>${meal.party} 人份・${done ? "已用餐" : "預估"} ${money(meal.cost ?? mealPrice(meal))}</p>
      ${rows.join("")}${meal.rice ? `<p class="journal-note">另附白飯（白米 ${meal.party * rice.ingredients.白米[0]} 克）</p>` : ""}
      ${done ? "" : `<div class="journal-actions">
        <button class="outline" data-act="edit-meal" data-id="${meal.id}">${icon("pencil")}編輯餐點</button>
        <button class="primary" data-act="eat" data-id="${meal.id}">${icon("check")}完成用餐</button></div>`}
      <button class="secondary" data-act="week">回每週菜單</button>`, "", `${shortDay(meal.date)} ${meal.slot}`);
  }

  function confirmMeal(meal) {
    const { stock, missing } = allocateIngredients([meal]);
    const used = (book.stock || []).map(item => {
      const remaining = stock.find(row => row.id === item.id)?.qty || 0;
      return { ...item, qty: roundQty(item.qty - remaining) };
    }).filter(item => item.qty > 0);
    page("week", `<p>${mealTitle(meal)}・${meal.party} 人</p>
      <h3>將從冰箱扣除</h3><p>${used.map(foodText).join("、") || "沒有符合的庫存。"}</p>
      ${missing.length ? `<p class="journal-note">庫存不足的部分不扣除：${missing.map(foodText).join("、")}。</p>` : ""}
      <h3>用餐紀錄</h3><form data-form="eat" data-id="${meal.id}">${amountField("整餐食材成本", mealPrice(meal))}
        <p class="journal-note">可將估價改為實際成本。用餐記在 ${meal.date}，不再從預算扣款。</p>
        ${saveControls("確認用餐並扣庫存")}</form>
      <button class="secondary" data-act="meal" data-id="${meal.id}">取消</button>`, "", "完成用餐");
  }

  function shopping(message) {
    const total = book.shopping.length;
    const rows = book.shopping.map(row => `<div class="food-line">
      <label><input type="checkbox" data-check="${row.id}" ${row.checked ? "checked" : ""}><span>${foodText(row)}</span></label>
      <button data-act="item" data-id="${row.id}" aria-label="編輯${esc(row.name)}">${icon("pencil")}</button></div>`);
    page("shopping", `<div class="line"><strong id="shopping-progress"></strong>
      <button class="outline" data-act="item">${icon("plus")}新增品項</button></div>
      ${total ? `<button class="preview-link" data-panel="quote">${icon("chart")}用農業部行情估算菜錢${icon("chevron")}</button>` : ""}
      <div class="shopping-list">${rows.join("") || empty("清單是空的。可以手動新增，或從每週菜單加入缺少的食材。")}</div>
      ${total ? `<button class="primary" data-act="checkout">${icon("basket")}結帳入庫</button>
        <p class="journal-note">勾選已買的品項。結帳時才會更新庫存及記帳。</p>` : ""}
      <div class="journal-actions"><button class="outline" data-act="week">${icon("calendar")}每週菜單</button>
        <button class="outline" data-panel="fridge">${icon("fridge")}智慧冰箱</button></div>
        <button class="secondary" data-panel="market">${icon("chart")}查農產品行情</button>`, message);
    shoppingCount();
  }

  function shoppingCount() {
    const count = book.shopping.filter(row => row.checked).length;
    $("#shopping-progress").textContent = `已勾選 ${count} / ${book.shopping.length}`;
    const button = body.querySelector('[data-act="checkout"]');
    if (button) button.disabled = !count;
  }

  function shopFor(meals) {
    const added = addShortages(meals);
    if (added) saveBook();
    shopping(added ? `比對冰箱和清單後，補入 ${added} 種食材。` : "冰箱與清單已足夠，沒有新增品項。");
  }

  function importIngredients(recipe) {
    const units = new Map(Object.entries({ g: "克", 公克: "克", kg: "公斤", ml: "毫升", cc: "毫升", l: "公升" }));
    const rows = recipe.ingredients.map(({ name, unit }) => {
      const raw = String(unit || "").trim();
      const match = raw.match(/^(\d+(?:\.\d{1,2})?|半)\s*([\p{L}]{1,8})$/u);
      const qty = match ? (match[1] === "半" ? 0.5 : Number(match[1])) : "";
      const measure = match ? units.get(match[2].toLowerCase()) || match[2] : "";
      const food = String(name || "").trim().replace(/(?:切塊|切絲|切片|切末|切段|切丁)$/, "");
      return `<div class="import-item"><label><input type="checkbox">${esc(name)} ${esc(raw)}</label>
        <div class="import-fields" hidden>
          <label>品名<input name="food" value="${esc(food)}" required pattern=".*\\S.*" maxlength="40" disabled></label>
          <label>數量<input type="number" name="qty" value="${qty}" min="0.01" max="9999999" step="0.01" required disabled></label>
          <label>單位<input name="unit" value="${esc(measure)}" required pattern=".*\\S.*" maxlength="8" disabled></label>
        </div></div>`;
    });
    page("shopping", `<p>${esc(recipe.title)}</p>
      <p class="journal-note">勾選想買的食材，核對原食譜的份量與品名。相同品名和單位會先比對冰箱與清單。</p>
      <form data-form="import">${rows.join("")}<button class="primary" disabled>加入購物清單</button></form>`, "", "挑選食材");
    const form = body.querySelector("form");
    form.onchange = event => {
      const check = event.target;
      if (check.type !== "checkbox") return;
      const fields = check.closest(".import-item").querySelector(".import-fields");
      fields.hidden = !check.checked;
      fields.querySelectorAll("input").forEach(input => input.disabled = !check.checked);
      form.querySelector("button").disabled = !form.querySelector(":checked");
    };
  }

  function checkout() {
    const items = book.shopping.filter(row => row.checked);
    page("shopping", `<p>以下 ${items.length} 項會移入智慧冰箱：</p>
      <ul class="ingredient-list">${items.map(item => `<li>${foodText(item)}</li>`).join("")}</ul>
      <form data-form="checkout">${amountField("實付總額")}<p class="journal-note">以今天的日期記一筆「食材採買」。已自行記帳請填 0，僅更新庫存。</p>
        ${saveControls("確認結帳入庫")}</form><button class="secondary" data-act="shopping">回購物清單</button>`, "", "結帳入庫");
  }

  const views = { journal: home, ledger, budgeting, spending, fridge, week: weekly, shopping, today: todayMenu,
    solo: () => recipeList("solo"), explore: () => recipeList("explore"),
    schedule: () => mealForm(currentMeal()), "shop-menu": () => shopFor([currentMeal()]) };
  const collections = { entries: ledger, stock: fridge, meals: weekly, shopping };

  function updateRow(type, id, row) {
    book[type] ??= [];
    if (id && row) Object.assign(book[type].find(item => item.id === id), row);
    else if (id) book[type] = book[type].filter(item => item.id !== id);
    else book[type].push({ id: book.nextId++, ...row });
    saveBook();
    if (type === "stock") refreshFridge();
    collections[type](row ? "已儲存" : "已刪除");
  }

  body.addEventListener("change", event => {
    const input = event.target;
    if (!input.dataset.check) return;
    book.shopping.find(item => item.id === Number(input.dataset.check)).checked = input.checked;
    saveBook();
    shoppingCount();
  });

  body.addEventListener("submit", event => {
    const form = event.target;
    const type = form.dataset.form;
    if (!type) return;
    event.preventDefault();
    const id = Number(form.dataset.id);
    const data = new FormData(form);
    const amount = Number(data.get("amount"));
    const date = data.get("date");
    if (type === "budget") {
      book.budgets[month] = amount;
      saveBook();
      return budgeting("已儲存當月預算");
    }
    if (type === "entries") {
      month = date.slice(0, 7);
      const category = data.get("category");
      return updateRow(type, id, { date, amount, category, income: incomeTypes.includes(category), note: data.get("note").trim() });
    }
    if (type === "stock" || type === "shopping") {
      const row = { name: pantry.canonical(data.get("food")), qty: Number(data.get("qty")), unit: data.get("unit").trim() };
      if (type === "stock") row.expiry = data.get("expiry");
      return updateRow(type, id, row);
    }
    if (type === "dinners") return addDinners(Number(data.get("party")));
    if (type === "cook-one") {
      const meal = { date: localDay(), slot: data.get("slot"), party: Number(form.dataset.party), dishes: [form.dataset.dish], rice: false };
      week = mondayOf(meal.date);
      if (matchingMeal(meal)) return todayMenu("這道料理已在今日菜單中。");
      book.meals.push({ id: book.nextId++, ...meal });
      saveBook();
      return todayMenu(`已確認今天的${meal.slot}：${mealTitle(meal)}`);
    }
    if (type === "import") {
      const quantities = data.getAll("qty"), units = data.getAll("unit");
      const items = data.getAll("food").map((name, i) => ({ name: name.trim(), unit: units[i].trim(), qty: Number(quantities[i]) }));
      return shopFor([{ date: localDay(), items }]);
    }
    if (type === "meals") {
      const row = readMeal(data);
      if (!row.dishes.length) return;
      week = mondayOf(date);
      return updateRow(type, id, row);
    }
    if (type === "eat") {
      const meal = book.meals.find(item => item.id === id);
      if (meal.cost != null) return;
      if (book.stock) book.stock = allocateIngredients([meal]).stock;
      meal.cost = amount;
      saveBook();
      refreshFridge();
      return weekly("已記錄用餐成本並更新庫存");
    }
    if (type === "checkout") {
      buyChecked(amount);
      saveBook();
      refreshFridge();
      return shopping(amount ? `已入庫，生活記帳新增食材採買 ${money(amount)}` : "已入庫，未新增支出");
    }
  });

  body.addEventListener("click", event => {
    const button = event.target.closest("[data-act]");
    if (!button) return;
    const { act, offset, dish } = button.dataset;
    const id = Number(button.dataset.id);
    const party = Number(button.dataset.party);
    if (offset !== undefined && act === "week") {
      week = offset === "0" ? mondayOf(localDay()) : shiftDay(week, Number(offset) * 7);
    } else if (offset !== undefined) {
      month = offset === "0" ? localDay().slice(0, 7) : shiftMonth(month, Number(offset));
    }
    if (views[act]) return views[act]();
    const meal = book.meals.find(row => row.id === id);
    switch (act) {
      case "planner":
        panel.close();
        return toggleCover(false);
      case "remove": {
        const { form, id } = button.form.dataset;
        if (confirm("確定要刪除這筆紀錄嗎？")) updateRow(form, Number(id), null);
        break;
      }
      case "entry": return entryForm(book.entries.find(row => row.id === id));
      case "stock": return foodForm(act, book.stock?.find(row => row.id === id));
      case "item": return foodForm("shopping", book.shopping.find(row => row.id === id));
      case "filter":
        recipeFilter = button.textContent;
        return recipeList(cookbook);
      case "recipe": return recipeDetail(dish, party);
      case "schedule-recipe": return mealForm({ date: localDay(), party, dishes: [dish] });
      case "shop-recipe": return shopFor([{ date: localDay(), party, dishes: [dish] }]);
      case "add-meal": return mealForm({ date: button.dataset.date });
      case "fill-week": return fillWeek();
      case "meal": return mealDetail(meal);
      case "meal-recipe": return showRecipe(dish, meal.party, `<button class="secondary" data-act="meal" data-id="${id}">回餐點</button>`);
      case "edit-meal": return mealForm(meal);
      case "eat": return confirmMeal(meal);
      case "shop-week": return shopFor(weekMeals().filter(row => row.cost == null));
      case "checkout": return checkout();
    }
  });

  return (key, recipe) => {
    if (key === "import") return importIngredients(recipe);
    month = localDay().slice(0, 7);
    week = mondayOf(localDay());
    recipeFilter = "全部";
    query = "";
    views[key]();
  };
})();
