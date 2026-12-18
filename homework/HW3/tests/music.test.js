import test from 'node:test'
import assert from 'node:assert/strict'
import { demo, makeBars, newSong, noteTicks, partInfo, partNotes, spell, transpose } from '../src/music.js'
import { readMidi, writeMidi } from '../src/midi.js'
import { performance } from '../src/player.js'
import { makeProject, validateProject } from '../src/projects.js'

test('D 大調卡農：低音先奏，三個旋律聲部相隔兩小節進入，第 57 小節一起收尾', () => {
  const song = demo()
  const tracks = song.parts.map(part => partNotes(song, part))
  assert.deepEqual(tracks.map(noteTicks), [912, 912, 912, 912])
  assert.deepEqual(tracks.map(notes => notes.filter(n => n.pitches.length).length), [593, 577, 561, 225])
  const events = performance(song, { group: true }).filter(e => e.tones.length)
  const at = bar => events.filter(e => e.start === (bar - 1) * 16).flatMap(e => e.tones)
  assert.deepEqual(at(1), [50])
  assert.deepEqual(at(3), [78, 50])
  assert.deepEqual(at(5), [74, 78, 50])
  assert.deepEqual(at(7), [62, 74, 78, 50])
  assert.deepEqual(at(57), [69, 78, 74, 50])
  assert.equal(makeBars(song)[18].length, 28)
})

test('MIDI 保留輪奏、三十二分音符、尾奏休止和目標調的實音', () => {
  const song = demo()
  song.to = 'Bb'
  const copy = readMidi(writeMidi(song, song.parts), song.title)
  assert.equal(copy.from, 'Bb')
  assert.equal(copy.bpm, 55)
  assert.equal(makeBars(copy).length, 57)
  const sounding = s => performance(s, { group: true }).filter(e => e.tones.length)
  assert.deepEqual(sounding(copy), sounding(song))
})

test('共用旋律的記譜音扣除樂器移調量，都回到同一個合奏實音', () => {
  const song = newSong('齊奏', [{ pitches: [78], ticks: 4 }, { pitches: [62], ticks: 12 }], 'D')
  const parts = song.parts.map(p => partInfo(song, p))
  const first = song.notes[0].pitches[0]
  assert.deepEqual(parts.map(p => spell(first + p.written, p.key).label), ['F♯5', 'G♯5', 'D♯6'])
  assert.deepEqual(parts.map(p => p.key), ['D', 'E', 'B'])
  for (const target of ['C', 'D', 'Bb']) {
    song.to = target
    for (const part of song.parts) {
      const info = partInfo(song, part)
      for (const { pitches } of song.notes) for (const pitch of pitches) {
        assert.equal(pitch + info.written - info.shift, pitch + transpose(song))
        assert.equal(info.sound, transpose(song))
      }
    }
  }
  song.parts[1].octave++
  assert.deepEqual(song.parts.map(p => partInfo(song, p).sound), [-4, 8, -4])
})

test('固定唱名跟著記譜音，區分升降記號與八度', () => {
  const song = newSong('移調', [{ pitches: [60, 62, 64], ticks: 4 }])
  song.to = 'D'
  const { written, key } = partInfo(song, song.parts[0])
  assert.deepEqual(song.notes[0].pitches.map(p => spell(p + written, key).digit), ['2', '3', '♯4'])
  assert.equal(spell(66, 'Db').digit, '♭5')
  assert.equal(spell(59, 'Ebm').label, 'C♭4')
  assert.deepEqual([48, 60, 72, 84].map(p => spell(p).dots), [-1, 0, 1, 2])
})

test('長和弦跨小節連音，尾端補休止符，不改原事件', () => {
  const song = newSong('連音', [{ pitches: [60, 64], ticks: 17 }], 'C', 90, '3/4')
  const [first, second] = makeBars(song)
  assert.equal(first[0].tiedOut, true)
  assert.deepEqual(second.map(n => [n.ticks, n.index, n.tiedIn]), [[4, 0, true], [1, 0, true], [6, -1, false], [1, -1, false]])
  assert.equal(song.notes[0].ticks, 17)
})

test('播放採實音，總譜合併同音但保留獨立八度', () => {
  const song = newSong('移調', [{ pitches: [60], ticks: 4 }, { pitches: [], ticks: 2 }])
  song.to = 'D'
  for (const current of [0, 1, 2]) assert.deepEqual(performance(song, { current })[0].tones, [62])
  song.parts[2].octave = 1
  assert.deepEqual(performance(song, { group: true }), [
    { start: 0, end: 4, tones: [62, 74] }, { start: 4, end: 6, tones: [] },
  ])
})

test('作品檔往返保留音符、聲部及檢視，拒絕損壞的節奏及調性資料', () => {
  const song = demo()
  const view = { current: 1, group: true, numbers: false, zoom: 120 }
  const project = JSON.parse(JSON.stringify(makeProject(song, view)))
  assert.deepEqual(validateProject(project), { song, view })
  for (const patch of [{ notes: [{ ticks: -1, pitches: [] }] }, { parts: [] }, { meter: '5/5' }, { to: 'Cm' }, { bpm: 0 }]) {
    assert.throws(() => validateProject({ ...project, song: { ...song, ...patch } }), /格式/)
  }
  project.song.parts[1].notes[0].ticks = 0.25
  assert.throws(() => validateProject(project), /格式/)
})
