import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import DesktopIcon, { type DeskIcon } from "../components/desktop/DesktopIcon";
import RetroWindow from "../components/desktop/RetroWindow";
import Taskbar from "../components/desktop/Taskbar";
import { useWindowManager } from "../components/desktop/useWindowManager";
import { BezelDeco, GlitterTitle, ScatteredStickers, StickerStrip } from "../components/deco/Stickers";
import PageView from "../components/reader/PageView";
import { api, type TemplateMeta } from "../lib/api";
import { describeTemplate, layoutLine } from "../lib/templateMeta";

const ICONS: DeskIcon[] = [
  { id: "welcome", title: "Welcome", art: "welcome", subtitle: "歡迎光臨" },
  { id: "about", title: "About", art: "about", subtitle: "本站介紹" },
  { id: "diary", title: "My Diary", art: "diary", subtitle: "🔒要密碼" },
  { id: "templates", title: "Templates", art: "folder", subtitle: "6款表紙" },
  { id: "gallery", title: "Gallery", art: "gallery", subtitle: "試作品" },
];

function useVisitorCount() {
  const [n, setN] = useState(0);
  useEffect(() => {
    try {
      const base = 10266;
      const v = Number(localStorage.getItem("la-visits") ?? "0");
      const next = v > 0 ? v + 1 : base;
      localStorage.setItem("la-visits", String(next));
      setN(next);
    } catch {
      setN(10266);
    }
  }, []);
  return String(n).padStart(6, "0");
}

export default function PublicDesktop() {
  const nav = useNavigate();
  const screenRef = useRef<HTMLDivElement>(null);
  const [crt, setCrt] = useState(true);
  const visits = useVisitorCount();

  const getBounds = useCallback(
    () => ({
      w: screenRef.current?.clientWidth ?? 800,
      h: screenRef.current?.clientHeight ?? 600,
    }),
    [],
  );
  const { wins, open, close, focus, toggleMin, toggleMax, move } = useWindowManager(
    ICONS.map((i) => ({ id: i.id, title: i.title, art: i.art })),
    getBounds,
  );
  const [templates, setTemplates] = useState<TemplateMeta[]>([]);

  useEffect(() => {
    api.templates().then((r) => setTemplates(r.templates)).catch(() => setTemplates([]));
  }, []);

  return (
    <div className="bg-checker relative min-h-screen w-full">
      <ScatteredStickers />
      {/* 整層奶油霧：糊掉格子布＋粉紫光斑（電腦本身保持清晰） */}
      <div className="pointer-events-none absolute inset-0 z-[1]" aria-hidden>
        <div className="absolute inset-0 bg-white/30 backdrop-blur-[2px]" />
        <div className="absolute -left-24 top-1/4 h-96 w-96 rounded-full bg-[#f9a8c9]/50 blur-[90px]" />
        <div className="absolute -right-24 top-1/2 h-[28rem] w-[28rem] rounded-full bg-[#c9b6e4]/50 blur-[90px]" />
        <div className="absolute bottom-0 left-1/3 h-80 w-[36rem] rounded-full bg-[#fff3c4]/60 blur-[100px]" />
        <div className="absolute left-1/4 top-0 h-72 w-72 rounded-full bg-white/70 blur-[70px]" />
      </div>
      <div className="relative z-[6] mx-auto flex min-h-screen w-full max-w-5xl flex-col items-center px-2 py-3 sm:px-6 sm:py-5">
        {/* 跑馬燈 */}
        <div className="win98 w-full rounded-[3px] p-[3px]">
          <div className="overflow-hidden border-2 border-[#3a3342] bg-[#3a3342] py-1 text-[#ffd9e8]">
            <span className="animate-marquee font-pixel text-[12px] sm:text-[13px]">
              {[0, 1].map((k) => (
                <span key={k} className="pr-8">
                  ⋆｡‧˚ʚ 歡迎光臨 Life Atelier 個人生活設計室 ɞ˚‧｡⋆ 韓系Y2K ✧ 古早味電腦桌面 ✧ 本站只有一位主人・不開放註冊 ✧ 建議使用電腦瀏覽效果最佳 ⋆｡‧˚ʚ♡ɞ˚‧｡⋆
                </span>
              ))}
            </span>
          </div>
        </div>

        {/* ===== 整台復古電腦 ===== */}
        <GlitterTitle />
        <div className="mt-2 w-full sm:mt-3">
          {/* 螢幕外框 */}
          <div
            className="relative rounded-2xl p-2 sm:p-4"
            style={{
              background: "linear-gradient(160deg, #fbd9e8 0%, #e9b9d0 45%, #c9b6e4 100%)",
              border: "3px solid",
              borderColor: "#ffffff #655b70 #655b70 #ffffff",
              boxShadow: "inset 2px 2px 0 #ffe9f2, inset -2px -2px 0 #a78fc4, 8px 8px 0 rgba(101,91,112,0.3)",
            }}
          >
            <BezelDeco />
            {/* 上排：品牌＋指示燈 */}
            <div className="flex items-center gap-2 px-1 pb-2">
              <span className="bevel-in font-pixel px-2 py-[1px] text-[11px] font-bold text-[#655b70]">
                LifeTronic ✧ 2000
              </span>
              <span className="flex-1" />
              <span className="flex items-center gap-1 text-[10px] font-bold text-[#655b70]">
                <span className="inline-block h-2 w-2 rounded-full bg-[#37c34a] shadow-[0_0_4px_#37c34a]" /> POWER
              </span>
              <span className="blink flex items-center gap-1 text-[10px] font-bold text-[#655b70]">
                <span className="inline-block h-2 w-2 rounded-full bg-[#e75480]" /> HDD
              </span>
            </div>

            {/* 螢幕 */}
            <div className="rounded-lg bg-[#3a3342] p-1.5 sm:p-2" style={{ boxShadow: "inset 2px 2px 6px #000" }}>
              <div
                ref={screenRef}
                className="screen-wallpaper relative aspect-[4/3] w-full overflow-hidden rounded-[2px] sm:aspect-[16/10]"
              >
                {/* 桌面圖示 */}
                <div className="absolute left-1.5 top-1.5 z-[5] flex flex-row flex-wrap gap-0.5 sm:left-2 sm:top-2 sm:flex-col sm:gap-1.5">
                  {ICONS.map((icon) => (
                    <DesktopIcon key={icon.id} icon={icon} onOpen={() => open(icon.id)} />
                  ))}
                </div>

                {/* 視窗 */}
                {wins.map((w) => (
                  <RetroWindow
                    key={w.id}
                    win={w}
                    onFocus={() => focus(w.id)}
                    onClose={() => close(w.id)}
                    onMin={() => toggleMin(w.id)}
                    onMax={() => toggleMax(w.id)}
                    onMove={(x, y) => move(w.id, x, y)}
                    status={
                      w.id === "templates"
                        ? `共 ${templates.length || 6} 種模板・登入後可建立手帳`
                        : w.id === "gallery"
                          ? "試作品 4 件・私人手帳不公開"
                          : "Life Atelier・個人生活設計室"
                    }
                  >
                    {w.id === "welcome" && <WelcomeBody onOpen={open} />}
                    {w.id === "about" && <AboutBody />}
                    {w.id === "diary" && <DiaryGate onLogin={() => nav("/login")} />}
                    {w.id === "templates" && <TemplatesBody server={templates} />}
                    {w.id === "gallery" && <GalleryBody />}
                  </RetroWindow>
                ))}

                {/* CRT 效果（可關） */}
                {crt && (
                  <>
                    <div className="crt-overlay crt-flicker pointer-events-none absolute inset-0 z-[900]" />
                    <div className="crt-vignette pointer-events-none absolute inset-0 z-[901]" />
                  </>
                )}

                <Taskbar
                  wins={wins}
                  icons={ICONS}
                  onOpen={open}
                  onToggle={(id) => (wins.find((w) => w.id === id)?.minimized ? open(id) : toggleMin(id))}
                />
              </div>
            </div>

            {/* 下排：電源鍵＋銘牌 */}
            <div className="flex items-center gap-2 px-1 pt-2">
              <button
                onClick={() => setCrt((v) => !v)}
                title="切換 CRT 螢幕效果"
                className="flex h-8 w-8 items-center justify-center rounded-full border-2 border-[#655b70] bg-gradient-to-b from-white to-[#e9b9d0] text-sm shadow"
              >
                ⏻
              </button>
              <span className="font-pixel text-[11px] font-bold text-[#655b70]">
                {crt ? "CRT・ON" : "CRT・OFF"}（按電源鍵切換掃描線）
              </span>
              <span className="flex-1" />
              <span className="bevel-in font-pixel px-2 py-[1px] text-[11px] text-[#655b70]">★ ATF-2000 ★</span>
            </div>
          </div>

          {/* 底座＋鍵盤（裝飾） */}
          <div className="mx-auto h-3 w-40 bg-gradient-to-b from-[#e9b9d0] to-[#a78fc4] sm:w-56" style={{ clipPath: "polygon(8% 0, 92% 0, 100% 100%, 0 100%)" }} />
          <div
            className="mx-auto w-64 rounded-b-2xl py-1 text-center sm:w-96"
            style={{
              background: "linear-gradient(#fbd9e8, #c9b6e4)",
              border: "3px solid",
              borderColor: "#ffffff #655b70 #655b70 #ffffff",
            }}
          />
          <div className="mx-auto mt-2 hidden w-full max-w-2xl grid-cols-[repeat(20,1fr)] gap-[3px] rounded-lg border-2 border-white bg-[#f3d3e2] p-2 shadow sm:grid" aria-hidden>
            {Array.from({ length: 60 }).map((_, i) => (
              <span key={i} className="bevel-btn h-5 rounded-[3px]" />
            ))}
          </div>
        </div>

        {/* 頁尾：貼紙條＋計數器 */}
        <div className="mt-3 w-full">
          <StickerStrip />
        </div>
        <footer className="win98 mt-2 flex w-full flex-col items-center gap-1 rounded-[3px] p-2 text-center sm:flex-row sm:justify-between sm:px-4">
          <span className="font-pixel text-[11px] text-[#655b70]">｡･ﾟ♡ since 2000 ♡ﾟ･｡</span>
          <span className="well font-pixel px-2 py-[1px] text-[12px] tracking-[0.2em] text-[#3a3342]">
            你是第 {visits} 位訪客
          </span>
          <span className="font-pixel text-[11px] text-[#655b70]">best viewed 1024×768 ✧ IE6.0</span>
        </footer>

        {/* 漂浮拍立得（桌機裝飾） */}
        <div className="pointer-events-none fixed left-4 top-1/3 hidden w-32 rotate-[-8deg] rounded-md border-4 border-white bg-white pb-4 shadow-xl xl:block floaty" style={{ "--rot": "-8deg" } as React.CSSProperties}>
          <div className="flex h-24 items-center justify-center bg-gradient-to-br from-[#f8dce8] to-[#c9b6e4]"><span className="sticker-soft text-4xl">🌷</span></div>
          <p className="font-pixel pt-1 text-center text-[10px]">봄_spring♡</p>
          <div className="tape absolute -top-3 left-1/2 h-5 w-16 -translate-x-1/2 -rotate-3" />
        </div>
        <div className="pointer-events-none fixed right-4 top-1/4 hidden w-32 rotate-[7deg] rounded-md border-4 border-white bg-white pb-4 shadow-xl xl:block floaty" style={{ "--rot": "7deg", animationDelay: "1.2s" } as React.CSSProperties}>
          <div className="flex h-24 items-center justify-center bg-gradient-to-br from-[#e8ddf8] to-[#e9b9d0]"><span className="sticker-soft text-4xl">💿</span></div>
          <p className="font-pixel pt-1 text-center text-[10px]">사랑_mix.cd♡</p>
          <div className="tape absolute -top-3 left-1/2 h-5 w-16 -translate-x-1/2 rotate-3" />
        </div>
      </div>
    </div>
  );
}

/* ---------- 視窗內容 ---------- */

function WelcomeBody({ onOpen }: { onOpen: (id: string) => void }) {
  return (
    <div className="space-y-2">
      <div className="tape mx-auto h-4 w-28 -rotate-2" />
      <p className="font-pixel text-center text-[15px] font-bold text-[#e75480]">｡‧˚ʚ 歡迎光臨 ɞ˚‧｡</p>
      <p>這裡是 <b>Life Atelier（個人生活設計室）</b>，一台只屬於一位主人的粉紫色小電腦：韓系Y2K × 古早味桌面 × 實體電子手帳。</p>
      <div className="grid grid-cols-2 gap-2">
        <button onClick={() => onOpen("about")} className="bevel-btn rounded-[3px] p-2 text-left text-[12px] font-bold">🖥 本站介紹<br /><span className="font-normal">先認識這個小世界</span></button>
        <button onClick={() => onOpen("templates")} className="bevel-btn rounded-[3px] p-2 text-left text-[12px] font-bold">📁 手帳模板<br /><span className="font-normal">6款表紙任你選</span></button>
      </div>
      <p className="well px-2 py-1 text-[11px]">♡ 公開區免登入。私人手帳要密碼，這裡只放試作品，不會公開主人的照片日記喔。</p>
    </div>
  );
}

function AboutBody() {
  return (
    <div className="space-y-2">
      <p className="font-pixel text-[14px] font-bold text-[#e75480]">■ 本站介紹.txt</p>
      <p><b>Life Atelier</b> 是可以真的部署到 Cloudflare Workers 的個人電子手帳網站。</p>
      <div className="well space-y-0.5 px-2 py-1 font-pixel text-[12px]">
        <p>■ 配備一覽 ■</p>
        <p>前端：React+TS+Vite+Tailwind</p>
        <p>後端：Cloudflare Workers</p>
        <p>資料：D1＋R2（照片鎖在保險箱）</p>
        <p>色號：#F8DCE8 × #E8DDF8</p>
      </div>
      <p className="text-[11px]">V1：這台電腦會開窗了 ⋆ V2起加入登入和私人桌面。</p>
    </div>
  );
}

function DiaryGate({ onLogin }: { onLogin: () => void }) {
  return (
    <div className="flex flex-col items-center gap-2 py-3 text-center">
      <p className="font-pixel text-[13px] font-bold">🔒 需要密碼 🔒</p>
      <p className="text-[12px]">My Diary 是主人的私人磁碟，<br />不開放註冊，訪客止步。</p>
      <button onClick={onLogin} className="bevel-btn font-pixel rounded-[3px] px-5 py-1.5 text-[13px] font-bold text-[#e75480]">登入 →</button>
      <p className="text-[11px] text-[#655b70]">（帳密只有主人才知道）</p>
    </div>
  );
}

const FALLBACK_T = [
  { id: "daily", name: "Daily Diary", description: "每日日記・一天一頁小確幸" },
  { id: "weekly", name: "Weekly Journal", description: "生活週記・一週回顧" },
  { id: "monthly", name: "Monthly Memories", description: "月度回憶・珍珠時刻" },
  { id: "photo", name: "Photo Diary", description: "照片日記・拍立得拼貼" },
  { id: "travel", name: "Travel Journal", description: "旅行手帳・車票地圖碎片" },
  { id: "special", name: "Special Moments", description: "特別紀念・生日節日" },
];

function TemplatesBody({ server }: { server: TemplateMeta[] }) {
  const list: TemplateMeta[] = server.length > 0 ? server : FALLBACK_T.map((t) => ({ ...t, cover_preview: "", default_content: '{"version":1,"background":"blank","nodes":[]}' }));
  return (
    <div className="space-y-2">
      <p className="text-[12px] font-bold">📁 建手帳前先選一款表紙（{list.length}種，紙張版面各不同）：</p>
      <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
        {list.map((t) => (
          <div key={t.id} className="well px-2 py-1">
            <div className="mb-1 max-h-24 overflow-hidden rounded-[2px] border border-[#c9b6e4]">
              <PageView contentJson={t.default_content} wireframe />
            </div>
            <p className="font-pixel text-[12px] font-bold">▸ {t.name}</p>
            <p className="text-[11px] text-[#655b70]">{t.description}</p>
            <p className="font-pixel mt-0.5 text-[10px] text-[#e75480]">{layoutLine(describeTemplate(t.default_content))}</p>
          </div>
        ))}
      </div>
      <p className="text-[11px]">登入後「以此模板建立」→內容全可改，不影響原版 ♡</p>
    </div>
  );
}

function GalleryBody() {
  const demos = [
    { emoji: "🌸", title: "spring.exe", tag: "試作品" },
    { emoji: "💿", title: "y2k_mix.cd", tag: "試作品" },
    { emoji: "🎀", title: "ribbon.bmp", tag: "試作品" },
    { emoji: "🌙", title: "moonlight.txt", tag: "試作品" },
  ];
  return (
    <div className="space-y-2">
      <p className="text-[12px] font-bold">🖼 試作品資料夾（主人私照不在此）：</p>
      <div className="grid grid-cols-2 gap-2">
        {demos.map((d) => (
          <figure key={d.title} className="rotate-[-1deg] border-2 border-white bg-white pb-1 shadow">
            <div className="flex h-20 items-center justify-center bg-gradient-to-br from-[#f8dce8] to-[#c9b6e4] text-3xl">{d.emoji}</div>
            <figcaption className="font-pixel px-1 pt-0.5 text-[10px]">{d.title}・{d.tag}</figcaption>
          </figure>
        ))}
      </div>
    </div>
  );
}
