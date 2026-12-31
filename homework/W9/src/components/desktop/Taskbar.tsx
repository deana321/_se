import { useEffect, useState } from "react";
import PixelIcon from "./PixelIcon";
import type { DeskIcon } from "./DesktopIcon";
import type { WinState } from "./useWindowManager";

function useClock() {
  const [now, setNow] = useState(new Date());
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(t);
  }, []);
  return now;
}

interface Props {
  wins: WinState[];
  icons: DeskIcon[];
  onToggle: (id: string) => void;
  onOpen: (id: string) => void;
}

export default function Taskbar({ wins, icons, onToggle, onOpen }: Props) {
  const now = useClock();
  const [menuOpen, setMenuOpen] = useState(false);
  const time = now.toLocaleTimeString("zh-TW", { hour: "2-digit", minute: "2-digit", hour12: false, timeZone: "Asia/Taipei" });
  const date = now.toLocaleDateString("zh-TW", { month: "2-digit", day: "2-digit", timeZone: "Asia/Taipei" });

  return (
    <div className="taskbar98 absolute bottom-0 left-0 right-0 z-[999] flex h-[38px] items-stretch gap-1 px-1 py-1">
      <div className="relative flex items-stretch">
        <button
          className={`bevel-btn flex items-center gap-1 px-2 font-pixel text-[13px] font-bold ${menuOpen ? "pressed" : ""}`}
          onClick={() => setMenuOpen((v) => !v)}
        >
          <span className="text-sm">💿</span> start
        </button>
        {menuOpen && (
          <div className="win98 absolute bottom-[34px] left-0 z-[1000] w-52 rounded-[3px] p-[3px]">
            <div className="titlebar98 font-pixel px-2 py-1 text-[12px] font-bold">LifeOS 2000 ✧</div>
            <div className="py-1">
              {icons.map((icon) => (
                <button
                  key={icon.id}
                  className="flex w-full items-center gap-2 px-2 py-1.5 text-left text-[12px] font-bold hover:bg-[#e9b9d0] hover:text-white"
                  onClick={() => {
                    onOpen(icon.id);
                    setMenuOpen(false);
                  }}
                >
                  <PixelIcon name={icon.art} size={20} />
                  {icon.title}
                </button>
              ))}
            </div>
            <div className="border-t-2 border-[#c9b6e4] px-2 py-1 text-[10px] text-[#655b70]">
              ✧ Life Atelier・個人生活設計室
            </div>
          </div>
        )}
      </div>
      <div className="flex flex-1 items-stretch gap-1 overflow-x-auto">
        {wins.map((w) => (
          <button
            key={w.id}
            onClick={() => onToggle(w.id)}
            className={`bevel-btn flex max-w-36 shrink-0 items-center gap-1 overflow-hidden px-2 text-[11px] font-bold ${w.minimized ? "" : "pressed"}`}
          >
            <PixelIcon name={w.art} size={14} />
            <span className="truncate">{w.title}</span>
          </button>
        ))}
      </div>
      <div className="well font-pixel flex shrink-0 items-center gap-1 px-2 text-[11px]">
        <span className="blink text-[#e75480]">●</span> {time} {date}
      </div>
    </div>
  );
}
