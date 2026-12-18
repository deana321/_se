import { secondsPerTick } from './music.js'

// 將相隔 lag 個取樣點的兩段音波相減，最相像的週期就是基頻的候選值。
// 使用 YIN 的累積平均正規化，避免把較長的倍數週期也當作基頻。
function detectPitch(data, start, threshold, difference) {
  const size = 256
  let energy = 0
  for (let i = 0; i < size; i++) energy += data[start + i] ** 2
  if (energy / size < threshold ** 2) return null

  let total = 0
  for (let lag = 1; lag < difference.length; lag++) {
    let sum = 0
    for (let i = start; i < start + size; i++) sum += (data[i] - data[i + lag]) ** 2
    total += sum
    difference[lag] = total ? sum * lag / total : 1
    if (lag < 4 || difference[lag - 1] > 0.15 || difference[lag] < difference[lag - 1]) continue
    // 在取樣點之間做二次插值，讓長笛的高音也能分辨半音。
    const a = difference[lag - 2], b = difference[lag - 1], c = difference[lag]
    const period = lag - 1 + (a - c) / (2 * (a + c - 2 * b) || 1)
    const midi = Math.round(69 + 12 * Math.log2(11025 / period / 440))
    return midi >= 24 && midi <= 108 ? midi : null
  }
  return null
}

export function singleNotes(samples, progress = () => {}) {
  // 輸入皆為 22050 Hz 單聲道，單音模式降至 11025 Hz 減少運算。
  const data = new Float32Array(Math.floor(samples.length / 2) + 512)
  let peak = 0
  for (let i = 0; i < data.length - 512; i++) {
    data[i] = (samples[i * 2] + samples[i * 2 + 1]) / 2
    peak = Math.max(peak, Math.abs(data[i]))
  }
  const difference = new Float32Array(256)
  const frames = []
  const hop = 220
  for (let i = 0; i < data.length - 512; i += hop) {
    if (frames.length % 50 === 0) progress(i / data.length)
    frames.push(detectPitch(data, i, Math.max(0.001, peak * 0.025), difference))
  }
  // 修補單一跳音，再把連續的相同音高合成事件。
  const notes = []
  for (let i = 1; i < frames.length - 1; i++) {
    if (frames[i - 1] === frames[i + 1]) frames[i] = frames[i - 1]
  }
  for (let i = 0; i < frames.length;) {
    let end = i + 1
    while (frames[end] === frames[i]) end++
    if (frames[i] !== null && end - i >= 3) {
      notes.push({ pitch: frames[i], start: i * hop / 11025, end: end * hop / 11025, weight: 1 })
    }
    i = end
  }
  return notes
}

// 量化到十六分音符。多音模式將同時發聲的音排成和弦；主旋律模式偏好清晰的高聲部。
export function quantize(events, bpm, mode) {
  if (!events.length) throw new Error('沒有辨識到穩定的音高，請換一段較清楚的演奏錄音。')
  const offset = Math.min(...events.map(e => e.start))
  const unit = secondsPerTick(bpm)
  const grid = []
  for (const event of events) {
    const start = Math.round((event.start - offset) / unit)
    const end = Math.max(start + 1, Math.round((event.end - offset) / unit))
    for (let t = start; t < end; t++) {
      grid[t] ??= []
      grid[t].push({ ...event, attack: t === start })
    }
  }
  const notes = []
  for (const active of grid) {
    const score = e => e.weight + (mode === 'melody' ? Math.max(-16, Math.min(16, e.pitch - 64)) * 0.012 : 0)
    const chosen = (active ?? []).sort((a,b) => score(b) - score(a)).slice(0, mode === 'chords' ? 4 : 1)
    const pitches = [...new Set(chosen.map(e => e.pitch))].sort((a,b) => a - b)
    const last = notes.at(-1)
    if (last && last.pitches.join() === pitches.join() && !chosen.some(e => e.attack)) last.ticks++
    else notes.push({ pitches, ticks: 1 })
  }
  return { notes, offset }
}
