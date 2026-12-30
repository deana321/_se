import { drawWoods } from './art/woods.js'
import { demo, instruments, keyList, keyName, meters, partInfo, partNotes, suggestOctave } from './music.js'
import { layoutScore } from './score.js'
import { Player } from './player.js'
import { editNote } from './editor.js'
import { exchange, importFiles, library, save } from './library.js'
import { $, closeDialog, dialog, drawIcons, icon, keyOptions, meterOptions, notify, options } from './ui.js'
import flute from './art/flute.svg'
import clarinet from './art/clarinet.svg'
import sax from './art/sax.svg'
import './install.js'

let song = demo()
let recording = null, projectId = null, dirty = false
const view = { group: true, current: 0, zoom: 100, numbers: true }
const player = new Player()
const history = [], future = []
const selected = () => song.parts[view.current]
const octaves = [-3, -2, -1, 0, 1, 2, 3]
const signed = n => n > 0 ? `+${n}` : String(n)
const art = { flute, clarinet, sax }

function drawParts() {
  $('#parts').innerHTML = song.parts.map(({ id, octave }, i) => {
    const { name, tuning, icon: type } = instruments[id]
    const image = art[type] ? `<img alt="" src="${art[type]}">` : icon(type === 'piano' ? 'piano' : 'music')
    return `<div class="part row ${i === view.current ? 'selected' : ''}">
      <button data-select="${i}" aria-pressed="${i === view.current}">${image}
        <span>${name}${octave ? `<small> ${signed(octave)}</small>` : ''}</span><b>${tuning}</b>
      </button>
      <button class="icon" data-change="${i}" title="編輯${name}聲部">${icon('ellipsis')}</button>
    </div>`
  }).join('')
  drawIcons()
  const { octave } = selected()
  $('#octave').value = signed(octave)
  $('#octDown').disabled = octave === -3
  $('#octUp').disabled = octave === 3
  const info = partInfo(song, selected())
  const outside = partNotes(song, selected()).some(n => n.pitches.some(p => p + info.written < info.low || p + info.written > info.high))
  $('#rangeHint').hidden = !outside
  $('#rangeHint').textContent = `有音符超出${info.name}常用音域，可調整八度。`
}

let layout, pageIndex = -1, printing = false

function paginate() {
  layout = layoutScore($('#score'), song, view)
  pageIndex = -1
  const count = layout.pages.length
  $('#pages').hidden = count < 2
  $('#pageNumber').replaceChildren(...layout.pages.map((page, i) => new Option(`第 ${i + 1} / ${count} 頁`, i)))
}

// 播放、拖動進度、跳小節和重排譜面都以同一個時間位置決定頁碼。
player.onPosition = tick => {
  if (printing) return
  const { pages, barCount } = layout
  const bar = Math.min(barCount - 1, Math.floor(tick / meters[song.meter]))
  const index = pages.findIndex(page => page.end > bar)
  if (index === pageIndex) return
  pageIndex = index
  layout.show(index)
  player.indexScore()
  $('#pageNumber').value = index
  $('#prevPage').disabled = index === 0
  $('#nextPage').disabled = index === pages.length - 1
  const { start, end } = pages[index]
  const range = start + 1 === end ? end : `${start + 1}–${end}`
  $('#bars').textContent = pages.length === 1 ? `共 ${barCount} 小節` : `${range} / ${barCount} 小節`
}

function turnPage(index) {
  const page = layout.pages[index]
  if (!page) return
  player.seek(page.start * meters[song.meter])
  if ($('#paper').getBoundingClientRect().top < 0) $('#paper').scrollIntoView({ block: 'start' })
}
$('#prevPage').onclick = () => turnPage(pageIndex - 1)
$('#nextPage').onclick = () => turnPage(pageIndex + 1)
$('#pageNumber').onchange = event => turnPage(Number(event.target.value))

function draw(resetPlayback = false) {
  const info = partInfo(song, selected())
  document.title = `${song.title}｜木音合譜`
  $('#title').textContent = song.title
  $('#subtitle').textContent = view.group ? `合奏總譜　·　${keyName(song.to)}` : `${info.name}　·　${keyName(info.key)}`
  $('#tempo').textContent = `♩ = ${song.bpm}`
  $('#views [data-view="solo"]').ariaPressed = !view.group
  $('#views [data-view="group"]').ariaPressed = view.group
  $('#from').value = song.from
  $('#to').innerHTML = options(keyList(song.from), keyName)
  for (const field of ['to', 'meter', 'bpm']) $('#' + field).value = song[field]
  $('#mobileUndo').disabled = $('#undo').disabled = !history.length
  $('#mobileRedo').disabled = $('#redo').disabled = !future.length
  $('#numbers').checked = view.numbers
  $('#zoom').textContent = view.zoom + '%'
  $('#smaller').disabled = view.zoom <= 70
  $('#larger').disabled = view.zoom >= 150
  drawParts()
  paginate()
  player.sync(song, recording, view, resetPlayback)
}

// 旋律和各聲部設定一起復原；純檢視的縮放、切換聲部不進入歷史。
function snapshot() {
  return { song: structuredClone(song), current: view.current }
}
function change(edit) {
  dirty = true
  history.push(snapshot())
  if (history.length > 40) history.shift()
  future.length = 0
  edit()
  draw()
}
function restore(source, destination) {
  if (!source.length) return
  dirty = true
  destination.push(snapshot())
  const state = source.pop()
  song = state.song
  view.current = state.current
  draw()
}
$('#mobileUndo').onclick = $('#undo').onclick = () => restore(history, future)
$('#mobileRedo').onclick = $('#redo').onclick = () => restore(future, history)

const mayReplace = () => !dirty || confirm('目前的變更還沒儲存。要放棄變更並開啟另一份樂譜嗎？')
function openSong(nextSong, audio = null, id = null, settings = {}) {
  song = nextSong
  recording = audio
  projectId = id
  dirty = false
  Object.assign(view, { current: 0, group: song.parts.some(p => p.notes) }, settings)
  history.length = future.length = 0
  draw(true)
  window.scrollTo(0, 0)
}
$('#upload').onclick = () => {
  player.pause()
  if (mayReplace()) importFiles(song, openSong)
}
$('#save').onclick = () => {
  player.pause()
  save({ song, view, recording, projectId }, (title, id) => {
    song.title = title
    projectId = id
    dirty = false
    draw()
  })
}
$('#library').onclick = () => {
  player.pause()
  library(mayReplace, openSong, id => { if (id === projectId) projectId = null })
}
$('#exchange').onclick = () => {
  player.pause()
  exchange({ song, view, recording }, mayReplace, openSong)
}

// 螢幕只繪製目前頁面；列印時才依同樣的頁界繪製全曲。
$('#print').onclick = () => window.print()
window.addEventListener('beforeprint', () => {
  printing = true
  player.pause()
  $('#bars').textContent = `共 ${layout.barCount} 小節`
  layout.print()
})
window.addEventListener('afterprint', () => {
  printing = false
  draw()
})

function edit(hit) {
  player.pause()
  const index = hit ? Number(hit.dataset.index) : 0
  const part = hit ? Number(hit.dataset.part) : view.current
  if (hit) player.seek(Number(hit.dataset.tick))
  editNote(song, index, part, change)
}
$('#score').onclick = event => {
  const hit = event.target.closest('.note-hit')
  if (hit) edit(hit)
}
$('#edit').onclick = () => edit(player.active.find(hit => Number(hit.dataset.part) === view.current))

function editPart(index) {
  const part = song.parts[index]
  dialog(part ? '編輯聲部' : '新增樂器', `
    <form id="partForm">
      <label>樂器<select id="instrument">${options(Object.keys(instruments), id => `${instruments[id].name}（${instruments[id].tuning} 調）`)}</select></label>
      <label>八度調整<select id="partOctave">${options(octaves, n => signed(n) + ' 八度')}</select></label>
      <div class="row actions">
        ${part && song.parts.length > 1 ? '<button type="button" class="danger" id="removePart">移除聲部</button>' : ''}
        <button class="primary">${part ? '套用' : '新增聲部'}</button>
      </div>
    </form>`)
  const instrument = $('#instrument')
  instrument.value = part?.id ?? Object.keys(instruments).find(id => !song.parts.some(p => p.id === id)) ?? 'flute'
  instrument.onchange = () => { $('#partOctave').value = suggestOctave(song, instrument.value, part?.notes) }
  $('#partOctave').value = part?.octave ?? suggestOctave(song, instrument.value)
  $('#partForm').onsubmit = event => {
    event.preventDefault()
    change(() => {
      view.current = index
      song.parts[index] = { ...part, id: instrument.value, octave: Number($('#partOctave').value) }
    })
    closeDialog()
    setSettings(false)
  }
  if ($('#removePart')) $('#removePart').onclick = () => {
    change(() => {
      song.parts.splice(index, 1)
      if (song.parts.every(p => p.notes)) {
        song.notes = song.parts[0].notes
        delete song.parts[0].notes
      }
      if (index < view.current || view.current >= song.parts.length) view.current--
    })
    closeDialog()
  }
}

$('#parts').onclick = event => {
  const button = event.target.closest('button')
  if (!button) return
  if (button.hasAttribute('data-change')) return editPart(Number(button.dataset.change))
  view.current = Number(button.dataset.select)
  draw()
}
$('#addPart').onclick = () => editPart(song.parts.length)
$('#octDown').onclick = () => change(() => selected().octave--)
$('#octUp').onclick = () => change(() => selected().octave++)
$('#from').innerHTML = keyOptions
$('#from').onchange = event => change(() => {
  // 更正原調時，未轉調的作品保持原來的實音。大小調分開移調。
  if (song.from === song.to || keyList(song.from) !== keyList(event.target.value)) song.to = event.target.value
  song.from = event.target.value
})
$('#to').onchange = event => change(() => { song.to = event.target.value })
$('#meter').innerHTML = meterOptions
$('#meter').onchange = event => change(() => { song.meter = event.target.value })
$('#bpm').onchange = event => {
  if (event.target.checkValidity()) change(() => { song.bpm = event.target.valueAsNumber })
  else {
    event.target.value = song.bpm
    notify('速度請輸入 30 到 240 的整數。')
  }
}
$('#title').onclick = () => {
  dialog('修改曲名', '<form id="rename"><label>曲名<input id="newName" maxlength="80" required></label><button class="primary">套用</button></form>')
  $('#newName').value = song.title
  $('#newName').select()
  $('#rename').onsubmit = event => {
    event.preventDefault()
    const title = $('#newName').value.trim()
    if (!title) return
    change(() => { song.title = title })
    closeDialog()
  }
}
$('#reset').onclick = () => change(() => {
  song.to = song.from
  song.parts.forEach(p => { p.octave = suggestOctave(song, p.id, p.notes) })
  Object.assign(view, { current: 0, zoom: 100, numbers: true, group: false })
  notify('已還原原調、建議八度與預設檢視。')
})
$('#views').onclick = event => {
  const button = event.target.closest('button')
  if (!button) return
  view.group = button.dataset.view === 'group'
  draw()
  setSettings(false)
}
$('#numbers').onchange = event => { view.numbers = event.target.checked; draw() }
$('#smaller').onclick = () => { view.zoom -= 10; draw() }
$('#larger').onclick = () => { view.zoom += 10; draw() }
$('#zoom').onclick = () => { view.zoom = 100; draw() }
$('#expand').onclick = () => {
  const focus = document.body.classList.toggle('focus')
  $('#expand').innerHTML = icon(focus ? 'minimize' : 'maximize')
  $('#expand').title = focus ? '離開專注模式' : '專注模式'
  drawIcons()
}
function setSettings(open) {
  $('#settings').classList.toggle('open', open)
  $('#shade').hidden = !open
}
$('#openSettings').onclick = () => setSettings(true)
$('#done').onclick = $('#closeSettings').onclick = $('#shade').onclick = () => setSettings(false)
$('#close').onclick = closeDialog
document.addEventListener('keydown', event => {
  if ($('#dialog').open || event.target.matches('input,select')) return
  if ((event.key === 'PageUp' || event.key === 'PageDown') && !$('#pages').hidden && !$('#settings').classList.contains('open')) {
    event.preventDefault()
    turnPage(pageIndex + (event.key === 'PageUp' ? -1 : 1))
  }
  if (event.code === 'Space' && !event.target.matches('button')) {
    event.preventDefault()
    if (!event.repeat) $('#play').click()
  }
  if (event.key === 'Escape') {
    if ($('#settings').classList.contains('open')) setSettings(false)
    else if (document.body.classList.contains('focus')) $('#expand').click()
  }
  if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'z') {
    event.preventDefault()
    $(event.shiftKey ? '#redo' : '#undo').click()
  }
})

new ResizeObserver(() => drawWoods($('#woods'))).observe($('#woods'))
drawIcons()
document.fonts.ready.then(() => draw())
