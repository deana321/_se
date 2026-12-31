// Life Atelier 共用型別（前後端共用；頁面內容版本化 JSON）
export const PAGE_SCHEMA_VERSION = 1;

export type PageNodeType = "text" | "photo" | "sticker" | "tape" | "memo";

export interface PageNodeBase {
  id: string;
  type: PageNodeType;
  x: number; // 以 800x1130 標準座標保存（A-ratio），前端按比例縮放
  y: number;
  w: number;
  h: number;
  rotation?: number;
  opacity?: number;
  z?: number;
}

export interface TextNode extends PageNodeBase {
  type: "text";
  text: string;
  fontSize: number;
  color: string;
  bold?: boolean;
  italic?: boolean;
  align?: "left" | "center" | "right";
  fontFamily?: string;
}

export interface PhotoNode extends PageNodeBase {
  type: "photo";
  fileId: string; // "" = 空照片位（模板預留，前端顯示虛線框，V4 上傳後填入）
  frame?: "none" | "polaroid" | "film";
}

export interface DecoNode extends PageNodeBase {
  type: "sticker" | "tape" | "memo";
  assetId?: string;
  fileId?: string;
  text?: string;
}

export type PageNode = TextNode | PhotoNode | DecoNode;

export interface JournalPageContent {
  version: number;
  background: "blank" | "lined" | "grid" | "dot" | "floral";
  nodes: PageNode[];
}

export function validatePageContent(raw: unknown): raw is JournalPageContent {
  if (typeof raw !== "object" || raw === null) return false;
  const c = raw as Record<string, unknown>;
  if (c.version !== 1) return false;
  if (typeof c.background !== "string") return false;
  if (!Array.isArray(c.nodes)) return false;
  if (c.nodes.length > 200) return false;
  for (const n of c.nodes as unknown[]) {
    if (typeof n !== "object" || n === null) return false;
    const node = n as Record<string, unknown>;
    if (typeof node.id !== "string" || typeof node.type !== "string") return false;
    for (const k of ["x", "y", "w", "h"] as const) {
      if (typeof node[k] !== "number" || !Number.isFinite(node[k])) return false;
    }
  }
  return true;
}

export interface Journal {
  id: string;
  title: string;
  cover_file_id: string | null;
  category: string;
  is_favorite: number;
  page_count: number;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
}
