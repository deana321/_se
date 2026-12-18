const isStudent = () => user.role === 'student';
const slotEnd = s => s.start + s.length - 1;
const slotTime = s => `週${weekdays[s.day]} 第 ${s.start}${s.length > 1 ? `–${slotEnd(s)}` : ''} 節`;
const slotHours = s => `${periods[s.start - 1].slice(0, 5)}–${periods[slotEnd(s) - 1].slice(-5)}`;
const courseTime = c => c.slots.map(slotTime).join('、');
const slotDetails = s => `${slotTime(s)} · ${s.room}`;
const courseLocations = c => c.slots.map(s => esc(slotDetails(s))).join('<br>');
const sourceNote = '公開課表取自金大 115-1 圖資大樓課表；課號、名額、學分與類別為示範。';
const thisMonday = () => shiftDay(monday(), (state.week || 0) * 7);
const classDate = slot => dateKey(shiftDay(thisMonday(), slot.day - 1));
const pending = l => l.status === '待審核';
const myLeaves = () => db.leaves.filter(l => isStudent() ? l.student === user.id : courseById(l.course).teacher === user.id);

function homeTasks(courses) {
  let tasks;
  if (isStudent()) {
    const missing = creditMin(user) - sumCredits(courses);
    const left = courses.filter(c => !evaluationFor(c.id)).length;
    tasks = [
      ['results', '選課結果', user.confirmedAt ? '已確認' : missing > 0 ? `缺 ${missing} 學分` : '待確認', user.confirmedAt],
      ['evaluation', '教學評量', left ? `${left} 門未填` : courses.length ? '已完成' : '尚無課程', !left],
      ['fees', '學雜費', user.payment ? '已繳費' : '待繳費', user.payment]
    ];
  } else {
    const leaves = myLeaves().filter(pending).length;
    const marks = courses.reduce((n, c) => n + c.roster.filter(e => e.grade === null).length, 0);
    tasks = [
      ['leave', '請假審核', leaves ? `${leaves} 張待審` : '無待審', !leaves],
      weeklyRollTask(courses),
      ['grades', '名單與成績', marks ? `${marks} 筆未登` : '無待登', !marks]
    ];
  }
  return `<section class="panel tasks"><div class="panel-head"><h2>${icon('check', 21)}我的待辦</h2><small>${db.term}</small></div>
    <div class="task-list">${tasks.map(([href, label, status, done]) => `<a href="#${href}">${label}${tag(status, done ? 'green' : 'amber')}${icon('next', 15)}</a>`).join('')}</div></section>`;
}

pages.home = () => {
  if (isAdmin()) return adminHome();
  const courses = myCourses(user);
  const quickLinks = isStudent()
    ? [['courses', 'book', '加選'], ['dropCourses', 'book', '退選'], ['grades', 'grade', '查成績'], ['leave', 'leave', '申請請假']]
    : [['attendance', 'calendar', '課堂點名'], ['grades', 'grade', '登錄成績'], ['leave', 'leave', '請假審核']];
  const details = `<span class="print-only">${esc(user.name)} · ${esc(user.id)}　</span>${db.term}　·　${courses.length} 門課程${isStudent() ? `　·　${sumCredits(courses)} 學分` : ''}`;
  return `${heading(isStudent() ? '我的課表' : '授課課表', details, quickLinks.map(([href, symbol, title]) => `<a class="btn small" href="#${href}">${icon(symbol)}${title}</a>`).join(''))}
    <div class="dashboard home-grid">${homeTasks(courses)}<section class="panel schedule">
      <div class="panel-head"><h2>${icon('calendar', 21)}${dateKey(thisMonday()).replaceAll('-', '/')} – ${shortDate(dateKey(shiftDay(thisMonday(), 4)))}</h2>
        <div class="row">${iconButton('prevWeek', 'prev', '上一週')}${button('thisWeek', '本週', '', 'btn small')}${iconButton('nextWeek', 'next', '下一週')}${iconButton('print', 'print', '列印課表')}</div>
      </div>${daySchedule(courses)}${timetable(courses)}
      <p class="schedule-tip">${courses.length ? `點選課程查看詳情${isStudent() ? '或申請請假' : '或進入授課名單'}。＊含示範資料。${sourceNote}` : '目前沒有課程。'}</p>
    </section>${sidebar()}</div>`;
};
function daySchedule(courses) {
  const day = state.day || 0;
  const tabs = ['整週', '週一', '週二', '週三', '週四', '週五'].map((label, i) =>
    `<button type="button" data-action="scheduleDay" data-id="${i}" aria-pressed="${day === i}">${label}</button>`).join('');
  const bar = `<div class="day-switch" role="group" aria-label="課表檢視">${tabs}</div>`;
  if (!day) return bar;
  const date = classDate({ day });
  const lessons = courses.flatMap(c => slotsOn(c, date).map(slot => ({ c, slot }))).sort((a, b) => a.slot.start - b.slot.start);
  const cards = lessons.map(({ c, slot }) => {
    const leave = isStudent() && myLeaves().find(l => l.course === c.id && l.date === date && l.status !== '已退回');
    return button('courseInfo', `<span>${slotTime(slot)} · ${slotHours(slot)}</span>
      <strong>${esc(c.name)}</strong><span>${icon('pin', 16)} ${esc(slot.room)}　${esc(person(c.teacher).name)}</span>
      <span>${esc(c.id)} · ${esc(c.group)} · ${esc(c.source)}</span>${leave ? `<b>請假${leave.status}</b>` : ''}`,
      c.id, `day-lesson tone-${db.courses.indexOf(c) % 7}`);
  });
  return `${bar}<div class="day-view" data-date="${date}"><h2>${shortDate(date)} 週${weekdays[day]} · ${lessons.length} 個時段${holidayLabel(date)}</h2>
    ${cards.join('') || empty('這一天沒有課程。')}<small>午休 12:00–13:30</small></div>`;
}
actions.scheduleDay = id => {
  state.day = Number(id);
  render();
  document.querySelector('.day-switch [aria-pressed=true]').focus({ preventScroll: true });
};
function timetable(courses) {
  const days = [1, 2, 3, 4, 5];
  const lessons = courses.flatMap(c => c.slots.map(slot => ({ c, slot })));
  const leaves = isStudent() ? myLeaves() : [];
  const header = days.map(day => {
    const key = dateKey(shiftDay(thisMonday(), day - 1));
    return `<th class="${key === dateKey(new Date()) ? 'now' : ''}">週${weekdays[day]} <span>${shortDate(key)}</span>${holidayLabel(key)}</th>`;
  }).join('');
  const rows = periods.map((time, index) => {
    const period = index + 1;
    const cells = days.map(day => {
      const lesson = lessons.find(({ slot: s }) => s.day === day && s.start <= period && slotEnd(s) >= period);
      if (!lesson) return '<td></td>';
      const { c, slot } = lesson;
      // 跨午休時分兩格呈現，避免合併儲存格蓋住午休列。
      if (slot.start !== period && period !== 5) return '';
      const span = (period <= 4 ? Math.min(4, slotEnd(slot)) : slotEnd(slot)) - period + 1;
      const color = db.courses.indexOf(c) % 7;
      const date = classDate(slot);
      const leave = leaves.find(l => l.course === c.id && l.date === date && l.status !== '已退回');
      const info = `<strong>${esc(c.name)}${c.source === '公開課表' ? '' : '<sup>＊</sup>'}</strong>
        <span>${esc(person(c.teacher).name)}<span class="lesson-group">${esc(c.group)}</span></span><span>${esc(c.id)}</span>
        <span>${icon('pin', 13)}${esc(slot.room)}</span>${leave ? `<small>請假${leave.status}</small>` : ''}`;
      return `<td rowspan="${span}" data-date="${date}" style="--span:${span}">${button('courseInfo', info, c.id, `lesson tone-${color}`)}</td>`;
    }).join('');
    const lunch = period === 5 ? '<tr class="lunch"><th>午休</th><td colspan="5">12:00–13:30</td></tr>' : '';
    return `${lunch}<tr><th>${period}<time>${time}</time></th>${cells}</tr>`;
  }).join('');
  return `<div class="table-wrap"><table class="timetable"><thead><tr><th>節次</th>${header}</tr></thead><tbody>${rows}</tbody></table></div>`;
}
actions.prevWeek = () => { state.week = (state.week || 0) - 1; render(); };
actions.nextWeek = () => { state.week = (state.week || 0) + 1; render(); };
actions.thisWeek = () => { state.week = 0; render(); };
actions.print = () => window.print();
actions.courseInfo = (id, btn) => {
  const c = courseById(id);
  const date = btn.closest('[data-date]').dataset.date;
  const next = isStudent() ? button('applyForCourse', '申請請假', `${id}/${date}`, 'btn primary')
    : `<a href="#attendance/${id}/${date}" class="btn">課堂點名</a><a href="#grades/${id}" class="btn primary">查看授課名單</a>`;
  showDialog(c.name, `<div class="stack"><div>${tag(c.type)}　${esc(c.id)} · ${esc(c.group)} · ${c.credits} 學分</div>
    <p>${icon('user')}　${esc(person(c.teacher).name)} 老師</p>
    ${c.slots.map(s => `<div class="${classDate(s) === date ? 'info-box' : ''}">${icon('time')}　${classDate(s)}　${slotTime(s)}
      <p>${icon('pin')}　${esc(s.room)} · ${slotHours(s)}</p></div>`).join('')}
    <small>${esc(c.source)}。${sourceNote}</small><div class="form-actions">${next}</div></div>`);
};

// 加退選與開課管理。畫面與送出動作共用同一套限制。
function selectionIssue(c, dropping, student = user, byRequest = false) {
  if (!byRequest && db.phase === phases[2]) return '選課已截止';
  if (!byRequest && db.phase === phases[0] && c.dept !== student.dept) return '初選限本系';
  const entry = enrollment(c, student.id);
  const courses = myCourses(student);
  const total = sumCredits(courses);
  if (dropping) {
    if (!entry) return '尚未選修此課程';
    if (entry.grade !== null) return '已登分';
    if (db.leaves.some(l => l.student === student.id && l.course === c.id && pending(l))) return '請先撤回待審假單';
    if (c.credits && total - c.credits < creditMin(student)) return `退選後低於 ${creditMin(student)} 學分下限`;
    return '';
  }
  if (entry) return '已選修此課程';
  if (stoppedCourses(student).includes(c)) return '本學期已停修';
  if (exemptionsFor(student).some(r => r.values.course === c.id)) return '已抵免此課程';
  if (c.roster.length >= c.capacity) return '已額滿';
  const other = courses.find(item => coursesOverlap(item, c));
  if (other) return `與「${other.name}」衝堂`;
  return total + c.credits > creditMax(student) ? creditIssue(student, total + c.credits) : '';
}
function courseAction(c, mode) {
  if (isAdmin()) return editButtons('Course', c.id);
  if (mode === 'catalog') return button('catalogDetail', '查看課程', c.id, 'btn small');
  const selected = !!enrollment(c, user.id);
  if (selected && mode === 'courses') return tag('已選', 'green');
  const reason = selectionIssue(c, selected);
  if (reason) return `${selected ? tag('已選', 'green') : ''}<small class="danger">${esc(reason)}</small>`;
  return selected ? button('drop', '退選', c.id, 'btn small') : button('add', '加選', c.id, 'btn primary small');
}
function phasePanel() {
  const hints = ['僅開放本系課程加退選。', '開放跨系加退選。', '停止加退選，仍可確認及列印結果。'];
  const status = `<div class="row">${tag(db.phase, db.phase === phases[1] ? 'green' : 'amber')}${hints[phases.indexOf(db.phase)]}</div>`;
  const issue = isStudent() && creditIssue(user, sumCredits(myCourses(user)));
  const control = isAdmin() ? `<label class="row">切換選課階段 ${select('phase', phases, db.phase, 'data-change="phase"')}</label>`
    : `<div class="row">${esc(user.dept)} ${user.year} 年級 · ${creditMin(user)}–${creditMax(user)} 學分${issue ? tag(issue) : ''}</div>`;
  return `<div class="panel panel-head phase-panel">${status}${control}</div>`;
}
changes.phase = phase => {
  if (!isAdmin() || !phases.includes(phase)) return;
  db.phase = phase;
  commit(`選課階段已切換為「${phase}」`);
};
pages.courses = () => courseList('courses');
pages.dropCourses = () => courseList('dropCourses');
pages.catalog = () => courseList('catalog');
function courseList(mode) {
  const list = isAdmin() ? db.courses : myCourses(user);
  const dropping = mode === 'dropCourses';
  const catalog = mode === 'catalog';
  const switchMode = catalog ? '<a class="btn" href="#programs">TAICA 跨校課程</a><a class="btn" href="#courses">線上加選</a>'
    : dropping ? '<a class="btn" href="#courses">線上加選</a>' : '<a class="btn" href="#dropCourses">線上退選</a>';
  const title = isAdmin() ? heading('課程管理', db.term, button('editCourse', icon('plus') + '新增課程', '', 'btn primary'))
    : heading(studentTitles[mode], `${db.term}　·　已選 ${list.length} 門課程，共 ${sumCredits(list)} 學分`, `${switchMode}<a class="btn" href="#home">查看課表</a><a class="btn primary" href="#results">選課結果</a>`);
  const depts = [...new Set(db.courses.map(c => c.dept))];
  const rows = db.courses.filter(c => {
    if (state.dept && state.dept !== c.dept) return false;
    if ((dropping || state.view === 'selected') && !list.includes(c)) return false;
    if (state.view === 'available' && selectionIssue(c, false)) return false;
    // 星期與節次要落在同一個時段；連堂課的中間節次也能查到。
    if (!c.slots.some(s => (!state.day || s.day === Number(state.day)) &&
      (!state.period || (s.start <= Number(state.period) && slotEnd(s) >= Number(state.period))))) return false;
    return `${c.id} ${c.name} ${c.group} ${person(c.teacher).name} ${c.slots.map(slotDetails).join(' ')}`.toLowerCase().includes((state.search || '').toLowerCase());
  });
  const filter = (key, choices, label) => select(key, choices, state[key], `aria-label="${label}" data-change="filterCourses"`);
  return `${title}${catalog ? '' : phasePanel()}<section class="panel course-list">
    <form class="panel-head filters" data-form="filterCourses">
      ${input('search', state.search, 'type="search" placeholder="課名、課號、教師、班級或時地" aria-label="搜尋課程"')}
      ${filter('dept', [['', '全部開課單位'], ...depts], '開課單位')}
      ${isStudent() && !dropping ? filter('view', [['', '全部課程'], ['available', '只看可加選'], ['selected', '只看已選']], '選課狀態') : ''}
      ${filter('day', [['', '全部星期'], ...[1, 2, 3, 4, 5].map(i => [i, `週${weekdays[i]}`])], '上課星期')}
      ${filter('period', [['', '全部節次'], ...periods.map((_, i) => [i + 1, `第 ${i + 1} 節`])], '上課節次')}
      <button class="btn primary">搜尋</button>${button('clearSearch', '清除', '', 'link')}
    </form>
    <p class="schedule-tip"><strong>共 ${rows.length} 門</strong>　${state.view === 'available' ? '已排除已選、衝堂、額滿及不符階段或學分限制的課程。' : ''}${sourceNote}</p>
    ${table(['課程 / 代碼', '單位 / 班級', '授課教師', '時間 / 地點', '類別', '學分', '人數 / 名額', '操作'], rows.map(c => [
      `<strong>${esc(c.name)}</strong><small>${esc(c.id)} · ${esc(c.source)}</small>`, `${esc(c.dept)}<small>${esc(c.group)}</small>`, esc(person(c.teacher).name),
      courseLocations(c), tag(c.type, c.type === '必修' ? '' : 'green'), c.credits, `${c.roster.length} / ${c.capacity}`, courseAction(c, mode)
    ]), '找不到符合條件的課程。')}</section>`;
}
actions.catalogDetail = id => {
  const c = courseById(id);
  const reason = selectionIssue(c, false);
  showDialog(c.name, `<div class="stack"><div class="info-box">${courseLabel(c)}<p>${esc(c.dept)} · ${esc(c.type)} · ${c.credits} 學分</p></div>
    <p>${esc(person(c.teacher).name)} 老師　·　${c.roster.length} / ${c.capacity} 人</p>
    ${c.slots.map(s => `<div>${esc(slotDetails(s))}<small>　${slotHours(s)}</small></div>`).join('')}
    <p>${tag(reason || '可加選', reason ? 'amber' : 'green')}　${esc(c.source)}</p></div>`);
};
forms.filterCourses = values => { state = { ...values, search: values.search.trim() }; render(); };
changes.filterCourses = () => document.querySelector('.filters').requestSubmit();
actions.clearSearch = () => { state = {}; render(); };
function changeSelection(id, dropping) {
  const c = courseById(id);
  const reason = selectionIssue(c, dropping);
  if (reason) return notify(reason);
  const action = dropping ? '退選' : '加選';
  const before = sumCredits(myCourses(user));
  const total = before + (dropping ? -c.credits : c.credits);
  const preview = `<div class="stack selection-preview">
    <div class="info-box">${courseLabel(c)}<p>${esc(person(c.teacher).name)} 老師 · ${c.credits} 學分 · ${esc(c.source)}</p></div>
    <div><h3>課表將${dropping ? '移除' : '新增'} ${c.slots.length} 個時段</h3>
    ${c.slots.map(s => `<div class="slot-preview"><div><strong>${slotTime(s)}</strong><small>${slotHours(s)}</small></div>
      <span>${icon('pin', 16)} ${esc(s.room)}</span></div>`).join('')}</div>
    <div class="row">本學期學分 <strong>${before} → ${total}</strong>${tag(`${creditMin(user)}–${creditMax(user)} 學分`, 'green')}</div>
    <small>${dropping ? '退選後不保留名額。' : ''}異動後請重新確認選課結果。</small></div>`;
  confirmContent(`確認${action}`, preview, `確認${action}`, () => {
    updateRoster(c, user, dropping);
    commit(`已${action}「${c.name}」，請至選課結果確認`);
  });
}
function updateRoster(c, student, dropping) {
  if (dropping) c.roster = c.roster.filter(entry => entry.student !== student.id);
  else c.roster.push({ student: student.id, grade: null });
  delete student.confirmedAt;
}
actions.add = id => changeSelection(id, false);
actions.drop = id => changeSelection(id, true);
function slotFields(s = {}) {
  return `<fieldset class="slot-fields"><legend>上課時段</legend>
    <div class="pair">${field('星期', select('day', [1, 2, 3, 4, 5].map(i => [i, `週${weekdays[i]}`]), s.day))}
    ${field('教室', input('room', s.room, 'required maxlength="24"'))}</div>
    <div class="pair">${field('開始節次', select('start', periods.map((time, i) => [i + 1, `${i + 1} · ${time}`]), s.start))}
    ${field('連續節數', select('length', periods.map((_, i) => i + 1), s.length ?? 2))}</div>
    ${button('removeSlot', '移除此時段', '', 'link danger')}</fieldset>`;
}
actions.addSlot = () => {
  const list = dialog.querySelector('.slot-list');
  list.insertAdjacentHTML('beforeend', slotFields());
  list.lastElementChild.querySelector('select').focus();
};
actions.removeSlot = (_, btn) => btn.closest('fieldset').remove();
actions.editCourse = id => {
  const c = courseById(id) || { slots: [{}], group: '全校', credits: 2, capacity: 40 };
  const staff = db.users.filter(u => u.role === 'teacher').map(u => [u.id, u.name]);
  const units = [...new Set(db.users.filter(u => u.role === 'teacher').map(u => u.dept))];
  editor(id ? '編輯課程' : '新增課程', 'course', `${input('original', id, 'type="hidden"')}
    <div class="pair">${field('課程代碼', input('id', id, `required maxlength="12" pattern="[a-zA-Z0-9]+" title="請使用英文字母與數字" ${id ? 'readonly' : ''}`))}
    ${field('課程名稱', input('name', c.name, 'required maxlength="30"'))}</div>
    <div class="pair">${field('開課單位', select('dept', units, c.dept))}${field('授課教師', select('teacher', staff, c.teacher))}</div>
    <div class="pair">${field('課程類別', select('type', ['必修', '選修', '通識', '共同'], c.type))}${field('班級', input('group', c.group, 'required maxlength="16"'))}</div>
    <div class="pair">${field('學分', input('credits', c.credits, 'type="number" min="0" max="6" required'))}
    ${field('人數上限', input('capacity', c.capacity, 'type="number" min="1" max="500" required'))}</div>
    <div class="slot-list stack">${c.slots.map(slotFields).join('')}</div>${button('addSlot', icon('plus') + '新增時段')}`);
};
const roomKey = room => room.normalize('NFKC').replace(/\s/g, '').toLowerCase();
forms.course = ({ original, id, name, group, dept, teacher, type, credits, capacity }, form) => {
  const old = courseById(original);
  const slots = Array.from(form.querySelectorAll('.slot-fields'), row => {
    const value = key => row.elements.namedItem(key).value.trim();
    return { day: Number(value('day')), start: Number(value('start')), length: Number(value('length')), room: value('room') };
  }).sort((a, b) => a.day - b.day || a.start - b.start);
  const c = { id: id.toUpperCase(), name: name.trim(), group: group.trim(), dept, teacher, type, slots,
    credits: Number(credits), capacity: Number(capacity), roster: old?.roster || [], source: '示範課程' };
  if (!old && courseById(c.id)) return notify('課程代碼已存在。');
  if (!slots.length) return notify('請至少保留一個上課時段。');
  if (slots.some(s => slotEnd(s) > periods.length)) return notify('上課時間超過最後一節。');
  if (slots.some((s, i) => i && overlaps(s, slots[i - 1]))) return notify('同一門課的時段不能重疊。');
  if (c.capacity < c.roster.length) return notify('名額不得少於已選課人數。');
  if (old && [...db.leaves, ...db.attendance].some(r => r.course === original && !slotsOn(c, r.date).length)) {
    return notify('該上課日已有假單或點名紀錄，無法移除。');
  }
  for (const other of db.courses) {
    if (old === other || !coursesOverlap(c, other)) continue;
    if (other.teacher === c.teacher) return notify(`教師與「${other.name}」衝堂。`);
    if (slots.some(s => other.slots.some(t => overlaps(s, t) && roomKey(s.room) === roomKey(t.room)))) {
      return notify(`此教室已由「${other.name}」使用。`);
    }
    if (c.roster.some(e => enrollment(other, e.student))) return notify(`有學生與「${other.name}」衝堂。`);
  }
  if (old) {
    const sameClass = ['name', 'teacher', 'group', 'dept'].every(k => old[k] === c[k]) && JSON.stringify(old.slots) === JSON.stringify(slots);
    if (sameClass) c.source = old.source;
    if (old.credits !== c.credits) {
      for (const entry of c.roster) {
        const u = person(entry.student);
        const total = sumCredits(myCourses(u)) - old.credits + c.credits;
        if (total > creditMax(u) || (c.credits < old.credits && total < creditMin(u))) return notify(`異動後 ${u.name} 將${creditIssue(u, total)}。`);
      }
    }
    if (!sameClass || old.credits !== c.credits || old.type !== c.type) {
      c.roster.forEach(e => { delete person(e.student).confirmedAt; });
    }
    Object.assign(old, c);
  } else db.courses.push(c);
  state = {};
  commit(old ? '課程已更新' : '課程已新增');
};
actions.deleteCourse = id => {
  const c = courseById(id);
  if (db.requests.some(r => choiceIds(r.values).includes(id))) return notify('已有學生申請紀錄，無法刪除。');
  if (c.roster.length || [...db.leaves, ...db.attendance, ...db.evaluations].some(r => r.course === id)) return notify('已有選課、假單、點名或評量紀錄，無法刪除。');
  confirmAction('刪除課程', `確定要刪除「${c.name}」嗎？`, '刪除', () => {
    db.courses = db.courses.filter(item => item.id !== id);
    commit('課程已刪除');
  });
};

// 教師名單與學生成績使用同一筆選課紀錄。
pages.grades = () => isStudent() ? transcript() : gradebook();
function gradebook() {
  const courses = myCourses(user);
  const c = courses.find(c => c.id === state.course) || courses[0];
  const title = heading('名單與成績', db.term);
  if (!c) return title + empty('目前沒有授課課程');
  return `${title}<form class="panel" data-form="grades">
    <div class="panel-head">${select('course', courses.map(c => [c.id, `${c.id}　${c.name}`]), c.id, 'aria-label="選擇課程" data-change="roster"')}
      <span>${esc(c.group)} · 共 ${c.roster.length} 人</span><small>${courseLocations(c)}</small></div>
    ${table(['學號', '姓名', '學系', '年級', '期中成績（0–100）', '學期成績（0–100）'], c.roster.map(entry => {
      const u = person(entry.student);
      const score = (key, value, label) => input(`${key}-${u.id}`, value, `type="number" min="0" max="100" step="0.1" aria-label="${esc(u.name)}的${label}" placeholder="未登錄"`);
      return [esc(u.id), esc(u.name), esc(u.dept), u.year, score('midterm', entry.midterm, '期中成績'), score('score', entry.grade, '成績')];
    }), '尚無學生選修')}
    ${c.roster.length ? '<div class="panel-head"><small>留白表示未登錄。期中低於 60 分列入學習預警，學期成績用於學分採計。</small><button class="btn primary">儲存成績</button></div>' : ''}</form>`;
}
changes.roster = id => { state.course = id; render(); };
forms.grades = values => {
  const c = courseById(values.course);
  for (const entry of c.roster) {
    const midterm = values[`midterm-${entry.student}`];
    entry.midterm = midterm === '' ? null : Number(midterm);
    const grade = values[`score-${entry.student}`];
    entry.grade = grade === '' ? null : Number(grade);
  }
  commit('成績已儲存');
};
function gradeRecords() {
  const current = myCourses(user).map(c => ({ ...c, term: db.term, grade: enrollment(c, user.id).grade }));
  return [...current, ...db.history.filter(h => h.student === user.id)];
}
function transcript() {
  const all = gradeRecords();
  const terms = [...new Set([db.term, ...all.map(h => h.term)])];
  const term = state.term || db.term;
  const list = all.filter(c => c.term === term);
  const marked = list.filter(c => c.grade !== null);
  const weight = sumCredits(marked);
  const average = weight ? (marked.reduce((sum, c) => sum + c.grade * c.credits, 0) / weight).toFixed(2) : '—';
  const earned = items => sumCredits(items.filter(c => c.grade >= 60));
  const rows = list.map(c => [esc(c.name), c.credits, c.grade ?? '—', c.grade === null ? tag('未登錄', 'amber') : c.grade >= 60 ? tag('及格', 'green') : tag('不及格')]);
  if (term === db.term) rows.push(...stoppedCourses(user).map(c => [esc(c.name), 0, '停 / W', tag('停修')]));
  return `${heading(studentTitles.grades, `${esc(user.name)}　·　${esc(user.dept)}`, select('term', terms, term, 'aria-label="選擇學期" data-change="term"'))}
    ${stats([['修習學分', sumCredits(list)], ['實得學分', earned(list)], ['學期加權平均', average], ['累計實得學分', earned(all)]])}
    <section class="panel">${table(['課程名稱', '學分', '學期成績', '結果'], rows, '本學期尚無修課資料')}</section>
    <p class="schedule-tip">學期平均僅計入已登錄的成績，及格標準為 60 分。</p>`;
}
changes.term = value => { state.term = value; render(); };

// 一張假單對應一位學生在某一天的一門課程。
pages.leave = () => {
  const leaves = myLeaves();
  const title = isStudent() ? studentTitles.leave : '請假審核';
  return `${heading(title, `${db.term}　·　${leaves.filter(pending).length} 張待審核`, isStudent() ? button('applyForCourse', icon('plus') + '新增假單', '', 'btn primary') : '')}
    <section class="panel">${table(['日期', '課程', isStudent() ? '授課教師' : '學生', '假別', '審核狀態', '操作'], leaves.map(l => {
      const c = courseById(l.course);
      return [l.date, esc(c.name), esc(person(isStudent() ? c.teacher : l.student).name), esc(l.type), tag(l.status, pending(l) ? 'amber' : l.status === '已核准' ? 'green' : ''),
        button('leaveDetail', !isStudent() && pending(l) ? '審核' : '查看', l.id, 'btn small')];
    }), isStudent() ? '尚無請假紀錄，點選「新增假單」開始申請。' : '目前沒有學生送出的假單。')}</section>`;
};
function upcoming(c) {
  const today = new Date();
  return dateKey(shiftDay(today, Math.min(...c.slots.map(s => (s.day - today.getDay() + 7) % 7))));
}
actions.applyForCourse = key => {
  const [id, date] = key.split('/');
  const courses = myCourses(user);
  if (!courses.length) return notify('請先選課。');
  const c = courseById(id) || courses[0];
  editor('新增假單', 'leave', `
    ${field('請假課程', select('course', courses.map(c => [c.id, `${c.name} · ${courseTime(c)}`]), c.id, 'data-change="leaveCourse"'))}
    ${field('請假日期', input('date', date || upcoming(c), 'type="date" data-change="leaveDate" required') + holidayLabel(date || upcoming(c)))}
    ${field('假別', select('type', ['病假', '事假', '公假', '喪假', '生理假']))}
    ${field('請假事由', '<textarea name="reason" required rows="4" maxlength="400" placeholder="請簡述原因"></textarea>')}`, '送出申請');
  syncHolidays(dialog);
};
changes.leaveDate = date => {
  const label = dialog.querySelector('[data-holiday]');
  label.dataset.holiday = date;
  label.textContent = '';
  syncHolidays(dialog);
};
changes.leaveCourse = id => {
  const date = upcoming(courseById(id));
  dialog.querySelector('[name=date]').value = date;
  changes.leaveDate(date);
};
forms.leave = ({ course, date, type, reason }) => {
  const c = courseById(course);
  if (!slotsOn(c, date).length) return notify(`此課程於${courseTime(c)}上課，請重新選擇日期。`);
  if (myLeaves().some(l => l.course === course && l.date === date && l.status !== '已退回')) return notify('當天此課程已提交過假單。');
  db.leaves.unshift({ id: newId(), course, student: user.id, date, type, reason: reason.trim(), status: '待審核' });
  commit(`假單已送交${person(c.teacher).name}老師審核`);
};
actions.leaveDetail = id => {
  const l = myLeaves().find(item => item.id === id);
  const c = courseById(l.course);
  let controls = '';
  if (pending(l)) controls = isStudent() ? button('withdraw', '撤回假單', id) : button('reject', '退回', id) + button('approve', '核准', id, 'btn primary');
  showDialog('假單詳情', `<div class="stack"><div class="info-box"><strong>${esc(person(l.student).name)} · ${esc(c.name)}</strong><p>${l.date}　${slotsOn(c, l.date).map(slotTime).join('、')}</p></div>
    <p>${tag(l.type)}　${l.status}</p><p class="prose">${esc(l.reason)}</p>
    ${controls ? `<div class="form-actions">${controls}</div>` : ''}</div>`);
};
actions.withdraw = id => confirmAction('撤回假單', '要撤回這張待審核的假單嗎？', '確定撤回', () => {
  db.leaves = db.leaves.filter(l => l.id !== id);
  commit('假單已撤回');
});
function review(id, status) {
  const leave = myLeaves().find(l => l.id === id && pending(l));
  if (!leave || isStudent()) return;
  leave.status = status;
  commit(`假單${status}`);
}
actions.approve = id => review(id, '已核准');
actions.reject = id => review(id, '已退回');
