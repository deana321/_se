import { useEffect, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { Heading } from '../components/shared';
import { STATIC } from '../services/api';

const services = [
  { name: 'Nginx', info: '網頁入口與反向代理 · 80', url: '/nginx-health', test: (text: string) => text.trim() === 'ok' },
  { name: 'Frontend', info: 'React · Node.js 建置 · 80', url: '/frontend-health', test: (text: string) => text.includes('FORME') },
  { name: 'Rust', info: 'Axum 穿搭 API · 3000', url: '/api/health', test: (text: string) => JSON.parse(text).service === 'rust-axum' },
  { name: 'Python', info: 'FastAPI 穿搭統計 · 8000', url: '/py/health', test: (text: string) => JSON.parse(text).service === 'python-fastapi' },
  { name: 'PostgreSQL', info: 'Rust 查詢衣櫃資料 · 5432', url: '/api/db-ping', test: (text: string) => JSON.parse(text).db === 'postgresql' },
];

async function probe({ url, test }: typeof services[number]) {
  const start = performance.now();
  try {
    const res = await fetch(url, { cache: 'no-store', signal: AbortSignal.timeout(4500) });
    const text = await res.text();
    if (res.ok && test(text)) return { ms: Math.round(performance.now() - start), items: url === '/api/db-ping' ? JSON.parse(text).items : null };
  } catch { /* A disconnected service is shown separately from pending checks. */ }
  return null;
}

export default function DockerStatus() {
  const [results, setResults] = useState<Awaited<ReturnType<typeof probe>>[]>([]);
  const [updated, setUpdated] = useState('');
  const [version, refresh] = useState(0);
  useEffect(() => {
    if (STATIC) return;
    let active = true;
    async function check() {
      const checks = await Promise.all(services.map(probe));
      if (active) { setResults(checks); setUpdated(new Date().toLocaleTimeString('zh-TW')); }
    }
    check();
    const timer = window.setInterval(check, 10000);
    return () => { active = false; clearInterval(timer); };
  }, [version]);
  if (STATIC) return <>
    <Heading title="Docker" accent="Status" label="容器系統" />
    <div className="row service-bar"><h2>靜態展示模式</h2><small>GitHub Pages 不執行 Docker 容器</small></div>
    {services.map(s => <div className="service" key={s.name}>
      <strong>{s.name}</strong><span>{s.info}</span><code>{s.url}</code>
      <span className="online">● 靜態展示</span>
    </div>)}
    <div className="architecture"><h2>說明</h2>
      <p>線上版為純前端展示，資料儲存在各自的瀏覽器（localStorage），可自由操作新增單品、搭配造型與安排日曆。</p>
      <p>完整 5 容器系統請下載 GitHub 專案後執行 <code>docker compose up -d --build</code>。</p>
    </div>
  </>;
  return <>
    <Heading title="Docker" accent="Status" label="容器系統"><button className="outline" onClick={() => refresh(version + 1)}><RefreshCw size={15}/>重新檢查</button></Heading>
    <div className="row service-bar"><h2>{updated ? `${results.filter(Boolean).length} / 5 服務可連線` : '檢查中…'}</h2><small>每 10 秒更新 · {updated}</small></div>
    {services.map((s, i) => <div className="service" key={s.name}>
      <strong>{s.name}</strong><span>{s.info}</span><code>{s.url}</code>
      <span className={results[i] ? 'online' : 'offline'}>{!updated ? '檢查中' : results[i] ? `● 正常 · ${results[i]?.ms} ms` : '× 無法連線'}</span>
    </div>)}
    <div className="architecture"><h2>請求路徑</h2><p>瀏覽器 → Nginx → React 前端 / Rust API / Python 統計</p>
      <p>Rust 與 Python → PostgreSQL → forme_pgdata 資料卷</p>
      <small>狀態表示從瀏覽器經反向代理可否取得正確回應。{results[4] && `資料庫目前有 ${results[4].items} 件單品。`}</small>
    </div>
  </>;
}
