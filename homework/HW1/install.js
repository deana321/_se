"use strict";

(() => {
  if (!window.isSecureContext || location.protocol === "file:") return;

  if ("serviceWorker" in navigator) {
    navigator.serviceWorker.register("./sw.js").catch(error => console.warn("無法啟用離線模式", error));
  }

  const standalone = matchMedia("(display-mode: standalone)");
  if (standalone.matches || navigator.standalone) return;

  const button = $("#install-app");
  const apple = /iPhone|iPad|iPod/.test(navigator.userAgent) ||
    (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  const android = /Android/.test(navigator.userAgent);
  let pending;
  button.hidden = !apple && !android;

  window.addEventListener("beforeinstallprompt", event => {
    event.preventDefault();
    pending = event;
    button.hidden = false;
  });
  window.addEventListener("appinstalled", () => {
    pending = null;
    button.hidden = true;
    toast("已安裝 FoodCurl");
  });

  function showInstructions() {
    const steps = apple ? `
      <li>用 <strong>Safari</strong> 開啟這個網址。</li>
      <li>點「分享」${icon("share")}，再選「加入主畫面」。若找不到分享，先點「•••」。</li>
      <li>若有「以 Web App 打開」選項，請開啟，再點「加入」。</li>` : `
      <li>用 <strong>Chrome</strong> 開啟這個網址。</li>
      <li>點右上角「⋮」，選「加到主畫面」或「安裝應用程式」。</li>
      <li>選擇「安裝」，再依畫面提示確認。</li>`;
    showPanel("安裝 FoodCurl", `<ol class="steps install-steps">${steps}</ol>
      <p class="journal-note">從 LINE 或其他 App 開啟時，請先在選單中選擇用外部瀏覽器開啟。</p>`);
  }

  button.addEventListener("click", async () => {
    if (!pending) return showInstructions();
    // 系統安裝提示只能由使用者點擊觸發一次。
    const prompt = pending;
    pending = null;
    try {
      await prompt.prompt();
      const choice = await prompt.userChoice;
      if (choice.outcome === "accepted" || (!apple && !android && !pending)) button.hidden = true;
    } catch {
      showInstructions();
    }
  });
})();
