import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';
import { Heading, useCloset } from '../components/shared';
import { request } from '../services/api';
import { palette, type Stats } from '../types';

export default function Insights() {
  const { items, edit } = useCloset();
  const [stats, setStats] = useState<Stats>();
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let active = true;
    request<Stats>('/py/stats').then(s => { if (active) setStats(s); }).catch(() => { if (active) setFailed(true); });
    return () => { active = false; };
  }, [items]);
  if (failed) return <div className="empty">暫時無法取得統計。<Link to="/docker">查看服務狀態 →</Link></div>;
  if (!stats) return <div className="empty">整理穿搭紀錄中…</div>;
  const { days, ranking, colors, unworn } = stats;
  return <>
    <Heading title="Wardrobe" accent="Insights" label="穿搭統計"><Link className="text" to="/calendar">穿搭日曆<ArrowUpRight/></Link></Heading>
    <div className="metrics">
      <div>已穿天數<strong>{days}</strong></div><div>穿過的單品<strong>{ranking.length}</strong></div>
      <div>尚未穿過<strong>{unworn.length}</strong></div><div>衣櫃使用率<strong>{Math.round(100 * ranking.length / (items.length || 1))}%</strong></div>
    </div>
    {!days ? <div className="empty">在日曆按「已穿」，就能看到常穿單品與顏色排行。<Link className="outline" to="/calendar">記錄第一套穿搭</Link></div> :
      <div className="insights">
        <section><h2>最常穿的單品</h2>{ranking.slice(0, 6).map(({ id, wears }) => {
          const item = items.find(i => i.id === id);
          return item && <div className="stat" key={id}><img src={item.image} alt=""/>{item.name}<span>{wears} 次</span></div>;
        })}</section>
        <section><h2>常用配色</h2><small>每穿一件單品，該顏色就累計一次。</small>
          {colors.map(([color, count]) => <div className="stat" key={color}>{color}
            <div className="bar"><div style={{ width: `${count / colors[0][1] * 100}%`, background: palette[color] }}/></div><span>{count} 次</span>
          </div>)}
        </section>
      </div>}
    <h2>尚未穿過的單品 <span className="num">{unworn.length}</span></h2>
    <div className="items unworn">{items.filter(i => unworn.includes(i.id)).map(i => <button key={i.id} className="item" onClick={() => edit(i)}>
      <span className="image-box"><img src={i.image} alt=""/></span><span className="item-name">{i.name}</span>
    </button>)}</div>
  </>;
}
