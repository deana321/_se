// 申請表與審核共用案件，保留送件時的欄位文字，供之後查閱。
const requestTypes = {
  stop: {
    hint: '核准後自課表移除，停修紀錄保留在「選課資料查詢」。已登分、待審假單或低於學分下限的課程無法停修。',
    fields: [['course', '停修課程', 'course'], ['reason', '停修原因', 'reason']]
  },
  general: {
    hint: '依序選填最多十個不同志願。展示版由教務審核，依志願序加選一門符合名額、時段與學分限制的通識課。',
    get fields() {
      return Array.from({ length: Math.min(10, requestCourses('general').length) }, (_, i) =>
        i ? [`choice${i + 1}`, `第${'一二三四五六七八九十'[i]}志願（選填）`, 'optionalCourse'] : ['course', '第一志願', 'course']);
    }
  },
  manual: {
    hint: '可申請由教務人員在一般加選階段外辦理。核准時仍須符合名額、衝堂與學分限制。',
    fields: [['course', '申請課程', 'course'], ['permission', '授課教師意見', ['已取得同意', '待教師確認']], ['reason', '人工加選原因', 'reason']]
  },
  extra: {
    hint: '一般上限為 25 學分，可申請提高至 26–29 學分。核准後可回到線上加選作業選課。',
    fields: [['limit', '申請學分上限', 'limit'], ['reason', '超修原因及修課規劃', 'reason']]
  },
  reduced: {
    hint: '依教務處說明，酌減適用應屆畢業生。展示版開放各年級練習，核准後調整退選與選課確認的學分下限。',
    fields: [['limit', '申請學分下限', 'limit'], ['reason', '酌減原因', 'reason']]
  },
  exemption: {
    hint: '選擇尚未修習的本校科目，填寫原課程資料。核准學分列入畢業試算，可在「抵免科目查詢」查看。',
    fields: [['course', '欲抵免科目', 'course'], ['school', '原修學校'], ['subject', '原修科目'], ['credits', '原修學分', 'number'], ['score', '原修成績（60–100）', 'score']]
  },
  suspension: {
    hint: '核准後更新基本資料表中的學籍狀況。休學可辦理復學，退學不適用復學作業。',
    fields: [['kind', '異動類別', ['休學', '退學']], ['date', '預計異動日期', 'date'], ['reason', '申請事由', 'reason']]
  },
  resume: {
    hint: '適用於已核准休學的學生，復學核准後學籍狀況將改為「在學」。',
    fields: [['date', '預計復學日期', 'date'], ['reason', '復學原因及修課計畫', 'reason']]
  },
  dorm: {
    hint: '填寫本學期住宿意願。核准代表通過住宿申請，房型與寢室以後續分配為準。',
    fields: [['building', '宿舍志願', ['一般學生宿舍', '無障礙宿舍', '不指定']], ['room', '房型', ['四人房', '雙人房', '不指定']],
      ['period', '住宿期間', ['本學期', '全學年', '寒假', '暑假']], ['phone', '聯絡電話', 'tel']]
  },
  aid: {
    hint: '申請後可至「學生弱勢助學金資格查詢」追蹤結果。展示版請填寫範例資料。',
    fields: [['category', '申請類別', ['弱勢助學金', '生活助學金', '緊急紓困助學金']], ['family', '家庭人口數', 'number'],
      ['income', '家庭年所得區間', ['40 萬元以下', '逾 40 至 70 萬元', '逾 70 至 90 萬元', '逾 90 萬元']], ['reason', '申請說明', 'reason']]
  },
  discount: {
    hint: '限尚未繳費者申請。示範減免額為 3,000 元，核准後自本學期帳單扣除。',
    fields: [['category', '減免身分', ['低收入戶', '中低收入戶', '身心障礙學生或子女', '原住民學生', '特殊境遇家庭子女']],
      ['document', '證明文件名稱'], ['reason', '申請說明', 'reason']]
  },
  activity: {
    hint: '從已登錄的社團學期計畫選擇活動，填寫執行細節後送審。',
    fields: [['plan', '預計活動', 'plan'], ['people', '預計參加人數', 'number'], ['budget', '活動預算（元）', 'budget'], ['reason', '活動流程及安全規劃', 'reason']]
  }
};
const requestStatus = r => tag(r.status, pending(r) ? 'amber' : r.status === '已核准' ? 'green' : '');
const activeRequest = r => pending(r) || r.status === '已核准';
const requestById = id => db.requests.find(r => r.id === id && (isAdmin() || r.student === user.id));
const choiceIds = v => [v.course, ...Array.from({ length: 9 }, (_, i) => v[`choice${i + 2}`])].filter(Boolean);

function requestCourses(type) {
  const taken = myCourses(user);
  const stopped = stoppedCourses(user);
  const available = db.courses.filter(c => !taken.includes(c) && !stopped.includes(c) && !exemptionsFor(user).some(r => r.values.course === c.id));
  if (type === 'stop') return taken.filter(c => enrollment(c, user.id).grade === null);
  if (type === 'general') return available.filter(c => c.type === '通識');
  if (type === 'exemption') return available.filter(c => c.credits > 0);
  return available;
}
function requestField(type, [key, label, kind]) {
  let control;
  if (Array.isArray(kind)) control = select(key, kind);
  else if (kind === 'course' || kind === 'optionalCourse') {
    const choices = requestCourses(type).map(c => [c.id, `${c.id} ${c.name} · ${c.credits} 學分 · ${courseTime(c)}`]);
    control = select(key, [['', kind === 'course' ? '請選擇課程' : '不填寫'], ...choices], '', kind === 'course' ? 'required' : '');
  } else if (kind === 'plan') {
    control = select(key, myPlans().map(p => [p.id, `${clubById(p.club).name} · ${p.title} · ${p.date} · ${p.place}`]), '', 'required');
  } else if (kind === 'limit') {
    const upper = type === 'extra';
    const min = upper ? 26 : 1, max = upper ? 29 : standardMin(user) - 1;
    control = input(key, upper ? min : max, `type="number" min="${min}" max="${max}" required`);
  } else if (kind === 'reason') control = `<textarea name="${key}" rows="4" maxlength="600" required></textarea>`;
  else if (kind === 'date') control = input(key, dateKey(new Date()), 'type="date" required');
  else if (kind === 'tel') control = input(key, user.phone, 'type="tel" maxlength="20" required');
  else if (kind === 'score') control = input(key, '', 'type="number" min="60" max="100" step="0.1" required');
  else if (kind === 'budget' || kind === 'number') control = input(key, '', `type="number" min="${kind === 'budget' ? 0 : 1}" max="9999999" required`);
  else control = input(key, '', 'maxlength="80" required');
  return field(label, control);
}
function requestBlock(type) {
  if (type === 'activity' && !myPlans().length) return '請先至「學期預計活動登錄作業」新增活動。';
  if (type === 'resume' && user.standing !== '休學') return '目前學籍非休學，須有已核准的休學紀錄才能復學。';
  if (type === 'suspension' && user.standing === '退學') return '目前已退學。';
  if (type === 'discount' && user.payment) return '本學期已繳費，無法申請減免。';
  if (type === 'general' && db.phase === phases[2]) return '選課已截止。';
  if (['stop', 'general', 'manual', 'exemption'].includes(type) && !requestCourses(type).length) return '目前沒有符合條件的課程。';
  if (['stop', 'manual', 'exemption', 'activity'].includes(type)) return '';
  const previous = studentRequests(user, type);
  if (previous.some(pending)) return '已有申請待審，若需修改，請先撤回原申請。';
  if (!['resume', 'suspension'].includes(type) && previous.some(activeRequest)) return '本學期已核准。';
  return '';
}
for (const type of Object.keys(requestTypes)) {
  pages[type] = () => {
    const records = studentRequests(user, type);
    const block = requestBlock(type);
    const links = { activity: 'plans', exemption: 'exemptions', aid: 'eligibility', discount: 'fees', resume: 'suspension', suspension: 'basics', stop: 'enrolled', general: 'results', manual: 'results' };
    const add = block ? '' : button('newRequest', icon('plus') + (type === 'general' ? '登記志願' : '新增申請'), type, 'btn primary');
    const controls = (links[type] ? toPage(links[type]) : '') + add;
    const credits = ['extra', 'reduced', 'stop', 'manual', 'general'].includes(type)
      ? `<p>目前 ${sumCredits(myCourses(user))} 學分　·　應修 ${creditMin(user)}–${creditMax(user)} 學分</p>` : '';
    return `${heading(studentTitles[type], `${db.term}　·　${studentLine()}`, controls)}
      <section class="panel report"><div class="panel-head"><div><h2>申請紀錄</h2>${credits}</div>${tag('模擬申請')}</div>
      <div class="plan-note">${requestTypes[type].hint}${credits ? ' <a class="link" href="https://teach.nqu.edu.tw/p/412-1001-1699.php?Lang=zh-tw" target="_blank" rel="noopener">教務處選課問答 ↗</a>' : ''}${block ? `<p class="danger">${block}</p>` : ''}</div>
      ${table(['申請日期', '申請內容', '狀態', '審核結果', '操作'], records.map(r => [r.date, esc(r.details[0][1]), requestStatus(r),
        esc(r.result || r.comment || '—'), button('requestDetail', '查看', r.id, 'btn small')]), '尚無申請紀錄。')}</section>`;
  };
}
actions.newRequest = type => {
  const block = requestBlock(type);
  if (block) return notify(block);
  const { fields, hint } = requestTypes[type];
  editor(studentTitles[type], 'request', `${input('type', type, 'type="hidden"')}<div class="info-box">${hint}</div>
    ${fields.map(f => requestField(type, f)).join('')}<small>此為課程展示，送出後由示範教務帳號審核。</small>`, type === 'general' ? '送出志願' : '送出申請');
};
forms.request = ({ type, ...values }, form) => {
  const block = requestBlock(type);
  if (block) return notify(block);
  const existing = studentRequests(user, type).filter(activeRequest);
  if (values.course && !requestCourses(type).some(c => c.id === values.course)) return notify('請重新選擇課程。');
  if (type === 'general') {
    const ids = choiceIds(values);
    if (ids.some((id, i) => i && id !== values[`choice${i + 1}`])) return notify('請依序填寫志願。');
    if (new Set(ids).size !== ids.length) return notify('志願不可重複。');
  }
  if (type === 'exemption' && Number(values.credits) < courseById(values.course).credits) return notify('原修學分不得低於欲抵免科目的學分。');
  if (existing.some(r => values.course && pending(r) && r.values.course === values.course)) return notify('此課程已有待審案件。');
  if (type === 'activity' && existing.some(r => r.values.plan === values.plan)) return notify('此活動已送審或已核准。');
  const details = requestTypes[type].fields.map(([key, label]) => {
    values[key] = values[key].trim();
    return [label, form.elements.namedItem(key).selectedOptions?.[0]?.textContent || values[key]];
  });
  db.requests.unshift({ id: newId(), student: user.id, date: dateKey(new Date()), type, values, details, status: '待審核' });
  commit('已送交教務人員審核');
};
actions.requestDetail = id => {
  const r = requestById(id);
  if (!r) return;
  const details = `<div class="info-box">${esc(person(r.student).name)} · ${esc(r.student)}　${r.date}　${requestStatus(r)}</div>
    ${r.details.map(([label, value]) => `<div><small>${label}</small><p class="prose">${esc(value)}</p></div>`).join('')}`;
  if (isAdmin() && pending(r)) {
    editor(studentTitles[r.type], 'reviewRequest', `${input('id', id, 'type="hidden"')}${details}
      ${field('審核決定', select('decision', ['已核准', '已退回']))}
      ${field('審核說明（退回必填）', '<textarea name="comment" maxlength="300" rows="3"></textarea>')}`, '送出審核');
    return;
  }
  const outcome = pending(r) ? button('withdrawRequest', '撤回申請', id) : `<div class="info-box">${esc(r.reviewDate)} ${esc(r.result || r.status)}<p class="prose">${esc(r.comment)}</p></div>`;
  showDialog(studentTitles[r.type], `<div class="stack">${details}${outcome}</div>`);
};
actions.withdrawRequest = id => {
  const r = requestById(id);
  if (!isStudent() || !r || !pending(r)) return;
  confirmAction('撤回申請', `確定要撤回「${studentTitles[r.type]}」嗎？`, '確定撤回', () => {
    r.status = '已撤回';
    r.reviewDate = dateKey(new Date());
    commit('已撤回申請');
  });
};

pages.requests = () => {
  const status = state.status ?? '待審核';
  const choices = Object.keys(requestTypes).map(type => [type, studentTitles[type]]);
  const list = db.requests.filter(r => (!status || r.status === status) && (!state.filter || r.type === state.filter));
  return `${heading('學生申請審核', `${db.term}　·　${db.requests.filter(pending).length} 件待審核`)}
    <section class="panel report"><div class="panel-head filters">
      ${select('status', [['', '全部狀態'], '待審核', '已核准', '已退回', '已撤回'], status, 'aria-label="審核狀態" data-change="requestStatus"')}
      ${querySelect([['', '全部申請'], ...choices], state.filter, '申請類別')}</div>
    ${table(['申請日期', '學生', '類別', '申請內容', '狀態', '操作'], list.map(r => [r.date, `${esc(person(r.student).name)}<small>${esc(r.student)}</small>`,
      studentTitles[r.type], esc(r.details[0][1]), requestStatus(r), button('requestDetail', pending(r) ? '審核' : '查看', r.id, 'btn small')]), '目前沒有符合條件的申請。')}</section>`;
};
changes.requestStatus = status => { state.status = status; render(); };

// 送件後名額、成績與課表都可能改變，核准當下再檢查一次。
function approveRequest(r) {
  const u = person(r.student);
  const { type, values: v } = r;
  if (['stop', 'manual', 'general'].includes(type)) {
    const dropping = type === 'stop';
    const courses = choiceIds(v).map(courseById);
    const issue = c => selectionIssue(c, dropping, u, true);
    const course = courses.find(c => (type !== 'general' || c.type === '通識') && !issue(c));
    if (!course) return courses.length === 1 ? issue(courses[0]) || '非通識課程' : '所有志願均不符合加選條件。';
    updateRoster(course, u, dropping);
    r.result = `已${dropping ? '停修' : '加選'}「${course.name}」`;
  } else if (type === 'exemption') {
    const { id, name, type, dept, credits } = courseById(v.course);
    if (enrollment(courseById(id), u.id) || exemptionsFor(u).some(e => e.values.course === id)) return '該科目已選修或已抵免。';
    if (!credits || credits > Number(v.credits)) return '課程學分已異動，請重新申請。';
    r.credit = { id, name, type, dept, credits, exempt: true };
    r.result = `已抵免 ${credits} 學分`;
  } else if (type === 'extra') {
    u.extraMax = Number(v.limit);
    r.result = `學分上限調整為 ${u.extraMax}`;
  } else if (type === 'reduced') {
    if (Number(v.limit) >= standardMin(u)) return '申請下限不低於目前應修學分。';
    u.reducedMin = Number(v.limit);
    r.result = `學分下限調整為 ${u.reducedMin}`;
  } else if (type === 'suspension') {
    u.standing = v.kind;
  } else if (type === 'resume') {
    if (u.standing !== '休學') return '學生目前非休學狀態。';
    u.standing = '在學';
  } else if (type === 'discount') {
    if (u.payment) return '該學生已完成繳費。';
    u.discount = 3000;
    r.result = `已減免 ${money(u.discount)}`;
  }
  return '';
}
forms.reviewRequest = ({ id, decision, comment }) => {
  const r = requestById(id);
  if (!isAdmin() || !r || !pending(r)) return;
  if (decision === '已退回' && !comment.trim()) return notify('請說明退回原因。');
  if (decision === '已核准') {
    const error = approveRequest(r);
    if (error) return notify(error);
  }
  Object.assign(r, { status: decision, comment: comment.trim(), reviewDate: dateKey(new Date()) });
  commit(`申請${decision}`);
};
