const studentMenu = {
  '選課作業': {
    '學生網路選課': {
      courses: '線上加選作業', dropCourses: '線上退選作業', results: '選課結果查詢', stop: '停修申請',
      general: '通識選課初選作業', manual: '人工加選申請', extra: '超修學分申請', reduced: '酌減學分申請', programs: '學分學程資訊'
    }
  },
  '查詢': {
    '教務資訊查詢': {
      grades: '學期成績查詢', midterm: '學生期中預警查詢', history: '歷年成績查詢', enrolled: '選課資料查詢',
      exemptions: '抵免科目查詢', catalog: '課程資料查詢', curriculum: '課程規劃表', home: '我的課表',
      teacherSchedule: '教師課表查詢', roomSchedule: '教室課表查詢', classSchedule: '班級課表查詢',
      progress: '畢業應修學分課程審核結果查詢', replies: '教學評量教師回覆查詢作業', warnings: '學生預警科目查詢', clearance: '離校審核查詢'
    },
    '跨域修習專區': { micro: '微學程修習結果查詢', cross: '跨領域學程修習結果查詢', minor: '輔系雙主修修習結果查詢' },
    '學務資訊查詢': {
      attendance: '學生個人缺曠請假明細表', awards: '學生個人獎懲狀況明細表', eligibility: '學生弱勢助學金資格查詢',
      military: '兵役申辦查詢', mail: '師生郵件查詢', fees: '學雜費查詢'
    }
  },
  '登錄': {
    '教務登錄作業': { evaluation: '教學評量登錄作業', survey: '問卷調查' },
    '學務登錄作業': { basics: '學生基本資料表', members: '社員登錄作業', clubs: '社團資料維護作業', plans: '學期預計活動登錄作業', activity: '活動申請登錄作業' }
  },
  '申請': {
    '教務申請作業': { exemption: '科目學分抵免申請', suspension: '休退學申請作業', resume: '復學申請作業' },
    '學務申請作業': { dorm: '校內宿舍申請', leave: '學生請假作業', aid: '弱勢助學補助申請作業', discount: '學雜費減免申請作業' }
  }
};
const navigation = {
  student: studentMenu,
  teacher: { '教學管理': { '': { grades: '名單與成績', attendance: '課堂點名', leave: '請假審核', feedback: '教學評量回覆' } } },
  admin: { '教務管理': { '': { students: '學生管理', courses: '課程管理', requests: '學生申請審核' } } }
};
const groupLinks = sections => Object.assign({}, ...Object.values(sections));
const menuLinks = groups => Object.assign({}, ...Object.values(groups).map(groupLinks));
const studentTitles = menuLinks(studentMenu);
function navBar(groups, page) {
  const label = { student: '首頁', teacher: '授課課表', admin: '教務總覽' }[user.role];
  const link = ([slug, title]) => `<a href="#${slug}" ${page === slug ? 'aria-current="page"' : ''}>${title}</a>`;
  const section = ([name, items]) => {
    const links = Object.entries(items).map(link).join('');
    if (!name) return links;
    return `<details class="nav-section ${Object.keys(items).length > 10 ? 'wide' : ''}" open>
      <summary>${name}</summary><div class="section-links">${links}</div></details>`;
  };
  return `<nav aria-label="校務功能">${link(['home', label])}${Object.entries(groups).map(([name, sections]) => `
    <details class="nav-group ${Object.hasOwn(sections, '') ? '' : 'grouped'}">
      <summary class="${Object.hasOwn(groupLinks(sections), page) ? 'active' : ''}">${name}${icon('down', 15)}</summary>
      <div class="popover">${Object.entries(sections).map(section).join('')}</div></details>`).join('')}</nav>`;
}
const roof = `<svg class="roof" width="100" height="32" viewBox="0 0 100 32" fill="none" stroke="currentColor" stroke-linecap="round" stroke-width="2.4" aria-hidden="true">
  <path d="M15 4q6 13 35 12T85 4M15 11q8 10 35 10t35-10M25 17Q16 25 4 26q46 8 92 0-12-1-21-9"/>
  <path d="M32 20q-2 4-8 7m44-7q2 4 8 7M40 21l-3 7m23-7 3 7m-13-7v7" stroke-width="1.7"/>
  <circle cx="50" cy="7" r="5" fill="#dea362" stroke="none"/></svg>`;

function loginPage() {
  const remembered = localStorage.getItem(REMEMBER_KEY) || '';
  return `<main class="landing">
    <header class="landing-head">${brand}<div class="row"><span class="demo-label">課程展示版</span>${button('help', `${icon('help')}使用說明`, '', 'help')}</div></header>
    <img class="scenery" src="assets/kinmen.svg" alt="">
    <section class="login-card">
      <div class="ornament">${roof}</div>
      <h1>校務資訊系統</h1><p class="english">Academic Affairs System</p>
      <form data-form="login" class="login-form">
        ${field('帳號', `<span class="credential">${icon('user', 20)}${input('id', remembered, 'placeholder="請輸入示範學號或教職員編號" autocomplete="username" required')}</span>`)}
        ${field('密碼', `<span class="credential">${icon('lock', 20)}${input('password', '', 'type="password" placeholder="請輸入密碼" autocomplete="current-password" required')}${iconButton('password', 'eye', '顯示密碼')}</span>`)}
        <div class="login-options"><label><input type="checkbox" name="remember" ${remembered ? 'checked' : ''}>記住帳號</label>${button('help', '忘記密碼？', '', 'link')}</div>
        <p id="login-error" class="error" role="alert"></p>
        <button class="btn primary login-submit">登入系統 ${icon('right', 20)}</button>
      </form>
      <div class="divider">一鍵體驗</div>
      <div class="demos">${Object.entries(demoIds).map(([role, id]) => button('demo', icon(role, 21) + roles[role], id, 'demo-btn')).join('')}</div>
    </section>
    <div class="demo-note">課程展示版 · 請使用示範帳號</div>
  </main>`;
}

actions.password = (_, btn) => {
  const control = btn.previousElementSibling;
  const show = control.type === 'password';
  control.type = show ? 'text' : 'password';
  btn.title = btn.ariaLabel = show ? '隱藏密碼' : '顯示密碼';
  btn.innerHTML = icon(show ? 'hidden' : 'eye', 20);
};
actions.help = () => showDialog('展示版使用說明', `<div class="stack">
  <p class="prose">本網站是課程模擬專案。請使用下列示範帳號，密碼皆為 <strong>123456</strong>，也可以直接點「一鍵體驗」。</p>
  ${table(['身分', '帳號', '姓名'], Object.entries(demoIds).map(([role, id]) => [roles[role], id, esc(person(id).name)]))}
  <p class="prose">從「選課作業」加退選並確認結果。「查詢」可看成績、課表與學務資料。「登錄」可填評量、維護社團；「申請」可辦理請假、住宿與補助。</p>
  <p class="prose">從右上角登出後，改用教師帳號審核假單、點名與登分，或由教務人員切換選課階段。資料只存在這個瀏覽器。恢復範例會清除本機的修改。</p>
  <div class="form-actions">${button('reset', '恢復範例資料')}${button('close', '知道了', '', 'btn primary')}</div></div>`);
actions.reset = () => confirmAction('恢復範例資料', '確定要清除本瀏覽器中所有自行新增或修改的校務資料嗎？', '確定恢復', () => {
  localStorage.removeItem(REMEMBER_KEY);
  db = seedData();
  commit('已恢復範例資料');
});
function changeUser(next) {
  user = next;
  toast.textContent = '';
  if (user) sessionStorage.setItem(USER_KEY, user.id);
  else sessionStorage.removeItem(USER_KEY);
  if (location.hash) history.replaceState(null, '', location.pathname + location.search);
  state = {};
  dialog.close();
  render();
  window.scrollTo(0, 0);
}
actions.demo = id => changeUser(person(id));
actions.logout = () => changeUser(null);
forms.login = values => {
  const account = person(values.id.trim().toUpperCase());
  if (!account || account.password !== values.password) {
    document.getElementById('login-error').textContent = '帳號或密碼錯誤，請查看「使用說明」中的示範帳密。';
    return;
  }
  if (values.remember) localStorage.setItem(REMEMBER_KEY, account.id);
  else localStorage.removeItem(REMEMBER_KEY);
  changeUser(account);
};

function render() {
  if (!user) {
    app.innerHTML = loginPage();
    return;
  }
  const groups = { ...navigation[user.role], '校園資訊': { '': { news: '校園公告', calendar: '行事曆' } } };
  const links = menuLinks(groups);
  const [key, courseId, date] = location.hash.slice(1).split('/');
  const page = Object.hasOwn(links, key) ? key : 'home';
  if (['grades', 'attendance'].includes(page) && user.role === 'teacher' && !state.course) {
    state.course = courseId;
    if (/^\d{4}-\d{2}-\d{2}$/.test(date)) state.date = date;
  }
  app.innerHTML = `<header class="topbar"><div class="container top-inner">
    <a href="#home" aria-label="校務首頁">${brand}</a>
    ${navBar(groups, page)}
    <details class="account"><summary><span class="avatar">${esc(user.name[0])}</span><span>${esc(user.name)}<small>${roles[user.role]}</small></span>${icon('down', 16)}</summary>
      <div class="popover"><p>${esc(user.dept)}<br>${esc(user.id)}</p>${button('profile', icon('user') + '個人資料', '', 'menu-item')}${button('logout', icon('exit') + '登出系統', '', 'menu-item')}</div>
    </details>
  </div></header>
  <main class="container content">${pages[page]()}</main>
    <footer class="container">國立金門大學　·　校務資訊系統　<span>課程展示版</span></footer>`;
  syncHolidays(app);
}

dialog.addEventListener('close', () => {
  if (!dialog.open) {
    dialog.replaceChildren();
    delete actions.confirm;
  }
});
document.addEventListener('click', event => {
  for (const menu of document.querySelectorAll('.nav-group[open], .account[open]')) {
    if (!menu.contains(event.target) || event.target.closest('a, button')) menu.open = false;
  }
  const btn = event.target.closest('[data-action]');
  if (btn) actions[btn.dataset.action](btn.dataset.id, btn);
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape') document.querySelectorAll('.nav-group[open], .account[open]').forEach(menu => { menu.open = false; });
});
document.addEventListener('submit', event => {
  event.preventDefault();
  const form = event.target;
  const values = Object.fromEntries(new FormData(form));
  for (const item of form.querySelectorAll('input[required], textarea[required]')) {
    if (!item.value.trim()) {
      item.focus();
      return notify('必填欄位不可只有空白。');
    }
  }
  forms[form.dataset.form](values, form);
});
document.addEventListener('change', event => {
  const key = event.target.dataset.change;
  if (key) changes[key](event.target.value);
});
window.addEventListener('hashchange', () => {
  dialog.close();
  toast.textContent = '';
  state = {};
  render();
  window.scrollTo(0, 0);
});
window.addEventListener('storage', event => {
  if (event.key !== DB_KEY && event.key !== null) return;
  db = loadData();
  dialog.close();
  user = person(sessionStorage.getItem(USER_KEY));
  render();
  notify('其他分頁已更新資料，已同步最新內容。');
});
render();
