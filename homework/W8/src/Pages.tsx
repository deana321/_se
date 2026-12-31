import { lazy, Suspense, useState } from 'react'
import { AlarmClock, ArrowRight, Award, BookOpen, CalendarDays, Check, ChevronLeft, ChevronRight, Clock3, Flower2, Headphones, Leaf, ListMusic, LockKeyhole, Music2, Play, Sprout, Sun, TreePine, Trees, TrendingUp } from 'lucide-react'
import { GardenArt, Woodland } from './Art'
import { Stars } from './Controls'
import { dayKey, lessons, nextSpeed, quietId, starsFor, stats, summarize, type Session } from './rhythm'
import { Report } from './Practice'

const Trends = lazy(() => import('./Trends'))
type Data = { summary: ReturnType<typeof summarize>; list: Session[]; now: Date }
const week = '日一二三四五六'
const achievements = ['種下種子', '嫩芽冒出', '綠葉舒展', '第一朵花', '溪畔新客', '音樂森林']
const requirements = ['完成第一次練習', '累積練習 10 分鐘', '連續練習 3 天', '累積練習 60 分鐘', '通過流動溪水', '通過八堂節奏課']
const duration = (sec: number) => sec >= 60 ? `${Math.floor(sec / 60)} 分 ${Math.floor(sec % 60)} 秒` : `${Math.round(sec)} 秒`

export function MetronomeIcon() {
  return <svg width="21" height="21" viewBox="0 0 24 24" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" fill="none" aria-hidden="true"><path d="M14 3H9L3 21h18l-3-9M12 16l8-13m-4 3 3 2M8 17h8"/></svg>
}

function StatIcon({ index }: { index: number }) {
  return <span className={`stat-art shade-${index}`}><svg width="34" height="34" viewBox="0 0 40 40" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {index === 0 && <><path fill="#ff9950" stroke="#e2723d" d="M18 2Q28 6 27 17Q31 16 32 12C49 43-4 46 8 16Q10 21 13 20Q20 12 18 2"/><path fill="#ffdf78" d="M22 17C23 23 30 28 23 34C11 37 13 26 17 24V28Q22 24 22 17"/></>}
    {index === 1 && <g stroke="#478765" fill="#fffef1"><circle cx="20" cy="22" r="14" fill="#8ec6a0"/><circle cx="20" cy="22" r="10.5" stroke="none"/><path d="M20 14v9l5 3M20 8V4m-4-1h8m7 8 2-2M31 7l4 4" fill="none"/></g>}
    {index === 2 && <g stroke="#558cb6"><circle cx="18" cy="22" r="15" fill="#97c5e3"/><circle cx="18" cy="22" r="10" fill="#f9fdff"/><circle cx="18" cy="22" r="4" fill="#89b4db"/><path d="M18 22L32 8m-5 5V7l7-5v5l5 1-6 6Z" fill="#78acd2"/></g>}
    {index === 3 && <><path fill="#ffce51" stroke="#e6a12f" d="M18 5q2-4 4 0l4 8 9 2q4 1 1 4l-7 7 1 9q0 3-4 1l-6-4-8 4q-4 2-3-3l1-8-6-6q-4-4 1-5l9-1Z"/><path d="M19 11l-3 6-6 1" fill="none" stroke="#ffef9e"/></>}
  </svg></span>
}

function Summary({ summary: s }: Pick<Data, 'summary'>) {
  const minutes = Math.floor(s.todaySeconds / 60)
  const stars = s.best.reduce((sum, v) => sum + starsFor(v), 0)
  const items = [['連續練習', s.streak, '天'], ['今日練習', minutes || Math.round(s.todaySeconds), !minutes && s.todaySeconds ? '秒' : '分鐘'], ['平均準確率', s.accuracy ?? '—', '%'], ['累積星星', stars, '顆']]
  return <div className="card summary">{items.map(([title, value, unit], i) => <div className="stat" key={title}>
    <StatIcon index={i}/><div><p>{title}</p><strong>{value}</strong><span>{unit}</span></div>
  </div>)}</div>
}

function Illustration({ id }: { id: number }) {
  const Icon = [Sprout, Music2, Leaf, Flower2, TreePine, Headphones, Trees, Award, Headphones][id]
  return <span className={`thumb shade-${[1, 2, 0, 3, 1, 2, 1, 3, 4][id]}`}>
    {id === 0 ? <svg viewBox="0 0 48 48"><path d="M24 39Q18 23 33 15" stroke="#43734d" strokeWidth="3" fill="none"/><path fill="#89b95e" stroke="#43734d" strokeWidth="2" d="M22 30Q9 33 6 19Q19 16 22 30M24 23Q25 9 42 9Q41 24 24 23"/><path fill="#bb8454" stroke="#8c5a38" strokeWidth="2" d="M10 41Q21 28 37 41Z"/></svg> : id === 1 ?
      <svg viewBox="0 0 48 48" fill="#69a6c6" stroke="#41799a" strokeWidth="2.4" strokeLinejoin="round"><path d="M15 32V13L38 7V32C38 40 24 41 25 34Q26 29 35 30V15L18 20V36C18 44 3 45 5 37Q7 32 15 32"/></svg> :
      <Icon strokeWidth={1.8} />}
  </span>
}

function GardenCard({ summary: s, full = false }: Pick<Data, 'summary'> & { full?: boolean }) {
  const stage = s.garden.filter(Boolean).length
  const next = s.garden.indexOf(false)
  return <article className="card garden-card">
    <div className="between"><h2><Sprout /> 我的音樂花園</h2>{!full && <a className="link" href="#garden">查看花園 <ChevronRight /></a>}</div>
    <div className="garden-scene art"><GardenArt stage={stage}/></div>
    <div className="garden-copy"><div className="between"><b>{stage ? `已收集 ${stage} 枚徽章` : '花園的第一顆種子'}</b><span>{stage} / 6</span></div>
      <progress max="6" value={stage} aria-label="花園進度" />
      <p className="hint">{next < 0 ? '音樂森林已茁壯，所有徽章都收集好了！' : `${requirements[next]}，解鎖「${achievements[next]}」`}</p>
    </div>
  </article>
}

export function Home({ list, now, summary, name }: Data & { name: string }) {
  const first = summary.best.findIndex(n => n < 60)
  const current = first < 0 ? list[0]?.id ?? 0 : first
  const focus = current >= 2 && current < quietId ? current : 1
  const today = new Set(list.filter(s => dayKey(new Date(s.date)) === dayKey(now)).map(s => s.id))
  return <>
    <section className="hero art">
      <Woodland />
      <div className="hero-content">
        <p className="date"><Sun fill="#ffca4c" /> {now.getMonth() + 1} 月 {now.getDate()} 日<span/>星期{week[now.getDay()]}</p>
        <h1>{name && <span>{name}，</span>}今天也一起練習吧！</h1>
        <p className="lead">每一次敲擊，都讓節奏感慢慢萌芽。</p>
        <div className="flex gap-3"><a className="btn primary" href={`#practice/${current}`}><Play fill="currentColor" />{list.length ? '繼續練習' : '開始練習'}</a>
          <a className="btn secondary" href="#metro"><MetronomeIcon /> 自由練習</a></div>
      </div>
    </section>
    <Summary summary={summary}/>
    <div className="two-col home-grid">
      <article className="card today">
        <div className="between"><h2><ListMusic /> 今日推薦練習</h2><a href="#courses" className="link">全部課程 <ChevronRight /></a></div>
        {[0, focus, quietId].map((id, i) => {
          const l = lessons[id], bpm = nextSpeed(list, id)
          return <a className="practice-link" key={id} href={`#practice/${id}`}>
            <Illustration id={id}/><div className="grow"><h3>{[`${l.rhythm}暖身`, `${l.rhythm}挑戰`, l.name][i]}{today.has(id) && <Check size={16} aria-label="今天已練習"/>}</h3>
              <p>{['基礎練習', '節奏挑戰', '靜音訓練'][i]}<span>·</span>{bpm} BPM</p></div>
            <span className="length"><Clock3 size={15}/> {id === quietId ? 9 : 4} 小節</span><span className="round-play"><Play fill="currentColor" /></span>
          </a>
        })}
      </article>
      <GardenCard summary={summary}/>
    </div>
    <article className="card pad mt-6"><div className="between"><h2><CalendarDays /> 近七日練習</h2><a className="link" href="#history">練習紀錄 <ChevronRight /></a></div>
      <Suspense><Trends days={summary.days} now={now}/></Suspense>
    </article>
  </>
}

export function Courses({ list, summary }: Data) {
  return <>
    <div className="page-title"><h1>節奏課程</h1><p>選一種節奏，先聽示範，再動手跟拍。達到 60 分即可過關。</p></div>
    <a className="special card" href={`#practice/${quietId}`}><Illustration id={quietId}/><div className="grow"><h2>內在節奏訓練</h2><p className="hint">關掉兩小節的聲音，你能保持原來的速度嗎？</p></div><ArrowRight /></a>
    <div className="between my-6"><h2><BookOpen /> 基礎到進階</h2><b>已通過 {summary.passed} / 8</b></div>
    <div className="course-grid">{lessons.slice(0, quietId).map((l, id) => {
      const best = summary.best[id]
      return <a href={`#practice/${id}`} className="card pad course" key={id}>
        <div className="between"><Illustration id={id} /><span className="tag">Lv. {id + 1}</span></div>
        <h2>{l.name}</h2><p className="hint">{l.rhythm} · {nextSpeed(list, id)} BPM</p>
        <div className="between mt-5"><Stars count={starsFor(best)} /><small>{best ? `最佳 ${best} 分` : '開始練習'}</small></div>
      </a>
    })}</div>
  </>
}

export function Garden({ summary }: Data) {
  return <><div className="page-title"><h1>音樂花園</h1><p>把每天的小練習，種成自己的音樂森林。</p></div>
    <div className="two-col garden-page"><GardenCard summary={summary} full />
      <article className="card pad"><h2><Award /> 成就徽章</h2>
        <div className="badges">{achievements.map((a, i) => {
          const Icon = [Leaf, Sprout, Trees, Flower2, Music2, TreePine][i]
          return <div key={a} className={summary.garden[i] ? 'earned' : ''}><span>{summary.garden[i] ? <Icon /> : <LockKeyhole/>}</span><b>{a}</b><small>{requirements[i]}</small></div>
        })}</div>
      </article>
    </div><div className="actions mt-6"><a href="#courses" className="btn primary"><Play /> 去練習</a></div></>
}

function Calendar({ summary, now }: Data) {
  const [month, setMonth] = useState(new Date(now.getFullYear(), now.getMonth(), 1))
  const dateAt = (d: number) => new Date(month.getFullYear(), month.getMonth(), d)
  const move = (delta: number) => setMonth(new Date(month.getFullYear(), month.getMonth() + delta, 1))
  const count = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate()
  return <article className="card pad"><div className="between"><button className="icon" aria-label="上個月" onClick={() => move(-1)}><ChevronLeft/></button>
    <h3>{month.getFullYear()} 年 {month.getMonth() + 1} 月</h3><button className="icon" aria-label="下個月" onClick={() => move(1)}><ChevronRight/></button></div>
    <div className="calendar">{[...week].map(s => <b key={s}>{s}</b>)}
      {Array.from({ length: count }, (_, i) => {
        const day = dayKey(dateAt(i + 1)), seconds = summary.days.get(day)
        return <span style={i === 0 ? { gridColumnStart: month.getDay() + 1 } : {}} key={day} title={seconds ? duration(seconds) : '未練習'} className={`${seconds ? 'done' : ''} ${day === dayKey(now) ? 'now' : ''}`}>{i + 1}</span>
      })}
    </div><p className="hint text-center mt-4">綠色代表當天有練習紀錄</p></article>
}

export function History(data: Data) {
  const { summary, list, now } = data
  const [limit, setLimit] = useState(10)
  return <><div className="page-title"><h1>練習紀錄</h1><p>完成 {list.length} 次練習，累積 {duration(summary.seconds)}。</p></div>
    <Summary summary={summary}/>
    <div className="two-col">
      <article className="card pad flex flex-col justify-between"><h2><TrendingUp /> 近期準確率</h2>
        {list.length ? <Suspense><Trends days={summary.days} now={now} list={list} /></Suspense> : <div className="empty"><Sprout /><p>完成第一次練習，看看自己的拍點表現。</p><a className="btn soft" href="#practice/0">開始練習</a></div>}
      </article><Calendar {...data}/>
    </div>
    {list.length > 0 && <article className="card pad mt-6"><h2><AlarmClock /> 歷次練習</h2>
      {list.slice(0, limit).map(s => <details className="entry" key={s.date}><summary><span>{lessons[s.id].name} · {s.bpm} BPM{ s.song && <small>參考曲：{s.song}</small>}<small>{new Date(s.date).toLocaleString('zh-TW')}　{duration(s.seconds)}</small></span><b>{stats(s).score} 分</b><ChevronRight /></summary><Report session={s} /></details>)}
      {list.length > limit && <button className="link mt-4" onClick={() => setLimit(limit + 10)}>更多紀錄</button>}
    </article>}
  </>
}
