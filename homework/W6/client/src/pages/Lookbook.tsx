import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, CalendarPlus, Plus, Trash2 } from 'lucide-react';
import { FlatLay, Heading, useCloset } from '../components/shared';
import { Schedule } from './Calendar';
import { type Look } from '../types';

export default function Lookbook() {
  const { looks, calendar, setDraft, change, notify } = useCloset();
  const [selected, setSelected] = useState<number>();
  async function remove(look: Look) {
    const day = calendar.find(plan => plan.look_id === look.id);
    if (day) return notify(`請先移除日曆 ${day.day} 等使用此造型的紀錄`);
    if (!confirm(`要刪除「${look.name}」嗎？`)) return;
    try { await change(`/api/looks/${look.id}`, 'DELETE'); notify('已刪除造型'); }
    catch (e) { notify((e as Error).message); }
  }
  return <>
    <Heading title="Look" accent="Book" label="造型簿"><Link className="primary" to="/"><Plus size={16}/>搭配造型</Link></Heading>
    {!looks.length && <div className="empty">還沒有收藏的造型。在工作台挑選單品，按下「儲存造型」就會出現在這裡。<Link to="/" className="outline">前往工作台</Link></div>}
    <div className="look-grid">{looks.map(look => <article key={look.id}>
      <div className="look-cover"><FlatLay ids={look.items}/></div>
      <div className="row"><h2>{look.name}</h2><button className="icon" aria-label={`刪除${look.name}`} onClick={() => remove(look)}><Trash2/></button></div>
      <div className="row">
        <Link className="text" to="/" onClick={() => setDraft({ name: `${look.name.slice(0, 45)} 副本`, items: look.items })}>以此重新搭配<ArrowUpRight/></Link>
        <button className="outline" onClick={() => setSelected(look.id)}><CalendarPlus size={16}/>加入日曆</button>
      </div>
    </article>)}</div>
    {selected && <Schedule initialLook={selected} close={() => setSelected(undefined)}/>}
  </>;
}
