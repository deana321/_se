import { useEffect, useRef, useState } from 'react';
import { BrowserRouter, HashRouter, Link, NavLink, Route, Routes } from 'react-router-dom';
import { Box, Plus } from 'lucide-react';
import { ClosetContext } from './components/shared';
import ItemEditor from './components/ItemEditor';
import Studio from './pages/Studio';
import Lookbook from './pages/Lookbook';
import Calendar from './pages/Calendar';
import Insights from './pages/Insights';
import DockerStatus from './pages/DockerStatus';
import { request, STATIC } from './services/api';
import { type Draft, type Item, type Wardrobe } from './types';

const nav = [['/', '穿搭工作台'], ['/wardrobe', '我的衣櫃'], ['/looks', '造型簿'], ['/calendar', '穿搭日曆'], ['/stats', '穿搭統計']];
const cover = ['tee-black', 'denim', 'jacket', 'flat', 'tote', 'sunglasses'];

export default function App() {
  const [data, setData] = useState<Wardrobe>();
  const [draft, setDraft] = useState<Draft>({ name: '', items: [] });
  const [failed, setFailed] = useState(false);
  const [editor, setEditor] = useState<{ item?: Item }>();
  const [toast, setToast] = useState('');
  const timer = useRef<number>();
  function notify(text: string) {
    setToast(text);
    clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setToast(''), 3400);
  }
  useEffect(() => {
    let live = true;
    request<Wardrobe>('/api/wardrobe').then(d => {
      if (!live) return;
      setData(d);
      const picks = d.items.filter(i => cover.some(key => i.image.endsWith(`/catalog/${key}.webp`)));
      setDraft({ name: '', items: picks.map(i => i.id) });
    }).catch(() => { if (live) setFailed(true); });
    return () => { live = false; clearTimeout(timer.current); };
  }, []);

  async function change(url: string, method: string, body?: unknown) {
    const result = await request<{ id: number } | undefined>(url, method, body);
    try {
      const updated = await request<Wardrobe>('/api/wardrobe');
      setData(updated);
      setDraft(prev => ({ ...prev, items: prev.items.filter(id => {
        const old = data?.items.find(i => i.id === id);
        return updated.items.some(i => i.id === id && i.category === old?.category);
      }) }));
    } catch {
      setFailed(true);
      setData(undefined);
    }
    return result;
  }

  const content = data ?
    <Routes>
      <Route path="/" element={<Studio key="studio" />} />
      <Route path="/wardrobe" element={<Studio key="wardrobe" wardrobe />} />
      <Route path="/looks" element={<Lookbook />} />
      <Route path="/calendar" element={<Calendar />} />
      <Route path="/stats" element={<Insights />} />
      <Route path="*" element={<Link to="/">找不到此頁，回穿搭工作台</Link>} />
    </Routes>
    : <div className="empty">{failed ? <>無法更新衣櫃，請確認服務狀態。<button className="primary" onClick={() => location.reload()}>重新載入</button></> : '載入衣櫃中…'}</div>;

  const Router = STATIC ? HashRouter : BrowserRouter;
  return <Router>
    <header className="mast"><div className="wrap">
      <Link className="brand" to="/">FORME</Link>
      <nav>{nav.map(([path, label]) => <NavLink key={path} to={path}>{label}</NavLink>)}</nav>
      <div className="tools">
        <NavLink className="docker-link" to="/docker"><Box size={17}/> Docker</NavLink>
        <button className="primary" disabled={!data} onClick={() => setEditor({})}><Plus size={16}/>新增單品</button>
      </div>
    </div></header>
    <main className="wrap">
      <ClosetContext.Provider value={data ? { ...data, draft, setDraft, change, notify, edit: item => setEditor({ item }) } : null}>
        <Routes><Route path="/docker" element={<DockerStatus />} /><Route path="*" element={content} /></Routes>
        {data && editor && <ItemEditor item={editor.item} close={() => setEditor(undefined)} />}
      </ClosetContext.Provider>
    </main>
    {toast && <div className="toast" role="status">{toast}</div>}
  </Router>;
}
