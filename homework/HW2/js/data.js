// 同一個 GitHub Pages 網域可能還有別的作業，所有鍵都加上專案前綴。
const DB_KEY = 'nqu.hw2.v2';
const USER_KEY = 'nqu.hw2.user';
const REMEMBER_KEY = 'nqu.hw2.remember';
const demoIds = { student: '11411001', teacher: 'T001', admin: 'A001' };
const roles = { student: '學生', teacher: '教師', admin: '教務人員' };
const departments = ['資訊工程學系', '企業管理學系', '建築學系', '觀光管理學系'];
const weekdays = [...'日一二三四五六'];
const periods = ['08:10–09:00', '09:10–10:00', '10:10–11:00', '11:10–12:00', '13:30–14:20', '14:30–15:20', '15:30–16:20', '16:30–17:20', '17:30–18:20', '18:30–19:15', '19:20–20:05', '20:10–20:55', '21:00–21:45'];
const phases = ['本系初選', '跨系加退選', '選課截止'];
const two = n => String(n).padStart(2, '0');
const dateKey = d => `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`;
const parseDate = key => new Date(`${key}T12:00:00`);
function shiftDay(d, n) {
  const result = new Date(d);
  result.setDate(result.getDate() + n);
  return result;
}
function monday(d = new Date()) {
  return shiftDay(d, -((d.getDay() + 6) % 7));
}
function termName(offset = 0) {
  const now = new Date();
  const month = now.getMonth() + 1;
  const year = now.getFullYear() - 1911 - (month < 8 ? 1 : 0);
  const index = 2 * year + (month >= 2 && month < 8 ? 1 : 0) + offset;
  return `${Math.floor(index / 2)} 學年度第${index % 2 ? '二' : '一'}學期`;
}
function addStudentServices(data) {
  const demo = data.users.find(u => u.id === demoIds.student);
  if (demo) {
    demo.awards = [{ term: data.history.find(h => h.student === demo.id)?.term || data.term, type: '嘉獎', count: 1, reason: '協助新生校園導覽', unit: '學務處' }];
    demo.military = { type: '在學緩徵', date: dateKey(shiftDay(new Date(), -30)), status: '已受理', unit: '學務處' };
    for (const [course, score] of [['CS201', 82], ['CS203', 58]]) {
      const entry = data.courses.find(c => c.id === course)?.roster.find(e => e.student === demo.id);
      if (entry) entry.midterm = score;
    }
  }
  Object.assign(data, {
    requests: [], plans: [],
    clubs: [
      { id: 'photo', name: '光影攝影社', owner: '11411001', teacher: 'T003', place: '學生活動中心 201', time: '週三 18:30', intro: '校園攝影、暗房體驗與金門聚落走讀。' },
      { id: 'guitar', name: '木吉他社', owner: '11412001', teacher: 'T005', place: '學生活動中心 102', time: '週四 19:00', intro: '基礎樂理、彈唱與期末公演。' }
    ].filter(c => data.users.some(u => u.id === c.owner))
  });
  data.members = data.clubs.map(c => ({ club: c.id, student: c.owner, role: '社長' }));
  return data;
}
function seedData() {
  const relative = n => dateKey(shiftDay(new Date(), n));
  const users = [];
  function addUser(id, name, role, dept, year = '') {
    users.push({ id, name, role, dept, year, password: '123456', phone: '', email: `${id.toLowerCase()}@example.edu.tw` });
  }
  ['林予晴', '何柏宇', '黃品蓉', '陳昱辰', '許書妍', '王子安', '蔡詠恩', '張子軒'].forEach((name, i) => {
    addUser(`1141${Math.floor(i / 2) + 1}00${i % 2 + 1}`, name, 'student', departments[Math.floor(i / 2)], '2');
  });
  const [cs, ba, ar, tm] = departments;
  const ge = '通識教育中心';
  [['陳鍾誠', cs], ['李雅婷', ba], ['郭明哲', ar], ['吳佳穎', tm], ['洪志遠', ge], ['楊思涵', '體育室'],
    ['馮玄明', cs], ['許明德', cs], ['何銘輝', ge], ['陳華慶', cs], ['陳正德', cs], ['袁興言', ar], ['呂怡豔', tm], ['吳佳駿', cs], ['楊惠玲', '華語文學系']]
    .forEach(([name, dept], i) => {
    addUser(`T0${two(i + 1)}`, name, 'teacher', dept);
  });
  addUser('A001', '黃怡君', 'admin', '教務處');
  const courses = [];
  function course(id, name, teacher, group, type, credits, times, source = '示範課程', capacity = 40) {
    const staff = users.find(u => u.id === `T0${two(teacher)}`);
    const slots = times.map(([day, start, length, room]) => ({ day, start, length, room }));
    courses.push({ id, name, teacher: staff.id, group, dept: staff.dept, slots, capacity, type, credits, source, roster: [] });
  }
  // 「公開課表」指教師、班級、教室與時段來源；課程代碼及名額是展示用。
  const published = '公開課表';
  course('CS201', '現代軟體工程', 1, '資工二', '選修', 3, [[5, 2, 3, '理工 E301']], '公開師資・示範班級與時地');
  course('CS202', '資料結構', 8, '資工二', '必修', 3, [[3, 1, 2, '理工 E302'], [5, 1, 1, '理工 E302']]);
  course('CS203', '離散數學', 8, '資工二', '必修', 3, [[2, 5, 3, '理工 E201']]);
  course('CS204', '資料庫系統管理', 7, '資工二', '必修', 3, [[1, 5, 3, '圖資 101']], published);
  course('GE101', '生活科技概論', 9, '通識一', '通識', 2, [[1, 3, 2, '圖資 102']], published);
  course('GE102', '金門學概論', 5, '全校', '通識', 2, [[4, 3, 2, '綜合 301']]);
  course('PE101', '體育：羽球', 6, '體育二', '必修', 0, [[3, 6, 2, '體育館']]);
  course('CS206', '資訊科技認證', 10, '資工二', '選修', 2, [[5, 8, 2, '圖資 102']], published);
  course('CS205', '人工智慧導論', 8, '資工三', '選修', 3, [[4, 5, 3, '理工 E301']]);
  course('CS207', '大型語言模型導論', 7, '資工四', '選修', 3, [[2, 2, 3, '圖資 101']], published);
  course('CS208', '作業系統', 7, '資工三', '必修', 3, [[1, 2, 3, '圖資 101']], published);
  course('CS209', '演算法', 1, '資工三', '選修', 3, [[4, 2, 3, '理工 E201']]);
  course('CS210', '程式設計', 14, '資工一', '必修', 3, [[5, 2, 3, '圖資 103-1']], published);
  course('CS211', '電腦輔助電路設計與模擬', 11, '資工一', '選修', 3, [[1, 8, 2, '圖資 102'], [2, 1, 1, '圖資 102']], published);
  course('BA201', '行銷管理', 2, '企管二', '必修', 3, [[1, 2, 3, '管理 201']]);
  course('BA202', '財務管理', 2, '企管二', '必修', 3, [[4, 5, 3, '管理 302']]);
  course('BA203', '商事法', 2, '企管二', '必修', 3, [[2, 2, 3, '管理 201']]);
  course('BA204', '統計學', 2, '企管二', '必修', 3, [[5, 2, 3, '管理 201']]);
  course('AR201', '建築設計', 3, '建築二', '必修', 4, [[3, 5, 4, '建築館 101']]);
  course('AR202', '閩南聚落與空間', 3, '建築二', '選修', 2, [[1, 8, 2, '建築館 202']], '示範課程', 2);
  course('AR203', '電腦輔助製圖建模基礎', 12, '建築二', '必修', 2, [[4, 5, 2, '圖資 102']], published);
  course('AR204', '建築構造', 3, '建築二', '必修', 3, [[2, 2, 3, '建築館 101']]);
  course('TM201', '觀光資源規劃與管理', 4, '觀光二', '必修', 2, [[5, 2, 2, '管理 305']]);
  course('TM202', '生態觀光', 4, '觀光二', '選修', 2, [[1, 5, 2, '管理 101']]);
  course('TM203', '旅遊多媒體應用', 13, '觀光一', '選修', 2, [[4, 1, 2, '圖資 101']], published);
  course('TM204', '旅館管理', 4, '觀光二', '必修', 2, [[2, 3, 2, '管理 305']]);
  course('GE103', '設計與生活', 5, '全校', '通識', 2, [[4, 7, 2, '綜合 305']]);
  course('GE104', '台灣台語入門', 15, '華文二', '通識', 2, [[1, 7, 2, '圖資 103-1']], published);
  const history = [];
  const majors = [['程式設計', '計算機概論'], ['經濟學', '管理學'], ['建築概論', '基礎設計'], ['觀光學', '旅遊地理學']];
  users.filter(u => u.role === 'student').forEach((student, i) => {
    const major = Math.floor(i / 2);
    const ids = [
      ['CS201', 'CS202', 'CS203', 'CS204', 'CS206', 'GE101', 'GE102', 'PE101'],
      ['BA201', 'BA202', 'BA203', 'BA204', 'GE102', 'GE104', 'PE101'],
      ['AR201', 'AR202', 'AR203', 'AR204', 'GE101', 'GE102', 'GE103'],
      ['TM201', 'TM202', 'TM203', 'TM204', 'GE101', 'GE102', 'PE101', 'GE103', 'GE104']
    ][major];
    courses.filter(c => ids.includes(c.id)).forEach(c => c.roster.push({ student: student.id, grade: null }));
    for (const offset of [-1, -2]) {
      const titles = [...majors[major], '微積分', '英文', '國文', '體育', '公民與社會', '藝術欣賞'];
      titles.forEach((title, j) => history.push({
        student: student.id, term: termName(offset), dept: student.dept, name: `${title}（${offset === -1 ? '二' : '一'}）`,
        type: ['必修', '必修', '必修', '共同', '共同', '必修', '通識', '選修'][j],
        credits: [3, 3, 3, 2, 2, 0, 2, 2][j], grade: 72 + (i * 3 + j * 7 - offset * 10) % 25
      }));
    }
  });
  const notices = [
    ['教務處', '本學期網路選課及加退選注意事項', '請至「選課作業」查看開課資訊。加退選後請到「選課結果查詢」核對課表、教室及學分數，重新確認並列印留存。'],
    ['學務處', '校園社團成果展暨草地音樂會', '週五下午四點在綜合大樓前草地舉行。歡迎同學攜帶野餐墊，一起欣賞音樂、舞蹈和各社團的成果。'],
    ['圖書館', '圖書館延長開放時間公告', '即日起平日自習區延長開放至晚間十點，入館請攜帶學生證，離館時記得帶走隨身物品。'],
    ['教務處', '跨領域學分學程申請開始受理', '欲修讀跨領域學分學程的同學，請備妥歷年成績單及申請書，經系所核章後送交教務處。'],
    ['總務處', '校園接駁車站點調整', '因校門口道路養護，接駁車臨時停靠站移至圖書館前廣場，請提早五分鐘抵達。']
  ].map(([dept, title, body], i) => ({ id: `n${i}`, dept, title, body, date: relative(-i * 2) }));
  const events = [[0, '系所導師時間'], [3, '選課諮詢說明會'], [6, '校園社團成果展'], [10, '跨領域學程申請截止'], [16, '校務會議'], [25, '校園清潔日']]
    .map(([n, title], i) => ({ id: `e${i}`, title, date: relative(n) }));
  return addStudentServices({ term: termName(), users, courses, history, notices, events, leaves: [], phase: phases[1], attendance: [], evaluations: [] });
}

function loadData() {
  const saved = localStorage.getItem(DB_KEY);
  if (saved) {
    const data = JSON.parse(saved);
    // 中斷版的教務表單可能仍以單一時段新增課程。
    for (const c of data.courses) {
      if (!c.slots?.length) {
        const { day, start, length, room } = c;
        c.slots = [{ day, start, length, room }];
      }
      c.group ||= '全校';
      c.source ||= '示範課程';
      if (c.id === 'CS209' && c.source === '公開師資・示範時地') c.source = '示範課程';
    }
    if (!data.requests) addStudentServices(data);
    return data;
  }
  const data = seedData();
  localStorage.setItem(DB_KEY, JSON.stringify(data));
  return data;
}
let db = loadData();
const person = id => db.users.find(u => u.id === id);
const courseById = id => db.courses.find(c => c.id === id);
const enrollment = (course, student) => course.roster.find(entry => entry.student === student);
const overlaps = (a, b) => a.day === b.day && a.start < b.start + b.length && b.start < a.start + a.length;
const slotsOn = (course, date) => course.slots.filter(s => s.day === parseDate(date).getDay());
const coursesOverlap = (a, b) => a.slots.some(s => b.slots.some(t => overlaps(s, t)));
const myCourses = user => db.courses.filter(c => user.role === 'teacher' ? c.teacher === user.id : enrollment(c, user.id));
const sumCredits = courses => courses.reduce((sum, c) => sum + c.credits, 0);
const finalYear = dept => dept === '建築學系' ? 5 : 4;
const standardMin = u => Number(u.year) >= finalYear(u.dept) ? 9 : 16;
const creditMin = u => u.reducedMin ?? standardMin(u);
const creditMax = u => u.extraMax ?? 25;
const studentRequests = (u, type) => db.requests.filter(r => r.student === u.id && r.type === type);
const exemptionsFor = u => studentRequests(u, 'exemption').filter(r => r.status === '已核准');
const stoppedCourses = u => studentRequests(u, 'stop').filter(r => r.status === '已核准').map(r => courseById(r.values.course));
function creditIssue(u, total) {
  if (total > creditMax(u)) return `超過 ${creditMax(u)} 學分上限`;
  if (total < creditMin(u)) return `低於 ${creditMin(u)} 學分下限`;
  return '';
}
let user = person(sessionStorage.getItem(USER_KEY));
