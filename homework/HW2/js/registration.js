pages.basics = () => `${heading(studentTitles.basics, studentLine(), printButton('列印'))}
  <form class="panel stack register-form" data-form="basics">
    <div class="info-box"><strong>${esc(user.name)}　${esc(user.id)}　${tag(user.standing || '在學', 'green')}</strong>
      <p>${esc(user.dept)} ${user.year} 年級　·　${db.term}</p></div>
    <div class="pair">${contactFields(user)}</div>
    ${field('通訊地址（選填）', input('address', user.address, 'maxlength="100"'))}
    <div class="pair">${field('緊急聯絡人（選填）', input('contact', user.contact, 'maxlength="30"'))}
      ${field('緊急聯絡電話（選填）', input('emergency', user.emergency, 'type="tel" maxlength="20"'))}</div>
    <small>請填寫示範資料。聯絡電話與電子信箱會同步至右上角的個人資料。</small>
    <div class="form-actions no-print"><button class="btn primary">儲存基本資料</button></div>
  </form>`;
forms.basics = values => {
  if (!!values.contact.trim() !== !!values.emergency.trim()) return notify('緊急聯絡人與電話請一併填寫。');
  for (const key of ['email', 'phone', 'address', 'contact', 'emergency']) user[key] = values[key].trim();
  commit('學生基本資料已更新');
};

const surveys = [
  ['學習資源使用調查', '最常使用的學習資源', ['圖書館', '電腦教室', '線上教材', '自習空間']],
  ['校園生活滿意度調查', '最希望優先改善的項目', ['校園交通', '餐飲服務', '宿舍設備', '運動設施']]
];
pages.survey = () => report('survey', ['問卷名稱', '填寫狀態', '更新日期', '操作'], surveys.map(([title], i) => {
  const entry = user.surveys?.[i];
  return [title, entry ? tag('已完成', 'green') : tag('待填寫', 'amber'), entry?.date || '—', button('survey', entry ? '檢視及修改' : '填寫問卷', i, 'btn small')];
}), { note: '本學期可再次開啟問卷修改，系統會保留最後一次送出的內容。' });
actions.survey = id => {
  const [title, question, choices] = surveys[id];
  const entry = user.surveys?.[id];
  editor(title, 'survey', `${input('id', id, 'type="hidden"')}
    ${field(question, select('choice', [['', '請選擇'], ...choices], entry?.choice, 'required'))}
    ${field('整體滿意程度', select('rating', [['', '請選擇'], '非常滿意', '滿意', '普通', '不滿意', '非常不滿意'], entry?.rating, 'required'))}
    ${field('其他建議（選填）', `<textarea name="comment" maxlength="500" rows="4">${esc(entry?.comment)}</textarea>`)}`, '送出問卷');
};
forms.survey = ({ id, choice, rating, comment }) => {
  user.surveys ||= {};
  user.surveys[id] = { choice, rating, comment: comment.trim(), date: dateKey(new Date()) };
  commit('問卷已送出');
};

const clubById = id => db.clubs.find(c => c.id === id);
const clubMembers = id => db.members.filter(m => m.club === id);
const myClubs = () => db.clubs.filter(c => clubMembers(c.id).some(m => m.student === user.id));
const myPlans = () => db.plans.filter(p => p.student === user.id);
const isOwner = club => club.owner === user.id;
const clubChoices = clubs => clubs.map(c => [c.id, c.name]);
pages.clubs = () => report('clubs', ['社團名稱', '社長 / 指導老師', '社課時間', '地點', '社團簡介', '操作'], db.clubs.map(c => [
  esc(c.name), `${esc(person(c.owner).name)}<small>${esc(person(c.teacher).name)} 老師</small>`, esc(c.time), esc(c.place), `<p class="prose">${esc(c.intro)}</p>`,
  isOwner(c) ? editButtons('Club', c.id) : toPage('members')
]), { controls: button('editClub', icon('plus') + '新增社團', '', 'btn primary'), note: '建立社團後自動登錄為社長，可維護該社團的基本資料及社員名單。' });
actions.editClub = id => {
  const c = clubById(id) || {};
  if (id && !isOwner(c)) return;
  const teachers = db.users.filter(u => u.role === 'teacher').map(u => [u.id, `${u.name} · ${u.dept}`]);
  editor(id ? '編輯社團' : '新增社團', 'club', `${input('id', id, 'type="hidden"')}
    ${field('社團名稱', input('name', c.name, 'required maxlength="30"'))}
    ${field('指導老師', select('teacher', teachers, c.teacher))}
    ${field('社課時間', input('time', c.time, 'required maxlength="30" placeholder="例如：週三 18:30"'))}
    ${field('社課地點', input('place', c.place, 'required maxlength="40"'))}
    ${field('社團簡介', `<textarea name="intro" rows="3" maxlength="300" required>${esc(c.intro)}</textarea>`)}`);
};
forms.club = ({ id, name, teacher, time, place, intro }) => {
  if (db.clubs.some(c => c.name === name.trim() && c.id !== id)) return notify('已有同名社團。');
  const values = { name: name.trim(), teacher, time: time.trim(), place: place.trim(), intro: intro.trim() };
  if (id) {
    const club = clubById(id);
    if (!isOwner(club)) return;
    Object.assign(club, values);
  } else {
    const club = newId();
    db.clubs.push({ ...values, id: club, owner: user.id });
    db.members.push({ club, student: user.id, role: '社長' });
  }
  commit('社團資料已儲存');
};
actions.deleteClub = id => {
  const club = clubById(id);
  if (!isOwner(club)) return;
  if (clubMembers(id).length > 1 || db.plans.some(p => p.club === id)) return notify('此社團仍有社員或活動紀錄，無法刪除。');
  confirmAction('刪除社團', `確定刪除「${club.name}」及社長登錄紀錄？`, '刪除', () => {
    db.clubs = db.clubs.filter(c => c.id !== id);
    db.members = db.members.filter(m => m.club !== id);
    commit('社團已刪除');
  });
};

pages.members = () => {
  const club = clubById(state.filter) || myClubs()[0] || db.clubs[0];
  if (!club) return heading(studentTitles.members, '請先建立社團', toPage('clubs'));
  const list = clubMembers(club.id);
  const member = list.find(m => m.student === user.id);
  const action = isOwner(club) ? button('addMember', '登錄社員', club.id, 'btn primary')
    : member ? button('removeMember', '退出社團', `${club.id}/${user.id}`) : button('joinClub', '加入社團', club.id, 'btn primary');
  const controls = querySelect(clubChoices(db.clubs), club.id, '選擇社團') + action;
  const subtitle = `${esc(club.name)}　·　共 ${list.length} 人　·　${member ? esc(member.role) : '尚未加入'}`;
  if (!member) return `${heading(studentTitles.members, subtitle, controls)}<section class="panel register-form"><h2>${esc(club.name)}</h2>
    <p>${esc(club.time)}　·　${esc(club.place)}</p><p class="prose">${esc(club.intro)}</p></section>`;
  return report('members', ['學號', '姓名', '學系', '社團職務', '操作'], list.map(m => {
    const u = person(m.student);
    return [esc(m.student), esc(u.name), esc(u.dept), esc(m.role), isOwner(club) && u.id !== club.owner ? button('removeMember', '移除', `${club.id}/${u.id}`, 'link danger') : '—'];
  }), { subtitle, controls, note: '可切換社團自行加入。社長可登錄或移除社員。' });
};
actions.joinClub = club => forms.member({ club, student: user.id, role: '社員' });
actions.addMember = club => {
  const list = db.users.filter(u => u.role === 'student' && !clubMembers(club).some(m => m.student === u.id));
  if (!list.length) return notify('所有學生皆已加入。');
  editor('登錄社員', 'member', `${input('club', club, 'type="hidden"')}
    ${field('學生', select('student', list.map(u => [u.id, `${u.id} ${u.name}`])))}
    ${field('職務', select('role', ['社員', '副社長', '總務', '活動長']))}`);
};
forms.member = ({ club, student, role }) => {
  if (student !== user.id && !isOwner(clubById(club))) return;
  if (clubMembers(club).some(m => m.student === student)) return notify('已登錄此社員。');
  db.members.push({ club, student, role });
  state.filter = club;
  commit('已登錄社員');
};
actions.removeMember = key => {
  const [id, student] = key.split('/');
  const club = clubById(id);
  if (student === club.owner || (student !== user.id && !isOwner(club))) return;
  if (db.plans.some(p => p.club === id && p.student === student)) return notify('仍有該社員登錄的活動計畫，無法移除。');
  confirmAction('取消社員登錄', `確定將 ${person(student).name} 移出「${club.name}」嗎？`, '確定', () => {
    db.members = db.members.filter(m => m.club !== id || m.student !== student);
    commit('已取消社員登錄');
  });
};

const planRequest = id => db.requests.find(r => r.type === 'activity' && r.values.plan === id && activeRequest(r));
pages.plans = () => report('plans', ['社團', '活動名稱', '預計日期', '活動地點', '計畫內容', '操作'], myPlans().sort(byDate).map(p => {
  const request = planRequest(p.id);
  return [esc(clubById(p.club).name), esc(p.title), p.date, esc(p.place), `<p class="prose">${esc(p.content)}</p>`,
    request ? requestStatus(request) : editButtons('Plan', p.id)];
}), { controls: toPage('activity') + (myClubs().length ? button('editPlan', icon('plus') + '新增活動計畫', '', 'btn primary') : toPage('members')),
  message: myClubs().length ? '尚未登錄本學期的活動計畫。' : '請先登錄為社團成員。', note: '本頁顯示本人登錄的計畫。登錄後至「活動申請登錄作業」送審；待審或核准後不可修改計畫。' });
actions.editPlan = id => {
  const plan = myPlans().find(p => p.id === id) || {};
  editor(id ? '編輯活動計畫' : '新增活動計畫', 'plan', `${input('id', id, 'type="hidden"')}
    ${field('主辦社團', select('club', clubChoices(myClubs()), plan.club))}
    ${field('活動名稱', input('title', plan.title, 'required maxlength="40"'))}
    ${field('預計日期', input('date', plan.date || dateKey(new Date()), 'type="date" required'))}
    ${field('活動地點', input('place', plan.place, 'required maxlength="40"'))}
    ${field('計畫內容', `<textarea name="content" rows="3" maxlength="400" required>${esc(plan.content)}</textarea>`)}`);
};
forms.plan = ({ id, club, title, date, place, content }) => {
  if (!myClubs().some(c => c.id === club) || planRequest(id)) return;
  const values = { club, date, title: title.trim(), place: place.trim(), content: content.trim() };
  if (id) Object.assign(myPlans().find(p => p.id === id), values);
  else db.plans.push({ ...values, id: newId(), student: user.id });
  commit('活動計畫已儲存');
};
actions.deletePlan = id => {
  if (planRequest(id) || !myPlans().some(p => p.id === id)) return;
  confirmAction('刪除活動計畫', '確定要刪除這筆活動計畫嗎？', '刪除', () => {
    db.plans = db.plans.filter(p => p.id !== id);
    commit('活動計畫已刪除');
  });
};
