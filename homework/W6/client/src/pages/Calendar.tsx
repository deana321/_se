import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, ChevronLeft, ChevronRight, Plus } from 'lucide-react';
import { FlatLay, Heading, Modal, useCloset } from '../components/shared';
import { pad, today } from '../types';

export function Schedule({ initialDay = today(), initialLook, close }: {
  initialDay?: string; initialLook?: number; close: () => void;
}) {
  const { looks, calendar, change, notify } = useCloset();
  const [day, setDay] = useState(initialDay);
  const plan = calendar.find(p => p.day === day);
  const [chosen, setChosen] = useState(initialLook ?? plan?.look_id ?? looks[0]?.id);
  const look = looks.find(l => l.id === chosen);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const same = chosen === plan?.look_id;
  async function update(worn: boolean | null) {
    if (!day || !look) return;
    if (worn === null && !confirm('要移除這一天的穿搭紀錄嗎？')) return;
    if (plan && !same && worn !== null && !confirm('要取代當天原有的穿搭紀錄嗎？')) return;
    setBusy(true);
    try {
      await change(`/api/calendar/${day}`, worn === null ? 'DELETE' : 'PUT', worn === null ? undefined : { look_id: look.id, worn });
      close(); notify(worn === null ? '已移除穿搭紀錄' : worn ? '已記錄，穿搭統計已更新' : '已加入預計穿搭');
    } catch (e) { setError((e as Error).message); setBusy(false); }
  }
  return <Modal title="安排穿搭" close={close}>
    {look ? <div className="stack">
      <div className="mini-look"><FlatLay ids={look.items}/></div>
      <label>穿搭日期<input type="date" value={day} min="1900-01-01" max="9999-12-31" onChange={e => setDay(e.target.value)}/></label>
      <label>選擇造型<select value={chosen} onChange={e => setChosen(Number(e.target.value))}>
        {looks.map(l => <option key={l.id} value={l.id}>{l.name}</option>)}
      </select></label>
      {plan && <div className="row"><small>當天{plan.worn ? '已穿' : '預計穿'}：{looks.find(l => l.id === plan.look_id)?.name}</small>
        <button className="text" disabled={busy} onClick={() => update(null)}>移除紀錄</button></div>}
      <small>每天可安排一套，只有按下「已穿」才會納入統計。</small>
      {error && <p role="alert">{error}</p>}
      <div className="pair">
        <button className="outline" disabled={!day || busy || (same && !plan?.worn)} onClick={() => update(false)}>{same && plan?.worn ? '改為預計穿' : '預計穿'}</button>
        <button className="primary" disabled={!day || day > today() || busy || (same && plan?.worn)} onClick={() => update(true)}><Check size={16}/>已穿</button>
      </div>
    </div> : <div className="empty">先儲存一套造型，再加入日曆。<Link className="primary" to="/">前往工作台</Link></div>}
  </Modal>;
}

export default function Calendar() {
  const { calendar, looks } = useCloset();
  const now = today();
  const [month, setMonth] = useState(now.slice(0, 7));
  const [selected, setSelected] = useState('');
  const [y, m] = month.split('-').map(Number);
  const start = new Date(y, m - 1, 1).getDay();
  const count = new Date(y, m, 0).getDate();
  function shift(n: number) {
    const next = new Date(y, m - 1 + n, 1);
    setMonth(`${next.getFullYear()}-${pad(next.getMonth() + 1)}`);
  }
  return <>
    <Heading title="Wear" accent="Calendar" label="穿搭日曆"><button className="primary" onClick={() => setSelected(now)}><Plus size={16}/>安排穿搭</button></Heading>
    <div className="row calendar-bar">
      <div className="inline"><button className="icon" aria-label="上個月" onClick={() => shift(-1)}><ChevronLeft/></button>
        <h2>{y} 年 {pad(m)} 月</h2><button className="icon" aria-label="下個月" onClick={() => shift(1)}><ChevronRight/></button>
        <button className="text" onClick={() => setMonth(now.slice(0, 7))}>本月</button></div>
      <small>○ 預計穿　● 已穿</small>
    </div>
    <div className="month">
      {Array.from('日一二三四五六', d => <div className="weekday" key={d}>{d}</div>)}
      {Array.from({ length: start }, (_, i) => <div key={`offset-${i}`}/>)}
      {Array.from({ length: count }, (_, i) => {
        const day = `${month}-${pad(i + 1)}`;
        const plan = calendar.find(p => p.day === day);
        const look = looks.find(l => l.id === plan?.look_id);
        return <button className={`day ${day === now ? 'today' : ''}`} key={day} aria-label={day} onClick={() => setSelected(day)}>
          <span>{pad(i + 1)}</span>
          {look ? <><div className="day-picture"><FlatLay ids={look.items}/></div><span className="day-name">{plan?.worn ? '●' : '○'} {look.name}</span></> : <Plus size={15}/>}
        </button>;
      })}
    </div>
    {selected && <Schedule initialDay={selected} close={() => setSelected('')}/>}
  </>;
}
