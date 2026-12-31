import { useEffect, useRef, useState } from 'react'
import { ExternalLink, Music2, Search, X } from 'lucide-react'
import { examples, findTempos, type Song } from './songs'

type Props = {
  song?: Song
  bpm: number
  pick: (song: Song | undefined) => void
  change: (bpm: number) => void
  pause?: () => void
}

export function SongTempo({ song, bpm, pick, change, pause }: Props) {
  const dialog = useRef<HTMLDialogElement>(null)
  const active = useRef<AbortController | null>(null)
  const [title, setTitle] = useState(song?.title ?? '')
  const [artist, setArtist] = useState(song?.artist ?? '')
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState('')
  const [songs, setSongs] = useState<Song[]>([])
  useEffect(() => () => active.current?.abort(), [])

  function cancel() {
    active.current?.abort()
    active.current = null
    setLoading(false)
  }
  async function search(name: string, performer: string, example?: typeof examples[number]) {
    if (!name.trim() || loading) return
    const request = new AbortController()
    active.current = request
    setLoading(true); setSongs([]); setMessage('')
    const timer = window.setTimeout(() => request.abort(), 15000)
    try {
      const result = await findTempos(name, performer, request.signal, example)
      if (active.current !== request) return
      setSongs(result.songs)
      if (!result.found) setMessage('找不到這首歌，請確認歌名或移除演出者後重試。')
      else if (!result.songs.length) setMessage(`找到 ${result.found} 個錄音版本，但沒有可用的速度資料。可以換個版本，或使用節拍器的敲擊測速。`)
    } catch (error) {
      if (active.current !== request) return
      setMessage(error instanceof Error && error.message === 'busy' ? '曲庫目前忙碌，請等幾秒再搜尋。' : '暫時無法連上曲庫，請檢查網路後再試。仍可手動調整速度。')
    } finally {
      window.clearTimeout(timer)
      if (active.current === request) { active.current = null; setLoading(false) }
    }
  }

  return <div className="song-tempo">
    <button className="link song-open" onClick={() => { pause?.(); dialog.current?.showModal() }}><Search/> {song ? '換一首歌' : '查歌曲 BPM'}</button>
    {song && <div className="song-selected">
      <div><Music2 size={16}/><b>{song.title} · {song.artist}</b><button aria-label="移除歌曲" onClick={() => pick(undefined)}><X size={16}/></button></div>
      <div>{[.5, 1, 2].map((factor, i) => {
        const speed = Math.round(song.bpm * factor)
        return <button key={factor} disabled={speed < 30 || speed > 240} aria-pressed={bpm === speed} onClick={() => change(speed)}>{['半速', '原速', '倍速'][i]} {speed}</button>
      })}</div>
    </div>}
    <dialog ref={dialog} className="song-dialog" aria-label="查歌曲 BPM" onClose={cancel} onKeyDown={e => e.stopPropagation()}>
      <div className="between"><h2><Music2/> 查歌曲 BPM</h2><button className="icon" aria-label="關閉歌曲搜尋" onClick={() => dialog.current?.close()}><X/></button></div>
      <form onSubmit={e => { e.preventDefault(); void search(title, artist) }}>
        <label>歌名<input className="name" maxLength={100} value={title} placeholder="例如：晴天" required disabled={loading} onChange={e => { setTitle(e.target.value); setSongs([]); setMessage('') }}/></label>
        <label>演出者（選填）<input className="name" maxLength={80} value={artist} placeholder="例如：周杰倫" disabled={loading} onChange={e => { setArtist(e.target.value); setSongs([]); setMessage('') }}/></label>
        <button className="btn primary" disabled={!title.trim() || loading}><Search/>{loading ? '查詢中…' : '搜尋'}</button>
      </form>
      <div className="examples">精選錄音：{examples.map(rec => <button disabled={loading} key={rec.id} onClick={() => {
        const performer = rec['artist-credit']?.[0].name ?? ''
        setTitle(rec.title); setArtist(performer); void search(rec.title, performer, rec)
      }}>{rec.title}</button>)}</div>
      <p role="status" className="hint">{loading ? '正在比對錄音版本與節奏資料…' : message || (songs.length ? `有 ${songs.length} 個版本可用。點選 BPM 套用速度。` : '查詢歌曲的估算速度與調性。部分錄音尚無分析資料。')}</p>
      {songs.length > 0 && <ul className="song-list">{songs.map(s => <li key={s.id}>
        <div><a href={`https://musicbrainz.org/recording/${s.id}`} target="_blank" rel="noreferrer">{s.title} <ExternalLink size={13}/></a>
          <p>{s.artist}</p><small>{[s.version, s.key].filter(Boolean).join(' · ')}</small></div>
        <button className="btn soft" aria-label={`套用 ${s.title} ${s.bpm} BPM`} onClick={() => {
          pick(s); change(s.bpm); dialog.current?.close()
        }}>{s.bpm} BPM</button>
      </li>)}</ul>}
      <p className="song-credit">資料來源：<a href="https://musicbrainz.org/" target="_blank" rel="noreferrer">MusicBrainz</a> · <a href="https://acousticbrainz.org/" target="_blank" rel="noreferrer">AcousticBrainz</a>。僅套用速度，不播放原曲。</p>
    </dialog>
  </div>
}
