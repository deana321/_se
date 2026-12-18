import {
  Accidental, Barline, Beam, Dot, Formatter, Renderer, Stave, StaveConnector,
  StaveNote, StaveTie, Voice,
} from 'vexflow/bravura'
import { durations, makeBars, partInfo, partNotes, spell } from './music.js'

function svgItem(svg, tag, attributes, text = '') {
  const element = document.createElementNS(svg.namespaceURI, tag)
  for (const [name, value] of Object.entries(attributes)) element.setAttribute(name, value)
  element.textContent = text
  svg.append(element)
  return element
}

// 以符頭中心為準，和弦由下至上堆疊。上下點用圓形，避免受中文字型影響。
function drawDigits(svg, x, y, pitches) {
  const digits = pitches.length ? pitches : [{ digit: '0', dots: 0 }]
  digits.forEach(({ digit, dots }, i) => {
    const cy = y + (digits.length - 1 - i) * 32
    svgItem(svg, 'text', { x, y: cy, class: 'digit' }, digit)
    for (let j = 0; j < Math.abs(dots); j++) {
      svgItem(svg, 'circle', { cx: x, cy: cy + (dots > 0 ? -17 - j * 4 : 6 + j * 4), r: 1.55, class: 'dot' })
    }
  })
}

function makeVoice(bar, part, meter) {
  const notes = bar.map(event => {
    const pitches = event.pitches.map(p => spell(p + part.written, part.key))
    const rest = !pitches.length
    const duration = durations[event.ticks]
    const note = new StaveNote({
      // 休止符固定用高音譜表的定位座標，避免低音與中音譜號把它移出五線。
      clef: rest ? 'treble' : part.clef, autoStem: true,
      keys: rest ? [duration === 'w' ? 'd/5' : 'b/4'] : pitches.map(p => p.vex),
      duration: duration + (rest ? 'r' : ''),
    })
    if (duration.includes('d')) Dot.buildAndAttach([note], { all: true })
    return { note, pitches, event }
  })
  const tickables = notes.map(item => item.note)
  const voice = new Voice(meter).addTickables(tickables)
  Accidental.applyAccidentals([voice], part.key)
  const beams = Beam.generateBeams(tickables, { groups: Beam.getDefaultBeamGroups(meter) })
  return { voice, notes, beams }
}

// 高低音的加線、和弦的數字都要預留空間，不能固定每個聲部的高度。
function arrangeParts(parts, bars, numbers) {
  let height = 0
  const rows = parts.map((part, index) => {
    const notes = bars.flatMap(bar => bar[index])
    const pitches = notes.flatMap(n => n.pitches)
    const chord = Math.max(1, ...notes.map(n => n.pitches.length))
    const middle = { treble: 71, alto: 60, bass: 50 }[part.clef]
    const high = Math.max(middle, ...pitches.map(p => p + part.written))
    const low = Math.min(middle, ...pitches.map(p => p + part.written))
    const top = height
    const y = height + Math.max(0, (high - middle - 14) * 3)
    const digitsY = y + 114 + Math.max(0, (middle - low - 10) * 3)
    height = digitsY + (numbers ? 19 + (chord - 1) * 32 : 4)
    return { part, top, y, digitsY, bottom: height }
  })
  return { rows, height }
}

function drawLine(container, song, parts, { bars, start, width, rows, height, last }, numbers) {
  const line = document.createElement('div')
  line.className = 'system'
  line.style.aspectRatio = `${width} / ${height}`
  container.append(line)
  const renderer = new Renderer(line, Renderer.Backends.SVG)
  renderer.resize(width, height)
  const ctx = renderer.getContext()
  const svg = line.querySelector('svg')
  svg.setAttribute('viewBox', `0 0 ${width} ${height}`)
  svg.removeAttribute('style') // 讓窄螢幕與列印版依可用寬度縮放。
  const left = parts.length > 1 ? (width < 590 ? 77 : 110) : 4
  const prefix = 44 + (start === 0 ? 25 : 0) + (parts.some(p => p.key !== 'C') ? 28 : 0)
  const space = (width - left - prefix - 6) / bars.length
  let x = left
  const previous = []

  bars.forEach((bar, column) => {
    const first = column === 0
    const end = column === bars.length - 1
    const barWidth = space + (first ? prefix : 0)
    const staves = rows.map(({ y, part }) => {
      const stave = new Stave(x, y, barWidth)
      if (first) {
        stave.addClef(part.clef).addKeySignature(part.key)
        if (start === 0) stave.addTimeSignature(song.meter)
        if (parts.length > 1) {
          const label = svgItem(svg, 'text', { x: x - 13, y: y + 56, class: 'part-name' }, part.name)
          if (part.name.length * 14 > x - 15) {
            label.setAttribute('textLength', x - 15)
            label.setAttribute('lengthAdjust', 'spacingAndGlyphs')
          }
          svgItem(svg, 'text', { x: x - 13, y: y + 76, class: 'part-name tuning' }, `${part.tuning} 調`)
        }
      }
      if (end && last) stave.setEndBarType(Barline.type.END)
      return stave.setContext(ctx)
    })
    const noteStart = Math.max(...staves.map(s => s.getNoteStartX()))
    for (const stave of staves) stave.setNoteStartX(noteStart).draw()
    if (parts.length > 1 && first) {
      new StaveConnector(staves[0], staves.at(-1)).setType('singleLeft').setContext(ctx).draw()
    }
    svgItem(svg, 'text', { class: 'bar-num', x: x + 1, y: rows[0].y + 24 }, start + column + 1)

    // 同一小節共用時間軸，但各聲部分開計算升降記號。
    const formatter = new Formatter({ softmaxFactor: 2 })
    const voices = rows.map(({ part }, i) => {
      const group = makeVoice(bar[i], part, song.meter)
      group.voice.setStave(staves[i])
      formatter.joinVoices([group.voice])
      return group
    })
    formatter.format(voices.map(v => v.voice), x + barWidth - noteStart - 16)
    voices.forEach(({ voice, beams, notes }, i) => {
      const { digitsY, top, bottom, part } = rows[i]
      voice.draw(ctx, staves[i])
      beams.forEach(beam => beam.setContext(ctx).draw())
      for (const { note, event, pitches } of notes) {
        const indices = pitches.map((_, index) => index)
        const tie = (firstNote, lastNote) => new StaveTie({
          firstNote, lastNote, firstIndexes: indices, lastIndexes: indices,
        }).setContext(ctx).draw()
        if (event.tiedIn) tie(previous[i], note)
        if (event.tiedOut && end && note === notes.at(-1).note) tie(note, null)
        previous[i] = note
        const cx = note.getNoteHeadBeginX() + note.getGlyphWidth() / 2
        if (numbers) drawDigits(svg, cx, digitsY, pitches)
        if (event.index < 0) continue
        const name = pitches.map(p => p.label).join('、') || '休止符'
        const hit = svgItem(svg, 'rect', {
          x: cx - 13, y: top + 6, width: 26, height: bottom - top - 15, rx: 5,
          'data-index': event.index, 'data-part': part.index, 'data-tick': event.tick, 'data-length': event.ticks,
          class: 'note-hit', role: 'button', 'aria-label': `${part.name}，第 ${event.index + 1} 音，${name}`,
        })
        svgItem(hit, 'title', {}, `${name} · 點選修譜`)
      }
    })
    x += barWidth
  })
}

// 依 A4 直式的版心分頁：四邊各 14 mm，頁首和速度列預留 42 mm。
// 用同一套邏輯尺寸排版，讓螢幕縮放整張紙時不會因視窗高度改變而跳頁。
export function layoutScore(container, song, { group, current, zoom, numbers }) {
  const parts = song.parts.map((p, index) => ({ ...partInfo(song, p), index }))
    .filter(p => group || p.index === current)
  const tracks = parts.map(p => makeBars(song, partNotes(song, song.parts[p.index])))
  const bars = tracks[0].map((_, i) => tracks.map(track => track[i]))
  const width = Math.round(960 * 100 / zoom)
  const pageHeight = width * (297 - 28 - 42) / (210 - 28)
  const prefix = (group ? 100 : 0) + (parts.some(p => p.key !== 'C') ? 100 : 65)
  const count = Math.max(1, Math.min(4, Math.floor((width - prefix) / 166)))
  const pages = []
  let page
  for (let start = 0; start < bars.length;) {
    const line = bars.slice(start, start + count)
    // 不同聲部的起音位置都要對齊；密集的變奏減少單行的小節數。
    const minWidth = () => Math.max(...line.map(bar => new Set(bar.flat().map(n => n.tick)).size * 29 + 18))
    while (line.length > 1 && minWidth() * line.length > width - prefix) line.pop()
    const lineWidth = Math.max(width, prefix + minWidth())
    const { rows, height } = arrangeParts(parts, line, numbers)
    const pixels = height * width / lineWidth
    if (!page || page.height + pixels > pageHeight) {
      page = { start, lines: [], height: 0 }
      pages.push(page)
    }
    page.lines.push({ bars: line, start, width: lineWidth, rows, height, last: start + line.length === bars.length })
    start += line.length
    page.height += pixels
    page.end = start
  }
  function renderPage(page) {
    const sheet = document.createElement('div')
    sheet.className = 'sheet-lines'
    for (const line of page.lines) drawLine(sheet, song, parts, line, numbers)
    return sheet
  }
  return {
    pages, barCount: bars.length,
    show: index => container.replaceChildren(renderPage(pages[index])),
    print: () => container.replaceChildren(...pages.map(renderPage)),
  }
}
