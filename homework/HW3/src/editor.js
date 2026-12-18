import { partInfo, partNotes, spell } from './music.js'
import { $, closeDialog, dialog, drawIcons, icon, options } from './ui.js'

const lengths = {
  0.5: '三十二分音符',
  1: '十六分音符', 2: '八分音符', 3: '附點八分音符', 4: '四分音符',
  6: '附點四分音符', 8: '二分音符', 12: '附點二分音符', 16: '全音符',
}

export function editNote(song, index, partIndex, change) {
  const part = partInfo(song, song.parts[partIndex])
  const notes = partNotes(song, song.parts[partIndex])
  const note = notes[index]
  // 下拉選單顯示演奏者看到的音，value 始終是原調 MIDI，存回去不會移調兩次。
  const label = p => spell(p + part.written, part.key).label
  const pitches = [...note.pitches]
  const choices = Array.from({ length: 88 }, (_, i) => i + 21)
  const durations = Object.keys(lengths).map(Number).sort((a, b) => a - b)
  if (!lengths[note.ticks]) durations.push(note.ticks)
  dialog(`修譜 · 第 ${index + 1} 音`, `
    <div class="row between">
      <strong>${part.name}記譜音</strong>
      <button id="addPitch" class="link">${icon('plus')}加入音高</button>
    </div>
    <div id="pitches"></div>
    <label>時值<select id="duration">${options(durations, n => lengths[n] || `${n} 個十六分音符`)}</select></label>
    <p class="hint">${song.parts.filter(p => partNotes(song, p) === notes).length > 1 ? '調整後會同步到共用旋律的聲部。' : '只修改這個聲部。'}移除所有音高可改為休止符。</p>
    <div class="row actions edit-actions">
      <button class="danger" id="deleteNote">刪除</button>
      <button class="outline" id="insertNote">新增於後</button>
      <button class="primary" id="applyNote">套用</button>
    </div>`)
  $('#duration').value = note.ticks
  function drawPitches() {
    $('#addPitch').disabled = pitches.length >= 4
    $('#pitches').innerHTML = pitches.map((pitch, i) => `
      <div class="row pitch">
        <button class="icon outline" data-step="-1" title="降半音" ${pitch <= 21 ? 'disabled' : ''}>${icon('minus')}</button>
        <select aria-label="音高 ${i + 1}">${options(choices, label)}</select>
        <button class="icon outline" data-step="1" title="升半音" ${pitch >= 108 ? 'disabled' : ''}>${icon('plus')}</button>
        <button class="icon danger" title="移除音高">${icon('trash-2')}</button>
      </div>`).join('') || '<span>休止符</span>'
    drawIcons()
    document.querySelectorAll('.pitch').forEach((row, i) => {
      const select = row.querySelector('select')
      select.value = pitches[i]
      select.onchange = () => { pitches[i] = Number(select.value); drawPitches() }
      row.onclick = event => {
        const button = event.target.closest('button')
        if (!button) return
        if (button.dataset.step) pitches[i] += Number(button.dataset.step)
        else pitches.splice(i, 1)
        drawPitches()
      }
    })
  }
  drawPitches()
  $('#addPitch').onclick = () => {
    pitches.push(pitches.length ? Math.min(108, pitches.at(-1) + 4) : 60)
    drawPitches()
  }
  function apply(insert) {
    const value = { pitches: [...new Set(pitches)].sort((a,b) => a - b), ticks: Number($('#duration').value) }
    change(() => notes.splice(index + Number(insert), insert ? 0 : 1, value))
    closeDialog()
  }
  $('#insertNote').onclick = () => apply(true)
  $('#applyNote').onclick = () => apply(false)
  $('#deleteNote').onclick = () => {
    change(() => {
      if (notes.length === 1) notes[0] = { pitches: [], ticks: 4 }
      else notes.splice(index, 1)
    })
    closeDialog()
  }
}
