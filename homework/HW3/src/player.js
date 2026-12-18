import { meters, partInfo, partNotes, secondsPerTick, totalTicks } from './music.js'
import { $, drawIcons, icon, notify } from './ui.js'

function clock(seconds) {
  const rounded = Math.floor(seconds + 0.0001)
  return `${Math.floor(rounded / 60)}:${String(rounded % 60).padStart(2, '0')}`
}
function slider(input, ratio) {
  input.style.setProperty('--progress', `${100 * ratio}%`)
}

// 同一旋律只合併同度的樂器；輪奏聲部各自計時，再按起音排序。
export function performance(song, view) {
  const parts = view.group ? song.parts : [song.parts[view.current]]
  const voices = new Map()
  for (const part of parts) {
    const notes = partNotes(song, part)
    if (!voices.has(notes)) voices.set(notes, new Set())
    voices.get(notes).add(partInfo(song, part).sound)
  }
  const events = []
  for (const [notes, shifts] of voices) {
    let tick = 0
    for (const { ticks, pitches } of notes) {
      const tones = [...shifts].flatMap(shift => pitches.map(pitch => pitch + shift))
      events.push({ start: tick, end: tick + ticks, tones: [...new Set(tones)] })
      tick += ticks
    }
  }
  return events.sort((a, b) => a.start - b.start)
}

// 位置用 tick 記錄，切換原音、譜面和練習速度時保留相同樂句。
export class Player {
  tick = 0
  original = false
  playing = false
  loop = false
  active = []
  sources = new Set()

  constructor() {
    $('#play').onclick = () => this.playing ? this.pause() : this.start()
    $('#prev').onclick = () => this.jump(-1)
    $('#next').onclick = () => this.jump(1)
    $('#repeat').onclick = event => { event.currentTarget.ariaPressed = this.loop = !this.loop }
    $('#position').oninput = event => this.seek(event.target.valueAsNumber)
    $('#sources').onclick = event => {
      const button = event.target.closest('button')
      if (!button || button.disabled) return
      const resume = this.playing
      this.pause()
      this.original = button.dataset.source === 'audio'
      this.updateTimeline()
      if (resume) this.start()
    }
    const volume = $('#volume')
    volume.oninput = () => {
      const level = volume.valueAsNumber
      if (this.gain) this.gain.gain.value = level
      slider(volume, level)
      $('#mute').innerHTML = icon(level ? 'volume-2' : 'volume-x')
      $('#mute').title = level ? '靜音' : '開啟聲音'
      drawIcons()
    }
    let previous = 0.75
    $('#mute').onclick = () => {
      if (volume.valueAsNumber) {
        previous = volume.valueAsNumber
        volume.value = 0
      } else volume.value = previous
      volume.oninput()
    }
  }

  sync(song, recording, view, reset = false) {
    const resume = this.playing && !reset
    this.pause()
    if (reset) { this.tick = 0; this.original = false }
    this.song = song
    this.audio = recording
    this.voices = view.group ? 1 + song.parts.filter(p => p.notes).length : 1
    this.events = performance(song, view)
    this.updateTimeline()
    if (resume) this.start()
  }

  updateTimeline() {
    this.unit = secondsPerTick(this.original ? this.audio.bpm : this.song.bpm)
    this.length = this.original ? (this.audio.buffer.duration - this.audio.offset) / this.unit : totalTicks(this.song)
    $('#position').max = this.length
    $('#end').textContent = clock(Math.round(this.length * this.unit))
    const button = $('[data-source=audio]')
    button.disabled = !this.audio
    button.title = this.audio ? `原始錄音 · ${this.audio.bpm} BPM` : '上傳音檔後即可對照原音'
    button.ariaPressed = this.original
    $('[data-source=score]').ariaPressed = !this.original
    this.seek(this.tick)
  }

  jump(direction) {
    const bar = meters[this.song.meter]
    this.seek((Math.floor(this.tick / bar) + direction) * bar)
  }

  indexScore() {
    this.hits = []
    for (const hit of document.querySelectorAll('.note-hit')) {
      const start = Number(hit.dataset.tick) * 2
      for (let t = start; t < start + Number(hit.dataset.length) * 2; t++) {
        this.hits[t] ??= []
        this.hits[t].push(hit)
      }
    }
  }

  seek(tick) {
    const resume = this.playing
    this.pause()
    this.tick = Math.max(0, Math.min(tick, this.length))
    this.paint(true)
    if (resume) this.start()
  }

  paint(force = false) {
    $('#position').value = this.tick
    $('#now').textContent = this.tick >= this.length ? $('#end').textContent : clock(this.tick * this.unit)
    slider($('#position'), this.tick / this.length)
    const tick = Math.floor(this.tick * 2)
    if (!force && this.lastTick === tick) return
    this.lastTick = tick
    for (const rect of this.active) rect.classList.remove('active')
    this.active = []
    this.onPosition(this.tick)
    if ((!this.playing && !this.tick) || this.tick >= this.length) return
    this.active = this.hits[tick] ?? []
    for (const rect of this.active) rect.classList.add('active')
    const first = this.active[0]
    if (first && this.playing) {
      const system = first.closest('.system')
      const limit = $('footer').getBoundingClientRect().top
      const line = system.getBoundingClientRect().height <= limit ? system : first
      const { top, bottom } = line.getBoundingClientRect()
      if (top < 0 || bottom > limit) window.scrollBy(0, top - (limit - (bottom - top)) / 2)
    }
  }

  pause() {
    if (!this.playing) return
    this.playing = false
    cancelAnimationFrame(this.frame)
    for (const source of this.sources) source.stop()
    this.sources.clear()
    $('#play').innerHTML = icon('play')
    $('#play').title = '播放'
    drawIcons()
  }

  start() {
    if (!this.song) return
    if (this.tick >= this.length) this.tick = 0
    if (!this.context) {
      this.context = new AudioContext()
      this.gain = this.context.createGain()
      this.gain.gain.value = $('#volume').valueAsNumber
      this.gain.connect(this.context.destination)
    }
    const ctx = this.context
    ctx.resume().catch(() => { this.pause(); notify('瀏覽器無法播放聲音，請重新點選播放。') })
    this.playing = true
    $('#play').innerHTML = icon('pause')
    $('#play').title = '暫停'
    drawIcons()
    const begin = ctx.currentTime - this.tick * this.unit
    if (this.original) {
      const source = ctx.createBufferSource()
      source.buffer = this.audio.buffer
      source.connect(this.gain)
      source.start(0, this.audio.offset + this.tick * this.unit)
      this.sources.add(source)
    }
    let cursor = this.events.findIndex(e => e.end > this.tick)
    this.paint(true)
    const advance = () => {
      this.tick = Math.min(this.length, (ctx.currentTime - begin) / this.unit)
      this.paint()
      if (this.tick >= this.length) {
        this.pause()
        if (this.loop) this.start()
        return
      }
      // 由音訊時鐘排程短時間內的音符；長曲不用一次建立全部振盪器。
      if (!this.original) {
        while (cursor < this.events.length && this.events[cursor].start * this.unit + begin < ctx.currentTime + 0.35) {
          const { start, end, tones } = this.events[cursor++]
          const at = Math.max(ctx.currentTime, begin + start * this.unit)
          const until = begin + end * this.unit
          if (until > at) for (const tone of tones) this.tone(tone, at, until, tones.length)
        }
      }
      this.frame = requestAnimationFrame(advance)
    }
    advance()
  }

  tone(midi, start, end, count) {
    const oscillator = this.context.createOscillator()
    const envelope = this.context.createGain()
    const level = 0.3 / Math.sqrt(count * this.voices)
    const fade = Math.min(0.035, (end - start) / 3)
    oscillator.frequency.value = 440 * 2 ** ((midi - 69) / 12)
    envelope.gain.setValueAtTime(0, start)
    envelope.gain.linearRampToValueAtTime(level, start + fade / 2)
    envelope.gain.linearRampToValueAtTime(level * 0.78, end - fade)
    envelope.gain.linearRampToValueAtTime(0, end)
    oscillator.connect(envelope).connect(this.gain)
    this.sources.add(oscillator)
    oscillator.onended = () => this.sources.delete(oscillator)
    oscillator.start(start)
    oscillator.stop(end)
  }
}

export function writeWav(song, view) {
  const unit = secondsPerTick(song.bpm)
  const duration = totalTicks(song) * unit
  if (duration > 1200) throw new Error('WAV 匯出支援最長 20 分鐘的樂曲。')
  const voices = view.group ? 1 + song.parts.filter(p => p.notes).length : 1
  const worker = new Worker(new URL('./wav.worker.js', import.meta.url), { type: 'module' })
  return new Promise((resolve, reject) => {
    worker.onmessage = event => resolve(event.data)
    worker.onerror = () => reject(new Error('無法合成 WAV 音檔。'))
    worker.postMessage({ events: performance(song, view), duration, unit, voices })
  }).finally(() => worker.terminate())
}
