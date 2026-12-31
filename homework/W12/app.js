(() => {
  'use strict';

  const PARTS = [
    {
      id: 'front',
      title: '書前',
      chapters: ['preface'],
    },
    {
      id: 'part1',
      title: '第一部 · 大二日常的底層規劃邏輯',
      chapters: ['ch01', 'ch02'],
    },
    {
      id: 'part2',
      title: '第二部 · 食衣住行與家中小務',
      chapters: ['ch03', 'ch04', 'ch05', 'ch06'],
    },
    {
      id: 'part3',
      title: '第三部 · 金錢、人際與數位生活',
      chapters: ['ch07', 'ch08', 'ch09'],
    },
    {
      id: 'part4',
      title: '第四部 · 學業探索與未來卡位',
      chapters: ['ch10', 'ch11', 'ch12'],
    },
    {
      id: 'back',
      title: '附錄 · 模板、急救與總檢核',
      chapters: ['appendix', 'emergency', 'checklist', 'outline'],
    },
  ];

  const CHAPTERS = [
    {
      id: 'preface',
      file: '前言.md',
      num: '序',
      nav: '前言',
      title: '前言：這不是一本教你成功學的書',
      desc: '為什麼寫這本書、誰適合看、怎麼讀最省時間，以及外宿與通勤兩條閱讀路徑。',
    },
    {
      id: 'ch01',
      file: 'Ch01.md',
      num: '01',
      nav: '為什麼大二特別容易混亂？',
      title: '第 1 章：為什麼大二特別容易「看起來很忙，卻什麼都沒做好」？',
      desc: '學期倒推、deadline 卡死、預算拆帳，開學 30 分鐘設定，期中不爆。',
    },
    {
      id: 'ch02',
      file: 'Ch02.md',
      num: '02',
      nav: '能量、作息與注意力管理',
      title: '第 2 章：能量、作息與注意力管理',
      desc: '找出高低腦力時段、空堂利用、防熬夜 SOP 與期中期末緩衝設計。',
    },
    {
      id: 'ch03',
      file: 'Ch03.md',
      num: '03',
      nav: '居住與室友磨合',
      title: '第 3 章：居住與室友磨合',
      desc: '租屋總成本、看屋 15 項、簽約地雷、合租公約與衝突腳本。',
    },
    {
      id: 'ch04',
      file: 'Ch04.md',
      num: '04',
      nav: '家中小務與生活用品紀錄',
      title: '第 4 章：家中小務與生活用品紀錄（SOP 加碼章）',
      desc: '家務頻率、洗衣 SOP、冰箱清理、庫存採買與帳單行事曆，全書最厚。',
    },
    {
      id: 'ch05',
      file: 'Ch05.md',
      num: '05',
      nav: '三餐、外食與健康維持',
      title: '第 5 章：三餐、外食與健康維持',
      desc: '外食記帳抓兇手、少洗鍋備餐、外食搭配與就醫保險流程。',
    },
    {
      id: 'ch06',
      file: 'Ch06.md',
      num: '06',
      nav: '交通與採買循環',
      title: '第 6 章：交通與採買循環',
      desc: '機車保養、通勤雨天備案、網購冷靜期與二手買賣避坑。',
    },
    {
      id: 'ch07',
      file: 'Ch07.md',
      num: '07',
      nav: '生活費、打工與存錢',
      title: '第 7 章：生活費、打工與存錢',
      desc: '生活費四袋法、打工時數上限、訂閱分期陷阱與緊急預備金。',
    },
    {
      id: 'ch08',
      file: 'Ch08.md',
      num: '08',
      nav: '社團、感情與社交邊界',
      title: '第 8 章：社團、感情與社交邊界',
      desc: '接幹 5 問、婉拒與分工、感情節奏、借錢 SOP 與求助流程。',
    },
    {
      id: 'ch09',
      file: 'Ch09.md',
      num: '09',
      nav: '雲端、筆記與防詐個資',
      title: '第 9 章：雲端、筆記與防詐個資',
      desc: '檔案命名、雲端備份、密碼 2FA 與租屋打工網購防詐 9 招。',
    },
    {
      id: 'ch10',
      file: 'Ch10.md',
      num: '10',
      nav: '課表、分組報告與考前衝刺',
      title: '第 10 章：課表、分組報告與考前衝刺',
      desc: '選課打分、分組防雷止損、考前 3 週倒數與 GPA 急救。',
    },
    {
      id: 'ch11',
      file: 'Ch11.md',
      num: '11',
      nav: '窮遊、營隊、競賽與技能試錯',
      title: '第 11 章：窮遊、營隊、競賽與技能試錯',
      desc: '預算旅行、防崩潰行程與低成本試錯，大二不試大三沒時間。',
    },
    {
      id: 'ch12',
      file: 'Ch12.md',
      num: '12',
      nav: '實習、證照與出路預備',
      title: '第 12 章：大二下到暑假的實習、證照與出路預備',
      desc: '優勢盤點、第一份作品、實習證照與暑假三選一。',
    },
    {
      id: 'appendix',
      file: '附錄-模板庫.md',
      num: '附',
      nav: '模板庫（22 張表）',
      title: '附錄：22 張可直接複製表格庫',
      desc: '22 張可直接複製的表格與填寫範例，貼到 Notion／Excel 就能用。',
    },
    {
      id: 'emergency',
      file: '緊急求助-電話流程卡.md',
      num: '急',
      nav: '緊急求助電話流程卡',
      title: '緊急求助：電話＋流程一頁卡',
      desc: '電話與處理流程一頁卡，可列印貼在門上，半夜出事不用整本書翻找。',
    },
    {
      id: 'checklist',
      file: '一頁紙總檢核.md',
      num: '檢',
      nav: '一頁紙總檢核',
      title: '大學生生活一頁紙總檢核',
      desc: '週日 15 分鐘檢核與半夜急救卡，一頁看完。',
    },
    {
      id: 'outline',
      file: '全書大綱.md',
      num: '綱',
      nav: '全書大綱',
      title: '全書大綱（小節級）',
      desc: '小節級完整大綱、每章產出與常踩雷對照，快速掌握全貌。',
    },
  ];

  const CHAPTER_MAP = new Map(CHAPTERS.map((c) => [c.id, c]));
  const FILE_TO_ID = new Map(CHAPTERS.map((c) => [c.file, c.id]));
  const TOTAL = CHAPTERS.length;

  const KEYS = {
    theme: 'w12-theme-v1',
    font: 'w12-font-v1',
    read: 'w12-read-v1',
    last: 'w12-last-v1',
    bookmarks: 'w12-bookmarks-v1',
    checks: 'w12-checks-v1',
  };

  const HOME_TITLE = '大二生活規劃書｜把混亂日常變成可控系統的行動手冊';

  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));

  function storageGet(key, fallback) {
    try {
      const raw = window.localStorage.getItem(key);
      return raw === null ? fallback : JSON.parse(raw);
    } catch (error) {
      return fallback;
    }
  }

  function storageSet(key, value) {
    try {
      window.localStorage.setItem(key, JSON.stringify(value));
    } catch (error) {
      /* storage may be unavailable in private mode */
    }
  }

  function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, (char) => {
      switch (char) {
        case '&': return '&amp;';
        case '<': return '&lt;';
        case '>': return '&gt;';
        case '"': return '&quot;';
        default: return '&#39;';
      }
    });
  }

  function escapeRegExp(value) {
    return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }

  function prefersReducedMotion() {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }

  function clamp(value, min, max) {
    return Math.min(max, Math.max(min, value));
  }

  const els = {
    body: document.body,
    progressBar: $('#progressBar'),
    menuBtn: $('#menuBtn'),
    sidebar: $('#sidebar'),
    overlay: $('#overlay'),
    bookNav: $('#bookNav'),
    readSummaryText: $('#readSummaryText'),
    readSummaryBar: $('#readSummaryBar'),
    bookmarkList: $('#bookmarkList'),
    bookmarkItems: $('#bookmarkItems'),
    homeView: $('#homeView'),
    readerView: $('#readerView'),
    chapterGrid: $('#chapterGrid'),
    chapterKicker: $('#chapterKicker'),
    readingMeta: $('#readingMeta'),
    checkStatus: $('#checkStatus'),
    bookmarkBtn: $('#bookmarkBtn'),
    shareBtn: $('#shareBtn'),
    printBtn: $('#printBtn'),
    chapterContent: $('#chapterContent'),
    mobileToc: $('#mobileToc'),
    mobileTocList: $('#mobileTocList'),
    tocRail: $('#tocRail'),
    tocList: $('#tocList'),
    pager: $('#pager'),
    searchOpen: $('#searchOpen'),
    heroSearch: $('#heroSearch'),
    searchDialog: $('#searchDialog'),
    searchInput: $('#searchInput'),
    searchClose: $('#searchClose'),
    searchStatus: $('#searchStatus'),
    searchResults: $('#searchResults'),
    themeToggle: $('#themeToggle'),
    fontDown: $('#fontDown'),
    fontUp: $('#fontUp'),
    continueBtn: $('#continueBtn'),
    toTop: $('#toTop'),
    toast: $('#toast'),
  };

  const rawRead = storageGet(KEYS.read, []);
  const rawBookmarks = storageGet(KEYS.bookmarks, []);
  const readSet = new Set(Array.isArray(rawRead) ? rawRead.filter((id) => CHAPTER_MAP.has(id)) : []);
  const bookmarks = new Set(Array.isArray(rawBookmarks) ? rawBookmarks.filter((id) => CHAPTER_MAP.has(id)) : []);
  let checks = storageGet(KEYS.checks, {});
  if (!checks || typeof checks !== 'object' || Array.isArray(checks)) {
    checks = {};
  }

  const state = {
    currentId: null,
    cache: new Map(),
    pendingLoads: new Map(),
    lastId: CHAPTER_MAP.has(storageGet(KEYS.last, null)) ? storageGet(KEYS.last, null) : null,
    pendingQuery: '',
    searchIndex: null,
    searchIndexPromise: null,
    searchResults: [],
    activeResult: -1,
    searchSeq: 0,
  };

  let fontSize = clamp(Number(storageGet(KEYS.font, 17)) || 17, 15, 22);

  /* ---------- Theme ---------- */

  function setTheme(theme) {
    const next = theme === 'dark' ? 'dark' : 'light';
    document.documentElement.dataset.theme = next;
    els.themeToggle.setAttribute('aria-label', next === 'dark' ? '切換淺色模式' : '切換深色模式');
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) {
      meta.setAttribute('content', next === 'dark' ? '#111512' : '#1f6f5c');
    }
  }

  function initTheme() {
    const saved = storageGet(KEYS.theme, null);
    const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    setTheme(saved || (prefersDark ? 'dark' : 'light'));
    els.themeToggle.addEventListener('click', () => {
      const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
      setTheme(next);
      storageSet(KEYS.theme, next);
    });
  }

  /* ---------- Font size ---------- */

  function applyFontSize() {
    document.documentElement.style.setProperty('--reader-font', `${fontSize}px`);
    els.fontDown.disabled = fontSize <= 15;
    els.fontUp.disabled = fontSize >= 22;
    els.fontDown.title = `目前字級 ${fontSize}px`;
    els.fontUp.title = `目前字級 ${fontSize}px`;
  }

  function initFontSize() {
    applyFontSize();
    els.fontDown.addEventListener('click', () => {
      fontSize = clamp(fontSize - 1, 15, 22);
      applyFontSize();
      storageSet(KEYS.font, fontSize);
    });
    els.fontUp.addEventListener('click', () => {
      fontSize = clamp(fontSize + 1, 15, 22);
      applyFontSize();
      storageSet(KEYS.font, fontSize);
    });
  }

  /* ---------- Toast ---------- */

  let toastTimer = null;

  function showToast(message) {
    els.toast.textContent = message;
    els.toast.classList.add('is-visible');
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => {
      els.toast.classList.remove('is-visible');
    }, 2600);
  }

  /* ---------- Navigation & home ---------- */

  function buildNav() {
    els.bookNav.innerHTML = PARTS.map((part) => {
      const links = part.chapters.map((id) => {
        const chapter = CHAPTER_MAP.get(id);
        return `
          <a class="nav-link" href="#/${chapter.id}" data-id="${chapter.id}">
            <span class="nav-num">${escapeHtml(chapter.num)}</span>
            <span class="nav-label">${escapeHtml(chapter.nav)}</span>
            <span class="nav-state" aria-hidden="true"></span>
          </a>`;
      }).join('');
      return `
        <div class="nav-group">
          <p class="nav-group-title">${escapeHtml(part.title)}</p>
          <div class="nav-group-links">${links}</div>
        </div>`;
    }).join('');
  }

  function buildHome() {
    els.chapterGrid.innerHTML = PARTS.map((part) => {
      const cards = part.chapters.map((id) => {
        const chapter = CHAPTER_MAP.get(id);
        return `
          <a class="chapter-card" href="#/${chapter.id}">
            <span class="card-num" aria-hidden="true">${escapeHtml(chapter.num)}</span>
            <div class="chapter-card-body">
              <h4>${escapeHtml(chapter.title)}</h4>
              <p>${escapeHtml(chapter.desc)}</p>
            </div>
          </a>`;
      }).join('');
      return `
        <section class="part-block">
          <h3 class="part-title">${escapeHtml(part.title)}</h3>
          <div class="chapter-cards">${cards}</div>
        </section>`;
    }).join('');
  }

  function updateNavState() {
    $$('.nav-link', els.bookNav).forEach((link) => {
      const id = link.dataset.id;
      link.classList.toggle('is-active', id === state.currentId);
      link.classList.toggle('is-read', readSet.has(id));
      const stateEl = $('.nav-state', link);
      const icons = [];
      if (bookmarks.has(id)) {
        icons.push('<svg class="icon nav-star"><use href="#i-bookmark"/></svg>');
      }
      if (readSet.has(id)) {
        icons.push('<svg class="icon nav-check"><use href="#i-check"/></svg>');
      }
      stateEl.innerHTML = icons.join('');
    });
  }

  function updateReadSummary() {
    const readCount = CHAPTERS.filter((c) => readSet.has(c.id)).length;
    els.readSummaryText.textContent = `已讀 ${readCount} / ${TOTAL} 章`;
    els.readSummaryBar.style.width = `${((readCount / TOTAL) * 100).toFixed(1)}%`;
  }

  function renderBookmarkList() {
    const items = CHAPTERS.filter((c) => bookmarks.has(c.id));
    els.bookmarkList.hidden = items.length === 0;
    els.bookmarkItems.innerHTML = items.map((chapter) => `
      <button type="button" class="bookmark-item" data-id="${chapter.id}">
        <svg class="icon" aria-hidden="true"><use href="#i-bookmark"/></svg>
        <span>${escapeHtml(chapter.nav)}</span>
      </button>`).join('');
  }

  function updateContinueBtn() {
    const chapter = state.lastId ? CHAPTER_MAP.get(state.lastId) : null;
    els.continueBtn.hidden = !chapter;
    if (chapter) {
      els.continueBtn.setAttribute('href', `#/${chapter.id}`);
      els.continueBtn.textContent = `繼續閱讀：${chapter.nav}`;
    }
  }

  function updateBookmarkButton() {
    const on = Boolean(state.currentId && bookmarks.has(state.currentId));
    els.bookmarkBtn.classList.toggle('is-active', on);
    els.bookmarkBtn.setAttribute('aria-pressed', String(on));
    $('span', els.bookmarkBtn).textContent = on ? '已加入書籤' : '加入書籤';
  }

  function markRead(id) {
    if (!CHAPTER_MAP.has(id) || readSet.has(id)) return;
    readSet.add(id);
    storageSet(KEYS.read, Array.from(readSet));
    updateNavState();
    updateReadSummary();
  }

  /* ---------- Mobile sidebar ---------- */

  function openNav() {
    els.body.classList.add('nav-open');
    els.overlay.hidden = false;
    els.menuBtn.setAttribute('aria-expanded', 'true');
    els.menuBtn.setAttribute('aria-label', '關閉目錄');
  }

  function closeNav() {
    els.body.classList.remove('nav-open');
    els.overlay.hidden = true;
    els.menuBtn.setAttribute('aria-expanded', 'false');
    els.menuBtn.setAttribute('aria-label', '開啟目錄');
  }

  /* ---------- Chapter loading & rendering ---------- */

  function extractPlain(root) {
    const clone = root.cloneNode(true);
    clone.querySelectorAll('br').forEach((node) => node.replaceWith('\n'));
    clone.querySelectorAll('td, th').forEach((node) => node.append('  '));
    clone.querySelectorAll('p, li, tr, h1, h2, h3, h4, blockquote, div').forEach((node) => node.append('\n'));
    return (clone.textContent || '')
      .replace(/[ \t]+/g, ' ')
      .replace(/\s*\n\s*/g, ' ')
      .replace(/ {2,}/g, ' ')
      .trim();
  }

  function parseChapter(chapter, markdown) {
    const rendered = window.marked.parse(markdown, { gfm: true, breaks: false });
    const container = document.createElement('div');
    container.innerHTML = rendered;

    container.querySelectorAll('table').forEach((table) => {
      const wrapper = document.createElement('div');
      wrapper.className = 'table-wrap';
      table.parentNode.insertBefore(wrapper, table);
      wrapper.appendChild(table);
    });

    const headings = [];
    container.querySelectorAll('h2, h3').forEach((heading, index) => {
      const id = `sec-${index + 1}`;
      heading.id = id;
      headings.push({
        id,
        text: heading.textContent.trim(),
        level: heading.tagName === 'H2' ? 2 : 3,
      });
    });

    const h1 = container.querySelector('h1');
    const plain = extractPlain(container);
    const words = plain.replace(/\s/g, '').length;

    return {
      markdown,
      html: container.innerHTML,
      h1: h1 ? h1.textContent.trim() : chapter.title,
      headings,
      plain,
      words,
      minutes: Math.max(1, Math.round(words / 400)),
    };
  }

  async function getChapterData(chapter) {
    if (state.cache.has(chapter.id)) return state.cache.get(chapter.id);
    if (state.pendingLoads.has(chapter.id)) return state.pendingLoads.get(chapter.id);

    const promise = (async () => {
      const response = await fetch(encodeURI(chapter.file), { cache: 'no-cache' });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const markdown = await response.text();
      const data = parseChapter(chapter, markdown);
      state.cache.set(chapter.id, data);
      return data;
    })();

    state.pendingLoads.set(chapter.id, promise);
    try {
      return await promise;
    } finally {
      state.pendingLoads.delete(chapter.id);
    }
  }

  function renderToc(headings) {
    const html = headings.map((heading) => `
      <button type="button" class="toc-link${heading.level === 3 ? ' is-sub' : ''}" data-target="${heading.id}">
        ${escapeHtml(heading.text)}
      </button>`).join('');
    els.tocList.innerHTML = html;
    els.mobileTocList.innerHTML = html;
    els.tocRail.hidden = headings.length === 0;
    els.mobileToc.hidden = headings.length < 2;
    els.mobileToc.open = false;
  }

  function renderPager(id) {
    const index = CHAPTERS.findIndex((c) => c.id === id);
    const prev = CHAPTERS[index - 1];
    const next = CHAPTERS[index + 1];
    els.pager.innerHTML = `
      ${prev
        ? `<a class="pager-link is-prev" href="#/${prev.id}"><span>← 上一章</span><strong>${escapeHtml(prev.title)}</strong></a>`
        : '<span class="pager-link is-prev is-empty" aria-hidden="true"></span>'}
      ${next
        ? `<a class="pager-link is-next" href="#/${next.id}"><span>下一章 →</span><strong>${escapeHtml(next.title)}</strong></a>`
        : '<span class="pager-link is-next is-empty" aria-hidden="true"></span>'}`;
  }

  function updateCheckStatus() {
    const boxes = $$('input[data-check-key]', els.chapterContent);
    if (!boxes.length) {
      els.checkStatus.hidden = true;
      els.checkStatus.textContent = '';
      return;
    }
    els.checkStatus.hidden = false;
    const done = boxes.filter((box) => box.checked).length;
    els.checkStatus.textContent = `本章檢核 ${done}/${boxes.length}`;
  }

  function highlightQuery(root, query) {
    const terms = query.trim().split(/\s+/).filter(Boolean);
    if (!terms.length) return 0;
    terms.sort((a, b) => b.length - a.length);
    const pattern = new RegExp(terms.map(escapeRegExp).join('|'), 'gi');

    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
      acceptNode(node) {
        if (!node.nodeValue || !node.nodeValue.trim()) return NodeFilter.FILTER_REJECT;
        const parent = node.parentElement;
        if (parent && parent.closest('script, style, mark, button, textarea')) {
          return NodeFilter.FILTER_REJECT;
        }
        return NodeFilter.FILTER_ACCEPT;
      },
    });

    const textNodes = [];
    while (walker.nextNode()) textNodes.push(walker.currentNode);

    let total = 0;
    textNodes.forEach((node) => {
      const text = node.nodeValue;
      pattern.lastIndex = 0;
      if (!pattern.test(text)) return;
      pattern.lastIndex = 0;

      const fragment = document.createDocumentFragment();
      let lastIndex = 0;
      let match;
      while ((match = pattern.exec(text)) !== null) {
        if (match[0] === '') {
          pattern.lastIndex += 1;
          continue;
        }
        if (match.index > lastIndex) {
          fragment.appendChild(document.createTextNode(text.slice(lastIndex, match.index)));
        }
        const mark = document.createElement('mark');
        mark.className = 'search-hit';
        mark.textContent = match[0];
        fragment.appendChild(mark);
        lastIndex = match.index + match[0].length;
        total += 1;
      }
      if (lastIndex < text.length) {
        fragment.appendChild(document.createTextNode(text.slice(lastIndex)));
      }
      node.parentNode.replaceChild(fragment, node);
    });

    return total;
  }

  function renderChapter(chapter, data) {
    const part = PARTS.find((p) => p.chapters.includes(chapter.id));
    els.chapterKicker.textContent = part ? part.title : '大二生活規劃書';

    els.chapterContent.innerHTML = data.html;
    const content = els.chapterContent;

    content.querySelectorAll('a[href]').forEach((link) => {
      const href = link.getAttribute('href') || '';
      if (/^(https?:)?\/\//i.test(href) || /^mailto:/i.test(href)) {
        link.target = '_blank';
        link.rel = 'noopener noreferrer';
        return;
      }
      if (href.startsWith('#')) return;

      const file = href.split('#')[0].replace(/^\.\//, '');
      let decoded = file;
      try {
        decoded = decodeURIComponent(file);
      } catch (error) {
        /* keep raw file name */
      }
      const targetId = FILE_TO_ID.get(file) || FILE_TO_ID.get(decoded);
      if (targetId) {
        link.setAttribute('href', `#/${targetId}`);
      } else {
        link.target = '_blank';
        link.rel = 'noopener noreferrer';
      }
    });

    content.querySelectorAll('input[type="checkbox"]').forEach((box, index) => {
      const key = `${chapter.id}:${index}`;
      box.removeAttribute('disabled');
      box.disabled = false;
      box.dataset.checkKey = key;
      if (Object.prototype.hasOwnProperty.call(checks, key)) {
        box.checked = Boolean(checks[key]);
      }
    });

    renderToc(data.headings);
    updateCheckStatus();

    els.readingMeta.textContent = `約 ${data.minutes} 分鐘 · ${data.words.toLocaleString('zh-Hant')} 字`;
    renderPager(chapter.id);
    document.title = `${data.h1 || chapter.title}｜大二生活規劃書`;

    updateBookmarkButton();
    updateNavState();
    updateReadSummary();

    if (state.pendingQuery) {
      const query = state.pendingQuery;
      state.pendingQuery = '';
      const count = highlightQuery(content, query);
      if (count > 0) {
        const first = $('mark.search-hit', content);
        if (first) {
          window.requestAnimationFrame(() => {
            first.scrollIntoView({
              behavior: prefersReducedMotion() ? 'auto' : 'smooth',
              block: 'center',
            });
          });
        }
        showToast(`已在〈${chapter.nav}〉標記 ${count} 處「${query}」`);
      }
    }

    window.requestAnimationFrame(syncScrollUI);
  }

  function openChapter(id, options = {}) {
    const chapter = CHAPTER_MAP.get(id);
    if (!chapter) {
      showHome();
      return;
    }

    const isNewChapter = state.currentId !== id || options.force;
    state.currentId = id;
    state.lastId = id;
    storageSet(KEYS.last, id);

    els.body.classList.remove('is-home');
    closeNav();
    els.homeView.hidden = true;
    els.readerView.hidden = false;

    updateNavState();
    updateReadSummary();
    updateBookmarkButton();

    if (!isNewChapter) return;

    if (options.scroll !== false) {
      window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
    }
    state.pendingQuery = options.query || state.pendingQuery || '';

    const cached = state.cache.get(chapter.id);
    if (cached) {
      renderChapter(chapter, cached);
      return;
    }

    els.chapterContent.setAttribute('aria-busy', 'true');
    els.chapterContent.innerHTML = '<div class="loading-state">正在載入本章內容…</div>';
    els.tocRail.hidden = true;
    els.mobileToc.hidden = true;
    els.pager.innerHTML = '';
    els.checkStatus.hidden = true;
    els.readingMeta.textContent = '載入中…';

    getChapterData(chapter)
      .then((data) => {
        if (state.currentId !== chapter.id) return;
        els.chapterContent.removeAttribute('aria-busy');
        renderChapter(chapter, data);
      })
      .catch(() => {
        if (state.currentId !== chapter.id) return;
        els.chapterContent.removeAttribute('aria-busy');
        els.chapterContent.innerHTML = `
          <div class="error-state">
            <p>本章內容載入失敗，請確認網路連線後再試一次。</p>
            <button type="button" class="btn btn-primary" id="retryLoad">重新載入</button>
          </div>`;
        els.readingMeta.textContent = '';
        const retry = $('#retryLoad', els.chapterContent);
        if (retry) {
          retry.addEventListener('click', () => {
            state.cache.delete(chapter.id);
            openChapter(chapter.id, { force: true });
          });
        }
      });
  }

  function showHome() {
    state.currentId = null;
    state.pendingQuery = '';
    els.body.classList.add('is-home');
    closeNav();
    els.homeView.hidden = false;
    els.readerView.hidden = true;
    els.progressBar.style.width = '0%';
    document.title = HOME_TITLE;
    updateContinueBtn();
    updateNavState();
    syncScrollUI();
  }

  function currentRoute() {
    const raw = window.location.hash.replace(/^#\/?/, '');
    try {
      return decodeURIComponent(raw);
    } catch (error) {
      return raw;
    }
  }

  function handleRoute() {
    const id = currentRoute();
    if (id && CHAPTER_MAP.has(id)) {
      openChapter(id);
      return;
    }
    if (id) {
      window.history.replaceState(null, '', '#/');
    }
    showHome();
  }

  /* ---------- Scroll UI ---------- */

  function updateActiveToc() {
    const links = $$('.toc-link');
    if (!links.length) return;
    const headings = $$('#chapterContent h2, #chapterContent h3');
    if (!headings.length) {
      links.forEach((link) => link.classList.remove('is-active'));
      return;
    }
    const headerHeight = parseInt(getComputedStyle(document.documentElement).getPropertyValue('--header-h'), 10) || 64;
    const offset = headerHeight + 128;
    let activeId = headings[0].id;
    headings.forEach((heading) => {
      if (heading.getBoundingClientRect().top <= offset) activeId = heading.id;
    });
    links.forEach((link) => {
      link.classList.toggle('is-active', link.dataset.target === activeId);
    });
  }

  function syncScrollUI() {
    const doc = document.documentElement;
    const max = doc.scrollHeight - window.innerHeight;
    const progress = max <= 0 ? 1 : clamp(window.scrollY / max, 0, 1);

    if (state.currentId) {
      els.progressBar.style.width = `${(progress * 100).toFixed(1)}%`;
      if (progress >= 0.9) markRead(state.currentId);
      updateActiveToc();
    }

    els.toTop.hidden = window.scrollY < 480;
  }

  let scrollFrame = null;

  function onScroll() {
    if (scrollFrame !== null) return;
    scrollFrame = window.requestAnimationFrame(() => {
      scrollFrame = null;
      syncScrollUI();
    });
  }

  /* ---------- Search ---------- */

  async function ensureSearchIndex() {
    if (state.searchIndex) return state.searchIndex;
    if (state.searchIndexPromise) return state.searchIndexPromise;

    state.searchIndexPromise = (async () => {
      const entries = await Promise.all(CHAPTERS.map(async (chapter) => {
        const data = await getChapterData(chapter);
        return {
          chapter,
          plain: data.plain,
          plainLower: data.plain.toLowerCase(),
          titleLower: (data.h1 || chapter.title).toLowerCase(),
        };
      }));
      state.searchIndex = entries;
      return entries;
    })().catch((error) => {
      state.searchIndexPromise = null;
      throw error;
    });

    return state.searchIndexPromise;
  }

  function highlightEscaped(text, terms) {
    if (!terms.length) return escapeHtml(text);
    const pattern = new RegExp(`(${terms.map(escapeRegExp).sort((a, b) => b.length - a.length).join('|')})`, 'gi');
    return text.split(pattern).map((part, index) => {
      if (index % 2 === 1) return `<mark>${escapeHtml(part)}</mark>`;
      return escapeHtml(part);
    }).join('');
  }

  function makeSnippet(text, terms, radius = 44) {
    const lower = text.toLowerCase();
    let pos = -1;
    terms.forEach((term) => {
      const found = lower.indexOf(term);
      if (found >= 0 && (pos === -1 || found < pos)) pos = found;
    });
    if (pos < 0) pos = 0;
    const start = Math.max(0, pos - radius);
    const end = Math.min(text.length, pos + radius + 40);
    const snippet = `${start > 0 ? '…' : ''}${text.slice(start, end)}${end < text.length ? '…' : ''}`;
    return highlightEscaped(snippet, terms);
  }

  function countOccurrences(haystack, needle) {
    let count = 0;
    let index = 0;
    while ((index = haystack.indexOf(needle, index)) !== -1) {
      count += 1;
      index += needle.length;
    }
    return count;
  }

  function setActiveResult(index) {
    const buttons = $$('.search-result', els.searchResults);
    if (!buttons.length) return;
    state.activeResult = (index + buttons.length) % buttons.length;
    buttons.forEach((button, i) => {
      const active = i === state.activeResult;
      button.classList.toggle('is-active', active);
      button.setAttribute('aria-selected', String(active));
      if (active) button.scrollIntoView({ block: 'nearest' });
    });
  }

  async function runSearch(rawQuery) {
    const query = rawQuery.trim();
    const seq = ++state.searchSeq;
    state.searchResults = [];
    state.activeResult = -1;
    els.searchResults.innerHTML = '';

    if (!query) {
      els.searchStatus.textContent = '輸入關鍵字，例如「租屋」、「洗衣」、「生活費」、「防詐」。';
      return;
    }

    let index;
    try {
      index = await ensureSearchIndex();
    } catch (error) {
      if (seq !== state.searchSeq) return;
      els.searchStatus.textContent = '搜尋索引建立失敗，請確認網路連線後重新開啟搜尋。';
      return;
    }
    if (seq !== state.searchSeq) return;

    const lowerQuery = query.toLowerCase();
    const terms = lowerQuery.split(/\s+/).filter(Boolean);
    const results = [];

    index.forEach((entry, order) => {
      if (!terms.every((term) => entry.plainLower.includes(term) || entry.titleLower.includes(term))) return;
      let score = entry.titleLower.includes(lowerQuery) ? 12 : 0;
      terms.forEach((term) => {
        if (entry.titleLower.includes(term)) score += 5;
        score += Math.min(24, countOccurrences(entry.plainLower, term));
      });
      if (score <= 0) return;
      results.push({ entry, score, order });
    });

    results.sort((a, b) => b.score - a.score || a.order - b.order);
    state.searchResults = results;

    els.searchStatus.textContent = results.length
      ? `找到 ${results.length} 個章節符合「${query}」`
      : `找不到「${query}」`;

    if (!results.length) {
      els.searchResults.innerHTML = `
        <div class="search-empty">
          換個關鍵字試試，例如「租屋」、「洗衣」、「生活費」、「社團」或「防詐」。
        </div>`;
      return;
    }

    els.searchResults.innerHTML = results.slice(0, 40).map((result, i) => {
      const chapter = result.entry.chapter;
      return `
        <button type="button" class="search-result" role="option" aria-selected="false" data-index="${i}">
          <span class="search-result-head">
            <span class="search-result-tag">${escapeHtml(chapter.num)}</span>
            <strong>${escapeHtml(chapter.title)}</strong>
          </span>
          <p>${makeSnippet(result.entry.plain, terms)}</p>
        </button>`;
    }).join('');

    state.activeResult = 0;
    const first = $('.search-result', els.searchResults);
    if (first) {
      first.classList.add('is-active');
      first.setAttribute('aria-selected', 'true');
    }
  }

  function openSearch() {
    if (!els.searchDialog.open) {
      els.searchDialog.showModal();
    }
    const initial = els.searchInput.value.trim();
    if (initial) {
      runSearch(initial);
    } else {
      els.searchStatus.textContent = '輸入關鍵字，例如「租屋」、「洗衣」、「生活費」、「防詐」。';
    }
    ensureSearchIndex().catch(() => {});
    window.setTimeout(() => els.searchInput.focus(), 30);
  }

  function closeSearch() {
    if (els.searchDialog.open) els.searchDialog.close();
  }

  function openSearchResult(resultIndex) {
    const result = state.searchResults[resultIndex];
    if (!result) return;
    const chapter = result.entry.chapter;
    const query = els.searchInput.value.trim();
    closeSearch();

    if (state.currentId === chapter.id) {
      state.pendingQuery = query;
      const data = state.cache.get(chapter.id);
      if (data) {
        renderChapter(chapter, data);
      } else {
        openChapter(chapter.id);
      }
      return;
    }

    state.pendingQuery = query;
    window.location.hash = `#/${chapter.id}`;
  }

  /* ---------- Events ---------- */

  function bindEvents() {
    window.addEventListener('hashchange', handleRoute);
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);

    els.menuBtn.addEventListener('click', () => {
      if (els.body.classList.contains('nav-open')) closeNav();
      else openNav();
    });
    els.overlay.addEventListener('click', closeNav);

    els.bookNav.addEventListener('click', (event) => {
      if (event.target.closest('.nav-link')) closeNav();
    });
    els.bookmarkItems.addEventListener('click', (event) => {
      const button = event.target.closest('.bookmark-item');
      if (!button) return;
      closeNav();
      const target = `#/${button.dataset.id}`;
      if (window.location.hash === target) {
        if (state.currentId) renderFromCache(button.dataset.id);
      } else {
        window.location.hash = target;
      }
    });

    els.chapterContent.addEventListener('change', (event) => {
      const box = event.target.closest('input[type="checkbox"][data-check-key]');
      if (!box) return;
      checks[box.dataset.checkKey] = box.checked;
      storageSet(KEYS.checks, checks);
      updateCheckStatus();
    });

    [els.tocList, els.mobileTocList].forEach((container) => {
      container.addEventListener('click', (event) => {
        const button = event.target.closest('.toc-link');
        if (!button) return;
        const heading = document.getElementById(button.dataset.target);
        if (heading) {
          heading.scrollIntoView({
            behavior: prefersReducedMotion() ? 'auto' : 'smooth',
            block: 'start',
          });
        }
        els.mobileToc.open = false;
      });
    });

    els.bookmarkBtn.addEventListener('click', () => {
      if (!state.currentId) return;
      const id = state.currentId;
      if (bookmarks.has(id)) {
        bookmarks.delete(id);
        showToast('已移除書籤');
      } else {
        bookmarks.add(id);
        showToast('已加入書籤');
      }
      storageSet(KEYS.bookmarks, Array.from(bookmarks));
      renderBookmarkList();
      updateNavState();
      updateBookmarkButton();
    });

    els.shareBtn.addEventListener('click', async () => {
      const ok = await copyText(window.location.href);
      showToast(ok ? '已複製本章連結' : '複製失敗，請手動複製網址列');
    });

    els.printBtn.addEventListener('click', () => window.print());

    els.toTop.addEventListener('click', () => {
      window.scrollTo({ top: 0, behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
    });

    els.searchOpen.addEventListener('click', openSearch);
    els.heroSearch.addEventListener('click', openSearch);
    els.searchClose.addEventListener('click', closeSearch);

    els.searchDialog.addEventListener('click', (event) => {
      if (event.target === els.searchDialog) closeSearch();
    });

    let searchTimer = null;
    els.searchInput.addEventListener('input', () => {
      window.clearTimeout(searchTimer);
      const value = els.searchInput.value;
      if (!value.trim()) {
        state.searchSeq += 1;
        state.searchResults = [];
        state.activeResult = -1;
        els.searchResults.innerHTML = '';
        els.searchStatus.textContent = '輸入關鍵字，例如「租屋」、「洗衣」、「生活費」、「防詐」。';
        return;
      }
      searchTimer = window.setTimeout(() => runSearch(value), 140);
    });

    els.searchInput.addEventListener('keydown', (event) => {
      if (event.key === 'ArrowDown') {
        event.preventDefault();
        if (state.searchResults.length) {
          setActiveResult(state.activeResult + 1);
        }
      } else if (event.key === 'ArrowUp') {
        event.preventDefault();
        if (state.searchResults.length) {
          setActiveResult(state.activeResult - 1);
        }
      } else if (event.key === 'Enter') {
        event.preventDefault();
        if (state.searchResults.length) {
          openSearchResult(state.activeResult >= 0 ? state.activeResult : 0);
        }
      }
    });

    els.searchResults.addEventListener('click', (event) => {
      const button = event.target.closest('.search-result');
      if (!button) return;
      openSearchResult(Number(button.dataset.index));
    });

    els.searchResults.addEventListener('mousemove', (event) => {
      const button = event.target.closest('.search-result');
      if (!button) return;
      const index = Number(button.dataset.index);
      if (state.activeResult !== index) setActiveResult(index);
    });

    document.addEventListener('keydown', (event) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        if (els.searchDialog.open) closeSearch();
        else openSearch();
      } else if (event.key === 'Escape') {
        if (els.searchDialog.open) {
          event.preventDefault();
          closeSearch();
        } else if (els.body.classList.contains('nav-open')) {
          closeNav();
        }
      }
    });
  }

  function renderFromCache(id) {
    const chapter = CHAPTER_MAP.get(id);
    const data = chapter ? state.cache.get(id) : null;
    if (chapter && data) renderChapter(chapter, data);
  }

  async function copyText(text) {
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text);
        return true;
      }
    } catch (error) {
      /* fall through to legacy copy */
    }
    try {
      const area = document.createElement('textarea');
      area.value = text;
      area.setAttribute('readonly', '');
      area.style.position = 'fixed';
      area.style.top = '-1000px';
      area.style.opacity = '0';
      document.body.appendChild(area);
      area.select();
      const ok = document.execCommand('copy');
      area.remove();
      return ok;
    } catch (error) {
      return false;
    }
  }

  /* ---------- Init ---------- */

  function init() {
    initTheme();
    initFontSize();
    if (/Mac|iPhone|iPad/i.test(navigator.platform || '')) {
      const shortcut = $('kbd', els.searchOpen);
      if (shortcut) shortcut.textContent = '⌘ K';
    }
    buildNav();
    buildHome();
    renderBookmarkList();
    updateReadSummary();
    updateNavState();
    updateContinueBtn();
    bindEvents();
    handleRoute();
  }

  init();
})();
