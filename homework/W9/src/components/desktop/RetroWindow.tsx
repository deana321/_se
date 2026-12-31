import { useRef } from "react";
import PixelIcon from "./PixelIcon";
import type { WinState } from "./useWindowManager";

interface Props {
  win: WinState;
  onFocus: () => void;
  onClose: () => void;
  onMin: () => void;
  onMax: () => void;
  onMove: (x: number, y: number) => void;
  status?: string;
  children: React.ReactNode;
}

export default function RetroWindow({ win, onFocus, onClose, onMin, onMax, onMove, status, children }: Props) {
  const drag = useRef<{ dx: number; dy: number } | null>(null);

  if (win.minimized) return null;

  const style: React.CSSProperties = win.maximized
    ? { left: 0, top: 0, width: "100%", height: "calc(100% - 38px)", zIndex: win.z }
    : { left: win.x, top: win.y, width: win.w, height: win.h, zIndex: win.z };

  return (
    <div
      className="win98 win-pop absolute flex flex-col rounded-[3px] p-[3px]"
      style={style}
      onPointerDown={onFocus}
    >
      <div
        className="titlebar98 flex h-7 shrink-0 cursor-move select-none touch-none items-center gap-1.5 px-1.5"
        onPointerDown={(e) => {
          if (win.maximized) return;
          (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
          drag.current = { dx: e.clientX - win.x, dy: e.clientY - win.y };
        }}
        onPointerMove={(e) => {
          if (!drag.current) return;
          onMove(e.clientX - drag.current.dx, e.clientY - drag.current.dy);
        }}
        onPointerUp={() => (drag.current = null)}
        onDoubleClick={onMax}
      >
        <PixelIcon name={win.art} size={16} />
        <span className="font-pixel flex-1 truncate text-[13px] font-bold">{win.title}</span>
        <button className="bevel-btn h-5 w-6 text-[11px] font-black leading-none text-[#3a3342]" onClick={(e) => { e.stopPropagation(); onMin(); }} title="最小化">_</button>
        <button className="bevel-btn h-5 w-6 text-[10px] font-black leading-none text-[#3a3342]" onClick={(e) => { e.stopPropagation(); onMax(); }} title="最大化">▢</button>
        <button className="bevel-btn h-5 w-6 text-[11px] font-black leading-none text-[#a3123f]" onClick={(e) => { e.stopPropagation(); onClose(); }} title="關閉">✕</button>
      </div>
      <div className="well mt-[3px] flex-1 overflow-auto p-3 text-[13px] leading-relaxed">{children}</div>
      {status && (
        <div className="mt-[3px] flex shrink-0 items-center gap-2 text-[11px] text-[#655b70]">
          <span className="well flex-1 truncate px-2 py-[1px]">{status}</span>
          <span className="well hidden px-2 py-[1px] sm:inline">LifeOS 2000</span>
        </div>
      )}
    </div>
  );
}
