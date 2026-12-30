import { $, dialog, icon, notify } from './ui.js'

const ONLINE_URL = 'https://deana321.github.io/_se/homework/HW3/'
const standalone = matchMedia('(display-mode: standalone)')
const apple = /iPhone|iPad|iPod/.test(navigator.userAgent) ||
  (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
const android = /Android/.test(navigator.userAgent)
const button = $('#install')
let pending

if (import.meta.env.PROD && window.isSecureContext && location.protocol !== 'file:' && 'serviceWorker' in navigator) {
  navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' }).catch(error => console.warn('無法啟用離線模式', error))
}

if (!standalone.matches && !navigator.standalone) {
  button.hidden = !apple && !android
  window.addEventListener('beforeinstallprompt', event => {
    event.preventDefault()
    pending = event
    button.hidden = false
  })
  window.addEventListener('appinstalled', () => {
    pending = null
    button.hidden = true
    notify('已安裝木音合譜')
  })
  button.addEventListener('click', async () => {
    if (!pending) return showInstructions()
    const prompt = pending
    pending = null
    try {
      await prompt.prompt()
      const choice = await prompt.userChoice
      if (choice.outcome === 'accepted' || (!apple && !android)) button.hidden = true
    } catch {
      showInstructions()
    }
  })
}

function showInstructions() {
  const local = !window.isSecureContext
  const notice = local
    ? `<p class="hint">目前開啟的是本機或區網網址，瀏覽器不允許從這裡安裝。請改用線上版：<a href="${ONLINE_URL}">${ONLINE_URL}</a></p>`
    : ''
  const steps = apple ? `
    <li>用 <strong>Safari</strong> 開啟這個網址。</li>
    <li>點「分享」${icon('share')}，再選「加入主畫面」。</li>
    <li>若有「以 Web App 打開」選項，請開啟，再點「加入」。</li>` : `
    <li>用 <strong>Chrome</strong> 開啟這個網址。</li>
    <li>點右上角「⋮」，選「安裝應用程式」或「加到主畫面」。</li>
    <li>選擇「安裝」，再依畫面提示確認。</li>`
  dialog('安裝木音合譜', `${notice}<ol class="install-steps">${steps}</ol>
    <p class="hint">從 LINE 或其他 App 開啟時，請先在選單中選擇用外部瀏覽器開啟。</p>`)
}
