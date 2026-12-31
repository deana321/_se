import { useCallback, useRef, useState } from "react";

export interface WinState {
  id: string;
  title: string;
  art: string;
  x: number;
  y: number;
  w: number;
  h: number;
  z: number;
  minimized: boolean;
  maximized: boolean;
}

export interface WinTemplate {
  id: string;
  title: string;
  art: string;
  defaultSize?: { w: number; h: number };
}

export interface Bounds {
  w: number;
  h: number;
}

let zTop = 10;

export function useWindowManager(
  templates: WinTemplate[],
  getBounds?: () => Bounds,
) {
  const [wins, setWins] = useState<WinState[]>([]);
  const idSeq = useRef(0);
  const boundsRef = useRef(getBounds);
  boundsRef.current = getBounds;

  const readBounds = (): Bounds => {
    try {
      const b = boundsRef.current?.();
      if (b && b.w > 0 && b.h > 0) return b;
    } catch {
      /* fallback */
    }
    return { w: window.innerWidth, h: window.innerHeight };
  };

  const open = useCallback(
    (id: string, override?: { title?: string; art?: string; w?: number; h?: number }) => {
      const b = readBounds();
      setWins((prev) => {
        zTop += 1;
        const ex = prev.find((w) => w.id === id);
        if (ex) {
          return prev.map((w) => (w.id === id ? { ...w, minimized: false, z: zTop } : w));
        }
        const t = templates.find((t) => t.id === id);
        const title = override?.title ?? t?.title;
        const art = override?.art ?? t?.art;
        if (!title || !art) return prev;
        const small = b.w < 640;
        const w = Math.min(override?.w ?? t?.defaultSize?.w ?? 520, Math.max(240, b.w - 12));
        const h = Math.min(override?.h ?? t?.defaultSize?.h ?? 400, Math.max(220, b.h - 52));
        const offset = (idSeq.current++ % 5) * 24;
        return [
          ...prev,
          {
            id,
            title,
            art,
            x: small ? 6 : 24 + offset,
            y: small ? 6 : 18 + offset,
            w,
            h,
            z: zTop,
            minimized: false,
            maximized: small,
          },
        ];
      });
    },
    [templates],
  );

  const close = useCallback((id: string) => {
    setWins((prev) => prev.filter((w) => w.id !== id));
  }, []);

  const focus = useCallback((id: string) => {
    zTop += 1;
    const z = zTop;
    setWins((prev) => prev.map((w) => (w.id === id ? { ...w, z } : w)));
  }, []);

  const toggleMin = useCallback((id: string) => {
    setWins((prev) => prev.map((w) => (w.id === id ? { ...w, minimized: !w.minimized } : w)));
  }, []);

  const toggleMax = useCallback((id: string) => {
    setWins((prev) =>
      prev.map((w) => (w.id === id ? { ...w, maximized: !w.maximized, minimized: false } : w)),
    );
  }, []);

  const move = useCallback((id: string, x: number, y: number) => {
    const b = readBounds();
    const cx = Math.min(Math.max(0, x), Math.max(0, b.w - 80));
    const cy = Math.min(Math.max(0, y), Math.max(0, b.h - 90));
    setWins((prev) => prev.map((w) => (w.id === id ? { ...w, x: cx, y: cy } : w)));
  }, []);

  return { wins, open, close, focus, toggleMin, toggleMax, move };
}
