import { strFromU8, unzipSync } from 'fflate'

export const text = (node, selector) => node?.querySelector(selector)?.textContent.trim()

export function parseXml(bytes) {
  const doc = new DOMParser().parseFromString(strFromU8(bytes), 'application/xml')
  if (doc.querySelector('parsererror')) throw new Error('樂譜 XML 內容不完整。')
  return doc
}

// MXL 和 MSCZ 都是 ZIP。MuseScore 4 的清單也列出樣式、縮圖和分譜，不能直接選第一項。
export function unpackScore(bytes, format) {
  const extension = format === 'MSCZ' ? /\.mscx$/i : /\.(musicxml|xml)$/i
  const manifest = 'META-INF/container.xml'
  let size = 0
  const entries = unzipSync(bytes, { filter(file) {
    if (file.name !== manifest && !extension.test(file.name)) return false
    size += file.originalSize
    if (size > 32000000) throw new Error('解壓縮後的樂譜過大。')
    return true
  } })
  const roots = entries[manifest] ? parseXml(entries[manifest]).querySelectorAll('rootfile') : []
  const paths = [...roots].map(root => root.getAttribute('full-path')).filter(path => path && entries[path] && extension.test(path))
  const path = paths.find(name => !name.includes('/')) ?? paths[0]
    ?? Object.keys(entries).find(name => !name.includes('/') && extension.test(name))
  if (!path) throw new Error(`找不到 ${format} 內的樂譜。`)
  return parseXml(entries[path])
}
