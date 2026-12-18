import { instruments, keyList, meters, totalTicks } from './music.js'
import { decodeRecording } from './recording.js'

// IndexedDB 可直接儲存 Blob，原音只在匯出 JSON 時轉為文字。
function runStore(mode, operation) {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open('muyin', 1)
    request.onupgradeneeded = () => request.result.createObjectStore('projects', { autoIncrement: true, keyPath: 'id' })
    request.onerror = () => reject(request.error)
    request.onsuccess = () => {
      const db = request.result
      const tx = db.transaction('projects', mode)
      const result = operation(tx.objectStore('projects'))
      tx.oncomplete = () => resolve(result.result)
      tx.onabort = () => reject(tx.error)
      db.close()
    }
  })
}

export const listProjects = () => runStore('readonly', store => store.getAll())
export const removeProject = id => runStore('readwrite', store => store.delete(id))
export const saveProject = project => runStore('readwrite', store => store.put(project))

export function makeProject(song, view, recording, id) {
  const project = { version: 1, updated: Date.now(), song, view: { ...view } }
  if (id) project.id = id
  if (recording) {
    const { offset, bpm, file } = recording
    project.audio = { offset, bpm, file }
  }
  return project
}

const between = (n, min, max) => Number.isInteger(n) && n >= min && n <= max
const validTempo = n => between(n, 30, 240)
const invalid = () => { throw new Error('作品檔格式不正確，請選擇由木音合譜匯出的 JSON 檔。') }

// 在排譜前檢查小節長度、音高與索引；只取程式需要的資料欄位。
export function validateProject(data) {
  if (data?.version !== 1 || !data.song) invalid()
  const { title, notes, parts, from, to, bpm, meter } = data.song
  if (typeof title !== 'string' || !title.trim() || title.length > 80 || !validTempo(bpm)
    || typeof meter !== 'string' || !Object.hasOwn(meters, meter) || typeof from !== 'string'
    || !keyList(from).includes(from) || !keyList(from).includes(to)) invalid()
  if (!Array.isArray(parts) || !parts.length || !parts.every(p => typeof p?.id === 'string'
    && Object.hasOwn(instruments, p.id) && between(p.octave, -3, 3))) invalid()
  const validNotes = list => Array.isArray(list) && list.length && list.every(n => typeof n?.ticks === 'number'
    && between(n.ticks * 2, 1, 200000) && Array.isArray(n.pitches) && n.pitches.length <= 4
    && n.pitches.every(p => between(p, 21, 108)))
  if (!validNotes(notes) || parts.some(p => p.notes !== undefined && !validNotes(p.notes))) invalid()
  if (totalTicks(data.song) > 100000) invalid()
  const { group, current, zoom, numbers } = data.view ?? {}
  const view = {
    current: between(current, 0, parts.length - 1) ? current : 0, group: group === true,
    numbers: numbers !== false, zoom: between(zoom, 70, 150) && zoom % 10 === 0 ? zoom : 100,
  }
  return { song: { title, notes, parts, from, to, bpm, meter }, view }
}

function fileAsText(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(reader.result.split(',')[1])
    reader.onerror = () => reject(reader.error)
    reader.readAsDataURL(file)
  })
}

export async function exportProject(project) {
  if (project.audio) {
    project.audio.base64 = await fileAsText(project.audio.file)
    delete project.audio.file
  }
  const blob = new Blob([JSON.stringify(project)], { type: 'application/json' })
  download(blob, `${project.song.title}.muyin.json`)
}

export function download(blob, filename) {
  const link = document.createElement('a')
  link.download = filename
  link.href = URL.createObjectURL(blob)
  link.click()
  setTimeout(() => URL.revokeObjectURL(link.href), 30000)
}

export async function readProject(data) {
  const project = validateProject(data)
  if (data.audio) {
    const { bpm, offset, base64 } = data.audio
    if (!validTempo(bpm) || !Number.isFinite(offset) || offset < 0) invalid()
    let file = data.audio.file
    if (!(file instanceof Blob)) {
      if (typeof base64 !== 'string') invalid()
      file = new Blob([Uint8Array.from(atob(base64), c => c.charCodeAt(0))])
    }
    const buffer = await decodeRecording(file)
    if (offset >= buffer.duration) invalid()
    project.recording = { bpm, offset, file, buffer }
  }
  return project
}
