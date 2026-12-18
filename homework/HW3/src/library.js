import { demo, instruments, keyName } from './music.js'
import { download, exportProject, listProjects, makeProject, readProject, removeProject, saveProject } from './projects.js'
import { upload } from './recording.js'
import { writeWav } from './player.js'
import { $, closeDialog, dialog, drawIcons, icon, notify } from './ui.js'

function showError(text) {
  $('#fileError').textContent = text
  $('#fileError').hidden = false
}
const errorBox = '<p id="fileError" role="alert" class="danger" hidden></p>'

export function save({ song, view, recording, projectId }, onSaved) {
  dialog('儲存作品', `
    <form id="saveForm">
      <label>曲名<input id="saveTitle" required maxlength="80"></label>
      <p class="hint">樂譜${recording ? '、錄音' : ''}與聲部設定將儲存在這個瀏覽器。跨裝置使用請匯出作品檔。</p>
      ${projectId ? '<label class="row"><input type="checkbox" id="copy">另存為新作品</label>' : ''}
      <button class="primary">儲存到本機</button>
    </form>${errorBox}`)
  $('#saveTitle').value = song.title
  $('#saveForm').onsubmit = async event => {
    event.preventDefault()
    const title = $('#saveTitle').value.trim()
    if (!title) return showError('請輸入曲名。')
    const button = $('#saveForm button')
    button.disabled = true
    try {
      const project = makeProject({ ...song, title }, view, recording, $('#copy')?.checked ? null : projectId)
      const id = await saveProject(project)
      onSaved(title, id)
      closeDialog()
      notify('已儲存，可從「我的作品」重新開啟。')
    } catch {
      button.disabled = false
      showError('本機儲存失敗，請確認瀏覽器儲存空間，或改用匯出作品檔。')
    }
  }
}

function importButton(mayReplace, openSong) {
  const input = $('#importFile')
  for (const button of document.querySelectorAll('#content [data-accept]')) {
    button.onclick = () => {
      input.accept = button.dataset.accept
      input.click()
    }
  }
  input.onchange = async event => {
    const file = event.target.files[0]
    event.target.value = ''
    if (!file || !mayReplace()) return
    const ext = file.name.split('.').pop().toLowerCase()
    const title = file.name.replace(/\.[^.]+$/, '')
    $('#fileError').hidden = true
    try {
      let song, recording, view
      if (ext === 'json' || !file.name.includes('.')) {
        const project = await readProject(JSON.parse(await file.text()))
        song = project.song
        recording = project.recording
        view = project.view
      } else if (ext === 'mid' || ext === 'midi') {
        const { readMidi } = await import('./midi.js')
        song = readMidi(new Uint8Array(await file.arrayBuffer()), title)
      } else if (['musicxml', 'xml', 'mxl'].includes(ext)) {
        const { readMusicXML } = await import('./musicxml.js')
        song = readMusicXML(new Uint8Array(await file.arrayBuffer()), title, ext === 'mxl')
      } else if (ext === 'mscz' || ext === 'mscx') {
        const { readMuseScore } = await import('./musescore.js')
        song = readMuseScore(new Uint8Array(await file.arrayBuffer()), title, ext === 'mscz')
      } else throw new Error('請選擇 MuseScore、MIDI、MusicXML 或木音合譜 JSON 作品檔。')
      if (!input.isConnected || !$('#dialog').open) return
      closeDialog()
      openSong(song, recording, null, view)
      notify(`已匯入〈${song.title}〉。點「儲存」即可保留在本機。`)
    } catch (error) {
      if (input.isConnected) showError(error?.constructor === Error ? error.message : '無法讀取檔案，請確認格式與內容是否完整。')
    }
  }
}

const formats = '.json,.mid,.midi,.musicxml,.xml,.mxl,.mscz,.mscx'
const picker = `<input hidden id="importFile" type="file" accept="${formats}">`
const importControls = `${picker}
  <div class="file-options">
    <h3>樂譜與作品</h3>
    <div class="formats">
      <button class="outline" data-accept=".mscz,.mscx">MuseScore<small>.mscz / .mscx</small></button>
      <button class="outline" data-accept=".mid,.midi">MIDI<small>.mid / .midi</small></button>
      <button class="outline" data-accept=".musicxml,.xml,.mxl">MusicXML<small>.musicxml / .xml / .mxl</small></button>
      <button class="outline" id="import" data-accept=".json">木音作品<small>.json</small></button>
    </div>
  </div>${errorBox}`

export function importFiles(song, openSong) {
  upload(song, openSong, importControls)
  importButton(() => true, openSong)
}

export function exchange({ song, view, recording }, mayReplace, openSong) {
  const parts = view.group ? song.parts : [song.parts[view.current]]
  const scope = view.group ? `合奏總譜 · ${parts.length} 聲部` : `${instruments[parts[0].id].name} · 個別譜`
  dialog('匯出檔案', `
    <div class="file-options">
      <h3>${scope}</h3>
      <div class="formats">
        <button class="outline" data-format="mid">MIDI<small>演奏音軌 · .mid</small></button>
        <button class="outline" data-format="wav">WAV<small>譜面合成音訊 · .wav</small></button>
        <button class="outline" data-format="musicxml">MusicXML<small>編輯樂譜 · .musicxml</small></button>
        <button class="outline" data-format="mxl">壓縮 MusicXML<small>壓縮樂譜 · .mxl</small></button>
        <button class="outline" data-format="pdf">PDF / 列印<small>列印時選「另存為 PDF」</small></button>
        ${recording ? '<button class="outline" data-format="audio">原始錄音<small>保留上傳的音檔格式</small></button>' : ''}
      </div>
    </div>
    <div class="file-options">
    <h3>完整作品</h3>
    <p class="hint">保留所有聲部與設定，換裝置後可繼續修譜。</p>
    ${recording ? '<label class="row"><input id="withAudio" type="checkbox" checked>一併匯出原始錄音（檔案較大）</label>' : ''}
    <button id="export" class="primary" data-format="json">${icon('download')}匯出木音作品 (.json)</button>
    </div>
    ${picker}<button class="link" data-accept="${formats}">${icon('file-up')}匯入樂譜或作品</button>${errorBox}`)
  for (const button of document.querySelectorAll('#content [data-format]')) {
    button.onclick = async () => {
      const format = button.dataset.format
      if (format === 'pdf') {
        closeDialog()
        window.print()
        return
      }
      const label = button.innerHTML
      button.disabled = true
      button.textContent = '正在匯出…'
      try {
        const filename = `${song.title}.${format}`
        if (format === 'json') {
          await exportProject(makeProject(song, view, $('#withAudio')?.checked ? recording : null))
        } else if (format === 'audio') {
          download(recording.file, recording.file.name || `${song.title}.${recording.file.type.split('/')[1] || 'audio'}`)
        } else if (format === 'wav') {
          download(new Blob([await writeWav(song, view)], { type: 'audio/wav' }), filename)
        } else if (format === 'mid') {
          const { writeMidi } = await import('./midi.js')
          download(new Blob([writeMidi(song, parts)], { type: 'audio/midi' }), filename)
        } else {
          const { writeMusicXML } = await import('./musicxml.js')
          const type = format === 'mxl' ? 'application/vnd.recordare.musicxml' : 'application/vnd.recordare.musicxml+xml'
          download(new Blob([writeMusicXML(song, parts, format === 'mxl')], { type }), filename)
        }
        if (button.isConnected) closeDialog()
      } catch (error) {
        button.disabled = false
        button.innerHTML = label
        if (button.isConnected) showError(error.message || '匯出失敗，請改試其他檔案格式。')
      }
    }
  }
  importButton(mayReplace, openSong)
}

export async function library(mayReplace, openSong, onRemove) {
  const sample = demo()
  dialog('我的作品', `
    <div id="projects"></div>
    <button class="outline" id="sample">${icon('file-music')}開啟範例曲〈${sample.title}〉</button>
    ${importControls}`)
  importButton(mayReplace, openSong)
  $('#sample').onclick = () => {
    if (!mayReplace()) return
    closeDialog()
    openSong(sample)
  }
  const container = $('#projects')
  try {
    const projects = await listProjects()
    if (!projects.length) container.textContent = '還沒有儲存作品。'
    for (const project of projects.sort((a, b) => b.updated - a.updated)) {
      const row = document.createElement('div')
      row.className = 'row project'
      row.innerHTML = `<button class="open-project"><span></span><small></small></button>
        <button class="icon danger" title="刪除作品">${icon('trash-2')}</button>`
      row.querySelector('span').textContent = project.song.title
      row.querySelector('small').textContent = `${keyName(project.song.to)} · ${project.song.bpm} BPM · ${new Date(project.updated).toLocaleString('zh-TW')}`
      row.querySelector('.open-project').onclick = async () => {
        if (!mayReplace()) return
        try {
          const { song, recording, view } = await readProject(project)
          closeDialog()
          openSong(song, recording, project.id, view)
        } catch { showError('作品無法讀取，請試著重新匯入備份。') }
      }
      row.querySelector('.danger').onclick = async () => {
        if (!confirm(`確定刪除本機作品〈${project.song.title}〉？`)) return
        try {
          await removeProject(project.id)
          row.remove()
          onRemove(project.id)
          if (!container.children.length) container.textContent = '還沒有儲存作品。'
        } catch { showError('刪除失敗，請稍後再試。') }
      }
      container.append(row)
    }
    drawIcons()
  } catch { showError('無法存取這個瀏覽器的本機作品。') }
}
