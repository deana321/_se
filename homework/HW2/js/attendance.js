// 與假單的單位一致：同一學生、課程、日期只有一筆出缺勤，核准假單優先。
const attendanceTypes = ['出席', '遲到', '缺席'];
function attendanceRecords() {
  const records = new Map();
  const key = r => `${r.course}/${r.student}/${r.date}`;
  for (const r of db.attendance) records.set(key(r), r);
  for (const l of db.leaves) {
    if (l.status === '已核准') records.set(key(l), { ...l, status: '請假' });
  }
  return [...records.values()];
}
const attendanceTag = r => r.status === '請假' ? tag(`${r.type} · 已核准`, 'green')
  : tag(r.status, r.status === '出席' ? 'green' : r.status === '遲到' ? 'amber' : '');

function weeklyRollTask(courses) {
  const records = attendanceRecords();
  const unmarked = [];
  for (const c of courses) {
    for (const date of new Set(c.slots.map(classDate))) {
      const marked = records.filter(r => r.course === c.id && r.date === date);
      if (c.roster.some(e => !marked.some(r => r.student === e.student))) unmarked.push({ course: c.id, date });
    }
  }
  const first = unmarked.sort(byDate)[0];
  return [first ? `attendance/${first.course}/${first.date}` : 'attendance', '當週點名', first ? `${unmarked.length} 堂未點` : '無待點名', !first];
}
pages.attendance = () => isStudent() ? attendanceHistory() : rollCall();

function attendanceHistory() {
  const records = attendanceRecords().filter(r => r.student === user.id);
  const courses = db.courses.filter(c => enrollment(c, user.id) || records.some(r => r.course === c.id));
  const list = records.filter(r => !state.course || r.course === state.course).sort((a, b) => byDate(b, a));
  const choices = [['', '全部課程'], ...courses.map(c => [c.id, `${c.id} ${c.name}`])];
  return `${heading(studentTitles.attendance, db.term, select('course', choices, state.course, 'aria-label="篩選課程" data-change="roster"') + printButton('列印明細'))}
    ${stats([...attendanceTypes, '請假'].map(status => [status, `${list.filter(r => r.status === status).length} 次`]))}
    <section class="panel">${table(['日期', '課程', '上課節次', '授課教師', '出缺勤'], list.map(r => {
      const c = courseById(r.course);
      return [r.date, courseLabel(c), slotsOn(c, r.date).map(slotTime).join('<br>'), esc(person(c.teacher).name), attendanceTag(r)];
    }), '尚無點名或已核准的請假紀錄。')}
    <p class="schedule-tip">每門課每天計一次，核准假單優先於點名結果。未點名不列入統計。</p></section>`;
}

function rollCall() {
  const courses = myCourses(user);
  const c = courses.find(c => c.id === state.course) || courses[0];
  const title = heading('課堂點名', db.term, '<a href="#leave" class="btn">請假審核</a>');
  if (!c) return title + empty('目前沒有授課課程');
  const records = attendanceRecords().filter(r => r.course === c.id);
  const dates = [...new Set(records.map(r => r.date))].sort().reverse();
  const date = state.date || classDate(c.slots[0]);
  const today = records.filter(r => r.date === date);
  const valid = slotsOn(c, date).length > 0;
  const rows = c.roster.map(({ student }) => {
    const u = person(student);
    const r = today.find(r => r.student === student);
    const mark = r?.status === '請假' ? attendanceTag(r) : select(`mark-${student}`, attendanceTypes, r?.status, `aria-label="${esc(u.name)}的出缺勤"`);
    return [esc(student), esc(u.name), esc(u.dept), r ? attendanceTag(r) : tag('未點名', 'amber'), r?.status === '請假' ? '依假單帶入' : mark];
  });
  return `${title}<form class="panel" data-form="rollCall">
    <div class="panel-head filters">
      ${select('course', courses.map(item => [item.id, `${item.id} ${item.name}`]), c.id, 'aria-label="選擇課程" data-change="rollCourse"')}
      <label class="row">點名日期 ${input('date', date, 'type="date" required data-change="rollDate"')}</label>
      ${dates.length ? select('history', [['', '查看已有紀錄'], ...dates], '', 'aria-label="查看已有紀錄" data-change="rollDate"') : ''}
    </div><p class="schedule-tip">${esc(c.group)} · ${c.roster.length} 人　${courseLocations(c)}</p>
    ${valid ? table(['學號', '姓名', '學系', '目前紀錄', '本次點名'], rows, '尚無學生選修') : empty(`當天沒有課程，請選擇${courseTime(c)}的日期。`)}
    ${valid && rows.length ? '<div class="panel-head"><small>未點名預設出席，儲存後才列入紀錄。已核准的假單自動帶入。</small><button class="btn primary">儲存點名</button></div>' : ''}
  </form>`;
}
changes.rollCourse = course => { state = { course }; render(); };
changes.rollDate = date => { if (date) { state.date = date; render(); } };
forms.rollCall = ({ course, date, ...values }) => {
  const c = courseById(course);
  if (user.id !== c.teacher || !slotsOn(c, date).length || date !== (state.date || classDate(c.slots[0]))) return notify('請確認上課日期。');
  const marks = [];
  for (const { student } of c.roster) {
    const status = values[`mark-${student}`];
    if (attendanceTypes.includes(status)) marks.push({ student, course, date, status });
  }
  db.attendance = db.attendance.filter(r => r.course !== course || r.date !== date || !enrollment(c, r.student));
  db.attendance.push(...marks);
  commit('點名紀錄已儲存');
};
