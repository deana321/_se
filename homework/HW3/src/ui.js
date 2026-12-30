import {
  ArrowRight, AudioLines, Check, ChevronDown, ChevronLeft, ChevronRight, Download, Ellipsis, FileMusic, FileUp,
  FolderOpen, Layers, Maximize, Minimize, Minus, Music, Music2, Pause, PencilLine,
  Piano, Play, Plus, Printer, Redo2, Repeat, RotateCcw, Save, Share, SkipBack, SkipForward,
  SlidersHorizontal, Smartphone, Trash2, Undo2, Upload, Volume2, VolumeX, X, createIcons,
} from 'lucide'
import { keyName, keys, meters, minorKeys } from './music.js'

export const $ = selector => document.querySelector(selector)
export const icon = name => `<i data-lucide="${name}"></i>`
const icons = {
  ArrowRight, AudioLines, Check, ChevronDown, ChevronLeft, ChevronRight, Download, Ellipsis, FileMusic, FileUp,
  FolderOpen, Layers, Maximize, Minimize, Minus, Music, Music2, Pause, PencilLine,
  Piano, Play, Plus, Printer, Redo2, Repeat, RotateCcw, Save, Share, SkipBack, SkipForward,
  SlidersHorizontal, Smartphone, Trash2, Undo2, Upload, Volume2, VolumeX, X,
}
export function drawIcons() {
  createIcons({ icons, nameAttr: 'data-lucide' })
  for (const svg of document.querySelectorAll('svg[data-lucide]')) svg.removeAttribute('data-lucide')
}

export const options = (list, name = value => value) => list.map(value =>
  `<option value="${value}">${name(value)}</option>`).join('')
export const keyOptions = options([...keys, ...minorKeys], keyName)
export const meterOptions = options(Object.keys(meters))
export const closeDialog = () => $('#dialog').close()

export function dialog(title, html) {
  $('#dialogTitle').textContent = title
  $('#content').innerHTML = html
  drawIcons()
  if (!$('#dialog').open) $('#dialog').showModal()
}

let timer
export function notify(text) {
  clearTimeout(timer)
  $('#message').textContent = text
  $('#message').hidden = false
  timer = setTimeout(() => { $('#message').hidden = true }, 3600)
}
