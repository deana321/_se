import { ensemble, instruments, meters, shiftKey } from './music.js'

// General MIDI 的 program 從 0 起算，MusicXML 的 midi-program 則從 1 起算。
export const programs = {
  piano: 0, pianoBass: 0, guitar: 24, violin: 40, viola: 41, cello: 42, bass: 43,
  trumpet: 56, trombone: 57, tuba: 58, euphonium: 58, horn: 60,
  sopranoSax: 64, altoSax: 65, tenorSax: 66, bariSax: 67, oboe: 68, englishHorn: 69,
  bassoon: 70, clarinet: 71, aClarinet: 71, bassClarinet: 71, piccolo: 72, flute: 73,
  recorder: 74, altoRecorder: 74,
}

export function instrumentId(program, name) {
  const ids = Object.keys(instruments)
  return ids.find(id => id === name || instruments[id].name === name)
    ?? ids.find(id => programs[id] === program) ?? 'piano'
}

export const keyFromFifths = (n, minor) => shiftKey(minor ? 'Am' : 'C', n * 7)
export function fifths(key) {
  const minor = key.endsWith('m')
  for (let n = minor ? -6 : -5; n <= 6; n++) if (keyFromFifths(n, minor) === key) return n
}

// 以各音的起訖點切段，保留前導休止、重複起音及同時發聲的和弦。
const snap = t => Math.round(t * 2) / 2
function toNotes({ events, end }) {
  const changes = []
  for (const event of events) {
    const { pitch } = event
    if (!Number.isInteger(pitch) || pitch < 21 || pitch > 108) throw new Error('樂譜音域超出支援範圍（A0–C8）。')
    const start = snap(event.start)
    const stop = Math.max(start + 0.5, snap(event.end))
    changes.push({ tick: start, pitch, step: 1 }, { tick: stop, pitch, step: -1 })
  }
  changes.push({ tick: snap(end), step: 0 })
  changes.sort((a, b) => a.tick - b.tick)
  const active = new Map(), notes = []
  let tick = 0
  for (const change of changes) {
    if (!Number.isFinite(change.tick) || change.tick < 0 || change.tick > 100000) throw new Error('樂譜長度或節奏無法讀取。')
    if (change.tick > tick) {
      const pitches = [...active.keys()].sort((a, b) => a - b).slice(-4)
      notes.push({ pitches, ticks: change.tick - tick })
      tick = change.tick
    }
    const count = (active.get(change.pitch) ?? 0) + change.step
    if (count) active.set(change.pitch, count)
    else active.delete(change.pitch)
  }
  return notes
}

export function importedSong(title, voices, key = 'C', bpm = 96, meter = '4/4') {
  if (!Object.hasOwn(meters, meter)) throw new Error(`尚未支援 ${meter} 拍號。`)
  if (!key || !Number.isFinite(bpm) || bpm <= 0) throw new Error('無法讀取樂譜的調性或速度。')
  const tracks = voices.filter(v => v.events.length).map(v => ({ id: v.id, notes: toNotes(v) }))
  if (!tracks.length) throw new Error('沒有可讀取的旋律音符。')
  return ensemble(title.trim().slice(0, 80) || '未命名樂曲', tracks, key, Math.max(30, Math.min(240, Math.round(bpm))), meter)
}
