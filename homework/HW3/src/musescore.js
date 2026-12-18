import { importedSong, instrumentId, keyFromFifths } from './notation.js'
import { parseXml, text, unpackScore } from './scoreXml.js'

const lengths = {
  longa: 64, breve: 32, whole: 16, half: 8, quarter: 4, eighth: 2,
  '16th': 1, '32nd': 0.5, '64th': 0.25, '128th': 0.125, '256th': 0.0625,
}

// MuseScore 的分數以全音符為單位，木音則以十六分音符為單位。
function fraction(value) {
  const [n, d = 1] = value.split('/').map(Number)
  if (!Number.isFinite(n / d)) throw new Error('MuseScore 的時值格式不正確。')
  return 16 * n / d
}

function duration(item, measureLength) {
  const type = text(item, 'durationType')
  if (type === 'measure') return measureLength
  const explicit = text(item, 'duration')
  const dots = Number(text(item, 'dots') ?? 0)
  const length = explicit ? fraction(explicit) : lengths[type] * (2 - 2 ** -dots)
  if (!Number.isFinite(length) || length <= 0) throw new Error('無法讀取 MuseScore 音符的時值。')
  return length
}

function readVoice(voice, start, length, division, events, ties) {
  let time = start
  const ratios = [1]
  for (const item of voice.children) {
    const tag = item.localName
    if (tag === 'location') time += fraction(text(item, 'fractions') ?? '0')
    if (tag === 'tick') time = Number(item.textContent) * 4 / division
    if (tag === 'Tuplet') {
      const ratio = Number(text(item, 'normalNotes')) / Number(text(item, 'actualNotes'))
      if (!(ratio > 0 && Number.isFinite(ratio))) throw new Error('無法讀取 MuseScore 連音組。')
      ratios.push(ratios.at(-1) * ratio)
    }
    if (tag === 'endTuplet' && ratios.length > 1) ratios.pop()
    if (tag !== 'Chord' && tag !== 'Rest') continue
    if (item.querySelector('acciaccatura, appoggiatura, grace4, grace16, grace32, grace8after, grace16after, grace32after')) continue
    const end = time + duration(item, length) * ratios.at(-1)
    for (const note of item.querySelectorAll(':scope > Note')) {
      // pitch 已是實音。tpc / tpc2 僅描述記譜拼法，不應再套一次樂器移調。
      const pitch = Number(text(note, 'pitch'))
      const previous = ties.get(pitch)
      const tied = previous && Math.abs(previous.end - time) < 0.0001
      const event = tied ? previous : { pitch, start: time }
      if (!tied) events.push(event)
      event.end = end
      if (note.querySelector('Spanner[type="Tie"] > next, :scope > Tie')) ties.set(pitch, event)
      else ties.delete(pitch)
    }
    time = end
  }
}

function readStaff(staff, id, meter, division) {
  const events = [], ties = []
  let end = 0, barLength = fraction(meter)
  for (const measure of staff.querySelectorAll(':scope > Measure')) {
    if (measure.querySelector('multiMeasureRest')) continue
    const signature = measure.querySelector('TimeSig')
    if (signature) barLength = fraction(`${text(signature, 'sigN')}/${text(signature, 'sigD')}`)
    const length = measure.hasAttribute('len') ? fraction(measure.getAttribute('len')) : barLength
    if (end === 0 && length < barLength) end = barLength - length // 弱起補在第一小節的後段。
    const voices = [...measure.querySelectorAll(':scope > voice')]
    if (!voices.length) voices.push(measure) // 舊版的音符直接放在 Measure 內。
    voices.forEach((voice, i) => readVoice(voice, end, length, division, events, ties[i] ??= new Map()))
    end += length
  }
  return { id, events, end }
}

export function readMuseScore(bytes, filename, compressed = true) {
  const doc = compressed ? unpackScore(bytes, 'MSCZ') : parseXml(bytes)
  const score = doc.querySelector('museScore > Score')
  if (!score) throw new Error('找不到 MuseScore 總譜，請確認檔案是否完整。')
  const heading = [...score.querySelectorAll('VBox > Text')].find(t => text(t, 'style')?.toLowerCase() === 'title')
  const title = text(score, 'metaTag[name="workTitle"]') || text(heading, 'text') || filename
  const division = Number(text(score, 'Division') ?? 480)
  const bpm = Number(text(score, 'Tempo > tempo') ?? 2) * 60
  const first = score.querySelector(':scope > Staff > Measure')
  const meter = `${text(first, 'TimeSig sigN') ?? 4}/${text(first, 'TimeSig sigD') ?? 4}`
  const fifths = Number(text(first, 'KeySig concertKey, KeySig accidental') ?? 0)
  const key = keyFromFifths(fifths, text(first, 'KeySig mode') === 'minor')
  const ids = new Map()
  for (const part of score.querySelectorAll(':scope > Part')) {
    const program = Number(part.querySelector('Instrument Channel program')?.getAttribute('value'))
    const id = instrumentId(program, part.querySelector('Instrument')?.id || text(part, 'trackName'))
    for (const staff of part.querySelectorAll(':scope > Staff')) {
      const bass = text(staff, 'defaultClef') === 'F'
      ids.set(staff.id, id === 'piano' && bass ? 'pianoBass' : id)
    }
  }
  const tracks = [...score.querySelectorAll(':scope > Staff')].map(staff =>
    readStaff(staff, ids.get(staff.id) ?? 'piano', meter, division))
  return importedSong(title, tracks, key, bpm, meter)
}
