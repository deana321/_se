const app = document.getElementById('app');
const dialog = document.getElementById('dialog');
const toast = document.getElementById('toast');
const pages = {}, actions = {}, forms = {}, changes = {};
let state = {};
const icons = {
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21v-2a7 6 0 0 1 7-6h2a7 6 0 0 1 7 6v2"/>',
  lock: '<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 1 1 8 0v3m-4 4v3"/>',
  eye: '<path d="M2 12q10-16 20 0-10 16-20 0Z"/><circle cx="12" cy="12" r="3"/>',
  hidden: '<path d="m3 3 18 18M7 7q-3 2-5 5 5 8 13 7m3-2 4-5q-5-8-12-7m0 5a3 3 0 0 0 4 4"/>',
  help: '<circle cx="12" cy="12" r="9"/><path d="M9 9a3 3 0 1 1 5 2l-2 2v1m0 3h.01"/>',
  student: '<path d="m1 9 11-5 11 5-11 5zM5 11v6q7 5 14 0v-6m3-1v7"/>',
  teacher: '<path d="M3 6V4h18v12h-7m-5-8h8m-7 7 4-4M2 21v-2a4 4 0 0 1 8 0v2"/><circle cx="6" cy="11" r="2.6"/>',
  admin: '<path d="m2 8 10-5 10 5H2Zm1 13h18M5 18h14M6 11v7m4-7v7m4-7v7m4-7v7"/>',
  right: '<path d="M5 12h14m-6-6 6 6-6 6"/>', next: '<path d="m9 6 6 6-6 6"/>',
  prev: '<path d="m15 6-6 6 6 6"/>', down: '<path d="m6 9 6 6 6-6"/>',
  close: '<path d="m6 6 12 12M6 18 18 6"/>', check: '<path d="m4 12 5 5L20 6"/>',
  exit: '<path d="M10 4H4v16h6M9 12h12m-5-5 5 5-5 5"/>',
  plus: '<path d="M12 4v16m-8-8h16"/>', menu: '<path d="M3 6h18M3 12h18M3 18h18"/>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4m8-4v4M7 14h2m3 0h2m-7 3h2"/>',
  book: '<path d="M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14"/>',
  news: '<path d="M3 10v4l12 5V5L3 10Zm2 5 1 5h4l-1-4m10-7 2-2m-2 5h3m-3 3 2 2"/>',
  leave: '<path d="M18 13v7H4V4h9m-4 8 10-10 3 3-10 10-4 1z"/>',
  grade: '<path d="M4 4v16h16M9 16v-5m5 5V5m5 11V8"/>',
  print: '<path d="M7 8V3h10v5M6 17H2V8h20v9h-4M6 14h12v7H6zm11-3h1"/>',
  pin: '<path d="M12 22S4 14 4 9a8 8 0 1 1 16 0c0 5-8 13-8 13Z"/><circle cx="12" cy="9" r="2.5"/>',
  time: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l4 2"/>'
};
function icon(name, size = 18) {
  return `<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${icons[name]}</svg>`;
}
function esc(value) {
  return String(value ?? '').replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch]);
}
const brand = `<span class="brand"><img src="assets/seal.svg" alt="" width="48" height="48"><span>國立金門大學<small>National Quemoy University</small></span></span>`;
const shortDate = key => key.slice(5).replace('-', '/');
const byDate = (a, b) => a.date.localeCompare(b.date);
const newId = () => `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
const tag = (text, style = '') => `<span class="tag ${style}">${esc(text)}</span>`;
const empty = text => `<p class="empty">${esc(text)}</p>`;
const field = (label, control) => `<label class="field"><span>${label}</span>${control}</label>`;
const input = (name, value = '', attrs = '') => `<input name="${name}" value="${esc(value)}" ${attrs}>`;
function options(values, selected) {
  return values.map(item => {
    const [value, label] = Array.isArray(item) ? item : [item, item];
    return `<option value="${esc(value)}" ${String(value) === String(selected) ? 'selected' : ''}>${esc(label)}</option>`;
  }).join('');
}
function select(name, choices, selected, attrs = '') {
  return `<select name="${name}" ${attrs}>${options(choices, selected)}</select>`;
}
function button(action, label, id = '', style = 'btn') {
  return `<button type="button" class="${style}" data-action="${action}" data-id="${esc(id)}">${label}</button>`;
}
function iconButton(action, name, label) {
  return `<button type="button" class="icon-btn" data-action="${action}" aria-label="${label}" title="${label}">${icon(name, 20)}</button>`;
}
function heading(title, subtitle, controls = '') {
  return `<div class="heading"><div><h1>${title}</h1><p>${subtitle}</p></div><div class="row">${controls}</div></div>`;
}
function stats(items) {
  return `<div class="stats">${items.map(([label, value]) => `<div class="panel"><span>${esc(label)}<b>${esc(value)}</b></span></div>`).join('')}</div>`;
}
function table(labels, rows, message = '目前沒有資料') {
  if (!rows.length) return empty(message);
  return `<div class="table-wrap"><table class="records"><thead><tr>${labels.map(l => `<th>${l}</th>`).join('')}</tr></thead><tbody>${rows.map(cells => `<tr>${cells.map((cell, i) => `<td data-label="${labels[i]}"><div>${cell}</div></td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
}
function showDialog(title, content) {
  dialog.innerHTML = `<div class="dialog-head"><h2 id="dialog-title">${esc(title)}</h2>${iconButton('close', 'close', '關閉')}</div>${content}`;
  if (!dialog.open) dialog.showModal();
  dialog.scrollTop = 0;
}
function editor(title, form, fields, submit = '儲存') {
  showDialog(title, `<form data-form="${form}" class="stack">${fields}<div class="form-actions">${button('close', '取消')}<button class="btn primary">${submit}</button></div></form>`);
}
function confirmAction(title, text, submit, callback) {
  confirmContent(title, `<p class="prose">${esc(text)}</p>`, submit, callback);
}
function confirmContent(title, content, submit, callback) {
  showDialog(title, `${content}<div class="form-actions">${button('close', '取消')}${button('confirm', submit, '', 'btn primary')}</div>`);
  actions.confirm = callback;
}
actions.close = () => dialog.close();
let toastTimer;
function notify(text) {
  clearTimeout(toastTimer);
  // 原生 dialog 位於頂層，表單錯誤也必須放在其中。
  let output = toast;
  if (dialog.open) {
    output = dialog.querySelector('.error');
    if (!output) {
      output = document.createElement('p');
      output.className = 'error';
      output.role = 'alert';
      dialog.querySelector('.dialog-head').after(output);
    }
    dialog.scrollTop = 0;
  }
  output.textContent = text;
  toastTimer = setTimeout(() => { output.textContent = ''; toast.textContent = ''; }, 3500);
}
function commit(message) {
  try {
    localStorage.setItem(DB_KEY, JSON.stringify(db));
  } catch {
    db = loadData();
    user = person(user.id);
    return notify('無法儲存，請確認瀏覽器尚有可用空間。');
  }
  dialog.close();
  render();
  notify(message);
}
