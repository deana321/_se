import { newSong } from './music.js'
import { $, closeDialog, dialog, keyOptions, meterOptions, notify } from './ui.js'

// decodeAudioData 會自動重取樣到所屬 context 的頻率。保留聲道給原音播放，
// 只把合成單聲道的副本移交 Worker，避免原音的 ArrayBuffer 被移走。
export async function decodeRecording(file) {
  const context = new OfflineAudioContext(1, 1, 22050)
  try {
    return await context.decodeAudioData(await file.arrayBuffer())
  } catch {
    throw new Error('瀏覽器無法解碼這個音檔，請改試 WAV 或 MP3。')
  }
}

function mono(buffer) {
  const samples = new Float32Array(buffer.length)
  for (let ch = 0; ch < buffer.numberOfChannels; ch++) {
    const data = buffer.getChannelData(ch)
    for (let i = 0; i < data.length; i++) samples[i] += data[i] / buffer.numberOfChannels
  }
  return samples
}

export function upload(song, onResult, scoreControls) {
  dialog('匯入檔案', `
    ${scoreControls}
    <form id="analyze">
      <h3>音檔辨識</h3>
      <label>WAV、MP3、M4A、AAC、OGG、FLAC、WebM、Opus<input id="file" type="file" accept="audio/*,.wav,.mp3,.m4a,.aac,.ogg,.flac,.webm,.opus" required></label>
      <label>辨識方式<select id="mode">
        <option value="single">單音旋律 · 長笛、管樂獨奏</option>
        <option value="melody">樂器主旋律 · 含伴奏的錄音</option>
        <option value="chords">保留多音 · 鋼琴、吉他和弦</option>
      </select></label>
      <label>錄音原調<select id="recordKey">${keyOptions}</select></label>
      <div class="fields">
        <label>速度 (BPM)<input type="number" min="30" max="240" id="recordBpm" required></label>
        <label>拍號<select id="recordMeter">${meterOptions}</select></label>
      </div>
      <p class="hint">音訊在本機分析，支援格式依瀏覽器而定。請填演奏時的速度，辨識結果會對齊到十六分音符。</p>
      <button class="primary" id="startAnalysis">開始辨識</button>
    </form>
    <div id="analysis" hidden>
      <p id="analysisStatus" role="status"></p><progress max="1"></progress>
      <button class="outline" id="cancelAnalysis">取消辨識</button>
    </div>
    <p role="alert" class="danger" id="analysisError" hidden></p>`)
  $('#recordKey').value = song.from
  $('#recordBpm').value = song.bpm
  $('#recordMeter').value = song.meter
  const form = $('#analyze')
  const status = $('#analysisStatus')
  const error = $('#analysisError')
  const progress = $('#analysis progress')
  let worker, cancelled = false
  $('#cancelAnalysis').onclick = closeDialog
  $('#dialog').addEventListener('close', () => {
    cancelled = true
    worker?.terminate()
  }, { once: true })
  function fail(message) {
    worker?.terminate()
    form.hidden = false
    $('#analysis').hidden = true
    error.textContent = message
    error.hidden = false
  }
  form.onsubmit = async event => {
    event.preventDefault()
    const file = $('#file').files[0]
    const mode = $('#mode').value
    const key = $('#recordKey').value
    const bpm = $('#recordBpm').valueAsNumber
    const meter = $('#recordMeter').value
    error.hidden = form.hidden = true
    $('#analysis').hidden = false
    progress.removeAttribute('value')
    status.textContent = '正在解碼錄音…'
    try {
      const buffer = await decodeRecording(file)
      if (cancelled) return
      const samples = mono(buffer)
      status.textContent = mode === 'single' ? '正在分析音高…' : '正在載入多音模型…'
      worker = new Worker(new URL('./analyze.worker.js', import.meta.url), { type: 'module' })
      worker.onerror = () => fail('無法啟動背景辨識，請重新整理後再試。')
      worker.onmessage = ({ data }) => {
        if (data.error) return fail(data.error)
        if (data.result) {
          const { notes, offset } = data.result
          const title = file.name.replace(/\.[^.]+$/, '').trim().slice(0, 80) || '未命名樂曲'
          closeDialog()
          onResult(newSong(title, notes, key, bpm, meter), { file, buffer, offset, bpm })
          notify(`辨識完成，共 ${notes.length} 個事件。點選音符即可修譜。`)
          return
        }
        progress.value = data.progress
        status.textContent = `正在辨識音符… ${Math.round(data.progress * 100)}%`
      }
      worker.postMessage({ samples, mode, bpm }, [samples.buffer])
    } catch (exception) {
      if (!cancelled) fail(exception.message)
    }
  }
}
