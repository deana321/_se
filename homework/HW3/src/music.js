import { canonParts } from './canon.js'

// 作品只存「原調的實音」(MIDI 60 = 中央 C)。先全團轉調，再換算個別樂器的記譜音。
// 欄位：名稱、調性、記譜比實音高幾個半音、常用記譜音域、譜號、圖示。
const catalog = {
  flute:       ['長笛', 'C', 0, 60, 96, 'treble', 'flute'],
  piccolo:     ['短笛', 'C', -12, 62, 93, 'treble', 'flute'],
  oboe:        ['雙簧管', 'C', 0, 58, 91, 'treble', 'clarinet'],
  recorder:    ['高音直笛', 'C', -12, 60, 86, 'treble', 'flute'],
  altoRecorder:['中音直笛', 'F', 0, 65, 91, 'treble', 'flute'],
  clarinet:    ['單簧管', 'B♭', 2, 52, 94, 'treble', 'clarinet'],
  aClarinet:   ['A 調單簧管', 'A', 3, 52, 94, 'treble', 'clarinet'],
  bassClarinet:['低音單簧管', 'B♭', 14, 50, 84, 'treble', 'clarinet'],
  sopranoSax:  ['高音薩克斯風', 'B♭', 2, 58, 89, 'treble', 'sax'],
  altoSax:     ['中音薩克斯風', 'E♭', 9, 58, 89, 'treble', 'sax'],
  tenorSax:    ['次中音薩克斯風', 'B♭', 14, 58, 89, 'treble', 'sax'],
  bariSax:     ['上低音薩克斯風', 'E♭', 21, 57, 89, 'treble', 'sax'],
  englishHorn: ['英國管', 'F', 7, 59, 89, 'treble', 'clarinet'],
  trumpet:     ['小號', 'B♭', 2, 54, 84, 'treble', 'brass'],
  horn:        ['法國號', 'F', 7, 48, 84, 'treble', 'brass'],
  trombone:    ['長號', 'C', 0, 40, 70, 'bass', 'brass'],
  bassoon:     ['低音管', 'C', 0, 34, 75, 'bass', 'clarinet'],
  euphonium:   ['上低音號', 'C', 0, 40, 70, 'bass', 'brass'],
  tuba:        ['低音號', 'C', 0, 28, 58, 'bass', 'brass'],
  violin:      ['小提琴', 'C', 0, 55, 99, 'treble', 'string'],
  viola:       ['中提琴', 'C', 0, 48, 84, 'alto', 'string'],
  cello:       ['大提琴', 'C', 0, 36, 76, 'bass', 'string'],
  bass:        ['低音提琴', 'C', 12, 40, 70, 'bass', 'string'],
  guitar:      ['吉他', 'C', 12, 52, 88, 'treble', 'string'],
  piano:       ['鋼琴右手', 'C', 0, 48, 96, 'treble', 'piano'],
  pianoBass:   ['鋼琴左手', 'C', 0, 24, 65, 'bass', 'piano'],
}

export const instruments = Object.fromEntries(Object.entries(catalog).map(
  ([id, [name, tuning, shift, low, high, clef, icon]]) => [id, { name, tuning, shift, low, high, clef, icon }],
))
export const keys = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B']
export const minorKeys = ['Cm', 'C#m', 'Dm', 'Ebm', 'Em', 'Fm', 'F#m', 'Gm', 'G#m', 'Am', 'Bbm', 'Bm']
export const meters = {
  '2/4': 8, '3/4': 12, '4/4': 16, '5/4': 20, '6/4': 24, '2/2': 16, '3/2': 24,
  '2/8': 4, '3/8': 6, '5/8': 10, '6/8': 12, '7/8': 14, '9/8': 18, '12/8': 24,
}
export const durations = { 0.5: '32', 1: '16', 2: '8', 3: '8d', 4: 'q', 6: 'qd', 8: 'h', 12: 'hd', 16: 'w' }
const lengths = Object.keys(durations).map(Number).sort((a, b) => b - a)
export const keyList = key => key.endsWith('m') ? minorKeys : keys
export const symbols = s => s.replace('#', '♯').replace('b', '♭')
export const keyName = key => symbols(key).replace('m', '') + (key.endsWith('m') ? ' 小調' : ' 大調')
export const shiftKey = (key, delta) => {
  const list = keyList(key)
  return list[(list.indexOf(key) + delta % 12 + 12) % 12]
}

// 選距離較短的方向，例如 B → C 上移半音。八度可以再由演奏者指定。
export function transpose(song) {
  const list = keyList(song.from)
  const delta = list.indexOf(song.to) - list.indexOf(song.from)
  return delta > 6 ? delta - 12 : delta < -6 ? delta + 12 : delta
}

export function partInfo(song, part) {
  const instrument = instruments[part.id]
  const sound = transpose(song) + part.octave * 12
  return { ...instrument, sound, written: sound + instrument.shift, key: shiftKey(song.to, instrument.shift) }
}

// 加入樂器時，以最多音落在常用音域為優先；平手則盡量維持原八度。
export function suggestOctave(song, id, notes = song.notes) {
  const { low, high, shift } = instruments[id]
  const pitches = notes.flatMap(note => note.pitches)
  const base = transpose(song) + shift
  let best = 0, bestCost = Infinity
  for (let octave = -3; octave <= 3; octave++) {
    let cost = Math.abs(octave) * 0.1
    for (const pitch of pitches) {
      const written = pitch + base + 12 * octave
      const distance = Math.max(0, low - written, written - high)
      if (distance) cost += 100 + distance
    }
    if (cost < bestCost) { best = octave; bestCost = cost }
  }
  return best
}

export function spell(midi, key = 'C') {
  const pc = ((midi % 12) + 12) % 12
  const flats = ['F', 'Dm', 'Gm', 'Cm', 'Fm'].includes(key) || key.includes('b')
  const names = flats ? ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B']
    : ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B']
  let letter = names[pc]
  if (pc === 5 && (key === 'F#' || key === 'D#m')) letter = 'E#'
  if (pc === 11 && key === 'Ebm') letter = 'Cb'
  const octave = Math.floor(midi / 12) - 1 + (letter === 'Cb' ? 1 : 0)
  const digit = 'CDEFGAB'.indexOf(letter[0]) + 1
  return { vex: `${letter}/${octave}`, label: symbols(letter) + octave, digit: symbols(letter.slice(1)) + digit, dots: octave - 4 }
}

// 一般移調譜共用主旋律；有獨立分譜的聲部（例如卡農）用各自的音符。
export const partNotes = (song, part) => part.notes ?? song.notes
export const noteTicks = notes => notes.reduce((sum, note) => sum + note.ticks, 0)
export const totalTicks = song => Math.max(noteTicks(song.notes), ...song.parts.filter(p => p.notes).map(p => noteTicks(p.notes)))
export const secondsPerTick = bpm => 60 / bpm / 4

// 一個資料音符可能跨小節或長度不規則，排譜時拆成可用連結線相接的音符。
export function makeBars(song, notes = song.notes) {
  const size = meters[song.meter]
  const bars = []
  let tick = 0
  function append(pitches, length, index) {
    let tiedIn = false
    while (length > 0) {
      if (tick % size === 0) bars.push([])
      const space = Math.min(size - tick % size, length)
      const ticks = lengths.find(n => n <= space)
      const tiedOut = pitches.length > 0 && length > ticks
      bars.at(-1).push({ pitches, ticks, tick, index, tiedIn, tiedOut })
      tick += ticks
      length -= ticks
      tiedIn = tiedOut
    }
  }
  notes.forEach(({ pitches, ticks }, i) => append(pitches, ticks, i))
  append([], Math.ceil(totalTicks(song) / size) * size - tick, -1)
  return bars
}

export function newSong(title, notes, key = 'C', bpm = 96, meter = '4/4') {
  const song = { title, notes, from: key, to: key, bpm, meter, parts: [] }
  song.parts = ['flute', 'clarinet', 'altoSax'].map(id => ({ id, octave: suggestOctave(song, id) }))
  return song
}

export function ensemble(title, tracks, key, bpm, meter) {
  const parts = tracks.map(({ id, notes }, i) => i ? { id, octave: 0, notes } : { id, octave: 0 })
  return { title, notes: tracks[0].notes, from: key, to: key, bpm, meter, parts }
}

export function demo() {
  const ids = ['flute', 'clarinet', 'altoSax', 'cello']
  const tracks = canonParts().map((notes, i) => ({ id: ids[i], notes }))
  return ensemble('D 大調卡農', tracks, 'D', 55, '4/4')
}
