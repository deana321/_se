// 古早味點陣圖示：字串點陣 → box-shadow 像素畫
// '.' = 透明

const PALETTE: Record<string, string> = {
  P: "#F9A8C9", // 粉
  D: "#E75480", // 深粉（愛心/描線點綴）
  L: "#C9B6E4", // 淡紫
  W: "#FFFFFF",
  G: "#8E8AA3", // 灰紫（支架/陰影）
  B: "#3A3342", // 外框
  Y: "#FFE08A", // 黃
  S: "#BDE3FF", // 天空藍
};

export const PIXEL_ART: Record<string, string[]> = {
  welcome: [
    "BBBBBBBBBBBB",
    "BWWWWWWWWWWB",
    "BWPPPPPPPPWB",
    "BWPWDDDDWPWB",
    "BWPPDDDDPPWB",
    "BWPPPDDPPPWB",
    "BWWPPPPPPWWB",
    "BWWWWWWWWWWB",
    "BBBBBBBBBBBB",
  ],
  about: [
    ".BBBBBBBBB..",
    ".BSSSSSSSB..",
    ".BSDSSSDSB..",
    ".BSSSSSSSB..",
    ".BSSSDDSSB..",
    ".BSSSSSSSB..",
    ".BBBBBBBBB..",
    "...BLLLB....",
    "...BLLLB....",
    "..BBBBBBB...",
  ],
  diary: [
    "BBBBBBBBBB",
    "BPPPPPPPPB",
    "BPPDDDPPPB",
    "BPDDDDDPPB",
    "BPDDDDDPPB",
    "BPPDDDPPPB",
    "BPPPPPPPPB",
    "BPPYPPYPPB",
    "BPPPPPPPPB",
    "BBBBBBBBBB",
  ],
  folder: [
    "............",
    "...BBBBB....",
    "..BLLLLLB...",
    "..BLPPPBBBBB",
    "..BLPPPPPPPB",
    "..BLPDDDDPPB",
    "..BLPPPPPPPB",
    "..BLPPPPPPPB",
    "..BBBBBBBBBB",
  ],
  gallery: [
    "BBBBBBBBBBBB",
    "BWWWWWWWWWWB",
    "BWSYYYYSSSWB",
    "BWSSSSSSSSWB",
    "BWSSWDDWSSWB",
    "BWGGGGGGGGWB",
    "BWGGGGGGGGWB",
    "BWWWWWWWWWWB",
    "BBBBBBBBBBBB",
  ],
  calendar: [
    "BBBBBBBBBBBB",
    "BDDDDDDDDDDB",
    "BWWWWWWWWWWB",
    "BWBWBWBWBWWB",
    "BWWWWWWWWWWB",
    "BWBWBWBWBWWB",
    "BWWWWWWWWWWB",
    "BWWWWWWWWWWB",
    "BBBBBBBBBBBB",
  ],
  camera: [
    "....BBBB....",
    "...BWWWWB...",
    "..BBBBBBBB..",
    ".BBBBBBBBBB.",
    ".BBSSSSSSBB.",
    ".BBSSWSSSBB.",
    ".BBSSSSSSBB.",
    ".BBBBBBBBBB.",
    "..BBBBBBBB..",
  ],
  trash: [
    "..BBBBBB..",
    "..BLLLLB..",
    ".BBBBBBBB.",
    ".BGGGGGGB.",
    ".BGBGGBGB.",
    ".BGGGGGGB.",
    ".BGBGGBGB.",
    ".BGGGGGGB.",
    ".BBBBBBBB.",
    "..BBBBBB..",
  ],
  sparkle: [
    "....Y....",
    "....Y....",
    "....Y....",
    ".YYYWYYY.",
    "YYYYYYYYY",
    ".YYYWYYY.",
    "....Y....",
    "....Y....",
    "....Y....",
  ],
};

export default function PixelIcon({ name, size = 40 }: { name: string; size?: number }) {
  const art = PIXEL_ART[name] ?? PIXEL_ART.folder;
  const w = Math.max(...art.map((r) => r.length));
  const px = Math.max(2, Math.floor(size / w));
  const shadows: string[] = [];
  art.forEach((row, y) => {
    [...row].forEach((ch, x) => {
      const c = PALETTE[ch];
      if (c) shadows.push(`${x * px}px ${y * px}px 0 0 ${c}`);
    });
  });
  return (
    <span
      className="inline-block"
      style={{ width: w * px, height: art.length * px }}
      role="img"
      aria-label={name}
    >
      <span className="block" style={{ width: px, height: px, boxShadow: shadows.join(",") }} />
    </span>
  );
}
