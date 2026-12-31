// Y2K 貼紙海：散落在電腦四周的裝飾（純裝飾，pointer-events-none，不擋操作）

const FIELD: { e: string; left: string; top: string; size: number; rot: string; delay: string; hideMobile?: boolean }[] = [
  { e: "🦋", left: "2%", top: "12%", size: 44, rot: "-12deg", delay: "0s" },
  { e: "🎀", left: "6%", top: "52%", size: 40, rot: "10deg", delay: "0.7s", hideMobile: true },
  { e: "💿", left: "1%", top: "74%", size: 52, rot: "0deg", delay: "1.3s", hideMobile: true },
  { e: "🤍", left: "10%", top: "30%", size: 30, rot: "8deg", delay: "0.4s" },
  { e: "⭐", left: "4%", top: "38%", size: 26, rot: "-8deg", delay: "1.8s", hideMobile: true },
  { e: "🌷", left: "12%", top: "82%", size: 36, rot: "-10deg", delay: "0.9s", hideMobile: true },
  { e: "👼", left: "90%", top: "14%", size: 46, rot: "10deg", delay: "0.2s" },
  { e: "🌼", left: "94%", top: "46%", size: 38, rot: "-10deg", delay: "1.1s", hideMobile: true },
  { e: "✨", left: "88%", top: "70%", size: 30, rot: "0deg", delay: "0.5s" },
  { e: "🩰", left: "93%", top: "84%", size: 40, rot: "12deg", delay: "1.6s", hideMobile: true },
  { e: "🔑", left: "84%", top: "30%", size: 30, rot: "-14deg", delay: "0.8s", hideMobile: true },
  { e: "🍒", left: "15%", top: "8%", size: 30, rot: "10deg", delay: "1.4s", hideMobile: true },
  { e: "🫧", left: "80%", top: "6%", size: 38, rot: "-8deg", delay: "0.3s" },
  { e: "⚡", left: "20%", top: "62%", size: 26, rot: "0deg", delay: "2s", hideMobile: true },
  { e: "🎲", left: "76%", top: "90%", size: 32, rot: "8deg", delay: "1s", hideMobile: true },
  { e: "💋", left: "18%", top: "55%", size: 32, rot: "12deg", delay: "0.4s", hideMobile: true },
  { e: "🦢", left: "82%", top: "42%", size: 40, rot: "-8deg", delay: "1.9s", hideMobile: true },
  { e: "📼", left: "7%", top: "64%", size: 36, rot: "8deg", delay: "0.2s", hideMobile: true },
  { e: "💌", left: "91%", top: "26%", size: 32, rot: "10deg", delay: "1.5s", hideMobile: true },
  { e: "🍰", left: "26%", top: "16%", size: 34, rot: "-10deg", delay: "0.9s", hideMobile: true },
  { e: "🧷", left: "72%", top: "76%", size: 28, rot: "14deg", delay: "2.1s", hideMobile: true },
  { e: "🎠", left: "60%", top: "92%", size: 36, rot: "-6deg", delay: "0.7s", hideMobile: true },
  { e: "📟", left: "34%", top: "4%", size: 30, rot: "8deg", delay: "1.1s", hideMobile: true },
  { e: "🕯️", left: "95%", top: "62%", size: 30, rot: "-10deg", delay: "2.3s", hideMobile: true },
  { e: "🪽", left: "28%", top: "36%", size: 34, rot: "-12deg", delay: "1.6s", hideMobile: true },
  { e: "💾", left: "68%", top: "68%", size: 30, rot: "10deg", delay: "0.1s", hideMobile: true },
];

// 韓文手帳貼紙：圓角小標籤，韓系文具貼紙本風格
const KTEXT: { text: string; left: string; top: string; rot: string; delay: string; hideMobile?: boolean }[] = [
  { text: "사랑해 ♡", left: "13%", top: "42%", rot: "-8deg", delay: "0.6s", hideMobile: true },
  { text: "행복", left: "87%", top: "58%", rot: "8deg", delay: "1.2s", hideMobile: true },
  { text: "Y2K ♥ 2000", left: "24%", top: "90%", rot: "-6deg", delay: "0.2s", hideMobile: true },
  { text: "소중해", left: "66%", top: "5%", rot: "6deg", delay: "1.7s", hideMobile: true },
  { text: "몽글몽글 ♡", left: "38%", top: "93%", rot: "4deg", delay: "0.5s", hideMobile: true },
  { text: "공주", left: "5%", top: "26%", rot: "-10deg", delay: "1.8s", hideMobile: true },
  { text: "두근두근", left: "60%", top: "88%", rot: "-4deg", delay: "1.3s", hideMobile: true },
  { text: "천사", left: "93%", top: "8%", rot: "8deg", delay: "0.9s", hideMobile: true },
  { text: "예뻐", left: "30%", top: "50%", rot: "6deg", delay: "2.2s", hideMobile: true },
];

// 白色閃粉星星：韓國偶像自拍同款，純文字＋光暈
const SPARKLES: { g: string; left: string; top: string; size: number; delay: string; hideMobile?: boolean }[] = [
  { g: "✦", left: "16%", top: "20%", size: 22, delay: "0s" },
  { g: "✮", left: "24%", top: "70%", size: 18, delay: "0.6s", hideMobile: true },
  { g: "⋆", left: "48%", top: "8%", size: 20, delay: "1.1s" },
  { g: "✧", left: "62%", top: "24%", size: 24, delay: "0.3s" },
  { g: "★", left: "74%", top: "48%", size: 16, delay: "1.7s", hideMobile: true },
  { g: "✦", left: "86%", top: "82%", size: 20, delay: "0.9s", hideMobile: true },
  { g: "☆", left: "10%", top: "88%", size: 18, delay: "1.4s", hideMobile: true },
  { g: "✮", left: "55%", top: "94%", size: 22, delay: "0.2s", hideMobile: true },
  { g: "⋆", left: "36%", top: "28%", size: 14, delay: "2s", hideMobile: true },
  { g: "✧", left: "68%", top: "12%", size: 16, delay: "1.2s" },
];

const TWINKLES = [
  { left: "18%", top: "22%", delay: "0s" },
  { left: "30%", top: "10%", delay: "0.5s" },
  { left: "70%", top: "18%", delay: "1s" },
  { left: "82%", top: "55%", delay: "0.3s" },
  { left: "8%", top: "64%", delay: "0.8s" },
  { left: "55%", top: "6%", delay: "1.4s" },
];

const STICKER_FILTER =
  "saturate(0.8) brightness(1.06) blur(0.6px) drop-shadow(2px 0 0 #fff) drop-shadow(-2px 0 0 #fff) drop-shadow(0 2px 0 #fff) drop-shadow(0 -2px 0 #fff) drop-shadow(0 0 8px rgba(233,185,208,0.9))";

export function ScatteredStickers() {
  return (
    <div className="pointer-events-none absolute inset-0 z-[5]" aria-hidden>
      {TWINKLES.map((t, i) => (
        <span key={i} className="blink absolute text-lg text-white" style={{ left: t.left, top: t.top, animationDelay: t.delay, textShadow: "0 0 6px #e75480" }}>
          ✧
        </span>
      ))}
      {FIELD.map((s, i) => (
        <span
          key={i}
          className={`floaty absolute ${s.hideMobile ? "hidden md:inline" : ""}`}
          style={{
            left: s.left,
            top: s.top,
            fontSize: s.size,
            lineHeight: 1,
            ["--rot" as string]: s.rot,
            animationDelay: s.delay,
            filter: STICKER_FILTER,
          }}
        >
          {s.e}
        </span>
      ))}
      {KTEXT.map((s, i) => (
        <span
          key={`k${i}`}
          className={`floaty absolute rounded-full border-2 border-[#e75480] bg-white/95 px-2.5 py-0.5 text-[12px] font-black text-[#e75480] ${s.hideMobile ? "hidden md:inline" : ""}`}
          style={{
            left: s.left,
            top: s.top,
            ["--rot" as string]: s.rot,
            animationDelay: s.delay,
            filter: "drop-shadow(2px 2px 0 rgba(101,91,112,0.35))",
          }}
        >
          {s.text}
        </span>
      ))}
      {SPARKLES.map((s, i) => (
        <span
          key={`s${i}`}
          className={`blink absolute text-white ${s.hideMobile ? "hidden md:inline" : ""}`}
          style={{
            left: s.left,
            top: s.top,
            fontSize: s.size,
            animationDelay: s.delay,
            textShadow: "0 0 6px #f9a8c9, 0 0 14px #fff, 1px 1px 0 #e75480",
          }}
        >
          {s.g}
        </span>
      ))}
    </div>
  );
}

const STRIP = ["🦋", "🎀", "💿", "🤍", "⭐", "🌷", "👼", "🌼", "💋", "🦢", "📼", "💌", "🍰", "🧷", "🎠", "📟", "🕯️", "🍒", "🎲", "🪽"];

export function StickerStrip() {
  const row = (key: string) => (
    <span key={key} className="flex shrink-0 items-center">
      {STRIP.map((e, i) => (
        <span key={i} className="mx-2 text-2xl" style={{ filter: STICKER_FILTER }}>
          {e}
        </span>
      ))}
    </span>
  );
  return (
    <div className="win98 w-full overflow-hidden rounded-[3px] p-[3px]" aria-hidden>
      <div className="overflow-hidden bg-[#fffafd] py-1">
        <span className="animate-marquee-rev">
          {row("a")}
          {row("b")}
        </span>
      </div>
    </div>
  );
}

export function GlitterTitle() {
  return (
    <div className="relative mt-3 text-center" aria-hidden>
      <span className="floaty absolute -left-1 top-0 text-2xl sm:left-6" style={{ filter: STICKER_FILTER }}>🦋</span>
      <span className="floaty absolute -right-1 top-0 text-2xl sm:right-6" style={{ filter: STICKER_FILTER, animationDelay: "1s" }}>🎀</span>
      <h1
        className="font-pixel text-3xl font-bold sm:text-4xl"
        style={{
          background: "linear-gradient(90deg, #e75480, #b388d9, #e75480)",
          WebkitBackgroundClip: "text",
          backgroundClip: "text",
          color: "transparent",
          filter: "drop-shadow(2px 0 0 #fff) drop-shadow(-2px 0 0 #fff) drop-shadow(0 2px 0 #fff) drop-shadow(0 -2px 0 #fff) drop-shadow(3px 3px 0 rgba(101,91,112,0.4))",
        }}
      >
        ✧ Life Atelier ✧
      </h1>
      <p className="font-pixel mt-0.5 text-[12px] font-bold tracking-[0.3em] text-[#655b70] sm:text-[13px]">
        개인 생활 디자인실 ♡ Y2K STORE
      </p>
      <p className="font-pixel mt-0.5 text-[11px] tracking-[0.2em] text-[#e75480]">✮⋆˙ ʚ♡ɞ ˙⋆✮</p>
    </div>
  );
}

// 螢幕外框裝飾：角落蝴蝶結＋紙膠帶＋側邊小星（純裝飾）
export function BezelDeco() {
  return (
    <div className="pointer-events-none absolute inset-0 z-20" aria-hidden>
      <span className="floaty absolute -top-6 left-3 text-4xl sm:left-8" style={{ filter: STICKER_FILTER }}>🎀</span>
      <span className="floaty absolute -top-5 right-4 text-3xl sm:right-10" style={{ filter: STICKER_FILTER, animationDelay: "0.8s" }}>🦋</span>
      <span className="tape absolute -top-2 left-16 hidden h-5 w-20 rotate-[-8deg] sm:block" />
      <span className="tape absolute -top-2 right-16 hidden h-5 w-20 rotate-[8deg] sm:block" />
      <span className="absolute left-0.5 top-1/3 text-xl" style={{ filter: STICKER_FILTER }}>⭐</span>
      <span className="absolute bottom-1/4 right-0.5 text-xl" style={{ filter: STICKER_FILTER }}>🤍</span>
    </div>
  );
}
