import { useCallback, useEffect, useState } from 'react';
import { Api } from '../services/api';

type Card = { name: string; status: 'ok' | 'fail' | 'loading'; detail: string; ms: number };

const initial: Card[] = [
  { name: 'nginx :80', status: 'loading', detail: '經由目前頁面進入，通就代表 nginx 活著', ms: 0 },
  { name: 'frontend (node 18)', status: 'loading', detail: '這頁能看到就是前端活著', ms: 0 },
  { name: 'backend (rust axum :3000)', status: 'loading', detail: 'GET /api/health', ms: 0 },
  { name: 'postgres :5432', status: 'loading', detail: '經由 python 寫入 system_pings 驗證', ms: 0 },
  { name: 'python :8000', status: 'loading', detail: 'GET /py/health', ms: 0 },
];

export default function DockerStatus() {
  const [cards, setCards] = useState<Card[]>(initial);
  const [via, setVia] = useState('');
  const [updatedAt, setUpdatedAt] = useState('');

  const load = useCallback(async () => {
    setVia(window.location.origin);
    setUpdatedAt(new Date().toLocaleString('zh-TW'));
    const t0 = Date.now();

    // nginx: 這頁本身就是經 nginx 來的，若能執行 JS 就算半通，真正的 api 通了才算全通
    let backend: any = null;
    let backendMs = 0;
    try {
      const s = Date.now();
      backend = await Api.health();
      backendMs = Date.now() - s;
    } catch (e: any) {
      backend = { status: 'fail', error: String(e?.message || e) };
    }

    let db: any = null;
    try {
      db = await Api.dbPing();
    } catch (e: any) {
      db = { status: 'fail' };
    }

    let py: any = null;
    let pyMs = 0;
    try {
      const s = Date.now();
      py = await Api.pyHealth();
      pyMs = Date.now() - s;
    } catch {
      py = { status: 'fail' };
    }

    const backendOk = backend?.status === 'ok';
    const dbOk = db?.status === 'ok';
    const pyOk = py?.status === 'ok' && !py?.fallback;
    const nginxOk = backendOk || dbOk;

    setCards([
      { name: 'nginx :80', status: nginxOk ? 'ok' : 'fail', detail: nginxOk ? `轉發 /api 成功，總耗時 ${Date.now() - t0}ms` : '打不到後端，檢查 nginx 是否啟動', ms: Date.now() - t0 },
      { name: 'frontend (node 18)', status: 'ok', detail: '本頁由 frontend 送出，看到就是活著', ms: 0 },
      { name: 'backend (rust axum :3000)', status: backendOk ? 'ok' : 'fail', detail: backendOk ? `db=${backend.db} db_ok=${String(backend.db_ok)} ${backendMs}ms` : (backend?.error || 'fail'), ms: backendMs },
      { name: 'postgres :5432', status: pyOk && String(py?.postgres || '').startsWith('postgres ok') ? 'ok' : (pyOk ? 'fail' : 'fail'), detail: py?.postgres || 'python 未回 postgres 狀態', ms: pyMs },
      { name: 'python :8000', status: pyOk ? 'ok' : 'fail', detail: pyOk ? `${py?.service} ${pyMs}ms` : '打不到 /py/health', ms: pyMs },
    ]);
  }, []);

  useEffect(() => {
    load();
    const t = setInterval(load, 10000);
    return () => clearInterval(t);
  }, [load]);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold">容器系統</h1>
        <button className="btn btn-ghost" onClick={load}>重整</button>
      </div>
      <p className="text-sm text-gray-500">經由：{via}。每 10 秒自動更新。更新時間：{updatedAt}</p>
      <div className="card text-sm">
        瀏覽器 :80 → nginx → frontend :80 / backend :3000 / python :8000 → postgres :5432
      </div>
      <div className="grid md:grid-cols-2 gap-4">
        {cards.map(c => (
          <div key={c.name} className="card">
            <div className="flex items-center gap-2">
              <span className={c.status === 'ok' ? 'text-green-600' : c.status === 'loading' ? 'text-gray-400' : 'text-red-500'}>
                {c.status === 'ok' ? '● 綠' : c.status === 'loading' ? '● 灰' : '● 紅'}
              </span>
              <h2 className="font-bold">{c.name}</h2>
            </div>
            <div className="text-sm mt-2">{c.detail}</div>
            {c.ms > 0 && <div className="text-xs text-gray-500 mt-1">延遲 {c.ms}ms</div>}
          </div>
        ))}
      </div>
      <div className="card text-sm text-gray-600">
        判斷方式：nginx 通看 /api 有沒有回。backend 通看 /api/health 回 ok。DB 通看 /api/db-ping 做 SELECT 1。python 通看 /py/health，裡面會寫一筆 system_pings 到 postgres。
      </div>
    </div>
  );
}
