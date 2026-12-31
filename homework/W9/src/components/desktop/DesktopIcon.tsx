import { useState } from "react";
import PixelIcon from "./PixelIcon";

export interface DeskIcon {
  id: string;
  title: string;
  art: string;
  subtitle?: string;
}

export default function DesktopIcon({ icon, onOpen }: { icon: DeskIcon; onOpen: () => void }) {
  const [sel, setSel] = useState(false);
  return (
    <button
      className={`flex w-[76px] flex-col items-center gap-1 p-1 focus:outline-none ${sel ? "icon-selected" : ""}`}
      onFocus={() => setSel(true)}
      onBlur={() => setSel(false)}
      onClick={() => {
        setSel(true);
        onOpen();
      }}
      onDoubleClick={onOpen}
    >
      <PixelIcon name={icon.art} size={38} />
      <span className="icon-label px-1 text-center text-[11px] font-bold leading-tight">{icon.title}</span>
      {icon.subtitle && <span className="icon-label text-[9px]">{icon.subtitle}</span>}
    </button>
  );
}
