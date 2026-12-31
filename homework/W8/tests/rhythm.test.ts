import { describe, expect, it } from 'vitest'
import { analyze, judge, lessons, makePlan, matchTap, nextSpeed, quietId, silentDrift, summarize, tapTempo, type Session } from '../src/rhythm'
import { exercisePulses } from '../src/audio'

describe('節奏譜與播放時間軸', () => {
  it('所有節奏譜都填滿四拍，示範和練習的目標拍點一致', () => {
    lessons.forEach(({ bars, bpm }, id) => {
      for (const bar of bars) expect(bar.reduce((len, n) => len + Math.abs(n), 0)).toBe(48)
      const { duration, targets } = makePlan(id, bpm, true)
      const guide = exercisePulses(id, bpm, true, 'tick').filter(p => p.tone === 'guide')
      expect(guide.map(p => p.at)).toEqual(targets.filter(t => !t.quiet).map(t => t.time))
      expect(makePlan(id, bpm).targets.filter(t => t.time < duration)).toEqual(targets)
    })
  })
  it('正確處理休止、附點與三連音，不累加取整誤差', () => {
    const start = (id: number) => makePlan(id, 80).targets.filter(t => t.bar === 0).map(t => t.time)
    expect(start(2)).toEqual([0, 1500, 2250])
    expect(start(3)).toEqual([0, 1125, 1500, 2250])
    expect(start(5)).toEqual([0, 250, 500, 750, 1500, 1750, 2000, 2250])
  })
  it('靜音兩小節保留判定點但不播放聲音，末段恢復有聲', () => {
    const { targets } = makePlan(quietId, 60)
    const clicks = exercisePulses(quietId, 60, false, 'wood').map(p => p.at)
    expect(clicks.slice(0, 4)).toEqual([-4000, -3000, -2000, -1000])
    expect(clicks).not.toContain(8000)
    expect(clicks).not.toContain(31000)
    expect(clicks).toContain(32000)
    expect(targets.filter(t => t.quiet)).toHaveLength(16)
    const offsets = targets.map(() => 40)
    offsets[15] = -20; offsets[31] = 20
    expect(silentDrift(offsets)).toBe(-40)
    expect(silentDrift([])).toBeNull()
  })
})

describe('跟拍判定', () => {
  it('邊界包含 ±30、60、100 ms', () => {
    expect([-101, -100, -60, -30, 0, 31, 61, 101].map(judge)).toEqual(['Early', 'Good', 'Great', 'Perfect', 'Perfect', 'Great', 'Good', 'Late'])
  })
  it('超出配對範圍的拍點與快速連按都不能灌分', () => {
    const { targets } = makePlan(6, 120)
    const offsets: (number | null)[] = targets.map(() => null)
    expect(matchTap(targets, offsets, -181)).toBeNull()
    offsets[0] = 0
    expect(matchTap(targets, offsets, 20)).toBeNull()
    expect(matchTap(targets, offsets, 110)).toEqual({ index: 1, offset: -15 })
  })
  it('漏拍與多敲扣分，平均絕對值和平均偏移分開計算', () => {
    expect(analyze([0, -50, 50, null, 140, -140, 80], 1)).toMatchObject({ accuracy: 50, combo: 3, missed: 1, early: 1, late: 1, bias: 13, mae: 77, score: 53 })
    expect(analyze([null], 0)).toMatchObject({ hits: 0, accuracy: 0, score: 0 })
  })
  it('測速支援慢拍，結果限於 30–240 BPM', () => {
    expect(tapTempo([0])).toBeNull()
    expect(tapTempo([0, 2000])).toBe(30)
    expect(tapTempo([0, 504, 1000])).toBe(120)
    expect(tapTempo([0, 50])).toBe(240)
  })
})

describe('練習手帳', () => {
  const run = (day: number, bpm = 80): Session => ({ date: new Date(2026, 0, day, 22).getTime(), id: 0, seconds: 12, bpm, offsets: [0, 10, 20], extra: 0 })
  it('僅在同速連續穩定時增加 5 BPM，低準確率則減速', () => {
    expect(nextSpeed([run(3), run(2)], 0)).toBe(85)
    expect(nextSpeed([run(3, 85), run(2)], 0)).toBe(85)
    expect(nextSpeed([{ ...run(2), extra: 4 }], 0)).toBe(75)
  })
  it('同日多次練習不灌連續天數，跨年與中斷後仍保留三天成就', () => {
    const list = [run(1), run(1), run(0), run(-1)]
    expect(summarize(list, new Date(2026, 0, 1))).toMatchObject({ streak: 3, todaySeconds: 24, passed: 1 })
    const later = summarize(list, new Date(2026, 0, 4))
    expect(later.streak).toBe(0)
    expect(later.garden[2]).toBe(true)
  })
})
