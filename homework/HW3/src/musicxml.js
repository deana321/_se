import { strToU8, zipSync } from 'fflate'
import { parseXml, text, unpackScore } from './scoreXml.js'
import { makeBars, partInfo, partNotes, shiftKey, spell } from './music.js'
import { fifths, importedSong, instrumentId, keyFromFifths, programs } from './notation.js'

const transposition = node => Number(text(node, 'transpose chromatic') ?? 0) + 12 * Number(text(node, 'transpose octave-change') ?? 0)
const semitones = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }

function readPart(part, definition) {
  const id = instrumentId(Number(text(definition, 'midi-program')) - 1, text(definition, 'part-name'))
  const events = [], ties = new Map()
  let end = 0, divisions = 1, shift = 0
  for (const measure of part.querySelectorAll('measure')) {
    let time = end, start = end
    for (const item of measure.children) {
      const tag = item.localName
      if (tag === 'attributes') {
        if (item.querySelector('divisions')) divisions = Number(text(item, 'divisions'))
        if (item.querySelector('transpose')) shift = transposition(item)
        continue
      }
      if (!['backup', 'forward', 'note'].includes(tag) || item.querySelector('grace')) continue
      const duration = Number(text(item, 'duration')) * 4 / divisions
      if (!Number.isFinite(duration) || duration <= 0) throw new Error('MusicXML 的時值資料不完整。')
      if (!item.querySelector('chord')) {
        start = time
        time += tag === 'backup' ? -duration : duration
      }
      end = Math.max(end, time)
      if (tag !== 'note' || !item.querySelector('pitch')) continue
      const pitch = (Number(text(item, 'octave')) + 1) * 12 + semitones[text(item, 'step')] + Number(text(item, 'alter') ?? 0) + shift
      const key = `${text(item, 'staff')}:${text(item, 'voice')}:${pitch}`
      const tied = item.querySelector('tie[type="stop"], tied[type="stop"]') && ties.get(key)
      const event = tied || { pitch, start }
      if (!tied) events.push(event)
      event.end = start + duration
      if (item.querySelector('tie[type="start"], tied[type="start"]')) ties.set(key, event)
      else ties.delete(key)
    }
  }
  return { id, events, end }
}

export function readMusicXML(bytes, filename, compressed) {
  const doc = compressed ? unpackScore(bytes, 'MXL') : parseXml(bytes)
  if (doc.documentElement.localName !== 'score-partwise') throw new Error('請匯入依聲部分組的 MusicXML（score-partwise）。')
  const title = text(doc, 'work-title') || text(doc, 'movement-title') || filename
  const attributes = doc.querySelector('part measure attributes')
  const key = keyFromFifths(Number(text(attributes, 'key fifths') ?? 0), text(attributes, 'key mode') === 'minor')
  const meter = attributes?.querySelector('time beats') ? `${text(attributes, 'beats')}/${text(attributes, 'beat-type')}` : '4/4'
  const bpm = Number(doc.querySelector('sound[tempo]')?.getAttribute('tempo') ?? text(doc, 'per-minute') ?? 96)
  const definitions = new Map([...doc.querySelectorAll('score-part')].map(p => [p.id, p]))
  const voices = [...doc.querySelectorAll('score-partwise > part')].map(p => readPart(p, definitions.get(p.id)))
  return importedSong(title, voices, shiftKey(key, transposition(attributes)), bpm, meter)
}

const types = { 0.5: '32nd', 1: '16th', 2: 'eighth', 3: 'eighth', 4: 'quarter', 6: 'quarter', 8: 'half', 12: 'half', 16: 'whole' }
const clefs = { treble: ['G', 2], bass: ['F', 4], alto: ['C', 3] }
const escapeXML = s => s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')

function writeNote(event, info) {
  const { ticks, pitches, tiedIn, tiedOut } = event
  const ties = [tiedIn && 'stop', tiedOut && 'start'].filter(Boolean)
  const tieTags = tag => ties.map(type => `<${tag} type="${type}"/>`).join('')
  const dot = [3, 6, 12].includes(ticks) ? '<dot/>' : ''
  return (pitches.length ? pitches : [null]).map((p, i) => {
    let pitch = '<rest/>'
    if (p !== null) {
      const [name, octave] = spell(p + info.written, info.key).vex.split('/')
      const alter = name.length > 1 ? `<alter>${name[1] === '#' ? 1 : -1}</alter>` : ''
      pitch = `<pitch><step>${name[0]}</step>${alter}<octave>${octave}</octave></pitch>`
    }
    return `<note>${i ? '<chord/>' : ''}${pitch}<duration>${ticks * 2}</duration>${tieTags('tie')}<type>${types[ticks]}</type>${dot}${ties.length ? `<notations>${tieTags('tied')}</notations>` : ''}</note>`
  }).join('')
}

export function writeMusicXML(song, parts, compressed = false) {
  const [beats, unit] = song.meter.split('/')
  const definitions = []
  const scores = parts.map((part, index) => {
    const id = `P${index + 1}`, info = partInfo(song, part)
    const [sign, line] = clefs[info.clef]
    definitions.push(`<score-part id="${id}"><part-name>${info.name}</part-name><score-instrument id="${id}-I1"><instrument-name>${info.name}</instrument-name></score-instrument><midi-instrument id="${id}-I1"><midi-program>${programs[part.id] + 1}</midi-program></midi-instrument></score-part>`)
    const shift = -info.shift
    const transpose = shift ? `<transpose><chromatic>${shift % 12}</chromatic><octave-change>${Math.trunc(shift / 12)}</octave-change></transpose>` : ''
    const attributes = `<attributes><divisions>8</divisions><key><fifths>${fifths(info.key)}</fifths><mode>${info.key.endsWith('m') ? 'minor' : 'major'}</mode></key><time><beats>${beats}</beats><beat-type>${unit}</beat-type></time><clef><sign>${sign}</sign><line>${line}</line></clef>${transpose}</attributes>`
    const tempo = index ? '' : `<direction><direction-type><metronome><beat-unit>quarter</beat-unit><per-minute>${song.bpm}</per-minute></metronome></direction-type><sound tempo="${song.bpm}"/></direction>`
    const measures = makeBars(song, partNotes(song, part)).map((bar, i) =>
      `<measure number="${i + 1}">${i ? '' : attributes + tempo}${bar.map(n => writeNote(n, info)).join('')}</measure>`)
    return `<part id="${id}">${measures.join('\n')}</part>`
  })
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<score-partwise version="4.0"><work><work-title>${escapeXML(song.title)}</work-title></work><part-list>${definitions.join('')}</part-list>${scores.join('\n')}</score-partwise>`
  if (!compressed) return xml
  return zipSync({
    mimetype: [strToU8('application/vnd.recordare.musicxml'), { level: 0 }],
    'META-INF/container.xml': strToU8('<?xml version="1.0"?><container><rootfiles><rootfile full-path="score.musicxml" media-type="application/vnd.recordare.musicxml+xml"/></rootfiles></container>'),
    'score.musicxml': strToU8(xml),
  })
}
