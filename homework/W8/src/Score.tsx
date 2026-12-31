import { useEffect, useRef } from 'react'
import { Beam, Dot, Formatter, Renderer, Stave, StaveNote, Tuplet, Voice } from 'vexflow/bravura'

const durations: Record<number, string> = { 3: '16', 4: '8', 6: '8', 12: 'q', 18: 'q' }

export default function Score({ bar, current }: { bar: number[]; current: number }) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const el = ref.current!
    let live = true
    document.fonts.ready.then(() => {
      if (!live) return
      el.replaceChildren()
      const renderer = new Renderer(el, Renderer.Backends.SVG)
      renderer.resize(380, 102)
      const ctx = renderer.getContext()
      ctx.setFillStyle('#345343').setStrokeStyle('#345343')
      const stave = new Stave(4, -3, 372).addTimeSignature('4/4')
      stave.setContext(ctx).draw()
      const notes = bar.map(n => {
        const note = new StaveNote({ keys: ['b/4'], duration: durations[Math.abs(n)] + (n < 0 ? 'r' : ''), stemDirection: 1, dots: n === 18 ? 1 : 0 })
        if (n === 18) Dot.buildAndAttach([note])
        return note
      })
      const beams: Beam[] = [], tuplets: Tuplet[] = []
      let slot = 0
      bar.forEach((length, i) => {
        if (slot % 12 === 0 && length > 0 && length < 12) {
          const group = notes.slice(i, i + 12 / length)
          if (length === 4) tuplets.push(new Tuplet(group))
          if (bar.slice(i, i + group.length).every(n => n === length) && group.length > 1) beams.push(new Beam(group))
        }
        slot += Math.abs(length)
      })
      const voice = new Voice({ numBeats: 4, beatValue: 4 }).addTickables(notes)
      new Formatter().joinVoices([voice]).format([voice], 322)
      voice.draw(ctx, stave)
      for (const item of [...beams, ...tuplets]) item.setContext(ctx).draw()
      el.querySelector('svg')?.setAttribute('viewBox', '0 0 380 102')
    })
    return () => { live = false }
  }, [bar])
  useEffect(() => {
    const el = ref.current!
    let live = true
    document.fonts.ready.then(() => {
      if (!live) return
      el.querySelectorAll('.vf-stavenote').forEach((note, i) => note.classList.toggle('sounding', i === current))
    })
    return () => { live = false }
  }, [bar, current])
  return <div className="score" ref={ref} role="img" aria-label={bar.map(n => n < 0 ? `休止 ${-n / 12} 拍` : `${n / 12} 拍`).join('、')} />
}
