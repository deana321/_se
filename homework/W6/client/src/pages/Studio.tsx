import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, Bookmark, Check, ChevronLeft, ChevronRight, Glasses, LayoutGrid, Maximize2, Pencil, RotateCcw, Search, Shirt, ShoppingBag, SlidersHorizontal, X } from 'lucide-react';
import { categories, pad, palette, seasons, slots, type Category, type Item } from '../types';
import { FlatLay, Heading, Modal, useCloset } from '../components/shared';

const icons = {
  all: <LayoutGrid/>, top: <Shirt/>, bag: <ShoppingBag/>, accessory: <Glasses/>,
  bottom: <svg viewBox="0 0 24 24"><path d="M6 2h12l2 20h-6l-2-12-2 12H4L6 2Zm0 4h12M12 2v5"/></svg>,
  outer: <svg viewBox="0 0 24 24"><path d="M8 3l-4 2-2 14 4 1 1-9v11h10V11l1 9 4-1-2-14-4-2-1-1H9L8 3Zm0 0 4 7 4-7m-4 7v12M7 17l3-2m7 2-3-2"/></svg>,
  shoes: <svg viewBox="0 0 24 24"><path d="M2 11V6h3q3 4 6 0l4 5 6 2q1 1 1 3v2H2v-7Zm0 4h20M13 9l-2 2m5 0-2 2"/></svg>,
};

export default function Studio({ wardrobe = false }: { wardrobe?: boolean }) {
  const { items, looks, draft, setDraft, edit, notify, change } = useCloset();
  const [category, setCategory] = useState<Category | 'all'>(wardrobe ? 'all' : 'top');
  const [color, setColor] = useState('');
  const [season, setSeason] = useState('');
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(0);
  const [expanded, setExpanded] = useState(false);
  const [filters, setFilters] = useState(false);
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(false);
  const list = items.filter(i => (category === 'all' || i.category === category) && (!color || color === i.color) &&
    (!season || season === i.season) && `${i.name}${categories[i.category]}${i.color}`.toLowerCase().includes(query.trim().toLowerCase()));
  const size = wardrobe ? 20 : 9;
  const pages = Math.max(1, Math.ceil(list.length / size));
  const current = Math.min(page, pages - 1);
  const reset = () => { setColor(''); setSeason(''); setQuery(''); setPage(0); };
  function pickCategory(k: Category | 'all') {
    setCategory(k); setPage(0); setQuery('');
  }
  function choose(item: Item) {
    if (wardrobe) return edit(item);
    const rest = draft.items.filter(id => items.find(i => i.id === id)?.category !== item.category);
    setDraft({ ...draft, items: draft.items.includes(item.id) ? rest : [...rest, item.id] });
    setSaved(false);
  }
  async function save(e: FormEvent) {
    e.preventDefault();
    if (!draft.items.length || busy) return;
    const name = draft.name.trim() || `Look ${pad(looks.length + 1)}`;
    setBusy(true);
    try {
      await change('/api/looks', 'POST', { ...draft, name });
      setDraft({ ...draft, name }); setSaved(true);
    } catch (e) { notify((e as Error).message); }
    finally { setBusy(false); }
  }

  return <>
    <Heading title={wardrobe ? 'My' : 'Styling'} accent={wardrobe ? 'Wardrobe' : 'Studio'} label={wardrobe ? '我的衣櫃' : '穿搭工作台'}>
      {wardrobe ? <span className="muted">共 {items.length} 件單品</span> : <div className="studio-actions">
        <button className="text" onClick={() => { setDraft({ name: '', items: [] }); setSaved(false); }}><RotateCcw/>清空搭配</button>
        <Link to="/looks" className="text">造型簿 <ArrowUpRight/></Link>
      </div>}
    </Heading>
    <div className={`studio ${wardrobe ? 'wardrobe' : ''}`}>
      <aside className="rail">
        <div className="row rail-title"><h2>單品分類</h2><span className="eyebrow">Category</span></div>
        <div className="categories">
          {(['all', ...slots] as const).map(k => <button key={k} aria-pressed={category === k} onClick={() => pickCategory(k)}>
            {icons[k]}{k === 'all' ? '全部' : categories[k]}<span>{pad(k === 'all' ? items.length : items.filter(i => i.category === k).length)}</span>
          </button>)}
        </div>
        <div className={`filters ${filters ? 'visible' : ''}`}>
          <div className="row"><h2>顏色{color && ` · ${color}`}</h2><button className="text" onClick={reset}>重設</button></div>
          <div className="swatches">{Object.entries(palette).map(([key, value]) =>
            <button key={key} aria-label={key} title={key} aria-pressed={key === color} style={{ background: value }}
              onClick={() => { setColor(key === color ? '' : key); setPage(0); }}/>)}</div>
          <h2>季節</h2>
          <div className="seasons">{seasons.map(s => <button key={s} aria-pressed={s === season} onClick={() => { setSeason(s === season ? '' : s); setPage(0); }}>{s}</button>)}</div>
        </div>
      </aside>
      {!wardrobe && <section className="canvas" aria-label="穿搭預覽">
        <div className="stage">
          <div className="stage-top"><span className="eyebrow">Look N° {pad(looks.length + (saved ? 0 : 1))}</span><button className="icon" aria-label="放大預覽" onClick={() => setExpanded(true)}><Maximize2/></button></div>
          <FlatLay ids={draft.items} select={pickCategory} remove={id => { setDraft({ ...draft, items: draft.items.filter(k => k !== id) }); setSaved(false); }} />
          <div className="stage-bottom"><span className="eyebrow">FORME / Studio</span><span>{draft.items.length} 件單品</span></div>
        </div>
        <form onSubmit={save} className="save-look">
          <label><Pencil size={15}/><input aria-label="造型名稱" maxLength={50} placeholder="為造型命名…" value={draft.name} onChange={e => { setDraft({ ...draft, name: e.target.value }); setSaved(false); }}/></label>
          {saved ? <Link className="primary" to="/looks"><Check size={17}/>已儲存，查看造型</Link> :
            <button className="primary" disabled={busy || !draft.items.length}><Bookmark size={17}/>儲存造型</button>}
        </form>
      </section>}
      <section className="picker">
        <div className="row">
          <h2>{category === 'all' ? '所有單品' : categories[category]}<span className="num">{pad(list.length)}</span></h2>
          <button className="text filter-toggle" aria-expanded={filters} onClick={() => setFilters(!filters)}><SlidersHorizontal/>篩選{color || season ? ' •' : ''}</button>
          <span className="eyebrow">{wardrobe ? 'Wardrobe' : 'Select Pieces'}</span>
        </div>
        <div className="search"><Search size={17}/><input type="search" placeholder="搜尋單品" aria-label="搜尋單品" value={query} onChange={e => { setQuery(e.target.value); setPage(0); }}/>
          {query && <button className="icon" aria-label="清除搜尋" onClick={() => setQuery('')}><X/></button>}
        </div>
        <div className="items">
          {list.slice(current * size, (current + 1) * size).map(i => <button key={i.id} className="item" onClick={() => choose(i)}
            aria-pressed={wardrobe ? undefined : draft.items.includes(i.id)} title={i.name}>
            <span className="image-box"><img src={i.image} alt="" />{wardrobe ? <Pencil className="pencil"/> : draft.items.includes(i.id) && <Check className="check"/>}</span>
            <span className="item-name">{i.name}</span>{wardrobe && <small>{categories[i.category]} · {i.color} · {i.season}</small>}
          </button>)}
        </div>
        {list.length === 0 && <div className="empty">找不到符合的單品<button className="outline" onClick={reset}>清除篩選</button></div>}
        {pages > 1 && <div className="pager">
          <button className="icon" aria-label="上一頁" disabled={!current} onClick={() => setPage(current - 1)}><ChevronLeft/></button>
          {pad(current + 1)} <span>/</span> {pad(pages)}
          <button className="icon" aria-label="下一頁" disabled={current === pages - 1} onClick={() => setPage(current + 1)}><ChevronRight/></button>
        </div>}
      </section>
    </div>
    {expanded && <Modal title={draft.name || '造型預覽'} close={() => setExpanded(false)}><div className="large-look"><FlatLay ids={draft.items}/></div></Modal>}
  </>;
}
