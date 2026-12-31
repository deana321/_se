import { useEffect, useMemo, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { BookOpen, ChartNoAxesColumn, House, Settings2, Sprout, Volume2, VolumeX } from 'lucide-react'
import '@fontsource-variable/nunito'
import '@fontsource-variable/noto-sans-tc'
import './styles.css'
import { Avatar } from './Art'
import { Courses, Garden, History, Home, MetronomeIcon } from './Pages'
import { Preferences } from './Controls'
import { Practice } from './Practice'
import { Metronome } from './Metronome'
import { defaults, lessons, summarize, type Settings, type Session } from './rhythm'
import { addSession, load, saveSettings } from './storage'

const tabs = [
  ['home', '首頁', House], ['metro', '節拍器', MetronomeIcon], ['courses', '節奏課程', BookOpen],
  ['garden', '音樂花園', Sprout], ['history', '練習紀錄', ChartNoAxesColumn],
] as const

function App() {
  const [route, navigate] = useState(location.hash)
  const [now, setNow] = useState(new Date())
  const [settings, setSettings] = useState(defaults)
  const [volume, setVolume] = useState(defaults.volume)
  const [list, setList] = useState<Session[]>([])
  const [loaded, setLoaded] = useState(false)
  const [offline, setOffline] = useState(false)
  const [modal, show] = useState(false)
  const [busy, setBusy] = useState(false)
  const summary = useMemo(() => summarize(list, now), [list, now])
  useEffect(() => {
    load().then(data => { setList(data.list); setSettings(data.settings) })
      .catch(() => setOffline(true)).finally(() => setLoaded(true))
    const change = () => {
      navigate(location.hash); setBusy(false); show(false); setNow(new Date())
      window.scrollTo(0, 0)
    }
    const timer = window.setInterval(() => setNow(new Date()), 60000)
    window.addEventListener('hashchange', change)
    return () => { window.clearInterval(timer); window.removeEventListener('hashchange', change) }
  }, [])
  function save(value: Settings) {
    if (settings.volume) setVolume(settings.volume)
    setSettings(value); show(false)
    saveSettings(value).catch(() => setOffline(true))
  }
  function record(session: Session) {
    setList(prev => [session, ...prev]); setNow(new Date())
    addSession(session).catch(() => setOffline(true))
  }
  if (!loaded) return <p className="p-10 text-center">正在打開練習手帳…</p>
  const [page, id] = route.slice(1).split('/')
  const lesson = page === 'practice' && !!lessons[Number(id)]
  const tab = lesson ? 'courses' : tabs.find(t => t[0] === page)?.[0] ?? 'home'
  const data = { list, now, summary }
  return <div className={settings.reduced ? 'reduced' : ''}>
    <header><div className="wrap header-content">
      <a className="brand" href="#home"><img src="./leaf.svg" alt=""/><div>木音拍點 <span>BeatBloom</span></div></a>
      <nav aria-label="主選單">{tabs.map(([key, label, Icon]) => <a key={key} href={`#${key}`} aria-current={tab === key ? 'page' : undefined}><Icon />{label}</a>)}</nav>
      <div className="tools">
        <button className="icon" aria-label={settings.volume ? '靜音' : '開啟音量'} onClick={() => save({ ...settings, volume: settings.volume ? 0 : volume })}>{settings.volume ? <Volume2 /> : <VolumeX />}</button>
        <button className="icon" disabled={busy} title={busy ? '結束播放後即可設定' : '練習設定'} aria-label="練習設定" onClick={() => show(true)}><Settings2/></button>
        <a href="#garden" title="我的音樂花園" aria-label="我的音樂花園"><Avatar /></a>
      </div>
    </div></header>
    <main className="wrap">
      {offline && <p role="alert" className="warning">瀏覽器無法儲存資料，本次新增的紀錄只會保留到網頁關閉。</p>}
      {lesson ? <Practice key={id} id={Number(id)} settings={settings} record={record} list={list} busy={setBusy}/> :
        tab === 'metro' ? <Metronome settings={settings} save={save} busy={setBusy} modal={modal}/> :
        tab === 'courses' ? <Courses {...data}/> : tab === 'garden' ? <Garden {...data}/> :
        tab === 'history' ? <History {...data}/> : <Home {...data} name={settings.name}/>}
    </main>
    <footer><img src="./leaf.svg" alt=""/>木音拍點 <span>BeatBloom</span></footer>
    {modal && <Preferences settings={settings} save={save} close={() => show(false)}/>}
  </div>
}

createRoot(document.getElementById('root')!).render(<App />)
