// 學生報表直接讀取選課、點名、成績與審核結果。
function report(key, labels, rows, { controls = '', intro = '', note = '', message, subtitle = `${db.term}　·　${studentLine()}` } = {}) {
  return `${heading(studentTitles[key], subtitle, controls + printButton('列印'))}${intro}
    <section class="panel report">${table(labels, rows, message)}${note ? `<div class="plan-note">${note}</div>` : ''}</section>`;
}
const toPage = key => `<a class="btn small" href="#${key}">${studentTitles[key]}</a>`;
const querySelect = (choices, selected, label) => select('filter', choices, selected, `data-change="query" aria-label="${label}"`);
changes.query = value => { state.filter = value; render(); };
const gradeTerms = records => [...new Set([db.term, ...records.map(c => c.term)])];

pages.history = () => {
  const records = gradeRecords();
  const list = records.filter(c => !state.filter || c.term === state.filter);
  const marked = list.filter(c => c.grade !== null);
  const weight = sumCredits(marked);
  const average = weight ? (marked.reduce((n, c) => n + c.grade * c.credits, 0) / weight).toFixed(2) : '—';
  const rows = list.map(c => [
    esc(c.term), esc(c.name), esc(c.type), c.credits, c.grade ?? '未登錄', c.grade >= 60 ? c.credits : 0
  ]);
  if (!state.filter || state.filter === db.term) rows.unshift(...stoppedCourses(user).map(c => [db.term, esc(c.name), esc(c.type), 0, '停 / W', 0]));
  return report('history', ['學期', '課程', '類別', '學分', '學期成績', '實得學分'], rows, {
    subtitle: studentLine(), controls: querySelect([['', '全部學期'], ...gradeTerms(records)], state.filter, '選擇學期'),
    intro: stats([['課程', list.length], ['已登分學分', weight], ['實得學分', sumCredits(marked.filter(c => c.grade >= 60))], ['加權平均', average]]),
    note: '未登分、抵免與零學分課程不計入加權平均。'
  });
};
pages.enrolled = () => {
  const all = gradeRecords();
  const term = state.filter || db.term;
  const list = all.filter(c => c.term === term);
  const rows = list.map(c => [c.id ? courseLabel(c) : esc(c.name), esc(c.type), c.credits,
    c.teacher ? esc(person(c.teacher).name) : '—', c.slots ? courseLocations(c) : '—', tag(c.grade === null ? '修習中' : '已結算', 'green')]);
  if (term === db.term) {
    for (const r of studentRequests(user, 'stop').filter(r => r.status === '已核准')) {
      const c = courseById(r.values.course);
      rows.push([courseLabel(c), esc(c.type), 0, esc(person(c.teacher).name), courseLocations(c), tag(`已停修 · ${r.reviewDate}`)]);
    }
  }
  return report('enrolled', ['課程', '類別', '學分', '教師', '時間 / 地點', '狀態'], rows, {
    subtitle: `${term}　·　${list.length} 門課程，共 ${sumCredits(list)} 學分`,
    controls: querySelect(gradeTerms(all), term, '選擇學期') + toPage('results'), note: '歷年成績資料未保存上課時地及教師的欄位以「—」顯示。'
  });
};
pages.exemptions = () => report('exemptions', ['核准日期', '原修學校', '原科目', '抵免科目', '類別', '抵免學分'],
  exemptionsFor(user).map(({ values, credit, reviewDate }) => [reviewDate, esc(values.school), esc(values.subject), esc(credit.name), esc(credit.type), credit.credits]), {
    controls: toPage('exemption'), message: '目前沒有核准的抵免科目。', note: '核准後計入畢業學分試算，不列入學期成績平均。'
  });

function warningReport(midtermOnly) {
  const attendance = attendanceRecords().filter(r => r.student === user.id && r.status === '缺席');
  const rows = [];
  for (const c of myCourses(user)) {
    const { midterm, grade } = enrollment(c, user.id);
    const absences = attendance.filter(r => r.course === c.id).length;
    const reasons = [];
    if (midterm != null && midterm < 60) reasons.push('期中未及格');
    if (!midtermOnly) {
      if (absences >= 2) reasons.push(`缺席 ${absences} 次`);
      if (grade !== null && grade < 60) reasons.push('學期未及格');
      if (!reasons.length) continue;
    }
    rows.push([courseLabel(c), esc(person(c.teacher).name), midterm ?? '未登錄',
      ...(midtermOnly ? [] : [grade ?? '未登錄']), reasons.length ? reasons.map(r => tag(r)).join(' ') : midterm == null ? '—' : tag('無預警', 'green')]);
  }
  return report(midtermOnly ? 'midterm' : 'warnings', ['課程', '授課教師', '期中成績', ...(midtermOnly ? [] : ['學期成績']), '預警狀況'], rows, {
    controls: toPage(midtermOnly ? 'warnings' : 'midterm'), message: midtermOnly ? '本學期沒有修習課程。' : '目前沒有預警科目。',
    note: midtermOnly ? '示範規則：期中成績低於 60 分列為預警，未登錄不評定。' : '示範規則：期中或學期成績低於 60 分，或同科缺席達 2 次。已核准的假單不計缺席。'
  });
}
pages.midterm = () => warningReport(true);
pages.warnings = () => warningReport(false);

// 每個時段獨立列出，避免跨教室課程或同班同時開課被合併掉。
function scheduleReport(key, label, match, display = value => value) {
  const slots = db.courses.flatMap(c => c.slots.map(s => ({ c, s, value: match(c, s) })));
  const choices = [...new Set(slots.map(r => r.value))].map(v => [v, display(v)]);
  const selected = choices.find(([v]) => v === state.filter) || choices[0];
  const list = slots.filter(r => r.value === selected?.[0]).sort((a, b) => a.s.day - b.s.day || a.s.start - b.s.start);
  return report(key, ['時間', '課程 / 班級', '授課教師', '教室', '類別', '學分', '詳情'], list.map(({ c, s }) => [
    `${slotTime(s)}<small>${slotHours(s)}</small>`, courseLabel(c), esc(person(c.teacher).name), esc(s.room), esc(c.type), c.credits,
    button('catalogDetail', '查看', c.id, 'link')
  ]), { subtitle: `${db.term}　·　${esc(selected?.[1])}　·　${list.length} 個上課時段`, controls: querySelect(choices, selected?.[0], `選擇${label}`),
    note: '依星期與節次排列，多時段課程分列，學分按課程計算。' });
}
pages.teacherSchedule = () => scheduleReport('teacherSchedule', '教師', c => c.teacher, id => `${person(id).name} · ${person(id).dept}`);
pages.roomSchedule = () => scheduleReport('roomSchedule', '教室', (_, s) => s.room);
pages.classSchedule = () => scheduleReport('classSchedule', '班級', c => c.group);

pages.curriculum = () => {
  const dept = state.filter || user.dept;
  const plan = degreePlans[dept];
  const list = db.courses.filter(c => c.dept === dept || ['共同', '通識'].includes(c.type));
  const goals = ['共同科目', '通識課程', '專業必修', '專業選修'].map((name, i) => [name, `${plan.goals[i]} 學分`]);
  return report('curriculum', ['建議班級', '課號', '課程', '類別', '學分', '上課時間'], list.map(c => [
    esc(c.group), esc(c.id), esc(c.name), esc(c.type), c.credits, courseTime(c)
  ]), { controls: querySelect(departments, dept, '選擇學系'), subtitle: `${esc(dept)}　·　畢業應修 ${plan.goals.reduce((a, b) => a + b)} 學分`, intro: stats(goals),
    note: `上表列出本學期開設的示範科目，完整修課規劃見 <a class="link" href="${plan.url}" target="_blank" rel="noopener">${plan.source} ↗</a>。` });
};
function programList() {
  const others = departments.filter(dept => dept !== user.dept);
  return [
    { key: 'micro', name: '數位素養微學程', goal: 6, ids: ['GE101', 'CS206', 'CS205', 'TM203'] },
    { key: 'micro', name: '浯島文化微學程', goal: 6, ids: ['GE102', 'GE104', 'AR202', 'TM202'] },
    { key: 'cross', name: '智慧觀光跨領域學程', goal: 10, ids: ['CS204', 'CS205', 'TM201', 'TM202', 'TM203', 'BA201'] },
    { key: 'cross', name: '永續聚落跨領域學程', goal: 10, ids: ['GE102', 'AR201', 'AR202', 'AR203', 'TM202', 'GE103'] },
    ...others.flatMap(dept => ['輔系', '雙主修'].map((type, i) => ({ key: 'minor', name: `${dept} · ${type}`,
      goal: i ? degreePlans[dept].goals[2] : 20, ids: db.courses.filter(c => c.dept === dept).map(c => c.id) })))
  ];
}
pages.programs = () => report('programs', ['學程名稱', '目標學分', '本期相關課程', '試算'], programList().filter(p => p.key !== 'minor').map(p => [
  p.name, p.goal, p.ids.map(courseById).filter(Boolean).map(c => esc(c.name)).join('、'), button('programResult', '查看進度', p.name, 'link')
]), { intro: taicaPanel(), subtitle: '金大公開課程與個人學程試算', note: '上表為示範學程及門檻。請至「查詢 → 跨域修習專區」查看本人的修課結果。' });
actions.programResult = name => {
  const program = programList().find(p => p.name === name);
  location.hash = `${program.key}/${encodeURIComponent(name)}`;
};
for (const key of ['micro', 'cross', 'minor']) {
  pages[key] = () => {
    const list = programList().filter(p => p.key === key);
    const program = list.find(p => p.name === state.filter || (!state.filter && encodeURIComponent(p.name) === location.hash.split('/')[1])) || list[0];
    let earned = 0, taking = 0;
    const rows = program.ids.map(courseById).filter(Boolean).map(c => {
      const entry = enrollment(c, user.id);
      const exempt = exemptionsFor(user).find(r => r.values.course === c.id);
      const passed = exempt || entry?.grade >= 60;
      if (passed) earned += exempt ? exempt.credit.credits : c.credits;
      if (entry?.grade === null) taking += c.credits;
      const status = exempt ? '抵免' : !entry ? '未修習' : entry.grade === null ? '修習中' : passed ? '及格' : '不及格';
      return [courseLabel(c), esc(c.dept), c.credits, entry?.grade ?? '—', tag(status, passed ? 'green' : 'amber')];
    });
    return report(key, ['課程', '系所', '學分', '成績', '結果'], rows, {
      subtitle: `${program.name}　·　示範試算`, controls: querySelect(list.map(p => p.name), program.name, '選擇學程'),
      intro: stats([['目標學分', program.goal], ['已取得', earned], ['修習中', taking], ['尚缺', Math.max(0, program.goal - earned)]]),
      note: '以展示版現有課號比對修課與抵免紀錄，僅供試算，不代表已獲准修讀或取得資格。'
    });
  };
}

pages.clearance = () => {
  const { applied, total } = degreeAudit();
  const suspended = user.standing && user.standing !== '在學';
  const pendingCount = db.requests.filter(r => r.student === user.id && pending(r)).length + myLeaves().filter(pending).length;
  const checks = [
    ['教務處', '學籍異動或畢業學分', suspended ? user.standing : `${applied} / ${total} 學分`, suspended || applied === total],
    ['總務處', '本學期學雜費', user.payment ? '已繳清' : '尚未繳清', !!user.payment],
    ['學務處', '校務申請及假單', `${pendingCount} 件待審`, !pendingCount]
  ];
  return report('clearance', ['單位', '審核項目', '目前資料', '檢核狀態'], checks.map(([dept, item, detail, ok]) => [dept, item, detail, ok ? tag('通過', 'green') : tag('待完成', 'amber')]),
    { note: '此表僅依模擬資料預先檢核，不代表正式離校核准。' });
};
pages.awards = () => report('awards', ['學期', '獎懲類別', '次數', '事由', '提報單位'],
  (user.awards || []).map(r => [esc(r.term), esc(r.type), r.count, esc(r.reason), esc(r.unit)]), { subtitle: studentLine(), message: '在學期間尚無獎懲紀錄。', note: '在學期間獎懲紀錄（示範資料）。' });
pages.military = () => {
  const r = user.military;
  return report('military', ['申辦日期', '申辦項目', '承辦單位', '辦理狀態'], r ? [[r.date, esc(r.type), esc(r.unit), tag(r.status, 'green')]] : [],
    { message: '本學期沒有兵役申辦紀錄。', note: '示範資料，僅顯示本人在校申辦紀錄。' });
};
pages.eligibility = () => {
  const r = studentRequests(user, 'aid')[0];
  const status = r?.status === '已核准' ? '符合資格' : r?.status || '尚未申請';
  return report('eligibility', ['學期', '學籍狀況', '申請類別', '資格審查', '審核說明'], [[db.term, user.standing || '在學', esc(r?.values.category || '—'),
    tag(status, status === '符合資格' ? 'green' : 'amber'), esc(r?.comment || '—')]], { controls: toPage('aid'), note: '資格狀態依本學期弱勢助學補助申請的模擬審核結果更新。' });
};
pages.mail = () => {
  const people = db.users.filter(u => u.role !== 'admin' && (!state.role || u.role === state.role) &&
    `${u.id} ${u.name} ${u.email} ${u.dept}`.toLowerCase().includes((state.search || '').toLowerCase()));
  const form = `<form class="row" data-form="mail">${select('role', [['', '全部師生'], ['teacher', '教師'], ['student', '學生']], state.role, 'aria-label="身分"')}
    ${input('search', state.search, 'type="search" placeholder="姓名、編號、系所或信箱" aria-label="搜尋師生"')}<button class="btn primary">查詢</button>${button('clearSearch', '清除', '', 'link')}</form>`;
  return report('mail', ['身分', '學號 / 教師編號', '姓名', '單位', '電子信箱'], people.map(u => [roles[u.role], esc(u.id), esc(u.name), esc(u.dept),
    `<a class="link" href="mailto:${esc(u.email)}">${esc(u.email)}</a>`]), { controls: form, subtitle: `示範通訊錄 · ${people.length} 筆`, message: '找不到符合條件的師生。' });
};

forms.mail = ({ role, search }) => { state = { role, search: search.trim() }; render(); };
pages.replies = () => report('replies', ['課程', '授課教師', '評量狀態', '教師回覆日期', '課程回覆'], myCourses(user).map(c => [
  courseLabel(c), esc(person(c.teacher).name), evaluationFor(c.id) ? tag('已填寫', 'green') : tag('未填寫', 'amber'),
  c.reply?.date || '—', `<p class="prose">${esc(c.reply?.text || '尚未回覆')}</p>`
]), { controls: toPage('evaluation'), note: '教師回覆以課程為單位，所有修課學生皆可查看。' });
pages.feedback = () => `${heading('教學評量回覆', `${db.term} · 以課程為單位回覆修課學生`)}
  <section class="panel report">${table(['課程', '已填份數', '回覆內容', '操作'], myCourses(user).map(c => [courseLabel(c),
    db.evaluations.filter(r => r.course === c.id).length, `<p class="prose">${esc(c.reply?.text || '尚未回覆')}</p>`, button('reply', '查看評量與回覆', c.id, 'btn small')]))}</section>`;
actions.reply = id => {
  const c = courseById(id);
  const list = db.evaluations.filter(r => r.course === id);
  const scores = evaluationQuestions.map((q, i) => [q, (list.reduce((total, r) => total + r.scores[i], 0) / list.length).toFixed(1)]);
  editor(c.name, 'reply', `${input('course', id, 'type="hidden"')}${list.length ? table(['評量項目', '平均分數'], scores) : '尚未收到評量。'}
    ${list.filter(r => r.comment).map(r => `<p class="info-box prose">${esc(r.comment)}</p>`).join('')}
    ${field('給修課學生的回覆', `<textarea name="text" rows="4" required maxlength="500">${esc(c.reply?.text)}</textarea>`)}`, '發布回覆');
};
forms.reply = ({ course, text }) => {
  const c = courseById(course);
  if (c.teacher !== user.id) return;
  c.reply = { text: text.trim(), date: dateKey(new Date()) };
  commit('已發布教師回覆');
};
