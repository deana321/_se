// 直接依音符時段混音，避免長曲同時排程上千個 Web Audio 節點。
const rate = 44100

self.onmessage = ({ data: { events, duration, unit, voices } }) => {
  const length = Math.ceil(duration * rate)
  const samples = new Float32Array(length)
  for (const { start, end, tones } of events) {
    const from = Math.round(start * unit * rate)
    const count = Math.round(end * unit * rate) - from
    const fade = Math.min(0.035 * rate, count / 3)
    for (const midi of tones) {
      const step = 2 * Math.PI * 440 * 2 ** ((midi - 69) / 12) / rate
      const level = 0.3 / Math.sqrt(tones.length * voices)
      for (let i = 0; i < count; i++) {
        const gain = i < fade / 2 ? i * 2 / fade : i >= count - fade ? 0.78 * (count - i) / fade
          : 1 - 0.22 * (i - fade / 2) / (count - fade * 1.5)
        samples[from + i] += Math.sin(i * step) * level * gain
      }
    }
  }

  // 16-bit 單聲道 PCM，所有長度欄位均為位元組數。
  const data = new DataView(new ArrayBuffer(44 + length * 2))
  const text = (at, s) => [...s].forEach((c, i) => data.setUint8(at + i, c.charCodeAt(0)))
  text(0, 'RIFF'); text(8, 'WAVEfmt '); text(36, 'data')
  data.setUint32(4, data.byteLength - 8, true)
  data.setUint32(16, 16, true)
  data.setUint16(20, 1, true)
  data.setUint16(22, 1, true)
  data.setUint32(24, rate, true)
  data.setUint32(28, rate * 2, true)
  data.setUint16(32, 2, true)
  data.setUint16(34, 16, true)
  data.setUint32(40, length * 2, true)
  for (let i = 0; i < length; i++) data.setInt16(44 + i * 2, Math.max(-1, Math.min(1, samples[i])) * 32767, true)
  self.postMessage(data.buffer, [data.buffer])
}
