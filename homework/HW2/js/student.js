const studentLine = () => `${esc(user.name)} · ${esc(user.id)} · ${esc(user.dept)} ${user.year} 年級`;
const printButton = label => button('print', icon('print') + label);
const courseLabel = c => `<strong>${esc(c.name)}</strong><small>${esc(c.id)} · ${esc(c.group)}</small>`;

pages.results = () => {
  const courses = myCourses(user);
  const total = sumCredits(courses);
  const issue = creditIssue(user, total);
  const confirmed = user.confirmedAt;
  const controls = `<a href="#courses" class="btn">線上加選</a><a href="#dropCourses" class="btn">線上退選</a>${printButton('列印結果')}`;
  const status = confirmed ? tag('已確認', 'green') + ` ${esc(confirmed)}` : tag(issue || '待確認', 'amber');
  return `${heading(studentTitles.results, `${db.term}　·　${studentLine()}`, controls)}
    <section class="panel">
      <div class="panel-head"><div><h2>${courses.length} 門課程 · ${total} 學分</h2>
        <small>${db.phase}　·　應修 ${creditMin(user)}–${creditMax(user)} 學分</small></div>
        <div class="row">${status}${!issue && !confirmed ? button('confirmResults', '確認選課結果', '', 'btn primary no-print') : ''}</div></div>
      ${table(['課程 / 班級', '授課教師', '時間 / 地點', '類別', '學分', '來源'], courses.map(c => [
        courseLabel(c), esc(person(c.teacher).name), courseLocations(c), esc(c.type), c.credits, esc(c.source)
      ]), '尚未選課，請先至選課系統加選。')}
      <p class="schedule-tip">本表為模擬選課紀錄。${sourceNote} 加退選或課程內容異動後請重新確認。</p>
    </section>`;
};
actions.confirmResults = () => {
  const total = sumCredits(myCourses(user));
  const issue = creditIssue(user, total);
  if (issue) return notify(issue);
  confirmAction('確認選課結果', `已核對上課時間、教室及學分數，確認本學期共修習 ${total} 學分？`, '確認無誤', () => {
    const now = new Date();
    user.confirmedAt = `${dateKey(now)} ${two(now.getHours())}:${two(now.getMinutes())}`;
    commit('選課結果已確認，可列印留存');
  });
};

// 數字依序為共同科目、通識、專業必修（含院必修）、專業選修。
const degreePlans = {
  '資訊工程學系': { goals: [8, 16, 57, 49], outside: 12, source: '114 入學課程地圖', url: 'https://ecampus.nqu.edu.tw/CourseMap/viewmap.aspx?mid=f8a03a8c-9111-4c13-82a6-6384528bdb77' },
  '企業管理學系': { goals: [8, 16, 64, 40], outside: 15, source: '114 入學課程規劃表', url: 'https://eduba.nqu.edu.tw/p/406-1032-24589,r300.php?Lang=zh-tw' },
  '建築學系': { goals: [8, 16, 100, 34], source: '115 課程地圖（總額參考，分類為示範）', url: 'https://ecampus.nqu.edu.tw/CourseMap/viewmap.aspx?mid=8024c899-b559-486b-9cbd-4092f59339c7' },
  '觀光管理學系': { goals: [8, 16, 67, 37], outside: 8, source: '114 入學課程規劃表', url: 'https://tourism.nqu.edu.tw/var/file/33/1033/img/125/423893865.pdf' }
};
const progressBar = (value, max, label) => `<progress value="${Math.min(value, max)}" max="${max}" aria-label="${label}"></progress>`;
function degreeAudit() {
  const plan = degreePlans[user.dept];
  const categories = ['共同科目', '通識課程', '專業必修', '專業選修'];
  const groups = categories.map((label, i) => ({ label, goal: plan.goals[i], earned: 0, pending: 0 }));
  let outside = 0;
  for (const c of [...gradeRecords(), ...exemptionsFor(user).map(r => r.credit)]) {
    const crossDept = c.dept && c.dept !== user.dept && ['必修', '選修'].includes(c.type);
    const group = groups[crossDept ? 3 : ['共同', '通識', '必修', '選修'].indexOf(c.type)];
    if (c.grade === null) group.pending += c.credits;
    else if (c.exempt || c.grade >= 60) {
      if (crossDept) outside += c.credits;
      else group.earned += c.credits;
    }
  }
  groups[3].earned += Math.min(outside, plan.outside ?? outside);
  const total = groups.reduce((n, g) => n + g.goal, 0);
  const applied = groups.reduce((n, g) => n + Math.min(g.earned, g.goal), 0);
  return { plan, groups, applied, total };
}
pages.progress = () => {
  const { plan, groups, applied, total } = degreeAudit();
  return `${heading(studentTitles.progress, studentLine(), '<a href="#exemptions" class="btn">抵免科目</a><a href="#grades" class="btn">學期成績</a>')}
    <section class="panel"><div class="panel-head"><div><h2>已採計 ${applied} / ${total} 學分</h2>
      <small>尚缺 ${total - applied} 學分 · 各類超修學分不互抵</small></div>${progressBar(applied, total, '整體進度')}</div>
      ${table(['學分分類', '應修', '已取得', '修習中', '尚缺', '分類進度'], groups.map(g => [
        g.label, g.goal, g.earned, g.pending, Math.max(0, g.goal - g.earned), progressBar(g.earned, g.goal, g.label)
      ]))}
      <div class="plan-note"><a class="link" href="${plan.url}" target="_blank" rel="noopener">${plan.source} ↗</a>
        <p>示範試算：60 分以上或已核准抵免列入，未登分列為修習中。專業必修含院必修。${plan.outside ? `外系專業課程以選修採計，上限 ${plan.outside} 學分。` : '建築系未查得 114 入學課程地圖，分類門檻為示範。'}</p>
        <p>學分以外的畢業條件須另行核對${user.dept === '資訊工程學系' ? '，包括英文、資訊能力與資訊相關專業證照' : ''}。</p></div>
    </section>`;
};

// 115 學年度日間學士班全額標準；舊學期只作示範，繳費後保留當時的帳單。
const money = amount => `NT$ ${amount.toLocaleString('zh-TW')}`;
function feeBill(term, dept, discount = 0) {
  const [tuition, fees] = ['資訊工程學系', '建築學系'].includes(dept) ? [15484, 9906] : [15346, 6696];
  return { term, dept, tuition, fees, discount };
}
pages.fees = () => {
  const bills = new Map();
  bills.set(db.term, user.payment || feeBill(db.term, user.dept, user.discount));
  for (const h of db.history) {
    if (h.student === user.id && !bills.has(h.term)) bills.set(h.term, feeBill(h.term, h.dept || user.dept));
  }
  const bill = bills.get(state.term) || bills.get(db.term);
  const { term, dept, tuition, fees, paidAt, discount = 0 } = bill;
  const paid = term !== db.term || paidAt;
  const choices = [...bills.keys()].map(t => [t, `${t} · ${t === db.term && !user.payment ? '未繳費' : '已繳費'}`]);
  const controls = select('term', choices, term, 'aria-label="查詢學期" data-change="term"') + printButton('列印明細');
  return `${heading('學雜費查詢', `${esc(user.name)} · ${esc(user.id)} · ${esc(dept)}`, controls)}
    <section class="panel"><div class="panel-head"><h2>${term} · 模擬繳費明細</h2>
      <div class="row">${paid ? tag('已繳費', 'green') : tag('未繳費', 'amber')}${paidAt ? `<small>${esc(paidAt)}</small>` : ''}</div></div>
      ${table(['收費項目', '金額（新臺幣）'], [['學費', money(tuition)], ['雜費', money(fees)], ...(discount ? [['核准減免', money(-discount)]] : [])])}
      <div class="panel-head bill-total"><h2>合計 ${money(tuition + fees - discount)}</h2>
        ${paid ? '' : button('pay', '模擬繳費', '', 'btn primary no-print')}</div>
      <div class="plan-note"><a class="link" href="https://teach.nqu.edu.tw/var/file/1/1001/img/586167384.pdf" target="_blank" rel="noopener">115 學年度日間部學雜費標準 ↗</a>
      <p>以學士班正常修業年限的全額標準試算。其他學年度金額及所有繳費紀錄均為示範，無實際金流，本表不作繳費證明。</p></div>
    </section>`;
};
actions.pay = () => {
  if (user.payment || (state.term && state.term !== db.term)) return;
  if (studentRequests(user, 'discount').some(pending)) return notify('學雜費減免審核中，請於審核完成或撤回申請後繳費。');
  const bill = feeBill(db.term, user.dept, user.discount);
  confirmAction('模擬繳費', `${db.term} · ${money(bill.tuition + bill.fees - bill.discount)}\n確認將本學期帳單標記為已繳費？此操作不會實際扣款。`, '確認模擬繳費', () => {
    user.payment = { ...bill, paidAt: dateKey(new Date()) };
    commit('已完成模擬繳費');
  });
};

const evaluationQuestions = ['課程目標與進度說明清楚', '授課內容有助於理解課程', '教師提供適當的互動與回饋', '整體而言，我滿意這門課'];
const evaluationFor = id => db.evaluations.find(r => r.student === user.id && r.course === id);
pages.evaluation = () => {
  const courses = myCourses(user);
  const done = courses.filter(c => evaluationFor(c.id)).length;
  return `${heading(studentTitles.evaluation, `${db.term}　·　已完成 ${done} / ${courses.length} 門`, courses.length ? progressBar(done, courses.length, '評量完成進度') : '')}
    <section class="panel">${table(['課程 / 班級', '授課教師', '評量狀態', '操作'], courses.map(c => {
      const entry = evaluationFor(c.id);
      return [courseLabel(c), esc(person(c.teacher).name), entry ? `${tag('已完成', 'green')}<small>${entry.date}</small>` : tag('待填寫', 'amber'),
        button('evaluate', entry ? '查看回覆' : '填寫評量', c.id, entry ? 'btn small' : 'btn small primary')];
    }), '本學期尚無可評量的課程。')}<p class="schedule-tip">示範問卷，每門課可送出一次。回覆僅儲存在此瀏覽器。</p></section>`;
};
actions.evaluate = id => {
  const c = courseById(id);
  const entry = evaluationFor(id);
  const intro = `<div class="info-box"><strong>${esc(c.name)} · ${esc(person(c.teacher).name)} 老師</strong><p>1 分為非常不同意，5 分為非常同意。</p></div>`;
  if (entry) {
    showDialog('查看評量回覆', `<div class="stack">${intro}${evaluationQuestions.map((q, i) => `<div class="answer">${q}${tag(`${entry.scores[i]} 分`, 'green')}</div>`).join('')}
      <p class="prose">其他建議：${esc(entry.comment || '未填寫')}</p></div>`);
    return;
  }
  const questions = evaluationQuestions.map((q, i) => `<fieldset class="rating"><legend>${i + 1}. ${q}</legend>
    <div>${[1, 2, 3, 4, 5].map(n => `<label><input type="radio" name="q${i}" value="${n}" required><span>${n}</span></label>`).join('')}</div></fieldset>`).join('');
  editor('填寫教學評量', 'evaluate', `${input('course', id, 'type="hidden"')}${intro}${questions}
    ${field('其他建議（選填）', '<textarea name="comment" rows="3" maxlength="500"></textarea>')}
    <small>請完成所有評分，送出後無法修改。</small>`, '送出評量');
};
forms.evaluate = ({ course, comment, ...values }) => {
  if (!enrollment(courseById(course), user.id) || evaluationFor(course)) return notify('此課程無法再次評量。');
  const scores = evaluationQuestions.map((_, i) => Number(values[`q${i}`]));
  if (!scores.every(n => Number.isInteger(n) && n >= 1 && n <= 5)) return notify('請完成所有評分。');
  db.evaluations.push({ student: user.id, course, scores, comment: comment.trim(), date: dateKey(new Date()) });
  commit('教學評量已送出');
};
