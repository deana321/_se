// 臺灣辦公日曆只按西元年讀取。假日供參考，不變更校內行程、點名或修課紀錄。
const holidayYears = new Map();
async function holidayRows(year) {
  const sources = ['https://cdn.jsdelivr.net/gh/ruyut/TaiwanCalendar/data/', 'https://raw.githubusercontent.com/ruyut/TaiwanCalendar/master/data/'];
  for (const source of sources) {
    try {
      const response = await fetch(`${source}${year}.json`, {
        credentials: 'omit', referrerPolicy: 'no-referrer', signal: AbortSignal.timeout(4500)
      });
      if (!response.ok) continue;
      const rows = await response.json();
      if (Array.isArray(rows) && rows.length >= 365) return rows;
    } catch { /* CDN 逾時時改用原始資料來源 */ }
  }
  throw new Error('無年度資料');
}
async function fetchHolidays(year) {
  const cacheKey = `nqu.hw2.holidays.${year}`;
  let cache;
  try { cache = JSON.parse(localStorage.getItem(cacheKey)); } catch { /* 快取不可讀時仍可連線查詢 */ }
  if (Array.isArray(cache?.days) && Date.now() - cache.time < 86400000) return { days: cache.days, status: '本機快取' };
  try {
    const rows = await holidayRows(year);
    const days = rows.filter(r => r.isHoliday === true && r.description && /^\d{8}$/.test(r.date) && r.date.startsWith(year))
      .map(r => ({ date: `${year}-${r.date.slice(4, 6)}-${r.date.slice(6)}`, title: String(r.description) }));
    if (!days.length) throw new Error('無假日資料');
    try { localStorage.setItem(cacheKey, JSON.stringify({ days, time: Date.now() })); } catch { /* 本次仍可顯示 */ }
    return { days, status: '已更新' };
  } catch {
    const cached = Array.isArray(cache?.days);
    return { days: cached ? cache.days : [], status: cached ? '更新失敗，顯示上次快取' : '暫無年度假日資料', failed: true };
  }
}
const holidayLabel = date => `<small class="holiday" data-holiday="${esc(date)}"></small>`;
function syncHolidays(root) {
  const targets = [...root.querySelectorAll('[data-holiday]')];
  const month = root.querySelector('[data-holiday-month]');
  const years = new Set(targets.map(el => el.dataset.holiday.slice(0, 4)));
  for (const year of years) {
    if (!/^\d{4}$/.test(year)) continue;
    if (!holidayYears.has(year)) holidayYears.set(year, fetchHolidays(year));
    holidayYears.get(year).then(({ days, status, failed }) => {
      for (const el of targets) {
        if (!el.isConnected || !el.dataset.holiday.startsWith(year)) continue;
        const match = days.find(d => d.date === el.dataset.holiday);
        el.textContent = match ? `假日 · ${match.title}` : '';
      }
      if (month?.isConnected) {
        const list = days.filter(d => d.date.startsWith(month.dataset.holidayMonth));
        month.innerHTML = `<div class="panel-head"><h2>國定假日與補假</h2><small>${status}</small>${failed ? button('retryHolidays', '重試', year, 'link') : ''}</div>
          ${list.length ? eventRows(list) : days.length ? '<p class="schedule-tip">本月沒有列名假日。</p>' : ''}`;
      }
    });
  }
}
actions.retryHolidays = (year, btn) => {
  btn.disabled = true;
  btn.textContent = '更新中…';
  holidayYears.delete(year);
  syncHolidays(app);
};

// 金大教務處公開的 115-1 TAICA 主導課程，與本機模擬課號分開。
const taicaPrograms = ['探索應用', '工業應用', '自然語言技術', '視覺技術'];
const taicaCourses = [
  ['0002', '資料探勘與應用', '清華大學', '陳宜欣', '一 09:00–12:00', [1, 2], '373705354'],
  ['0955', '基礎程式設計(C++)', '陽明交大', '温宏斌', '一 09:00–12:00', [0], '460980331'],
  ['0952', '人工智慧導論', '成功大學', '朱威達', '四 13:10–16:00', [0, 2], '413504849'],
  ['0956', '金融科技導論', '臺灣大學', '張智星', '三 09:10–12:10', [0], '139999669'],
  ['0957', '統計學暨實習', '臺灣大學', '李宗穎', '三 09:10–12:10；週二 13:20–15:10（選修實習）', [1], '620318600'],
  ['0958', '智慧人機互動', '臺北科技大學', '韓秉軒', '四 13:10–16:00', [2], '299962342'],
  ['0959', '自然語言處理', '清華大學', '高宏宇', '四 09:00–12:00', [2], '518443621'],
  ['0953', '機器學習', '臺灣大學', '林軒田', '三 09:10–12:10', [1, 3], '840448896'],
  ['0954', '生成式AI：文字與圖像生成的原理與實務', '政治大學', '蔡炎龍', '二 16:00–19:00', [2, 0], '472571747'],
  ['0960', '實體人工智慧', '陽明交通大學', '陳奕廷', '二 13:20–16:20', [1, 3], '450344162']
];
function taicaPanel() {
  const choices = taicaPrograms.map((name, i) => [i, `人工智慧${name}學分學程`]);
  const list = taicaCourses.filter(c => !state.filter || c[5].includes(Number(state.filter)));
  return `<section class="panel report taica"><div class="panel-head"><h2>115-1 TAICA 跨校遠距課程</h2>
    ${querySelect([['', '全部人工智慧學程'], ...choices], state.filter, '篩選 TAICA 學程')}</div>
    ${table(['選課代號', '課名 / 大綱', '學校 / 教師', '時間', '學分', '對應學程'], list.map(([code, name, school, teacher, time, programs, pdf]) => [code,
      `<a class="link" href="https://teach.nqu.edu.tw/var/file/1/1001/img/142/${pdf}.pdf" target="_blank" rel="noopener">${name} ↗</a>`,
      `${school}<small>${teacher}</small>`, `週${time}`, 3, programs.map(i => taicaPrograms[i]).join('、')]))}
    <div class="plan-note">金大教務處公開資料，僅供查詢。各學程應修 15 學分，申請聯盟證明至少須修 8 學分聯盟認定課程。
      <a class="link" href="https://teach.nqu.edu.tw/p/412-1001-1711.php?Lang=zh-tw" target="_blank" rel="noopener">修課限制與考試時間 ↗</a></div></section>`;
}
