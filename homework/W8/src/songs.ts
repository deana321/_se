export type Song = {
  id: string
  title: string
  artist: string
  version: string
  key: string
  bpm: number
}

type Recording = {
  id: string
  title: string
  'artist-credit'?: { name: string; joinphrase?: string }[]
  'first-release-date'?: string
  disambiguation?: string
  length?: number
}
type Analysis = {
  rhythm?: { bpm?: number }
  tonal?: { key_key?: string; key_scale?: string }
}
type Features = Record<string, { '0'?: Analysis }>
type Results = { songs: Song[]; found: number }

// Featured recordings use stable MusicBrainz IDs. Their tempo and key still come from AcousticBrainz.
export const examples: Recording[] = [
  { id: '729c6839-a400-41aa-aeb1-dfe657dc8be2', title: '晴天', 'artist-credit': [{ name: '周杰倫' }], 'first-release-date': '2003-07-29', length: 269746 },
  { id: 'd99b50b2-3f40-4a02-8f15-732924f67356', title: '告白氣球', 'artist-credit': [{ name: '周杰倫' }], 'first-release-date': '2016-06-24', length: 215000 },
  { id: 'd7500dd6-b815-4299-88c6-3fbda358f1fc', title: 'Shape of You', 'artist-credit': [{ name: 'Ed Sheeran' }], 'first-release-date': '2017-01-06', length: 233713 },
]

export function recordingQuery(title: string, artist: string) {
  // Treat user input as phrases, not Lucene search operators.
  const quote = (s: string) => JSON.stringify(s.trim())
  return `recording:${quote(title)}` + (artist.trim() ? ` AND artist:${quote(artist)}` : '')
}

export function matchSongs(recordings: Recording[], features: Features) {
  const songs: Song[] = []
  for (const rec of recordings) {
    // AcousticBrainz omits unavailable recordings. Never join by row position.
    const data = features[rec.id]?.[0]
    const tempo = data?.rhythm?.bpm
    if (typeof tempo !== 'number' || !Number.isFinite(tempo) || tempo < 30 || tempo > 240) continue
    const key = data?.tonal?.key_key, scale = data?.tonal?.key_scale
    const seconds = rec.length ? Math.round(rec.length / 1000) : 0
    const duration = seconds ? `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}` : ''
    const year = rec['first-release-date']?.slice(0, 4)
    songs.push({
      id: rec.id, title: rec.title,
      artist: rec['artist-credit']?.map(a => a.name + (a.joinphrase ?? '')).join('') || '未知演出者',
      version: [year, duration, rec.disambiguation].filter(Boolean).join(' · '),
      key: key && (scale === 'major' || scale === 'minor') ? key + (scale === 'major' ? ' 大調' : ' 小調') : '',
      bpm: Math.round(tempo),
    })
  }
  return songs
}

const cache = new Map<string, Results>()
const nextRequest = new Map<string, number>()

async function getData(url: string, signal: AbortSignal) {
  const host = new URL(url).host
  async function request() {
    const wait = (nextRequest.get(host) ?? 0) - Date.now()
    if (wait > 0) await new Promise(resolve => setTimeout(resolve, wait))
    signal.throwIfAborted()
    nextRequest.set(host, Date.now() + 1200)
    return fetch(url, { signal, credentials: 'omit' })
  }
  let res = await request()
  if (res.status === 503 && !res.headers.has('Retry-After')) {
    await new Promise(resolve => setTimeout(resolve, 2300))
    res = await request()
  }
  if (res.status === 429 || res.status === 503) throw new Error('busy')
  if (!res.ok) throw new Error('unavailable')
  return res.json()
}

export async function findTempos(title: string, artist: string, signal: AbortSignal, example?: Recording): Promise<Results> {
  const query = recordingQuery(title, artist)
  const cacheKey = example?.id ?? query
  const cached = cache.get(cacheKey)
  if (cached) return cached
  const params = new URLSearchParams({ fmt: 'json', limit: '25', client: 'BeatBloom-1.0', query })
  const recordings = example ? [example] : (await getData(`https://musicbrainz.org/ws/2/recording?${params}`, signal)).recordings
  if (!Array.isArray(recordings)) throw new Error('unavailable')
  if (!recordings.length) return { songs: [], found: 0 }
  const ids = recordings.map(r => r.id).join(';')
  const features = await getData(`https://acousticbrainz.org/api/v1/low-level?recording_ids=${ids}&features=rhythm.bpm;tonal.key_key;tonal.key_scale`, signal)
  const result = { songs: matchSongs(recordings, features), found: recordings.length }
  if (cache.size >= 20) cache.delete(cache.keys().next().value!)
  cache.set(cacheKey, result)
  return result
}
