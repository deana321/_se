import test from 'node:test'
import assert from 'node:assert/strict'
import { singleNotes, quantize } from '../src/transcribe.js'

test('單音偵測保留前導靜音、停頓與高音區半音', () => {
  const melody = [null, 60, 62, 64, null, 84, 85, 96]
  const samples = Float32Array.from({ length: melody.length * 11025 }, (_, i) => {
    const pitch = melody[Math.floor(i / 11025)]
    if (!pitch) return 0
    const phase = i * 2 * Math.PI * 440 * 2 ** ((pitch - 69) / 12) / 22050
    return 0.3 * Math.sin(phase) + 0.06 * Math.sin(2 * phase)
  })
  const { notes, offset } = quantize(singleNotes(samples), 120, 'single')
  assert.ok(Math.abs(offset - 0.5) < 0.03)
  assert.deepEqual(notes, melody.slice(1).map(p => ({ ticks: 4, pitches: p ? [p] : [] })))
})

test('同音再次起奏要分開，和弦與主旋律使用同一條時間軸', () => {
  const events = [
    { pitch: 60, start: 0.2, end: 1.2, weight: 0.8 },
    { pitch: 67, start: 0.2, end: 0.7, weight: 0.8 },
    { pitch: 67, start: 0.7, end: 1.2, weight: 0.8 },
  ]
  for (const mode of ['melody', 'chords']) {
    const pitches = mode === 'melody' ? [67] : [60, 67]
    const { notes } = quantize(events, 120, mode)
    assert.deepEqual(notes, [{ pitches, ticks: 4 }, { pitches, ticks: 4 }])
  }
})

test('靜音不產生虛假的音符', () => {
  assert.throws(() => quantize(singleNotes(new Float32Array(22050)), 96, 'single'), /沒有辨識/)
})
