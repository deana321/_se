import midi from 'midi-file'
import { partInfo, partNotes, totalTicks } from './music.js'
import { fifths, importedSong, instrumentId, keyFromFifths, programs } from './notation.js'

export function readMidi(bytes, title) {
  const { header, tracks } = midi.parseMidi(bytes)
  if (!header.ticksPerBeat || header.format > 1) throw new Error('請選用以拍數計時的標準 MIDI 0 或 1 型檔案。')
  const voices = []
  let meter, bpm, key
  for (const track of tracks) {
    const channels = new Map()
    let time = 0, name
    for (const e of track) {
      time += e.deltaTime * 4 / header.ticksPerBeat
      if (e.type === 'setTempo') bpm ??= 60000000 / e.microsecondsPerBeat
      if (e.type === 'timeSignature') meter ??= `${e.numerator}/${e.denominator}`
      if (e.type === 'keySignature') key ??= keyFromFifths(e.key, e.scale === 1)
      if (e.type === 'trackName') name = e.text
      if (e.channel === undefined || e.channel === 9) continue // 打擊樂通道沒有固定音高。
      if (!channels.has(e.channel)) channels.set(e.channel, { active: new Map(), events: [] })
      const voice = channels.get(e.channel)
      const pitch = e.noteNumber
      if (e.type === 'programChange') voice.program ??= e.programNumber
      if (e.type === 'noteOn') {
        if (!voice.active.has(pitch)) voice.active.set(pitch, [])
        voice.active.get(pitch).push(time)
      }
      if (e.type === 'noteOff') {
        const start = voice.active.get(pitch)?.shift()
        if (start !== undefined) voice.events.push({ start, end: time, pitch })
      }
    }
    for (const v of channels.values()) voices.push({ id: instrumentId(v.program, name), events: v.events, end: time })
  }
  return importedSong(title, voices, key, bpm, meter)
}

export function writeMidi(song, parts) {
  const [numerator, denominator] = song.meter.split('/').map(Number)
  const control = [
    { deltaTime: 0, type: 'setTempo', microsecondsPerBeat: Math.round(60000000 / song.bpm) },
    { deltaTime: 0, type: 'timeSignature', numerator, denominator, metronome: 24, thirtyseconds: 8 },
    { deltaTime: 0, type: 'keySignature', key: fifths(song.to), scale: Number(song.to.endsWith('m')) },
    { deltaTime: 0, type: 'endOfTrack' },
  ]
  const ppq = 480, unit = ppq / 4
  const tracks = parts.map((part, i) => {
    const channel = i % 15 < 9 ? i % 15 : i % 15 + 1
    const { sound } = partInfo(song, part)
    const track = [
      { deltaTime: 0, type: 'trackName', text: part.id },
      { deltaTime: 0, type: 'programChange', channel, programNumber: programs[part.id] },
    ]
    let tick = 0, last = 0
    for (const { ticks, pitches } of partNotes(song, part)) {
      for (const type of ['noteOn', 'noteOff']) {
        if (type === 'noteOff') tick += ticks
        for (const pitch of pitches) {
          const noteNumber = pitch + sound
          if (noteNumber < 0 || noteNumber > 127) throw new Error('移調後超出 MIDI 音域，請先調整八度。')
          track.push({ deltaTime: (tick - last) * unit, type, channel, noteNumber, velocity: type === 'noteOn' ? 84 : 0 })
          last = tick
        }
      }
    }
    track.push({ deltaTime: (totalTicks(song) - last) * unit, type: 'endOfTrack' })
    return track
  })
  return new Uint8Array(midi.writeMidi({ header: { format: 1, ticksPerBeat: ppq }, tracks: [control, ...tracks] }))
}
