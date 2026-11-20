let roomId = null, members = [], polls = [];
const $ = (id) => document.getElementById(id);
const api = async (path, opts = {}) => {
  const r = await fetch(path, { headers: { "Content-Type": "application/json" }, ...opts });
  if (!r.ok) throw new Error(await r.text());
  return r.json();
};

$("btnRoom").onclick = async () => {
  const title = $("roomTitle").value || "未命名聚會";
  const room = await api("/api/rooms", { method: "POST", body: JSON.stringify({ title }) });
  roomId = room.id;
  localStorage.setItem("w7_room", roomId);
  $("roomLink").textContent = `房間：${room.title}（${roomId}）連結：${location.origin}/#${roomId}`;
  await refresh();
};
$("btnMember").onclick = async () => {
  if (!roomId) return alert("先建立房間");
  await api(`/api/rooms/${roomId}/members`, { method: "POST", body: JSON.stringify({ name: $("memberName").value }) });
  $("memberName").value = "";
  await refresh();
};
$("btnPoll").onclick = async () => {
  if (!roomId) return alert("先建立房間");
  const options = $("pollOptions").value.split(/[,，]/).map(s => s.trim()).filter(Boolean);
  const p = await api(`/api/rooms/${roomId}/polls`, { method: "POST", body: JSON.stringify({ title: $("pollTitle").value, options }) });
  polls.push(p);
  renderPolls();
};
$("btnExpense").onclick = async () => {
  if (!roomId) return alert("先建立房間");
  const amount = Math.round(Number($("expAmount").value) * 100);
  await api(`/api/rooms/${roomId}/expenses`, { method: "POST",
    body: JSON.stringify({ title: $("expTitle").value, amount_cents: amount,
      paid_by: Number($("expPaidBy").value), participant_ids: members.map(m => m.id) }) });
  await refresh();
};
$("btnSettle").onclick = async () => {
  const s = await api(`/api/rooms/${roomId}/settle`);
  $("settleResult").innerHTML = s.text.length
    ? s.text.map(t => `<div>${t.from} 給 ${t.to} ${(t.amount_cents/100).toFixed(0)} 元</div>`).join("")
    : "<div>已結清，無需轉帳</div>";
};

async function refresh() {
  if (!roomId) return;
  const data = await api(`/api/rooms/${roomId}`);
  members = data.members;
  $("memberList").innerHTML = members.map(m => `<li>${m.name}</li>`).join("");
  $("expPaidBy").innerHTML = members.map(m => `<option value="${m.id}">${m.name}</option>`).join("");
  const exps = await api(`/api/rooms/${roomId}/settle`).catch(() => null);
  $("expList").innerHTML = data.expenses.map(e => `<li>${e.title} ${(e.amount_cents/100).toFixed(0)}元</li>`).join("");
}

function renderPolls() {
  $("pollList").innerHTML = polls.map(p => `
    <div data-poll="${p.id}"><b>${p.title}</b>
    ${p.options.map(o => `<div>${o.label}
      <button data-testid="vote-yes-${o.id}" onclick="vote(${p.id},${o.id},'YES')">可以</button>
      <button data-testid="vote-maybe-${o.id}" onclick="vote(${p.id},${o.id},'MAYBE')">勉強</button>
    </div>`).join("")}</div>`).join("");
}
window.vote = async (pollId, optionId, status) => {
  if (!members.length) return alert("先加成員");
  await api(`/api/polls/${pollId}/votes`, { method: "POST",
    body: JSON.stringify({ member_id: members[0].id, option_id: optionId, status }) });
  const r = await api(`/api/polls/${pollId}/result`);
  const opts = polls.find(p => p.id === pollId)?.options || [];
  const bestLabel = opts.find(o => o.id === r.best)?.label || "";
  $("pollResult").textContent = `目前最佳：${bestLabel}`;
};
(async () => {
  const saved = (location.hash || "").replace("#", "") || localStorage.getItem("w7_room");
  if (saved) { roomId = saved; $("roomLink").textContent = `房間：${roomId}`; await refresh().catch(()=>{}); }
})();
