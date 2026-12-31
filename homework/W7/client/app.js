const $ = (id) => document.getElementById(id);
const money = (cents) => (cents / 100).toLocaleString('zh-TW', { maximumFractionDigits: 2 });
let roomId, members = [], polls = [];
let noticeTimer;

function element(tag, text, className) {
  const node = document.createElement(tag);
  node.textContent = text;
  if (className) node.className = className;
  return node;
}

function notify(message) {
  clearTimeout(noticeTimer);
  $('notice').textContent = message;
  noticeTimer = setTimeout(() => { $('notice').textContent = ''; }, 3000);
}

async function api(path, data) {
  const response = await fetch(`/api/${path}`, data && {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data),
  });
  if (response.status === 404) throw new Error('找不到這筆資料，請確認房間代碼或重新整理。');
  if (!response.ok) throw new Error('送出失敗，請確認填寫的資料。');
  return response.json();
}

function onSubmit(id, action) {
  $(id).onsubmit = async (event) => {
    event.preventDefault();
    const button = $(id).querySelector('button');
    button.disabled = true;
    try {
      await action();
    } catch (error) {
      if ($('join').open) $('joinError').textContent = error.message;
      else notify(error.message);
    } finally {
      button.disabled = false;
    }
  };
}

// The invitation URL also restores the room when the page is reloaded.
async function openRoom(id) {
  if (!/^[a-z0-9]{8}$/.test(id)) throw new Error('請輸入 8 碼房間代碼或完整邀請連結。');
  const data = await api(`rooms/${id}`);
  roomId = data.room.id;
  $('currentTitle').textContent = data.room.title;
  $('roomCode').textContent = roomId;
  history.replaceState(null, '', `#${roomId}`);
  localStorage.setItem('w7_room', roomId);
  renderRoom(data);
  $('join').close();
  $('welcome').hidden = true;
  $('workspace').hidden = $('goHome').hidden = false;
  selectTab($('peopleTab'));
}

$('helpButton').onclick = () => $('help').showModal();
$('goHome').onclick = () => location.assign('./');
$('joinButton').onclick = () => {
  $('invite').value = localStorage.getItem('w7_room') || '';
  $('joinError').textContent = '';
  $('join').showModal();
  $('invite').select();
};
onSubmit('joinForm', () => openRoom($('invite').value.trim().split('#').pop().toLowerCase()));
onSubmit('roomForm', async () => {
  const title = $('roomTitle').value.trim() || '未命名聚會';
  const room = await api('rooms', { title });
  await openRoom(room.id);
});
$('copyLink').onclick = async () => {
  try {
    await navigator.clipboard.writeText(location.href);
    notify('邀請連結已複製，傳給朋友吧！');
  } catch {
    window.prompt('複製這個連結分享給朋友', location.href);
  }
};

const tabs = [...document.querySelectorAll('[role="tab"]')];
function selectTab(selected) {
  for (const tab of tabs) {
    const active = tab === selected;
    tab.setAttribute('aria-selected', active);
    tab.tabIndex = active ? 0 : -1;
    $(tab.getAttribute('aria-controls')).hidden = !active;
  }
  if (selected === $('pollingTab')) showResults().catch(error => notify(error.message));
}
tabs.forEach((tab, index) => {
  tab.onclick = () => selectTab(tab);
  tab.onkeydown = (event) => {
    const next = { ArrowLeft: index - 1, ArrowRight: index + 1, Home: 0, End: tabs.length - 1 }[event.key];
    if (next === undefined) return;
    event.preventDefault();
    const target = tabs[(next + tabs.length) % tabs.length];
    selectTab(target);
    target.focus();
  };
});

function renderRoom(data) {
  members = data.members;
  polls = data.polls;
  $('memberCount').textContent = `${members.length} 人`;
  const avatars = $('avatars').content.children;
  $('memberList').replaceChildren(...members.map((member, index) => {
    const chip = element('li', member.name);
    chip.prepend(avatars[index % avatars.length].cloneNode(true));
    return chip;
  }));
  for (const select of [$('expPaidBy'), $('voter')]) {
    const previous = select.value;
    select.replaceChildren(...members.map(m => new Option(m.name, m.id)));
    if (!members.length) select.add(new Option('選擇成員', ''));
    if (members.some(m => String(m.id) === previous)) select.value = previous;
  }
  renderPolls();
  $('expList').replaceChildren(...data.expenses.map(expense => {
    const row = document.createElement('li');
    const title = element('span', expense.title);
    const payer = members.find(m => m.id === expense.paid_by);
    title.append(element('small', `${payer.name} 付款`));
    row.append(title, element('strong', `${money(expense.amount_cents)} 元`));
    return row;
  }));
  const total = data.expenses.reduce((sum, expense) => sum + expense.amount_cents, 0);
  $('total').textContent = `NT$ ${money(total)}`;
  $('average').textContent = `NT$ ${money(total / (members.length || 1))}`;
  $('settleResult').replaceChildren();
}

onSubmit('memberForm', async () => {
  const name = $('memberName').value.trim();
  if (!name) return notify('請輸入成員暱稱。');
  await api(`rooms/${roomId}/members`, { name });
  $('memberName').value = '';
  renderRoom(await api(`rooms/${roomId}`));
});

onSubmit('pollForm', async () => {
  const title = $('pollTitle').value.trim();
  const options = $('pollOptions').value.split(/[,，]/).map(s => s.trim()).filter(Boolean);
  if (!title || options.length < 2 || options.length > 10) return notify('請輸入投票主題及 2 到 10 個時段。');
  polls.push(await api(`rooms/${roomId}/polls`, { title, options }));
  renderPolls();
});

function renderPolls() {
  $('polls').hidden = !polls.length;
  $('pollList').replaceChildren(...polls.map(poll => {
    const block = element('div', '', 'poll');
    block.append(element('strong', poll.title));
    for (const option of poll.options) {
      const row = element('div', '', 'vote-row');
      row.append(element('span', option.label));
      for (const [status, label] of [['YES', '可以'], ['MAYBE', '勉強']]) {
        const button = element('button', label);
        button.dataset.testid = `vote-${status.toLowerCase()}-${option.id}`;
        button.onclick = async () => {
          if (!members.length) return notify('請先在「成員」分頁加入成員。');
          try {
            await api(`polls/${poll.id}/votes`, {
              member_id: Number($('voter').value), option_id: option.id, status,
            });
            await showResults();
            notify(`已送出「${option.label}：${label}」`);
          } catch (error) { notify(error.message); }
        };
        row.append(button);
      }
      block.append(row);
    }
    return block;
  }));
}

async function showResults() {
  const results = await Promise.all(polls.map(async poll => {
    const result = await api(`polls/${poll.id}/result`);
    if (!result.scores[result.best]?.score) return null;
    const winner = poll.options.find(option => option.id === result.best);
    return element('p', `${poll.title}｜目前最佳：${winner.label}`);
  }));
  $('pollResult').replaceChildren(...results.filter(Boolean));
}

onSubmit('expenseForm', async () => {
  if (!members.length) return notify('請先在「成員」分頁加入成員。');
  const amount = Math.round(Number($('expAmount').value) * 100);
  if (!Number.isSafeInteger(amount) || amount <= 0) return notify('請輸入大於 0 的金額。');
  await api(`rooms/${roomId}/expenses`, {
    title: $('expTitle').value, amount_cents: amount,
    paid_by: Number($('expPaidBy').value), participant_ids: members.map(m => m.id),
  });
  renderRoom(await api(`rooms/${roomId}`));
});

$('btnSettle').onclick = async () => {
  try {
    const { text } = await api(`rooms/${roomId}/settle`);
    $('settleResult').replaceChildren(...text.map(transfer => {
      const row = element('div', `${transfer.from} 給 ${transfer.to} `, 'transfer');
      row.append(element('strong', `${money(transfer.amount_cents)} 元`));
      return row;
    }));
    if (!text.length) $('settleResult').textContent = '已結清，無需轉帳';
  } catch (error) { notify(error.message); }
};

if (location.hash) openRoom(location.hash.slice(1)).catch(error => notify(error.message));
