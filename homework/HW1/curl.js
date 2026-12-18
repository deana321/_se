"use strict";

const showCurl = (() => {
  const local = location.origin === "http://127.0.0.1:8791";
  const directNote = location.protocol === "file:"
    ? "目前為瀏覽器直連。若網站限制跨來源請求，請雙擊 start.cmd 開啟完整模式。"
    : "線上版由瀏覽器直接查詢，請使用允許跨來源請求的 HTTPS 網址。";
  const tabs = { online: "繁中食譜", world: "世界料理", market: "農產品行情", curl: "自訂請求" };
  const markets = { 104: "台北二", 109: "台北一", 220: "板橋區", 241: "三重區", 260: "宜蘭市", 338: "桃農",
    400: "台中市", 420: "豐原區", 648: "西螺鎮", 800: "高雄市", 830: "鳳山區", 900: "屏東市" };
  const keywords = new Map(Object.entries({ 雞肉: "chicken", 雞: "chicken", 牛肉: "beef", 豬肉: "pork", 魚: "fish",
    蝦: "shrimp", 雞蛋: "egg", 蛋: "egg", 豆腐: "tofu", 馬鈴薯: "potato", 番茄: "tomato", 蘑菇: "mushroom",
    咖哩: "curry", 義大利麵: "pasta", 披薩: "pizza", 飯: "rice", 湯: "soup", 沙拉: "salad", 蛋糕: "cake" }));
  const echo = local ? `${location.origin}/echo` : "https://httpbin.org/anything";
  const pageSize = 8;
  let active;
  panel.addEventListener("close", () => active?.abort());

  function fields(key) {
    const dateField = `<label>交易日期<input type="date" name="date" required min="2010-01-01" max="${localDay()}" value="${localDay()}"></label>`;
    if (key === "online") return `<label>菜名關鍵字<input name="keyword" type="search" maxlength="50"
      placeholder="留空瀏覽所有食譜" value="${esc($("#recipe-search")?.value ?? "馬鈴薯")}"></label>`;
    if (key === "world") return `<label>料理名稱<input name="keyword" type="search" maxlength="60" list="world-terms"
      placeholder="例如：雞肉、咖哩、pasta" value="${esc($("#recipe-search")?.value || "雞肉")}"></label>
      <datalist id="world-terms">${[...keywords.keys()].map(term => `<option>${term}</option>`).join("")}</datalist>
      <p class="journal-note">TheMealDB 英文食譜。可輸入英文菜名、選常用中文關鍵字，或留空隨機抽一道。</p>`;
    if (key === "quote") return `<div class="fields"><label>批發市場<select name="market">
      ${Object.entries(markets).map(([code, name]) => `<option value="${code}" ${code === "109" ? "selected" : ""}>${name}</option>`).join("")}
      </select></label>${dateField}</div><p class="journal-note">依購物清單的品名與重量試算蔬果批發價。實際支出以結帳為準。</p>`;
    if (key === "market") return `<div class="fields"><label>農產品名稱<input name="crop" required maxlength="30" pattern=".*\\S.*" value="馬鈴薯"></label>
      ${dateField}</div>`;
    return `<div class="request-url"><label>方法<input name="method" list="methods" value="GET" required pattern="[A-Za-z]+"></label>
      <datalist id="methods">${["GET", "POST", "PATCH", "PUT", "DELETE"].map(m => `<option>${m}</option>`).join("")}</datalist>
      <label>網址<input name="url" type="url" value="${echo}" required></label></div>
      <label>標頭（每行一組）<textarea name="headers" rows="2" placeholder="Accept: application/json"></textarea></label>
      <label>請求內容<textarea name="body" rows="3" placeholder='例如：{"food":"番茄"}'></textarea></label>
      <label>逾時秒數<input type="number" min="1" max="30" required name="timeout" value="15"></label>`;
  }

  function buildRequest(key, form, offset) {
    const data = new FormData(form);
    const req = { method: "GET", headers: {}, timeout: 30 };
    if (key === "online") {
      const keyword = data.get("keyword").trim();
      const params = new URLSearchParams({ dataset: "AWeirdDev/zh-tw-recipes-sm", config: "default", split: "train" });
      if (keyword) {
        if (!/^[\p{L}\p{N} ・-]+$/u.test(keyword)) throw new Error("請以文字或數字查詢菜名。");
        params.set("where", `"title" LIKE '%${keyword}%'`);
      }
      params.set("offset", offset);
      params.set("length", pageSize);
      req.url = `https://datasets-server.huggingface.co/${keyword ? "filter" : "rows"}?${params}`;
    } else if (key === "world") {
      const term = data.get("keyword").trim();
      const query = keywords.get(term) || term;
      if (/\p{Script=Han}/u.test(query)) throw new Error("這個中文關鍵字尚無對照，請改用英文菜名或選清單中的詞。");
      const endpoint = query ? `search.php?s=${encodeURIComponent(query)}` : "random.php";
      req.url = `https://www.themealdb.com/api/json/v1/1/${endpoint}`;
    } else if (key === "market" || key === "quote") {
      const [year, month, day] = data.get("date").split("-");
      const date = `${Number(year) - 1911}.${month}.${day}`;
      const filters = key === "quote" ? { MarketCode: data.get("market") } : { CropName: data.get("crop").trim() };
      const params = new URLSearchParams({ ...filters, Start_time: date, End_time: date });
      req.url = `https://data.moa.gov.tw/api/v1/AgriProductsTransType/?${params}`;
    } else {
      const url = new URL(data.get("url"));
      if (!["http:", "https:"].includes(url.protocol) || url.username || url.password) throw new Error("請輸入 HTTP 或 HTTPS 網址。");
      req.url = url.href;
      req.method = data.get("method").toUpperCase();
      req.timeout = Number(data.get("timeout"));
      const headers = new Headers();
      for (const line of data.get("headers").split("\n")) {
        if (!line.trim()) continue;
        const i = line.indexOf(":");
        if (i <= 0) throw new Error("標頭格式應為 名稱: 值，每行一組。");
        headers.append(line.slice(0, i).trim(), line.slice(i + 1).trim());
      }
      req.headers = Object.fromEntries(headers);
      if (data.get("body")) {
        if (["GET", "HEAD"].includes(req.method)) throw new Error("傳送內容請改用 POST 等方法。");
        req.body = data.get("body");
      }
    }
    return req;
  }

  function command(req) {
    const quote = text => `'${text.replaceAll("'", "''")}'`;
    const args = ["curl.exe", "-X", req.method, "--max-time", req.timeout];
    for (const [key, value] of Object.entries(req.headers)) args.push("-H", quote(`${key}: ${value}`));
    if (req.body) args.push("--data-raw", quote(req.body));
    return [...args, quote(req.url)].join(" ");
  }

  async function send(req, signal) {
    const url = new URL(req.url);
    const sources = ["https://data.moa.gov.tw", "https://datasets-server.huggingface.co", "https://www.themealdb.com", "https://httpbin.org", "https://postman-echo.com"];
    if (local && (sources.includes(url.origin) || (url.origin === location.origin && url.pathname === "/echo"))) {
      const response = await fetch("/api/request", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(req), signal });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || `HTTP ${response.status}`);
      const bytes = Uint8Array.from(atob(result.base64), c => c.charCodeAt(0));
      return { status: result.status, headers: result.headers, bytes, via: "Python MyCurl" };
    }
    const response = await fetch(req.url, { method: req.method, headers: req.headers, body: req.body, credentials: "omit", signal });
    return { status: response.status, headers: [...response.headers], bytes: new Uint8Array(await response.arrayBuffer()), via: "瀏覽器" };
  }

  function worldRecipe(meal) {
    const ingredients = [];
    for (let i = 1; i <= 20; i++) {
      const name = meal[`strIngredient${i}`]?.trim();
      if (name) ingredients.push({ name, unit: meal[`strMeasure${i}`]?.trim() || "" });
    }
    return {
      id: `mealdb:${meal.idMeal}`, title: meal.strMeal, ingredients, steps: meal.strInstructions,
      author: ["TheMealDB", meal.strArea, meal.strCategory].filter(Boolean).join("・"),
      url: meal.strSource || `https://www.themealdb.com/meal/${encodeURIComponent(meal.idMeal)}`,
      thumbnail: /^https:\/\/www\.themealdb\.com\/images\//.test(meal.strMealThumb) ? `${meal.strMealThumb}/preview` : "",
      video: /^https:\/\/(www\.youtube\.com|youtu\.be)\//.test(meal.strYoutube) ? meal.strYoutube : ""
    };
  }

  function onlineRecipe(row) {
    const source = /^https?:\/\//i.test(row.url) ? `<a href="${esc(row.url)}" target="_blank" rel="noopener noreferrer">原始食譜 ${icon("chevron")}</a>` : "";
    const video = row.video ? `<a href="${esc(row.video)}" target="_blank" rel="noopener noreferrer">教學影片 ${icon("chevron")}</a>` : "";
    return `<p>${esc(row.author || "作者未提供")}・${row.servings ? `${esc(row.servings)} 人份` : "份量未提供"}・${esc(row.cooking_time || "時間未提供")}</p>
      <ul class="ingredient-list">${(row.ingredients || []).map(item => `<li>${esc(item.name)} ${esc(item.unit || "")}</li>`).join("")}</ul>
      <p class="online-steps">${esc(row.steps || "未提供步驟，請參閱來源。")}</p><div class="recipe-sources">${source}${video}</div>`;
  }

  function onlineResults(target, result, offset, load, world) {
    const rows = world ? (result.meals || []).map(worldRecipe) : result.rows.map(item => ({ id: item.row_idx, ...item.row }));
    const total = world ? rows.length : result.num_rows_total;
    if (!rows.length) {
      target.textContent = "找不到相符的菜名，請換一個關鍵字。";
      return;
    }
    const liked = row => book.online.some(item => item.id === row.id);
    const heading = world ? `TheMealDB・找到 ${total} 道料理` : `Hugging Face 繁中食譜・第 ${offset + 1} – ${offset + rows.length} 筆，共 ${total} 筆`;
    target.innerHTML = `<p>${heading}</p>
      ${rows.map((row, index) => `<details ${total === 1 ? "open" : ""}><summary>
        ${row.thumbnail ? `<img loading="lazy" src="${esc(row.thumbnail)}" alt="" referrerpolicy="no-referrer">` : ""}${esc(row.title)}</summary>${onlineRecipe(row)}
        <div class="journal-actions"><button class="outline" data-like="${index}" aria-pressed="${liked(row)}">${liked(row) ? "取消收藏" : "收藏食譜"}</button>
        ${row.ingredients?.length ? `<button class="outline" data-buy="${index}">${icon("basket")}挑選食材</button>` : ""}</div></details>`).join("")}
      ${world ? "" : `<div class="journal-actions"><button class="outline" data-page="${offset - pageSize}" ${offset ? "" : "disabled"}>上一頁</button>
        <button class="outline" data-page="${offset + pageSize}" ${offset + pageSize >= total ? "disabled" : ""}>下一頁</button></div>`}`;
    target.onclick = event => {
      const button = event.target.closest("button");
      if (!button) return;
      if (button.dataset.page != null) return load(Number(button.dataset.page));
      if (button.dataset.buy != null) return openJournal("import", rows[button.dataset.buy]);
      if (button.dataset.like == null) return;
      const row = rows[button.dataset.like];
      if (liked(row)) book.online = book.online.filter(item => item.id !== row.id);
      else book.online.push(row);
      saveBook();
      button.textContent = storageWarning || (liked(row) ? "取消收藏" : "收藏食譜");
      button.setAttribute("aria-pressed", liked(row));
    };
  }

  function marketResults(target, result) {
    if (!result.Data?.length) {
      target.textContent = "查無當日交易資料，可能休市或品名不符。請試試其他日期或品名。";
      return;
    }
    target.innerHTML = `<p>農業部批發均價・新台幣／公斤${result.Next ? "（僅列第一頁）" : ""}</p>
      ${result.Data.map(row => `<div class="journal-row"><span>${esc(row.CropName)}<small>民國 ${esc(row.TransDate)}・${esc(row.MarketName)}</small></span>
        <strong>${Number(row.Avg_Price) > 0 ? money(Number(row.Avg_Price)) : "缺價"}</strong></div>`).join("")}`;
  }

  function shoppingEstimate(target, result) {
    // 選用固定品種的代號，並在每一列列出實際比對品名。多種品種不混算。
    const crops = new Map(Object.entries({ 馬鈴薯: "SC1", 花椰菜: "FB1", 青花菜: "FR1", 綠花椰菜: "FR1",
      青江菜: "LD1", 紅蘿蔔: "SB2", 胡蘿蔔: "SB2", 金針菇: "ME1", 小黃瓜: "FD1", 番茄: "FJ3",
      牛番茄: "FJ3", 洋蔥: "SD1", 蒜頭: "SG5" }));
    const grams = new Map(Object.entries({ 克: 1, 公克: 1, g: 1, 公斤: 1000, kg: 1000, 台斤: 600, 臺斤: 600 }));
    const prices = result.Data.filter(row => Number(row.Avg_Price) > 0 && Number(row.Trans_Quantity) > 0);
    const rows = book.shopping.map(item => {
      const code = crops.get(item.name);
      const price = prices.find(row => row.CropName === item.name || (code && row.CropCode === code));
      const title = `${esc(item.name)} ${item.qty} ${esc(item.unit)}`;
      if (!price) return `<div class="journal-row"><span>${title}</span><small>無對應行情</small></div>`;
      const factor = grams.get(item.unit.toLowerCase());
      const weight = factor ? roundQty(item.qty * factor) : "";
      return `<div class="quote-row"><div class="line"><strong>${title}</strong><output></output></div>
        <small>${esc(price.CropName)}・${money(Number(price.Avg_Price))}／公斤</small>
        <label>總重量（克）<input aria-label="${esc(item.name)}總重量（克）" type="number" inputmode="decimal" min="0.01" step="any"
          max="9999999999" data-price="${Number(price.Avg_Price)}" placeholder="輸入重量" value="${weight}"></label></div>`;
    });
    const { MarketName, TransDate } = result.Data[0];
    target.innerHTML = `<p>農業部・${esc(MarketName)}・民國 ${esc(TransDate)}</p>
      <p class="journal-note">核對品種後可調整重量。缺價或未填重量的品項不計入小計。${result.Next ? "行情只列第一頁。" : ""}</p>
      <div class="balance-card quote-total" role="status"></div>${rows.join("")}`;
    function calculate() {
      let cents = 0, count = 0;
      for (const input of target.querySelectorAll("[data-price]")) {
        const output = input.closest(".quote-row").querySelector("output");
        if (!input.value || !input.validity.valid) {
          output.textContent = "待填重量";
          continue;
        }
        const value = Math.round(input.valueAsNumber * Number(input.dataset.price) / 10);
        output.textContent = `約 ${money(value / 100)}`;
        cents += value;
        count++;
      }
      target.querySelector(".quote-total").textContent = count
        ? `批發價小計約 ${money(cents / 100)}（已估 ${count} / ${rows.length} 項）` : "目前沒有可計價的品項";
    }
    target.oninput = calculate;
    calculate();
  }

  function renderResponse(output, key, result, elapsed, offset, load) {
    const { status, bytes, via, headers } = result;
    const text = new TextDecoder().decode(bytes);
    const ok = status >= 200 && status < 300;
    let json;
    try { json = JSON.parse(text); } catch { /* 非 JSON 仍可檢視與下載 */ }
    output.innerHTML = `<p class="${ok ? "journal-success" : "journal-alert"}">${via}・HTTP ${status}・${elapsed} ms・${bytes.length.toLocaleString()} B</p>
      <div class="source-results"></div>
      <details ${key === "curl" || !ok ? "open" : ""}><summary>回應內容</summary><pre></pre></details>
      <details><summary>回應標頭</summary><pre>${esc(headers.map(pair => pair.join(": ")).join("\n"))}</pre></details>
      <button class="secondary" id="download">下載原始回應</button>`;
    const formatted = json == null ? text : JSON.stringify(json, null, 2);
    output.querySelector("pre").textContent = formatted.length > 60000 ? formatted.slice(0, 60000) + "\n…完整內容請下載" : formatted;
    output.querySelector("#download").onclick = () => {
      const link = document.createElement("a");
      link.href = URL.createObjectURL(new Blob([bytes]));
      link.download = `foodcurl.${json != null ? "json" : "bin"}`;
      link.click();
      setTimeout(() => URL.revokeObjectURL(link.href), 1000);
    };
    const target = output.querySelector(".source-results");
    if (!ok) target.textContent = `查詢失敗，伺服器回傳 HTTP ${status}。`;
    else if (key === "online" && Array.isArray(json?.rows)) onlineResults(target, json, offset, load, false);
    else if (key === "world" && json && "meals" in json) onlineResults(target, json, 0, load, true);
    else if (key === "quote" && json?.Data?.length) shoppingEstimate(target, json);
    else if ((key === "market" || key === "quote") && json) marketResults(target, json);
    else if (key !== "curl") target.textContent = "來源沒有回傳預期的資料，請檢查回應內容。";
  }

  $("#panel-body").addEventListener("click", event => {
    const button = event.target.closest("button");
    if (!button) return;
    const { savedOnline, removeOnline, buySaved } = button.dataset;
    if (buySaved != null) return openJournal("import", book.online[buySaved]);
    if (savedOnline != null) {
      const row = book.online[savedOnline];
      showPanel(row.title, `${onlineRecipe(row)}${row.ingredients?.length ? `<button class="primary" data-buy-saved="${savedOnline}">挑選食材</button>` : ""}
        <button class="secondary" data-panel="saved">回到我的收藏</button>`);
    }
    if (removeOnline != null) {
      book.online.splice(Number(removeOnline), 1);
      saveBook();
      showSaved();
    }
  });

  return function open(key, ingredient) {
    active?.abort();
    const quote = key === "quote";
    showPanel(quote ? "估算菜錢" : "MyCurl", `<div class="recipe-filters curl-tabs">${Object.entries(tabs).map(([id, label]) =>
      `<button data-panel="${id}" aria-pressed="${id === (quote ? "market" : key)}">${label}</button>`).join("")}</div>
      <form id="curl-form">${fields(key)}
        <p class="journal-note">${local ? key === "curl" ? "預設網址會回傳你送出的資料。自訂網站由瀏覽器依跨來源規則請求。" : "透過 Python MyCurl 取得公開資料。"
          : directNote}</p>
        <button class="primary">${icon("terminal")}${key === "curl" ? "送出請求" : quote ? "試算清單" : "查詢"}</button>
        ${key === "world" ? `<button type="button" class="secondary" id="random-recipe">${icon("shuffle")}隨機抽一道</button>` : ""}
        <details><summary>查看 curl 指令（PowerShell）</summary><pre id="curl-command"></pre></details>
      </form><div id="curl-output" aria-live="polite"></div>
      ${quote ? '<button class="secondary" data-panel="shopping">回購物清單</button>' : ""}`, true);
    $("#journal-home").hidden = false;
    const form = $("#curl-form");
    if (ingredient) form.elements.keyword.value = ingredient;
    const output = $("#curl-output");
    const submit = form.querySelector(".primary");
    const preview = $("#curl-command");
    const random = $("#random-recipe");
    if (random) random.onclick = () => {
      form.elements.keyword.value = "";
      form.requestSubmit();
    };
    function update() {
      try { preview.textContent = command(buildRequest(key, form, 0)); }
      catch (error) { preview.textContent = error.message; }
    }
    async function load(offset) {
      if (!form.reportValidity()) return;
      const controller = new AbortController();
      active = controller;
      let timer;
      try {
        const req = buildRequest(key, form, offset);
        preview.textContent = command(req);
        output.innerHTML = `<button type="button" class="secondary">正在查詢… 點此取消</button>`;
        output.querySelector("button").onclick = () => controller.abort();
        submit.disabled = true;
        if (random) random.disabled = true;
        timer = setTimeout(() => controller.abort(), req.timeout * 1000);
        const start = performance.now();
        const result = await send(req, controller.signal);
        if (form.isConnected) renderResponse(output, key, result, Math.round(performance.now() - start), offset, load);
      } catch (error) {
        const message = controller.signal.aborted ? "請求逾時或已取消。" : error.message === "Failed to fetch" ? "無法連線，請檢查網路、網址或網站的跨來源限制。" : error.message;
        output.innerHTML = `<p class="journal-alert" role="alert">${esc(message)}</p>`;
      } finally {
        clearTimeout(timer);
        submit.disabled = false;
        if (random) random.disabled = false;
        if (form.isConnected && panel.open) output.scrollIntoView({ block: "start" });
      }
    }
    form.oninput = update;
    form.onsubmit = event => { event.preventDefault(); load(0); };
    update();
  };
})();
