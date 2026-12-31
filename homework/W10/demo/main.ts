import { createMonthGrid, type CalendarDay } from '../src/index';
import { downloadCalendar, monthNames, weekdays } from './png';
import { drawSky } from './sky';

const get = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
const buttons = (selector: string) => document.querySelectorAll<HTMLButtonElement>(selector);
const sky = get<HTMLCanvasElement>('sky');
const calendar = get('calendar');
const picker = get<HTMLDialogElement>('picker');
const yearInput = get<HTMLInputElement>('pick-year');
const memo = get<HTMLDialogElement>('memo');
const text = get<HTMLTextAreaElement>('text');
const source = get<HTMLDialogElement>('source');
const themes = buttons('[data-color]');
const starts = buttons('[data-start]');
const prefix = 'diary-month-grid:';

function read(key: string) {
  try { return localStorage.getItem(prefix + key) ?? ''; }
  catch { return ''; }
}

function store(key: string, value: string) {
  try {
    if (value) localStorage.setItem(prefix + key, value);
    else localStorage.removeItem(prefix + key);
    return true;
  } catch { return false; }
}

let noticeTimer: number;
function notice(message: string) {
  clearTimeout(noticeTimer);
  get('message').textContent = message;
  noticeTimer = window.setTimeout(() => { get('message').textContent = ''; }, 2200);
}

const now = new Date();
let grid = createMonthGrid(now.getFullYear(), now.getMonth() + 1, {
  weekStartsOn: read('start') === '1' ? 1 : 0,
});
const note = (date: string) => read(`memo:${date}`);
const zhDays = '日一二三四五六';

function render() {
  const { month, year, weeks, weekStartsOn } = grid;
  get('month').textContent = monthNames[month - 1];
  get('year').textContent = String(year);
  get('choose').setAttribute('aria-label', `${year} 年 ${month} 月，選擇年月`);
  get<HTMLButtonElement>('prev').disabled = month === 1 && year === 1;
  get<HTMLButtonElement>('next').disabled = month === 12 && year === 9999;
  starts.forEach(button => button.setAttribute('aria-pressed', String(+button.dataset.start! === weekStartsOn)));
  calendar.style.setProperty('--rows', String(weeks.length));
  calendar.replaceChildren();
  for (const { weekday } of weeks[0]) {
    const label = document.createElement('div');
    label.className = 'weekday';
    label.dataset.weekday = String(weekday);
    label.textContent = weekdays[weekday];
    calendar.append(label);
  }
  let count = 0;
  for (const day of weeks.flat()) {
    const btn = document.createElement('button');
    btn.className = day.inMonth ? 'day' : 'day out';
    btn.dataset.date = day.date;
    btn.dataset.weekday = String(day.weekday);
    btn.textContent = String(day.day);
    if (day.isToday) {
      btn.setAttribute('aria-current', 'date');
      btn.insertAdjacentHTML('beforeend', '<svg class="icon" aria-hidden="true"><use href="#heart"/></svg>');
    }
    const entry = note(day.date);
    if (entry) {
      if (day.inMonth) count++;
      const preview = document.createElement('small');
      preview.textContent = entry;
      btn.append(preview);
      btn.title = entry;
    }
    btn.setAttribute('aria-label', `${day.date} 星期${zhDays[day.weekday]}，${entry || '新增小記'}`);
    btn.onclick = () => edit(day);
    calendar.append(btn);
  }
  get('count').textContent = `本月 ${count} 則小記`;
}

function navigate(year: number, month: number, weekStartsOn = grid.weekStartsOn) {
  grid = createMonthGrid(year, month, { weekStartsOn });
  render();
}
get('prev').onclick = () => grid.month === 1 ? navigate(grid.year - 1, 12) : navigate(grid.year, grid.month - 1);
get('next').onclick = () => grid.month === 12 ? navigate(grid.year + 1, 1) : navigate(grid.year, grid.month + 1);
get('today').onclick = () => {
  const date = new Date();
  navigate(date.getFullYear(), date.getMonth() + 1);
  calendar.querySelector<HTMLButtonElement>('[aria-current]')?.focus();
};
starts.forEach(button => {
  button.onclick = () => {
    const start = button.dataset.start === '1' ? 1 : 0;
    navigate(grid.year, grid.month, start);
    store('start', String(start));
  };
});

function showMonths() {
  const year = yearInput.valueAsNumber;
  get('months').replaceChildren();
  for (let month = 1; month <= 12; month++) {
    const button = document.createElement('button');
    button.className = grid.month === month && grid.year === year ? 'btn primary' : 'btn';
    button.textContent = `${month} 月`;
    button.onclick = () => {
      if (!yearInput.reportValidity()) return;
      navigate(yearInput.valueAsNumber, month);
      picker.close();
    };
    get('months').append(button);
  }
}
get('choose').onclick = () => {
  yearInput.value = String(grid.year);
  showMonths();
  picker.showModal();
};
yearInput.oninput = showMonths;
get('prev-year').onclick = () => { yearInput.stepDown(); showMonths(); };
get('next-year').onclick = () => { yearInput.stepUp(); showMonths(); };

function updateLength() {
  get('length').textContent = `${text.value.length} / ${text.maxLength}`;
  get<HTMLButtonElement>('save').disabled = !text.value.trim();
}
text.oninput = updateLength;
function edit(day: CalendarDay) {
  get('date-label').textContent = `${day.date}　星期${zhDays[day.weekday]}`;
  text.value = note(day.date);
  get('delete').hidden = !text.value;
  get('storage-error').hidden = true;
  updateLength();
  memo.showModal();
  function save(value: string) {
    if (!store(`memo:${day.date}`, value)) {
      get('storage-error').hidden = false;
      return;
    }
    memo.close();
    render();
    calendar.querySelector<HTMLButtonElement>(`[data-date="${day.date}"]`)?.focus();
    notice(value ? '小記已儲存' : '小記已刪除');
  }
  get('editor').onsubmit = event => { event.preventDefault(); save(text.value.trim()); };
  get('delete').onclick = () => save('');
}

function setTheme(name: string) {
  document.documentElement.dataset.theme = name;
  themes.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.color === name)));
  drawSky(sky);
}
themes.forEach(button => {
  button.onclick = () => { setTheme(button.dataset.color!); store('theme', button.dataset.color!); };
});
window.addEventListener('resize', () => drawSky(sky));
get('download').onclick = async () => {
  try { await downloadCalendar(grid, note); }
  catch { notice('無法產生 PNG，請再試一次。'); }
};

function snippet(tab: string) {
  const ts = `import { createMonthGrid } from 'diary-month-grid';

const grid = createMonthGrid(${grid.year}, ${grid.month}, {
  weekStartsOn: ${grid.weekStartsOn},
});

console.log(grid.weeks);`;
  buttons('[data-tab]').forEach(button => button.setAttribute('aria-pressed', String(button.dataset.tab === tab)));
  get('snippet').textContent = tab === 'ts' ? ts : JSON.stringify(grid, null, 2);
  get('snippet').scrollTop = 0;
  get('copy').textContent = tab === 'ts' ? '複製程式碼' : '複製 JSON';
}
buttons('[data-tab]').forEach(button => { button.onclick = () => snippet(button.dataset.tab!); });
get('view-code').onclick = () => { snippet('ts'); source.showModal(); };
async function copy(button: HTMLElement, content: HTMLElement) {
  const label = button.textContent;
  try {
    await navigator.clipboard.writeText(content.textContent!);
    button.textContent = '已複製！';
  } catch {
    window.getSelection()?.selectAllChildren(content);
    button.textContent = '請手動複製';
  }
  const feedback = button.textContent;
  setTimeout(() => { if (button.textContent === feedback) button.textContent = label; }, 1500);
}
get('copy').onclick = () => copy(get('copy'), get('snippet'));
get('copy-install').onclick = () => copy(get('copy-install'), source.querySelector('code')!);

const app = get('app');
get('help').onclick = get('os').onclick = () => get<HTMLDialogElement>('about').showModal();
get('minimize').onclick = get('restore').onclick = get('task').onclick = () => {
  app.hidden = !app.hidden;
  get('restore').hidden = !app.hidden;
  get('task').setAttribute('aria-pressed', String(!app.hidden));
};
get('maximize').onclick = () => {
  const large = app.classList.toggle('large');
  const button = get('maximize');
  button.title = large ? '還原大小' : '最大化';
  button.setAttribute('aria-label', button.title);
};

let lastDay = now.toDateString();
function tick() {
  const date = new Date();
  get('clock').textContent = date.toTimeString().slice(0, 5);
  if (lastDay !== date.toDateString()) {
    lastDay = date.toDateString();
    navigate(grid.year, grid.month);
  }
}
setInterval(tick, 10000);
tick();
setTheme(read('theme') || 'lilac');
render();
