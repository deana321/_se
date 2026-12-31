import { useEffect, useRef, useState } from "react";
import { validatePageContent, type JournalPageContent, type PageNode } from "../../../shared/types";

// 標準頁面座標：800 × 1130（V4 編輯器共用同一座標系）
export const PAGE_W = 800;
export const PAGE_H = 1130;

function parseContent(json: string): JournalPageContent {
  try {
    const raw: unknown = JSON.parse(json);
    if (validatePageContent(raw)) return raw;
  } catch {
    /* fallthrough */
  }
  return { version: 1, background: "blank", nodes: [] };
}

// SVG 花色圖案紙（tile 重複拼貼，參考 Y2K 設計紙：棋盤格/愛心/蝴蝶/亮粉/復古視窗/電波紋）
const svgTile = (svg: string) => `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;

const HEART_TILE = `<svg xmlns='http://www.w3.org/2000/svg' width='56' height='56' viewBox='0 0 56 56'><path d='M28 44 C14 34 8 25 12 18 C15 12 23 13 28 21 C33 13 41 12 44 18 C48 25 42 34 28 44 Z' fill='#f78fb3' opacity='0.85'/><path d='M45 15 C39 11 36 7 38 4 C40 2 43 3 45 6 C47 3 50 2 52 4 C54 7 51 11 45 15 Z' fill='#e75480' opacity='0.7'/><circle cx='10' cy='46' r='2.5' fill='#fff' opacity='0.9'/></svg>`;

const BUTTERFLY_TILE = `<svg xmlns='http://www.w3.org/2000/svg' width='72' height='72' viewBox='0 0 72 72'><g fill='#a581d9' opacity='0.75'><ellipse cx='24' cy='28' rx='13' ry='18' transform='rotate(-24 24 28)'/><ellipse cx='48' cy='28' rx='13' ry='18' transform='rotate(24 48 28)'/><ellipse cx='27' cy='50' rx='8' ry='11' transform='rotate(-15 27 50)'/><ellipse cx='45' cy='50' rx='8' ry='11' transform='rotate(15 45 50)'/></g><rect x='34' y='18' width='4' height='30' rx='2' fill='#655b70'/><circle cx='36' cy='16' r='3' fill='#655b70'/><path d='M60 10 l1.5 4 4 1.5 -4 1.5 -1.5 4 -1.5 -4 -4 -1.5 4 -1.5 Z' fill='#fff' opacity='0.95'/></svg>`;

const KIRA_TILE = `<svg xmlns='http://www.w3.org/2000/svg' width='60' height='60' viewBox='0 0 60 60'><path d='M30 4 L33 27 L56 30 L33 33 L30 56 L27 33 L4 30 L27 27 Z' fill='#fff' opacity='0.95'/><circle cx='48' cy='10' r='2.5' fill='#fff' opacity='0.9'/><circle cx='12' cy='46' r='2' fill='#fff' opacity='0.9'/><path d='M48 38 l1 3 3 1 -3 1 -1 3 -1 -3 -3 -1 3 -1 Z' fill='#fff' opacity='0.85'/></svg>`;

const WIN_TILE = `<svg xmlns='http://www.w3.org/2000/svg' width='104' height='80' viewBox='0 0 104 80'><g><rect x='6' y='10' width='44' height='34' fill='#fffafd' stroke='#655b70' stroke-width='2'/><rect x='6' y='10' width='44' height='9' fill='#e9b9d0'/><rect x='10' y='23' width='36' height='3' fill='#c9b6e4'/><rect x='10' y='29' width='24' height='3' fill='#e8ddf8'/><rect x='10' y='35' width='30' height='3' fill='#f8dce8'/></g><g><rect x='54' y='38' width='44' height='34' fill='#fffafd' stroke='#655b70' stroke-width='2'/><rect x='54' y='38' width='44' height='9' fill='#b9cdf2'/><rect x='58' y='51' width='36' height='3' fill='#e9b9d0'/><rect x='58' y='57' width='24' height='3' fill='#c9b6e4'/><rect x='58' y='63' width='30' height='3' fill='#e8ddf8'/></g></svg>`;

const ZEBRA_TILE = `<svg xmlns='http://www.w3.org/2000/svg' width='64' height='64' viewBox='0 0 64 64'><path d='M10 0 Q18 16 10 32 T10 64' stroke='#3a3342' stroke-width='7' fill='none'/><path d='M30 0 Q38 16 30 32 T30 64' stroke='#e75480' stroke-width='5' fill='none' opacity='0.8'/><path d='M50 0 Q58 16 50 32 T50 64' stroke='#3a3342' stroke-width='7' fill='none'/></svg>`;

export const BG_STYLE: Record<string, React.CSSProperties> = {
  blank: { background: "#fffdf8" },
  lined: {
    background: "repeating-linear-gradient(#fffdf8 0 30px, #e9b9d0 30px 31px)",
  },
  grid: {
    background:
      "linear-gradient(#e8ddf8 1px, transparent 1px), linear-gradient(90deg, #e8ddf8 1px, transparent 1px), #fffdf8",
    backgroundSize: "28px 28px",
  },
  dot: {
    background: "radial-gradient(#c9b6e4 1.2px, transparent 1.2px), #fffdf8",
    backgroundSize: "22px 22px",
  },
  floral: {
    background:
      "radial-gradient(circle at 12% 8%, rgba(249,168,201,0.35) 0 40px, transparent 41px), radial-gradient(circle at 88% 90%, rgba(201,182,228,0.4) 0 60px, transparent 61px), radial-gradient(#f2cfe1 1px, transparent 1px), #fffdf8",
    backgroundSize: "auto, auto, 20px 20px",
  },
  // 各模板專屬紙：一眼分得出來
  "diary-pink": {
    // 日記本：粉紅橫線＋紅色邊線
    background:
      "linear-gradient(90deg, transparent 0 52px, rgba(231,84,128,0.7) 52px 54px, transparent 54px), repeating-linear-gradient(#fff5f9 0 30px, #f4a9c6 30px 31px)",
  },
  "planner-lav": {
    // 企劃本：淡紫大方格
    background:
      "linear-gradient(rgba(150,130,210,0.55) 2px, transparent 2px), linear-gradient(90deg, rgba(150,130,210,0.55) 2px, transparent 2px), #f6f1ff",
    backgroundSize: "38px 38px",
  },
  "memory-floral": {
    // 回憶紙：暖奶油底＋大朵玫瑰
    background:
      "radial-gradient(circle at 15% 10%, rgba(231,120,150,0.55) 0 34px, rgba(255,255,255,0.9) 35px 44px, transparent 45px), radial-gradient(circle at 82% 78%, rgba(230,150,120,0.5) 0 44px, rgba(255,255,255,0.9) 45px 56px, transparent 57px), radial-gradient(circle at 70% 18%, rgba(201,182,228,0.6) 0 26px, transparent 27px), radial-gradient(#efd9c8 1px, transparent 1px), #fff8f0",
    backgroundSize: "auto, auto, auto, 22px 22px",
  },
  "photo-cream": {
    // 相片紙：暖白＋暗角，像相紙
    background: "radial-gradient(ellipse at center, #fffdf5 55%, #f0dfc2 100%)",
  },
  "travel-kraft": {
    // 旅行牛皮紙＋路線虛線
    background:
      "repeating-linear-gradient(-45deg, transparent 0 46px, rgba(160,120,80,0.35) 46px 48px), linear-gradient(rgba(160,120,80,0.4) 1px, transparent 1px), linear-gradient(90deg, rgba(160,120,80,0.4) 1px, transparent 1px), #e6cf9f",
    backgroundSize: "auto, 34px 34px, 34px 34px, auto",
  },
  "party-star": {
    // 派對星星紙：粉底＋白星＋亮粉點
    background:
      "radial-gradient(circle at 20% 20%, rgba(255,255,255,0.95) 0 10px, transparent 11px), radial-gradient(circle at 75% 65%, rgba(255,255,255,0.95) 0 14px, transparent 15px), radial-gradient(circle at 45% 85%, rgba(255,255,255,0.9) 0 8px, transparent 9px), radial-gradient(rgba(255,255,255,0.9) 1.5px, transparent 1.5px), #f9b8d2",
    backgroundSize: "auto, auto, auto, 26px 26px",
  },
  // 花色圖案紙（和紙紋分開：用途版面選模板，花色另外挑）
  "checker-bw": {
    // 黑白棋盤格
    background: "repeating-conic-gradient(#3a3342 0% 25%, #fffafd 0% 50%)",
    backgroundSize: "36px 36px",
  },
  "heart-pink": {
    // 愛心滿版
    backgroundColor: "#fbc6da",
    backgroundImage: svgTile(HEART_TILE),
    backgroundSize: "56px 56px",
  },
  "butterfly-lav": {
    // 蝴蝶壁紙
    backgroundColor: "#e3d4f7",
    backgroundImage: svgTile(BUTTERFLY_TILE),
    backgroundSize: "72px 72px",
  },
  "kira-spark": {
    // 亮粉星星
    backgroundImage: `${svgTile(KIRA_TILE)}, linear-gradient(135deg, #f9b8d2, #c9b6e4)`,
    backgroundSize: "60px 60px, auto",
  },
  "retro-win": {
    // 復古視窗滿版
    backgroundColor: "#a9c2ef",
    backgroundImage: svgTile(WIN_TILE),
    backgroundSize: "104px 80px",
  },
  "wave-zebra": {
    // 電波斑馬紋
    backgroundColor: "#fbd9e8",
    backgroundImage: svgTile(ZEBRA_TILE),
    backgroundSize: "64px 64px",
  },
};

function NodeView({ node, scale, wireframe }: { node: PageNode; scale: number; wireframe: boolean }) {
  const base: React.CSSProperties = {
    position: "absolute",
    left: `${(node.x / PAGE_W) * 100}%`,
    top: `${(node.y / PAGE_H) * 100}%`,
    width: `${(node.w / PAGE_W) * 100}%`,
    opacity: node.opacity ?? 1,
    zIndex: node.z ?? 1,
    transform: node.rotation ? `rotate(${node.rotation}deg)` : undefined,
  };
  if (node.type === "text") {
    // 線框預覽：文字變灰色橫條，只看版面不看字
    if (wireframe) {
      const rows = Math.max(1, Math.min(5, Math.round(node.h / Math.max(1, node.fontSize * 1.8))));
      return (
        <div style={{ ...base, display: "flex", flexDirection: "column", gap: 5 * scale }}>
          {Array.from({ length: rows }).map((_, i) => (
            <div
              key={i}
              style={{
                height: Math.max(3, node.fontSize * scale * 0.55),
                borderRadius: 99,
                background: "#d9cde8",
                width: i === rows - 1 && rows > 1 ? "62%" : "100%",
              }}
            />
          ))}
        </div>
      );
    }
    return (
      <div
        style={{
          ...base,
          fontSize: Math.max(8, node.fontSize * scale),
          color: node.color,
          fontWeight: node.bold ? 800 : 400,
          fontStyle: node.italic ? "italic" : "normal",
          textAlign: node.align ?? "left",
          fontFamily: node.fontFamily,
          whiteSpace: "pre-wrap",
          wordBreak: "break-word",
          lineHeight: 1.5,
        }}
      >
        {node.text}
      </div>
    );
  }
  if (node.type === "photo") {
    // 空照片位：虛線框佔位（模板預留，V4 上傳後填入真圖）
    if (!node.fileId) {
      return (
        <div
          style={{
            ...base,
            height: `${(node.h / PAGE_H) * 100}%`,
            border: `${Math.max(2, 3 * scale)}px dashed #e9b9d0`,
            borderRadius: 6 * scale,
            background: "rgba(248,220,232,0.4)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            flexDirection: "column",
            gap: 4 * scale,
            color: "#e75480",
            fontSize: Math.max(10, 22 * scale),
            fontWeight: 700,
          }}
        >
          {!wireframe && (
            <>
              <span>📷</span>
              <span className="font-pixel" style={{ fontSize: Math.max(8, 13 * scale) }}>照片區</span>
            </>
          )}
        </div>
      );
    }
    const frame =
      node.frame === "polaroid"
        ? { background: "#fff", padding: `${8 * scale}px ${8 * scale}px ${22 * scale}px`, boxShadow: "0 2px 8px rgba(101,91,112,0.35)" }
        : node.frame === "film"
          ? { background: "#3a3342", padding: `${10 * scale}px ${6 * scale}px`, boxShadow: "0 2px 8px rgba(0,0,0,0.4)" }
          : { boxShadow: "0 2px 6px rgba(101,91,112,0.3)" };
    return (
      <div style={{ ...base, height: `${(node.h / PAGE_H) * 100}%`, ...frame }}>
        <img src={`/api/files/${node.fileId}`} alt="" draggable={false} className="h-full w-full object-cover" />
      </div>
    );
  }
  // sticker / tape / memo
  if (node.fileId) {
    return (
      <div style={{ ...base, height: `${(node.h / PAGE_H) * 100}%` }}>
        <img src={`/api/files/${node.fileId}`} alt="" draggable={false} className="h-full w-full object-contain" />
      </div>
    );
  }
  if (node.type === "memo") {
    // 線框預覽：便條只留色塊不留字
    if (wireframe) {
      return (
        <div
          style={{
            ...base,
            minHeight: `${(node.h / PAGE_H) * 100}%`,
            background: "#fff3c4",
            boxShadow: "0 2px 6px rgba(101,91,112,0.3)",
          }}
        />
      );
    }
    return (
      <div
        style={{
          ...base,
          minHeight: `${(node.h / PAGE_H) * 100}%`,
          background: "#fff3c4",
          padding: `${8 * scale}px`,
          fontSize: Math.max(8, 15 * scale),
          boxShadow: "0 2px 6px rgba(101,91,112,0.3)",
          whiteSpace: "pre-wrap",
        }}
      >
        {node.text ?? ""}
      </div>
    );
  }
  return (
    <div style={{ ...base, fontSize: Math.max(12, 40 * scale), textAlign: "center" }}>🎀</div>
  );
}

export default function PageView({ contentJson, wireframe = false }: { contentJson: string; wireframe?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0.5);
  const content = parseContent(contentJson);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const update = () => setScale(el.clientWidth / PAGE_W);
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      className="relative w-full overflow-hidden rounded-[2px] border border-[#c9b6e4]"
      style={{ aspectRatio: `${PAGE_W} / ${PAGE_H}`, ...(BG_STYLE[content.background] ?? BG_STYLE.blank), boxShadow: "0 4px 18px rgba(101,91,112,0.3)" }}
    >
      {content.nodes
        .slice()
        .sort((a, b) => (a.z ?? 1) - (b.z ?? 1))
        .map((n) => <NodeView key={n.id} node={n} scale={scale} wireframe={wireframe} />)}
    </div>
  );
}
