// 一拍 12 格，讓三連音和十六分音符都能用整數表示。負值代表休止。
export const lessons = [
  { name: '初次萌芽', rhythm: '四分音符', bpm: 80, tip: '每拍敲一下，試著在心裡數「一、二、三、四」。', bars: [[12, 12, 12, 12]] },
  { name: '輕快腳步', rhythm: '八分音符', bpm: 75, tip: '把一拍分成等長的兩半，數「一、和、二、和」。', bars: [[12, 6, 6, 12, 6, 6], [6, 6, 6, 6, 12, 12]] },
  { name: '呼吸之間', rhythm: '休止符', bpm: 80, tip: '遇到休止符時手停下，心裡的拍子繼續走。', bars: [[12, -12, 12, 12], [12, 6, 6, -12, 12]] },
  { name: '林間微風', rhythm: '附點節奏', bpm: 70, tip: '附點四分音符佔一拍半，在第二拍的後半拍再敲下一個音。', bars: [[18, 6, 12, 12], [18, 6, 18, 6]] },
  { name: '跳躍旋律', rhythm: '切分音', bpm: 75, tip: '用八分音符默數，在弱拍起音，跨過下一個強拍時不用再敲。', bars: [[6, 12, 6, 12, 12], [-6, 6, 12, 6, 12, 6]] },
  { name: '流動溪水', rhythm: '三連音', bpm: 65, tip: '把有「3」記號的一拍均分成三份，每一下的間距都一樣。', bars: [[4, 4, 4, 12, 4, 4, 4, 12], [12, 4, 4, 4, 4, 4, 4, 12]] },
  { name: '夏日驟雨', rhythm: '十六分音符', bpm: 60, tip: '把一拍分成四等份，手腕放鬆，讓四下均勻落在下一拍之前。', bars: [[3, 3, 3, 3, 12, 6, 6, 12], [12, 3, 3, 3, 3, 3, 3, 3, 3, 12]] },
  { name: '森林協奏曲', rhythm: '混合節奏', bpm: 72, tip: '先聽示範，留意附點、切分和休止之間的轉換。', bars: [[18, 6, 3, 3, 3, 3, 12], [6, 12, 6, -12, 4, 4, 4]] },
  { name: '內在節奏訓練', rhythm: '靜音挑戰', bpm: 80, tip: '每兩小節交替有聲與靜音。聲音消失時繼續每拍敲一下，直到節拍回來。', bars: [[12, 12, 12, 12]] },
]
export const quietId = lessons.length - 1
export const clampTempo = (n: number) => Math.min(240, Math.max(30, Math.round(n)))
export const isSilent = (bar: number) => bar % 4 >= 2

export type Target = { time: number; bar: number; slot: number; quiet: boolean }
export function makePlan(id: number, bpm: number, demo = false) {
  const { bars } = lessons[id]
  const count = id === quietId ? 9 : demo ? bars.length : 4
  const beat = 60000 / bpm
  const targets: Target[] = []
  for (let bar = 0; bar < count; bar++) {
    let slot = 0
    for (const length of bars[bar % bars.length]) {
      if (length > 0) targets.push({ time: (bar * 4 + slot / 12) * beat, bar, slot, quiet: id === quietId && isSilent(bar) })
      slot += Math.abs(length)
    }
  }
  return { targets, beat, count, duration: count * 4 * beat }
}

export function judge(offset: number) {
  const delta = Math.abs(offset)
  if (delta <= 30) return 'Perfect'
  if (delta <= 60) return 'Great'
  if (delta <= 100) return 'Good'
  return offset < 0 ? 'Early' : 'Late'
}

// 先找最近的拍點再檢查占用；連按兩次不能拿走相鄰拍點的分數。
export function matchTap(targets: Target[], offsets: (number | null)[], at: number) {
  const index = targets.reduce((best, t, i) => Math.abs(t.time - at) < Math.abs(targets[best].time - at) ? i : best, 0)
  const offset = Math.round(at - targets[index].time)
  if (Math.abs(offset) > 180 || offsets[index] !== null) return null
  return { index, offset }
}

export const mean = (ns: number[]) => ns.length ? ns.reduce((a, b) => a + b, 0) / ns.length : 0
export const starsFor = (score: number) => score >= 90 ? 3 : score >= 75 ? 2 : score >= 60 ? 1 : 0
export function analyze(offsets: (number | null)[], extra: number) {
  const hits = offsets.filter(n => n !== null)
  let streak = 0, combo = 0, points = 0, good = 0
  for (const offset of offsets) {
    const ok = offset !== null && Math.abs(offset) <= 100
    streak = ok ? streak + 1 : 0
    combo = Math.max(combo, streak)
    if (ok) good++
    if (offset !== null) points += { Perfect: 100, Great: 90, Good: 75, Early: 35, Late: 35 }[judge(offset)]
  }
  const total = offsets.length + extra
  const score = Math.round(points / total)
  return {
    score, combo, extra, hits: hits.length, total, good, accuracy: Math.round(100 * good / total),
    stars: starsFor(score),
    early: hits.filter(n => n < -100).length, late: hits.filter(n => n > 100).length,
    missed: offsets.length - hits.length, bias: Math.round(mean(hits)), mae: Math.round(mean(hits.map(Math.abs))),
  }
}

// 在同一靜音段內比較第一拍與最後一拍，避免把固定裝置延遲解讀成加速。
export function silentDrift(offsets: (number | null)[]) {
  const deltas: number[] = []
  for (const i of [8, 24]) {
    const first = offsets[i], last = offsets[i + 7]
    if (first != null && last != null) deltas.push(last - first)
  }
  return deltas.length ? Math.round(mean(deltas)) : null
}

export function tapTempo(taps: number[]) {
  return taps.length < 2 ? null : clampTempo(60000 * (taps.length - 1) / (taps[taps.length - 1] - taps[0]))
}

export type Tone = 'wood' | 'bell' | 'tick'
export type Settings = { volume: number; tone: Tone; delay: number; name: string; reduced: boolean }
export const defaults: Settings = { volume: 70, tone: 'wood', delay: 0, name: '', reduced: false }
export type Session = { date: number; id: number; bpm: number; seconds: number; offsets: (number | null)[]; extra: number; song?: string }
export const stats = (s: Session) => analyze(s.offsets, s.extra)

export function nextSpeed(list: Session[], id: number) {
  const [latest, prev] = list.filter(s => s.id === id)
  if (!latest) return lessons[id].bpm
  const { accuracy } = stats(latest)
  const strong = accuracy >= 95 && prev?.bpm === latest.bpm && stats(prev).accuracy >= 95
  return clampTempo(latest.bpm + (accuracy < 80 ? -5 : strong ? 5 : 0))
}

export function advice(s: Session) {
  const { bias, missed, extra, accuracy } = stats(s)
  if (s.id === quietId) {
    const drift = silentDrift(s.offsets)
    if (drift === null) return '靜音時也要持續敲擊，試著在心裡穩定地數到八。'
    if (Math.abs(drift) > 40) return `靜音時有${drift > 0 ? '減速' : '加速'}傾向，試著默數八分音符，讓每一拍保持等長。`
  }
  if (extra > 1) return '多敲了幾下。先聽示範，留意長音和休止的位置，再跟著練習。'
  if (missed > 1) return '有些音符沒跟上。先用慢速練習，熟悉節奏後再回到原速。'
  if (bias < -30) return '整體偏搶拍，試著放鬆，等節拍聲落下時再敲擊。'
  if (bias > 30) return '整體偏拖拍，練習預想下一拍的位置。若持續偏晚，可到設定校正延遲。'
  return accuracy >= 95 ? '拍點很穩！試試關掉部分節拍聲，挑戰自己的內在節奏。' : lessons[s.id].tip
}

// 以本地日曆的日期算天數，跨時區日光節約切換仍以一天計。
export function dayKey(d: Date) { return Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000 }
export function summarize(list: Session[], now: Date) {
  const today = dayKey(now)
  const days = new Map<number, number>()
  const best = lessons.map(() => 0)
  let seconds = 0, good = 0, total = 0
  for (const s of list) {
    const day = dayKey(new Date(s.date))
    days.set(day, (days.get(day) ?? 0) + s.seconds)
    seconds += s.seconds
    const result = stats(s)
    good += result.good
    total += result.total
    best[s.id] = Math.max(best[s.id], result.score)
  }
  let streak = 0
  const start = days.has(today) ? today : today - 1
  while (days.has(start - streak)) streak++
  const passed = best.slice(0, quietId).filter(score => score >= 60).length
  const threeDays = [...days.keys()].some(day => days.has(day - 1) && days.has(day - 2))
  const garden = [list.length > 0, seconds >= 600, threeDays, seconds >= 3600, best[5] >= 60, passed === 8]
  return { days, best, passed, seconds, streak, garden, todaySeconds: days.get(today) ?? 0, accuracy: total ? Math.round(good / total * 100) : null }
}
