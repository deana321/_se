const isAdmin = () => user.role === 'admin';
const sortedNotices = () => [...db.notices].sort((a, b) => byDate(b, a));
const sortedEvents = () => [...db.events].sort(byDate);
const contactFields = u => `
  ${field('電子信箱', input('email', u.email, 'type="email" maxlength="100" required'))}
  ${field('聯絡電話（選填）', input('phone', u.phone, 'type="tel" maxlength="20" placeholder="請輸入聯絡電話"'))}`;
actions.profile = () => {
  document.querySelector('.account').open = false;
  editor('個人資料', 'profile', `
    <div class="info-box"><strong>${esc(user.name)}　${esc(user.id)}</strong><p>${roles[user.role]} · ${esc(user.dept)} ${user.year ? `${user.year} 年級` : ''}</p></div>
    ${contactFields(user)}`);
};
forms.profile = values => {
  user.email = values.email.trim();
  user.phone = values.phone.trim();
  commit('個人資料已更新');
};

function panel(title, symbol, href, content) {
  return `<section class="panel"><div class="panel-head"><h2>${icon(symbol, 21)}${title}</h2><a class="link" href="#${href}">查看全部 ${icon('next', 14)}</a></div>${content}</section>`;
}
function noticeRows(items) {
  return items.map(n => button('readNotice', `<span>${tag(n.dept)}<time>${n.date.replaceAll('-', '/')}</time></span><strong>${esc(n.title)}</strong>`, n.id, 'notice-row')).join('') || empty('目前沒有公告');
}
function eventRows(items, manage = false) {
  return items.map(e => `<div class="event-row"><time>${shortDate(e.date)}</time><strong>${esc(e.title)}</strong>${manage ? editButtons('Event', e.id) : ''}</div>`).join('') || empty('目前沒有行程');
}
function sidebar() {
  return `<aside class="stack">
    ${panel('最新公告', 'news', 'news', noticeRows(sortedNotices().slice(0, 3)))}
    ${panel('近期行程', 'calendar', 'calendar', eventRows(sortedEvents().filter(e => e.date >= dateKey(new Date())).slice(0, 4)))}
  </aside>`;
}
function editButtons(entity, id) {
  return `<div class="row">${button(`edit${entity}`, '編輯', id, 'link')}${button(`delete${entity}`, '刪除', id, 'link danger')}</div>`;
}
function adminHome() {
  const links = [['students', '在學學生', 'student', db.users.filter(u => u.role === 'student').length], ['courses', '本學期課程', 'book', db.courses.length], ['news', '校園公告', 'news', db.notices.length], ['calendar', '行事曆', 'calendar', db.events.length]];
  return `${heading('教務總覽', db.term, `<a href="#requests" class="btn primary">學生申請審核 · ${db.requests.filter(pending).length} 件待審</a><a href="#courses" class="btn">${db.phase} · 管理選課階段 ${icon('next', 15)}</a>`)}<div class="stats">${links.map(([href, label, image, count]) => `<a class="panel" href="#${href}">${icon(image, 28)}<span>${label}<b>${count}</b></span>${icon('next')}</a>`).join('')}</div>
    <div class="dashboard"><section class="panel"><div class="panel-head"><h2>${icon('book')}開課概況</h2><a class="link" href="#courses">管理課程 ${icon('next')}</a></div>
      ${table(['代碼', '課程名稱', '授課教師', '已選 / 名額'], db.courses.map(c => [esc(c.id), esc(c.name), esc(person(c.teacher).name), `${c.roster.length} / ${c.capacity}`]))}</section>${sidebar()}</div>`;
}

pages.news = () => `${heading('校園公告', '各處室最新消息', isAdmin() ? button('editNotice', icon('plus') + '發布公告', '', 'btn primary') : '')}
  <section class="panel news-list">${noticeRows(sortedNotices())}</section>`;
actions.readNotice = id => {
  const n = db.notices.find(item => item.id === id);
  showDialog(n.title, `<div class="stack"><div class="row">${tag(n.dept)}<time>${n.date}</time></div><p class="prose">${esc(n.body)}</p>${isAdmin() ? editButtons('Notice', id) : ''}</div>`);
};
actions.editNotice = id => {
  const n = db.notices.find(item => item.id === id) || { dept: user.dept };
  editor(id ? '編輯公告' : '發布公告', 'notice', `${input('id', id, 'type="hidden"')}
    ${field('發布單位', input('dept', n.dept, 'required maxlength="20"'))}
    ${field('公告標題', input('title', n.title, 'required maxlength="70"'))}
    ${field('公告內容', `<textarea name="body" rows="6" required maxlength="3000">${esc(n.body)}</textarea>`)}`, id ? '儲存' : '發布');
};
forms.notice = ({ id, dept, title, body }) => {
  const data = { dept: dept.trim(), title: title.trim(), body: body.trim() };
  if (id) Object.assign(db.notices.find(n => n.id === id), data);
  else db.notices.unshift({ ...data, date: dateKey(new Date()), id: newId() });
  commit(id ? '公告已更新' : '公告已發布');
};
actions.deleteNotice = id => confirmAction('刪除公告', '確定要刪除這則公告嗎？', '刪除', () => {
  db.notices = db.notices.filter(n => n.id !== id);
  commit('公告已刪除');
});

pages.calendar = () => {
  const now = new Date();
  const first = new Date(now.getFullYear(), now.getMonth() + (state.month || 0), 1);
  const month = dateKey(first).slice(0, 7);
  const events = sortedEvents().filter(e => e.date.startsWith(month));
  const last = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
  const days = Math.ceil((last + first.getDay()) / 7) * 7;
  let cells = weekdays.map(d => `<span>週${d}</span>`).join('');
  for (let i = 0; i < days; i++) {
    const key = dateKey(shiftDay(first, i - first.getDay()));
    const items = events.filter(e => e.date === key);
    const css = key === dateKey(now) ? 'today' : '';
    cells += key.startsWith(month) ? button('day', `<b>${Number(key.slice(-2))}</b>${holidayLabel(key)}${items.map(e => `<small>${esc(e.title)}</small>`).join('')}`, key, `cal-day ${css}`) : '<div class="outside"></div>';
  }
  return `${heading('校園行事曆', '點選日期查看當天行程', isAdmin() ? button('editEvent', icon('plus') + '新增行程', '', 'btn primary') : '')}
    <div class="dashboard"><section class="panel"><div class="panel-head"><h2>${first.getFullYear()} 年 ${first.getMonth() + 1} 月</h2>
      <div class="row">${iconButton('prevMonth', 'prev', '上個月')}${button('thisMonth', '本月', '', 'btn small')}${iconButton('nextMonth', 'next', '下個月')}</div></div>
      <div class="calendar-grid">${cells}</div></section><div class="stack"><section class="panel"><div class="panel-head"><h2>${icon('calendar')}本月行程</h2></div>${eventRows(events, isAdmin())}</section>
      <section class="panel"><div data-holiday-month="${month}" aria-live="polite"><p class="schedule-tip">讀取假日中…</p></div>
        <div class="plan-note"><a class="link" href="https://data.gov.tw/dataset/14718" target="_blank" rel="noopener">政府資料開放平臺</a> · <a class="link" href="https://github.com/ruyut/TaiwanCalendar" target="_blank" rel="noopener">TaiwanCalendar</a>
        <p>辦公日曆供參考，上課安排請以<a class="link" href="https://teach.nqu.edu.tw/p/412-1001-87.php?Lang=zh-tw" target="_blank" rel="noopener">金大行事曆 ↗</a>為準。</p></div></section></div></div>`;
};
actions.prevMonth = () => { state.month = (state.month || 0) - 1; render(); };
actions.nextMonth = () => { state.month = (state.month || 0) + 1; render(); };
actions.thisMonth = () => { state.month = 0; render(); };
actions.day = key => {
  const events = db.events.filter(e => e.date === key);
  showDialog(`${key}（週${weekdays[parseDate(key).getDay()]}）`, `${holidayLabel(key)}${eventRows(events, isAdmin())}${isAdmin() ? `<div class="form-actions">${button('addOnDay', '新增行程', key, 'btn primary')}</div>` : ''}`);
  syncHolidays(dialog);
};
actions.addOnDay = key => openEventForm('', key);
actions.editEvent = id => openEventForm(id);
function openEventForm(id, key) {
  const now = new Date();
  const fallback = state.month ? new Date(now.getFullYear(), now.getMonth() + state.month, 1) : now;
  const e = db.events.find(item => item.id === id) || { date: key || dateKey(fallback) };
  editor(id ? '編輯行程' : '新增行程', 'event', `${input('id', id, 'type="hidden"')}
    ${field('日期', input('date', e.date, 'type="date" min="1900-01-01" max="2100-12-31" required'))}
    ${field('行程名稱', input('title', e.title, 'required maxlength="45"'))}`);
}
forms.event = ({ id, date, title }) => {
  const data = { date, title: title.trim() };
  if (id) Object.assign(db.events.find(e => e.id === id), data);
  else db.events.push({ ...data, id: newId() });
  const target = parseDate(date), now = new Date();
  state.month = (target.getFullYear() - now.getFullYear()) * 12 + target.getMonth() - now.getMonth();
  commit(id ? '行程已更新' : '行程已新增');
};
actions.deleteEvent = id => confirmAction('刪除行程', '確定要刪除這筆行程嗎？', '刪除', () => {
  db.events = db.events.filter(e => e.id !== id);
  commit('已刪除行程');
});

pages.students = () => {
  const students = db.users.filter(u => u.role === 'student' && (!state.dept || u.dept === state.dept));
  return `${heading('學生管理', `共 ${students.length} 位學生`, button('editStudent', icon('plus') + '新增學生', '', 'btn primary'))}
    <section class="panel"><div class="panel-head">${select('dept', [['', '全部科系'], ...departments], state.dept, 'aria-label="篩選科系" data-change="dept"')}</div>
    ${table(['學號', '姓名', '學系', '年級', '修課學分', '選課結果', '操作'], students.map(u => {
      const total = sumCredits(myCourses(u));
      return [esc(u.id), esc(u.name), esc(u.dept), u.year, total, u.confirmedAt ? tag('已確認', 'green') : tag(creditIssue(u, total) || '待確認', 'amber'), editButtons('Student', u.id)];
    }))}</section>`;
};
changes.dept = value => { state.dept = value; render(); };
const years = dept => Array.from({ length: finalYear(dept) }, (_, i) => i + 1);
changes.studentDept = dept => {
  const year = dialog.querySelector('[name=year]');
  year.innerHTML = options(years(dept), Math.min(Number(year.value), finalYear(dept)));
};
actions.editStudent = id => {
  const u = person(id) || { dept: state.dept };
  editor(id ? '編輯學生' : '新增學生', 'student', `${input('original', id, 'type="hidden"')}
    <div class="pair">${field('學號', input('id', id, `required pattern="[0-9]{6,12}" title="6 到 12 位數字" maxlength="12" ${id ? 'readonly' : ''}`))}
    ${field('姓名', input('name', u.name, 'required maxlength="20"'))}</div>
    <div class="pair">${field('學系', select('dept', departments, u.dept, 'data-change="studentDept"'))}${field('年級', select('year', years(u.dept), u.year))}</div>
    ${contactFields(u)}${id ? '' : '<small>此示範帳號的預設密碼為 123456。</small>'}`);
};
forms.student = ({ original, id, name, dept, year, email, phone }) => {
  if (!original && person(id)) return notify('學號已存在，請改用其他學號。');
  const data = { name: name.trim(), dept, year, email: email.trim(), phone: phone.trim() };
  if (original) {
    const u = person(original);
    if (u.dept !== dept || u.year !== year || u.name !== data.name) delete u.confirmedAt;
    Object.assign(u, data);
  } else db.users.push({ id, ...data, role: 'student', password: '123456' });
  state.dept = '';
  commit(original ? '學生資料已更新' : '已新增學生');
};
actions.deleteStudent = id => {
  if (id === demoIds.student) return notify('此為一鍵體驗帳號，請保留。');
  if ([db.requests, db.plans, db.members].some(list => list.some(r => r.student === id))) return notify('學生已有申請或社團紀錄，無法刪除。');
  if (myCourses(person(id)).length || person(id).payment || [db.leaves, db.history, db.attendance, db.evaluations].some(list => list.some(r => r.student === id))) {
    return notify('學生已有修課、成績、請假、點名、繳費或評量紀錄，無法刪除。');
  }
  confirmAction('刪除學生', `確定要刪除 ${person(id).name} 的學生帳號嗎？`, '刪除', () => {
    db.users = db.users.filter(u => u.id !== id);
    commit('已刪除學生帳號');
  });
};
