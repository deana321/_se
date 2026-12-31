import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import PixelIcon from "../components/desktop/PixelIcon";
import type { DeskIcon } from "../components/desktop/DesktopIcon";
import RetroWindow from "../components/desktop/RetroWindow";
import Taskbar from "../components/desktop/Taskbar";
import { useWindowManager } from "../components/desktop/useWindowManager";
import { api, setCsrf } from "../lib/api";
import {
  CalendarWindow,
  JournalReader,
  JournalsWindow,
  PhotosWindow,
  SettingsWindow,
  StickersWindow,
  TemplatesWindow,
  TrashWindow,
} from "../components/private/DeskWindows";

const ICONS: DeskIcon[] = [
  { id: "journals", title: "My Journals", art: "diary" },
  { id: "calendar", title: "My Calendar", art: "calendar" },
  { id: "templates", title: "Templates", art: "folder" },
  { id: "photos", title: "My Photos", art: "camera" },
  { id: "stickers", title: "My Stickers", art: "sparkle" },
  { id: "settings", title: "Settings", art: "about" },
  { id: "trash", title: "Recycle Bin", art: "trash" },
];

const WALL_CLASS: Record<string, string> = {
  "gradient-pink": "screen-wallpaper",
  checker: "bg-checker",
  night: "wall-night",
  milk: "wall-milk",
};
const WALLS = new Set(Object.keys(WALL_CLASS));
const THEMES = new Set(["pink", "lavender"]);

type Pos = { x: number; y: number };
const defaultPositions = (): Record<string, Pos> =>
  Object.fromEntries(ICONS.map((icon, i) => [icon.id, { x: 0.02, y: 0.03 + i * 0.105 }]));

export default function PrivateDesktop() {
  const nav = useNavigate();
  const deskRef = useRef<HTMLDivElement>(null);
  const [checking, setChecking] = useState(true);
  const [wallpaper, setWallpaper] = useState("gradient-pink");
  const [theme, setTheme] = useState("pink");
  const [positions, setPositions] = useState<Record<string, Pos>>(defaultPositions);
  const [saveState, setSaveState] = useState<"saved" | "saving">("saved");
  const [shelfNonce, setShelfNonce] = useState(0);
  const loadedRef = useRef(false);
  const timerRef = useRef<number | undefined>(undefined);
  // 雲端設定快照：儲存時讀 ref，避免 updater 副作用與 StrictMode 重打
  const cfgRef = useRef({ wallpaper: "gradient-pink", theme: "pink", positions: defaultPositions() });

  const { wins, open, close, focus, toggleMin, toggleMax, move } = useWindowManager(
    ICONS.map((i) => ({ id: i.id, title: i.title, art: i.art })),
    useCallback(
      () => ({
        w: deskRef.current?.clientWidth ?? 800,
        h: deskRef.current?.clientHeight ?? 600,
      }),
      [],
    ),
  );

  // 登入守衛＋載入桌面設定
  useEffect(() => {
    api.me()
      .then((r) => {
        if (!r.loggedIn) {
          nav("/login");
          return;
        }
        if (r.csrfToken) setCsrf(r.csrfToken);
        return api.desktop().then((d) => {
          const snap = { ...cfgRef.current, positions: { ...cfgRef.current.positions } };
          if (WALLS.has(d.config.wallpaper)) {
            setWallpaper(d.config.wallpaper);
            snap.wallpaper = d.config.wallpaper;
          }
          if (THEMES.has(d.config.theme)) {
            setTheme(d.config.theme);
            snap.theme = d.config.theme;
          }
          try {
            const saved = JSON.parse(d.config.icon_positions) as Record<string, Pos>;
            setPositions((prev) => {
              const next = { ...prev };
              for (const icon of ICONS) {
                const p = saved[icon.id];
                if (p && Number.isFinite(p.x) && Number.isFinite(p.y)) {
                  next[icon.id] = {
                    x: Math.min(Math.max(0, p.x), 0.92),
                    y: Math.min(Math.max(0, p.y), 0.9),
                  };
                }
              }
              snap.positions = next;
              return next;
            });
          } catch {
            /* 用預設排位 */
          }
          cfgRef.current = snap;
          loadedRef.current = true;
        });
      })
      .catch(() => nav("/login"))
      .finally(() => setChecking(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [nav]);

  // 防抖自動儲存（載入完成後才啟動，避免覆蓋雲端設定）
  const scheduleSave = useCallback(() => {
    if (!loadedRef.current) return;
    setSaveState("saving");
    window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => {
      const snap = cfgRef.current;
      api.saveDesktop({ wallpaper: snap.wallpaper, theme: snap.theme, icon_positions: snap.positions })
        .then(() => setSaveState("saved"))
        .catch(() => setSaveState("saved"));
    }, 800);
  }, []);

  useEffect(() => () => window.clearTimeout(timerRef.current), []);

  const pickTheme = useCallback(
    (w: string, t: string) => {
      setWallpaper(w);
      setTheme(t);
      cfgRef.current = { ...cfgRef.current, wallpaper: w, theme: t };
      scheduleSave();
    },
    [scheduleSave],
  );

  const moveIconLive = useCallback((id: string, p: Pos) => {
    setPositions((prev) => {
      const next = { ...prev, [id]: p };
      cfgRef.current = { ...cfgRef.current, positions: next };
      return next;
    });
  }, []);

  // 開啟某本手帳（動態視窗 journal:ID）
  const openJournal = useCallback(
    (jid: string, title: string) => {
      open(`journal:${jid}`, { title: `📔 ${title}`, art: "diary", w: 620, h: 640 });
    },
    [open],
  );
  const bumpShelf = useCallback(() => setShelfNonce((n) => n + 1), []);

  if (checking)
    return (
      <div className="bg-checker flex h-screen items-center justify-center">
        <p className="win98 font-pixel rounded-[3px] p-3 text-[13px] font-bold">驗證登入中… ♡</p>
      </div>
    );

  return (
    <div
      ref={deskRef}
      className={`${WALL_CLASS[wallpaper] ?? WALL_CLASS["gradient-pink"]} ${theme === "lavender" ? "theme-lavender" : ""} relative h-screen w-full overflow-hidden`}
    >
      {ICONS.map((icon) => (
        <PrivateIcon
          key={icon.id}
          icon={icon}
          pos={positions[icon.id] ?? { x: 0.02, y: 0.03 }}
          containerRef={deskRef}
          onOpen={() => open(icon.id)}
          onMoveLive={(p) => moveIconLive(icon.id, p)}
          onCommit={scheduleSave}
        />
      ))}

      <div className="absolute right-2 top-2 z-[950] flex items-center gap-1.5">
        <span className="well font-pixel px-1.5 py-0.5 text-[10px] text-[#655b70]">
          {saveState === "saving" ? "儲存中…" : "已儲存 ✓"}
        </span>
        <button
          onClick={async () => { await api.logout().catch(() => {}); nav("/"); }}
          className="bevel-btn rounded-[3px] px-2 py-1 text-[11px] font-black"
        >
          登出 ↩
        </button>
      </div>

      {wins.map((w) => (
        <RetroWindow
          key={w.id}
          win={w}
          onFocus={() => focus(w.id)}
          onClose={() => close(w.id)}
          onMin={() => toggleMin(w.id)}
          onMax={() => toggleMax(w.id)}
          onMove={(x, y) => move(w.id, x, y)}
          status={w.id === "trash" ? "刪掉前三思，還原按鈕在裡面" : w.id.startsWith("journal:") ? "閱讀模式・編輯器 V4 見" : "私人磁碟・已上鎖 🔒"}
        >
          {w.id === "journals" && <JournalsWindow onOpenJournal={openJournal} refreshNonce={shelfNonce} />}
          {w.id === "calendar" && <CalendarWindow />}
          {w.id === "templates" && <TemplatesWindow />}
          {w.id === "photos" && <PhotosWindow />}
          {w.id === "stickers" && <StickersWindow />}
          {w.id === "settings" && <SettingsWindow wallpaper={wallpaper} theme={theme} onPick={pickTheme} />}
          {w.id === "trash" && <TrashWindow />}
          {w.id.startsWith("journal:") && <JournalReader id={w.id.slice("journal:".length)} onChanged={bumpShelf} />}
        </RetroWindow>
      ))}
      <Taskbar wins={wins} icons={ICONS} onOpen={open} onToggle={(id) => (wins.find((w) => w.id === id)?.minimized ? open(id) : toggleMin(id))} />
    </div>
  );
}

/* 可拖放的桌面圖示：點一下開啟，拖著走就搬家＋存檔 */
function PrivateIcon({ icon, pos, containerRef, onOpen, onMoveLive, onCommit }: {
  icon: DeskIcon;
  pos: Pos;
  containerRef: React.RefObject<HTMLDivElement | null>;
  onOpen: () => void;
  onMoveLive: (p: Pos) => void;
  onCommit: () => void;
}) {
  const drag = useRef<{ sx: number; sy: number; ox: number; oy: number; moved: boolean } | null>(null);

  return (
    <button
      className="absolute flex w-[76px] touch-none select-none flex-col items-center gap-1 p-1 focus:outline-none"
      style={{ left: `${pos.x * 100}%`, top: `${pos.y * 100}%`, cursor: "move" }}
      onPointerDown={(e) => {
        (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
        drag.current = { sx: e.clientX, sy: e.clientY, ox: pos.x, oy: pos.y, moved: false };
      }}
      onPointerMove={(e) => {
        const d = drag.current;
        const el = containerRef.current;
        if (!d || !el) return;
        const rect = el.getBoundingClientRect();
        if (Math.hypot(e.clientX - d.sx, e.clientY - d.sy) > 6) d.moved = true;
        if (!d.moved) return;
        onMoveLive({
          x: Math.min(Math.max(0, d.ox + (e.clientX - d.sx) / rect.width), 0.9),
          y: Math.min(Math.max(0, d.oy + (e.clientY - d.sy) / rect.height), 0.88),
        });
      }}
      onPointerUp={() => {
        const d = drag.current;
        drag.current = null;
        if (!d) return;
        if (d.moved) onCommit();
        else onOpen();
      }}
    >
      <PixelIcon name={icon.art} size={38} />
      <span className="icon-label px-1 text-center text-[11px] font-bold leading-tight">{icon.title}</span>
    </button>
  );
}
