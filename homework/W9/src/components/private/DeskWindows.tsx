import { useEffect, useState } from "react";
import PixelIcon, { PIXEL_ART } from "../desktop/PixelIcon";
import PageView, { BG_STYLE } from "../reader/PageView";
import { describeTemplate, layoutLine, PAPER_NAME, PAPER_OPTS, PATTERN_OPTS } from "../../lib/templateMeta";

// 選紙器：素色紙＋花色紙兩區（模板管版面，紙另外挑；色票只留圖案不放字）
function PaperPicker({ value, onPick }: { value: string; onPick: (p: string) => void }) {
  const btn = (p: string) => (
    <button
      key={p}
      title={PAPER_NAME[p]}
      aria-label={PAPER_NAME[p]}
      onClick={() => onPick(p)}
      className={`rounded-[3px] border-2 p-0.5 ${value === p ? "border-[#e75480] bg-[#fbd9e8]" : "border-white bg-white/70"}`}
    >
      <span className="block h-10 w-full rounded-[2px] border border-[#c9b6e4]" style={BG_STYLE[p]} />
    </button>
  );
  return (
    <>
      <p className="mb-0.5 text-[11px] font-bold">素色紙</p>
      <div className="grid grid-cols-3 gap-1 sm:grid-cols-6">{PAPER_OPTS.map(btn)}</div>
      <p className="mb-0.5 mt-1.5 text-[11px] font-bold">花色圖案紙 ✦</p>
      <div className="grid grid-cols-3 gap-1 sm:grid-cols-6">{PATTERN_OPTS.map(btn)}</div>
    </>
  );
}
function withPaper(json: string, paper: string): string {
  try {
    const c = JSON.parse(json) as { background?: string };
    if (paper) c.background = paper;
    return JSON.stringify(c);
  } catch {
    return json;
  }
}
import { api, type Asset, type CalEntry, type FileMeta, type JournalMeta, type TemplateMeta } from "../../lib/api";

function fmtDate(iso: string): string {
  try {
    return new Date(iso).toLocaleDateString("zh-TW", { timeZone: "Asia/Taipei", year: "numeric", month: "2-digit", day: "2-digit" });
  } catch {
    return iso;
  }
}

function Err({ msg }: { msg: string }) {
  if (!msg) return null;
  return <p className="well border-[#e75480] px-2 py-1 text-[12px] font-bold text-[#e75480]">⚠ {msg}</p>;
}

/* ---------- My Journals：實體書櫃（封面/清單/搜尋/分類/收藏/改名/複製/刪除） ---------- */
export const CATEGORIES = [
  { id: "daily", name: "每日" },
  { id: "weekly", name: "週記" },
  { id: "monthly", name: "月度" },
  { id: "photo", name: "照片" },
  { id: "travel", name: "旅行" },
  { id: "special", name: "紀念" },
];
export const catName = (id: string) => CATEGORIES.find((c) => c.id === id)?.name ?? id;

type FullJournal = JournalMeta & { cover_file_id: string | null };

export function JournalsWindow({ onOpenJournal, refreshNonce }: {
  onOpenJournal: (id: string, title: string) => void;
  refreshNonce: number;
}) {
  const [list, setList] = useState<FullJournal[]>([]);
  const [err, setErr] = useState("");
  const [mode, setMode] = useState<"cover" | "list">("cover");
  const [search, setSearch] = useState("");
  const [cat, setCat] = useState("all");
  const [favOnly, setFavOnly] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState("");
  // 建立精靈
  const [creating, setCreating] = useState(false);
  const [templates, setTemplates] = useState<TemplateMeta[]>([]);
  const [wizTemplate, setWizTemplate] = useState<string | null>(null);
  const [wizPaper, setWizPaper] = useState(""); // "" = 跟模板預設紙
  const [wizTitle, setWizTitle] = useState("");
  const [wizCat, setWizCat] = useState("daily");
  const [busy, setBusy] = useState(false);

  const load = () => {
    setErr("");
    api.journals()
      .then((r) => setList(r.journals as FullJournal[]))
      .catch((e) => setErr(e instanceof Error ? e.message : "讀取失敗"));
  };
  useEffect(load, [refreshNonce]);
  useEffect(() => {
    api.templates().then((r) => setTemplates(r.templates)).catch(() => setTemplates([]));
  }, []);

  async function act(p: Promise<unknown>) {
    setErr("");
    try {
      await p;
      load();
    } catch (e) {
      setErr(e instanceof Error ? e.message : "操作失敗");
    }
  }

  async function create() {
    if (!wizTemplate) {
      setErr("先選一款表紙");
      return;
    }
    const title = wizTitle.trim();
    if (!title || title.length > 80) {
      setErr("書名 1～80 字");
      return;
    }
    setBusy(true);
    try {
      const r = await api.createJournal(title, wizCat, wizTemplate, wizPaper || undefined);
      setCreating(false);
      setWizTemplate(null);
      setWizPaper("");
      setWizTitle("");
      load();
      onOpenJournal(r.id, title);
    } catch (e) {
      setErr(e instanceof Error ? e.message : "建立失敗");
    } finally {
      setBusy(false);
    }
  }

  const shown = list.filter(
    (j) =>
      (!search || j.title.includes(search.trim())) &&
      (cat === "all" || j.category === cat) &&
      (!favOnly || j.is_favorite === 1),
  );

  return (
    <div className="space-y-2">
      {/* 工具列 */}
      <div className="flex flex-wrap items-center gap-1.5">
        <input
          value={search} onChange={(e) => setSearch(e.target.value)} placeholder="🔍 搜書名…"
          className="well min-w-0 flex-1 px-2 py-1 text-[12px] outline-none"
        />
        <button onClick={() => setFavOnly((v) => !v)} className={`bevel-btn rounded-[3px] px-2 py-1 text-[12px] font-bold ${favOnly ? "pressed" : ""}`}>★</button>
        <button onClick={() => setMode(mode === "cover" ? "list" : "cover")} className="bevel-btn rounded-[3px] px-2 py-1 text-[12px] font-bold">
          {mode === "cover" ? "☰ 清單" : "🖼 封面"}
        </button>
        <button onClick={() => { setCreating(true); setErr(""); }} className="bevel-btn rounded-[3px] px-2 py-1 text-[12px] font-bold text-[#e75480]">＋新手帳</button>
      </div>
      <div className="flex flex-wrap gap-1">
        {[{ id: "all", name: "全部" }, ...CATEGORIES].map((c) => (
          <button
            key={c.id} onClick={() => setCat(c.id)}
            className={`bevel-btn rounded-[3px] px-2 py-0.5 text-[11px] font-bold ${cat === c.id ? "pressed" : ""}`}
          >
            {c.name}
          </button>
        ))}
      </div>
      <Err msg={err} />

      {/* 建立精靈 */}
      {creating && (
        <div className="win98 rounded-[3px] p-2">
          <p className="font-pixel text-[13px] font-bold">✦ Step 1・選表紙（每款紙張版面都不同）</p>
          <div className="mt-1 grid grid-cols-2 gap-1.5 sm:grid-cols-3">
            {templates.map((t) => (
              <button
                key={t.id}
                onClick={() => setWizTemplate(t.id)}
                className={`well flex flex-col items-center gap-0.5 p-1.5 ${wizTemplate === t.id ? "!border-[#e75480] !bg-[#fbd9e8]" : ""}`}
              >
                <span className="max-h-24 w-full overflow-hidden rounded-[2px] border border-[#c9b6e4]">
                  <PageView contentJson={t.default_content} wireframe />
                </span>
                <span className="font-pixel text-[11px] font-bold">{t.name}</span>
                <span className="font-pixel text-[9px] text-[#e75480]">{layoutLine(describeTemplate(t.default_content))}</span>
              </button>
            ))}
          </div>
          <p className="font-pixel mt-2 text-[13px] font-bold">✦ Step 2・選紙（和模板分開，愛用哪款就用哪款）</p>
          <div className="mt-1">
            <button
              onClick={() => setWizPaper("")}
              className={`mb-1 w-full rounded-[3px] border-2 py-1 text-[12px] font-bold ${wizPaper === "" ? "border-[#e75480] bg-[#fbd9e8]" : "border-white bg-white/70"}`}
            >
              跟模板預設紙
            </button>
            <PaperPicker value={wizPaper} onPick={setWizPaper} />
          </div>
          {wizTemplate && (
            <div className="mt-1">
              <p className="mb-0.5 text-[11px] font-bold">預覽（{templates.find((t) => t.id === wizTemplate)?.name} × {wizPaper ? PAPER_NAME[wizPaper] : "模板預設紙"}）：</p>
              <div className="max-h-44 overflow-hidden rounded-[2px] border border-[#c9b6e4]">
                <PageView contentJson={withPaper(templates.find((t) => t.id === wizTemplate)?.default_content ?? "", wizPaper)} wireframe />
              </div>
            </div>
          )}
          <p className="font-pixel mt-2 text-[13px] font-bold">✦ Step 3・取名＋分類</p>
          <div className="mt-1 space-y-1.5">
            <input
              value={wizTitle} onChange={(e) => setWizTitle(e.target.value)} placeholder="書名（1～80字）" maxLength={80}
              className="well w-full px-2 py-1 text-[12px] outline-none"
            />
            <div className="flex flex-wrap gap-1">
              {CATEGORIES.map((c) => (
                <button
                  key={c.id} type="button" onClick={() => setWizCat(c.id)}
                  className={`bevel-btn rounded-[3px] px-2.5 py-1 text-[12px] font-bold ${wizCat === c.id ? "pressed" : ""}`}
                >
                  {c.name}
                </button>
              ))}
            </div>
          </div>
          <div className="mt-2 flex gap-1.5">
            <button onClick={create} disabled={busy} className="bevel-btn flex-1 rounded-[3px] py-1 text-[12px] font-bold text-[#e75480] disabled:opacity-60">
              {busy ? "裝訂中…" : "建立 →"}
            </button>
            <button onClick={() => setCreating(false)} className="bevel-btn rounded-[3px] px-3 py-1 text-[12px]">取消</button>
          </div>
        </div>
      )}

      {/* 書櫃本體 */}
      {shown.length === 0 ? (
        <p className="well px-2 py-3 text-center text-[12px]">架上沒書。按「＋新手帳」從模板生第一本 ♡</p>
      ) : mode === "cover" ? (
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {shown.map((j) => (
            <div key={j.id} className="flex flex-col border-2 border-white bg-white/90 shadow">
              <button onClick={() => onOpenJournal(j.id, j.title)} className="relative block h-32 overflow-hidden bg-gradient-to-br from-[#f8dce8] to-[#c9b6e4]">
                {j.cover_file_id ? (
                  <img src={`/api/files/${j.cover_file_id}`} alt={j.title} loading="lazy" className="h-full w-full object-cover" />
                ) : (
                  <span className="flex h-full flex-col items-center justify-center gap-1">
                    <PixelIcon name="diary" size={44} />
                    <span className="font-pixel px-1 text-center text-[10px] font-bold text-[#655b70]">{catName(j.category)}</span>
                  </span>
                )}
                {j.is_favorite === 1 && <span className="absolute right-1 top-1 text-sm">★</span>}
              </button>
              <div className="p-1.5">
                {editingId === j.id ? (
                  <span className="flex gap-1">
                    <input value={editTitle} onChange={(e) => setEditTitle(e.target.value)} maxLength={80} className="well min-w-0 flex-1 px-1 py-0.5 text-[12px] outline-none" />
                    <button onClick={() => { void act(api.updateJournal(j.id, { title: editTitle.trim() }).then(() => setEditingId(null))); }} className="bevel-btn px-1 text-[11px] font-bold">✓</button>
                    <button onClick={() => setEditingId(null)} className="bevel-btn px-1 text-[11px]">✕</button>
                  </span>
                ) : (
                  <p className="truncate text-[12px] font-bold" title={j.title}>{j.title}</p>
                )}
                <p className="text-[10px] text-[#655b70]">{catName(j.category)}・{j.page_count}頁・{fmtDate(j.updated_at)}</p>
                <div className="mt-1 flex flex-wrap gap-1">
                  <MiniBtn label="開啟" onClick={() => onOpenJournal(j.id, j.title)} />
                  <MiniBtn label="改名" onClick={() => { setEditingId(j.id); setEditTitle(j.title); }} />
                  <MiniBtn label={j.is_favorite ? "★" : "☆"} onClick={() => act(api.updateJournal(j.id, { is_favorite: j.is_favorite ? 0 : 1 }))} />
                  <MiniBtn label="複製" onClick={() => act(api.duplicateJournal(j.id))} />
                  <MiniBtn label="刪除" danger onClick={() => act(api.trashJournal(j.id))} />
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <ul className="space-y-1.5">
          {shown.map((j) => (
            <li key={j.id} className="well flex items-center gap-2 px-2 py-1.5">
              {j.cover_file_id
                ? <img src={`/api/files/${j.cover_file_id}`} alt="" className="h-9 w-9 rounded-[2px] border border-[#c9b6e4] object-cover" />
                : <PixelIcon name="diary" size={28} />}
              <span className="min-w-0 flex-1">
                {editingId === j.id ? (
                  <span className="flex gap-1">
                    <input value={editTitle} onChange={(e) => setEditTitle(e.target.value)} maxLength={80} className="well min-w-0 flex-1 px-1 py-0.5 text-[12px] outline-none" />
                    <button onClick={() => { void act(api.updateJournal(j.id, { title: editTitle.trim() }).then(() => setEditingId(null))); }} className="bevel-btn px-1 text-[11px] font-bold">✓</button>
                    <button onClick={() => setEditingId(null)} className="bevel-btn px-1 text-[11px]">✕</button>
                  </span>
                ) : (
                  <button onClick={() => onOpenJournal(j.id, j.title)} className="block w-full truncate text-left text-[12px] font-bold hover:underline">{j.is_favorite ? "★ " : ""}{j.title}</button>
                )}
                <span className="block text-[10px] text-[#655b70]">{catName(j.category)}・{j.page_count}頁・{fmtDate(j.updated_at)}</span>
              </span>
              <span className="flex shrink-0 gap-1">
                <MiniBtn label="改名" onClick={() => { setEditingId(j.id); setEditTitle(j.title); }} />
                <MiniBtn label="複製" onClick={() => act(api.duplicateJournal(j.id))} />
                <MiniBtn label="刪除" danger onClick={() => act(api.trashJournal(j.id))} />
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function MiniBtn({ label, onClick, danger }: { label: string; onClick: () => void; danger?: boolean }) {
  return (
    <button onClick={onClick} className={`bevel-btn rounded-[2px] px-1.5 py-0.5 text-[10px] font-bold ${danger ? "text-[#a3123f]" : ""}`}>
      {label}
    </button>
  );
}

// 讀出某頁目前的紙
function currentBg(json: string): string {
  try {
    return (JSON.parse(json) as { background?: string }).background ?? "";
  } catch {
    return "";
  }
}

/* ---------- 閱讀器（V3：單頁＋上下頁＋跳頁＋換封面；雙頁翻頁動畫 V4） ---------- */
export function JournalReader({ id, onChanged }: { id: string; onChanged: () => void }) {
  const [journal, setJournal] = useState<(FullJournal & { created_at: string }) | null>(null);
  const [pages, setPages] = useState<{ id: string; page_index: number; record_date: string | null; content_json: string }[]>([]);
  const [idx, setIdx] = useState(0);
  const [jump, setJump] = useState("");
  const [err, setErr] = useState("");
  const [pickingCover, setPickingCover] = useState(false);
  const [showPaper, setShowPaper] = useState(false);
  const [files, setFiles] = useState<FileMeta[]>([]);

  const load = () => {
    setErr("");
    api.journalDetail(id)
      .then((r) => {
        setJournal(r.journal as FullJournal & { created_at: string });
        const sorted = [...r.pages].sort((a, b) => a.page_index - b.page_index);
        setPages(sorted);
        setIdx((i) => Math.min(i, Math.max(0, sorted.length - 1)));
      })
      .catch((e) => setErr(e instanceof Error ? e.message : "讀取失敗"));
  };
  useEffect(load, [id]);

  async function setCover(fileId: string | null) {
    try {
      await api.updateJournal(id, { cover_file_id: fileId });
      setPickingCover(false);
      load();
      onChanged();
    } catch (e) {
      setErr(e instanceof Error ? e.message : "換封面失敗");
    }
  }

  const page = pages[idx];

  async function changePaper(bg: string) {
    if (!page) return;
    try {
      const c = JSON.parse(page.content_json) as { background?: string };
      c.background = bg;
      await api.savePage(id, page.page_index, page.record_date, c);
      setShowPaper(false);
      load();
    } catch (e) {
      setErr(e instanceof Error ? e.message : "換紙失敗");
    }
  }

  if (!journal) return <div className="py-8 text-center text-[12px]">{err ? <Err msg={err} /> : "翻開中… ♡"}</div>;

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-1.5">
        <button onClick={() => setIdx((i) => Math.max(0, i - 1))} disabled={idx === 0} className="bevel-btn rounded-[3px] px-2 py-0.5 text-[12px] font-black disabled:opacity-40">‹ 上頁</button>
        <span className="font-pixel flex-1 text-center text-[12px] font-bold">
          {pages.length === 0 ? "空的" : `第 ${idx + 1} / ${pages.length} 頁`}
          {page?.record_date ? `・${page.record_date}` : ""}
        </span>
        <button onClick={() => setIdx((i) => Math.min(pages.length - 1, i + 1))} disabled={idx >= pages.length - 1} className="bevel-btn rounded-[3px] px-2 py-0.5 text-[12px] font-black disabled:opacity-40">下頁 ›</button>
      </div>
      <div className="flex gap-1.5">
        <input
          value={jump} onChange={(e) => setJump(e.target.value)} placeholder="跳頁…" inputMode="numeric"
          className="well w-20 px-2 py-0.5 text-[12px] outline-none"
        />
        <button
          onClick={() => {
            const n = Number(jump);
            if (Number.isInteger(n) && n >= 1 && n <= pages.length) setIdx(n - 1);
            setJump("");
          }}
          className="bevel-btn rounded-[3px] px-2 py-0.5 text-[11px] font-bold"
        >
          跳
        </button>
        <span className="flex-1" />
        <button onClick={() => setShowPaper((v) => !v)} className="bevel-btn rounded-[3px] px-2 py-0.5 text-[11px] font-bold">
          換紙
        </button>
        <button
          onClick={() => {
            setPickingCover((v) => !v);
            if (!pickingCover) api.files().then((r) => setFiles(r.files)).catch(() => setFiles([]));
          }}
          className="bevel-btn rounded-[3px] px-2 py-0.5 text-[11px] font-bold"
        >
          換封面
        </button>
      </div>
      <Err msg={err} />
      {showPaper && page && (
        <div className="win98 max-h-64 overflow-auto rounded-[3px] p-1.5">
          <p className="mb-1 text-[11px] font-bold">這頁換紙（只換紙，字和圖不動）：</p>
          <PaperPicker value={currentBg(page.content_json)} onPick={changePaper} />
        </div>
      )}
      {pickingCover && (
        <div className="win98 rounded-[3px] p-1.5">
          <p className="mb-1 text-[11px] font-bold">從我的照片選一張當封面：</p>
          <div className="grid max-h-36 grid-cols-4 gap-1 overflow-auto">
            <button onClick={() => setCover(null)} className="bevel-btn rounded-[2px] p-1 text-[10px] font-bold">移除<br />封面</button>
            {files.map((f) => (
              <button key={f.id} onClick={() => setCover(f.id)} className={`rounded-[2px] border-2 ${journal.cover_file_id === f.id ? "border-[#e75480]" : "border-white"}`}>
                <img src={`/api/files/${f.id}`} alt="" loading="lazy" className="h-14 w-full object-cover" />
              </button>
            ))}
          </div>
          {files.length === 0 && <p className="text-[11px]">還沒上傳照片，先去 My Photos 傳一張 ♡</p>}
        </div>
      )}
      {page ? (
        <PageView contentJson={page.content_json} />
      ) : (
        <p className="well px-2 py-4 text-center text-[12px]">這本還沒有頁面</p>
      )}
      <p className="text-center text-[11px] text-[#655b70]">※ 打字＋貼紙編輯器是 V4，這裡先看得到存得到的內容。</p>
    </div>
  );
}

/* ---------- Templates（真實模板資料＋版面預覽） ---------- */

export function TemplatesWindow() {
  const [list, setList] = useState<TemplateMeta[]>([]);
  const [err, setErr] = useState("");
  useEffect(() => {
    api.templates().then((r) => setList(r.templates)).catch((e) => setErr(e instanceof Error ? e.message : "讀取失敗"));
  }, []);
  return (
    <div className="space-y-2">
      <p className="font-pixel text-[13px] font-bold">📁 {list.length} 種表紙（和原版分開保存）</p>
      <Err msg={err} />
      <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
        {list.map((t) => (
          <div key={t.id} className="well flex gap-2 px-2 py-1.5">
            <div className="max-h-28 w-20 shrink-0 overflow-hidden rounded-[2px] border border-[#c9b6e4]">
              <PageView contentJson={t.default_content} wireframe />
            </div>
            <span className="min-w-0">
              <span className="font-pixel block text-[12px] font-bold">▸ {t.name}</span>
              <span className="block text-[11px] text-[#655b70]">{t.description}</span>
              <span className="font-pixel mt-0.5 block text-[10px] text-[#e75480]">{layoutLine(describeTemplate(t.default_content))}</span>
            </span>
          </div>
        ))}
      </div>
      <p className="text-[11px] text-[#655b70]">※ 去 My Journals 按「＋新手帳」就能以此建立。</p>
    </div>
  );
}

/* ---------- My Photos（R2 上傳＋瀏覽，真功能） ---------- */
export function PhotosWindow() {
  const [files, setFiles] = useState<FileMeta[]>([]);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const load = () => {
    api.files().then((r) => setFiles(r.files)).catch((e) => setErr(e instanceof Error ? e.message : "讀取失敗"));
  };
  useEffect(load, []);

  async function onPick(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    e.target.value = "";
    if (!f) return;
    setErr("");
    if (!["image/png", "image/jpeg", "image/webp"].includes(f.type)) {
      setErr("只收 PNG / JPG / WebP 喔");
      return;
    }
    if (f.size > 8 * 1024 * 1024) {
      setErr("檔案超過 8MB（免費方案上限）");
      return;
    }
    setBusy(true);
    try {
      await api.uploadFile(f, "photo");
      load();
    } catch (ex) {
      setErr(ex instanceof Error ? ex.message : "上傳失敗");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-2">
      <div className="flex items-center gap-2">
        <p className="font-pixel flex-1 text-[13px] font-bold">📸 {files.length} 張照片（R2保險箱）</p>
        <label className={`bevel-btn cursor-pointer rounded-[3px] px-2 py-0.5 text-[11px] font-bold ${busy ? "opacity-60" : ""}`}>
          {busy ? "上傳中…" : "＋上傳"}
          <input type="file" accept="image/png,image/jpeg,image/webp" className="hidden" onChange={onPick} disabled={busy} />
        </label>
      </div>
      <Err msg={err} />
      {files.length === 0 ? (
        <p className="well px-2 py-3 text-center text-[12px]">還沒有照片，按「＋上傳」放第一張 ♡</p>
      ) : (
        <div className="grid grid-cols-3 gap-1.5">
          {files.map((f) => (
            <figure key={f.id} className="border-2 border-white bg-white pb-1 shadow">
              <img src={`/api/files/${f.id}`} alt={f.id} loading="lazy" className="h-20 w-full object-cover sm:h-24" />
              <figcaption className="font-pixel px-1 text-[9px] text-[#655b70]">{(f.size / 1024).toFixed(0)}KB・{fmtDate(f.created_at)}</figcaption>
            </figure>
          ))}
        </div>
      )}
    </div>
  );
}

/* ---------- My Stickers（內建點陣貼紙包，真實展示） ---------- */
export function StickersWindow() {
  const names = Object.keys(PIXEL_ART);
  const [cats, setCats] = useState<{ id: string; name: string }[]>([]);
  const [assets, setAssets] = useState<Asset[]>([]);
  useEffect(() => {
    api.assets().then((r) => { setCats(r.categories); setAssets(r.assets); }).catch(() => {});
  }, []);
  return (
    <div className="space-y-2">
      <p className="font-pixel text-[13px] font-bold">✨ 內建 {names.length} 款＋雲端 {assets.length} 款</p>
      <div className="grid grid-cols-4 gap-1.5 sm:grid-cols-5">
        {names.map((n) => (
          <div key={n} className="well flex flex-col items-center gap-0.5 py-1.5">
            <PixelIcon name={n} size={28} />
            <span className="font-pixel text-[9px] text-[#655b70]">{n}</span>
          </div>
        ))}
      </div>
      {cats.length > 0 && (
        <p className="well px-2 py-1 text-[11px]">雲端分類：{cats.map((c) => c.name).join("・")}（上傳與收藏集 V5）</p>
      )}
      <p className="text-[11px] text-[#655b70]">※ V4 手帳編輯器可直接插入這些貼紙。</p>
    </div>
  );
}

/* ---------- My Calendar（record_date 真資料） ---------- */
function taipeiToday(): string {
  return new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Taipei" });
}

export function CalendarWindow() {
  const today = taipeiToday();
  const [month, setMonth] = useState(today.slice(0, 7));
  const [entries, setEntries] = useState<CalEntry[]>([]);
  const [sel, setSel] = useState<string>(today);
  const [err, setErr] = useState("");

  useEffect(() => {
    setErr("");
    api.calendar(month).then((r) => setEntries(r.entries)).catch((e) => setErr(e instanceof Error ? e.message : "讀取失敗"));
  }, [month]);

  const [y, m] = month.split("-").map(Number);
  const firstDow = new Date(y, m - 1, 1).getDay();
  const days = new Date(y, m, 0).getDate();
  const byDate = new Map<string, CalEntry[]>();
  for (const e of entries) {
    const arr = byDate.get(e.date) ?? [];
    arr.push(e);
    byDate.set(e.date, arr);
  }
  const shift = (d: number) => {
    const dt = new Date(y, m - 1 + d, 1);
    setMonth(`${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, "0")}`);
  };
  const selList = byDate.get(sel) ?? [];

  return (
    <div className="space-y-2">
      <div className="flex items-center gap-1">
        <button onClick={() => shift(-1)} className="bevel-btn rounded-[3px] px-2 py-0.5 text-[12px] font-black">‹</button>
        <p className="font-pixel flex-1 text-center text-[13px] font-bold">📅 {month}</p>
        <button onClick={() => shift(1)} className="bevel-btn rounded-[3px] px-2 py-0.5 text-[12px] font-black">›</button>
      </div>
      <Err msg={err} />
      <div className="grid grid-cols-7 gap-[2px] text-center text-[10px] font-bold text-[#655b70]">
        {["日", "一", "二", "三", "四", "五", "六"].map((d) => <span key={d}>{d}</span>)}
      </div>
      <div className="grid grid-cols-7 gap-[2px]">
        {Array.from({ length: firstDow }).map((_, i) => <span key={`e${i}`} />)}
        {Array.from({ length: days }).map((_, i) => {
          const day = i + 1;
          const ds = `${month}-${String(day).padStart(2, "0")}`;
          const has = byDate.has(ds);
          const isToday = ds === today;
          return (
            <button
              key={day}
              onClick={() => setSel(ds)}
              className={`flex h-9 flex-col items-center justify-center rounded-[3px] border text-[12px] font-bold ${
                sel === ds ? "border-[#e75480] bg-[#e75480] text-white" : isToday ? "border-[#e75480] bg-white" : "border-[#c9b6e4] bg-white/80"
              }`}
            >
              {day}
              <span className={`h-1 w-1 rounded-full ${has ? "bg-[#e75480]" : "bg-transparent"} ${sel === ds && has ? "bg-white" : ""}`} />
            </button>
          );
        })}
      </div>
      <div className="well min-h-10 px-2 py-1 text-[12px]">
        {selList.length === 0 ? `${sel} 沒有紀錄` : selList.map((e) => <p key={e.journal_id + e.date}>📔 {e.title}</p>)}
      </div>
    </div>
  );
}

/* ---------- Recycle Bin（還原＋永久刪除，真功能） ---------- */
export function TrashWindow() {
  const [list, setList] = useState<JournalMeta[]>([]);
  const [err, setErr] = useState("");
  const load = () => {
    setErr("");
    api.trashed().then((r) => setList(r.journals)).catch((e) => setErr(e instanceof Error ? e.message : "讀取失敗"));
  };
  useEffect(load, []);

  async function restore(id: string) {
    try {
      await api.restoreJournal(id);
      load();
    } catch (e) {
      setErr(e instanceof Error ? e.message : "還原失敗");
    }
  }
  async function del(id: string, title: string) {
    if (!window.confirm(`永久刪除「${title}」？刪掉就回不來了！`)) return;
    try {
      await api.deleteJournal(id);
      load();
    } catch (e) {
      setErr(e instanceof Error ? e.message : "刪除失敗");
    }
  }

  return (
    <div className="space-y-2">
      <p className="font-pixel text-[13px] font-bold">🗑️ 資源回收筒（{list.length}）</p>
      <Err msg={err} />
      {list.length === 0 ? (
        <p className="well px-2 py-3 text-center text-[12px]">空空如也，很乾淨 ♡</p>
      ) : (
        <ul className="space-y-1.5">
          {list.map((j) => (
            <li key={j.id} className="well flex items-center gap-1.5 px-2 py-1.5">
              <span className="flex-1 truncate text-[12px] font-bold">{j.title}</span>
              <button onClick={() => restore(j.id)} className="bevel-btn rounded-[3px] px-1.5 py-0.5 text-[11px] font-bold">還原</button>
              <button onClick={() => del(j.id, j.title)} className="bevel-btn rounded-[3px] px-1.5 py-0.5 text-[11px] font-bold text-[#a3123f]">刪除</button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/* ---------- Settings（桌布＋主題，真儲存） ---------- */
export const WALLPAPER_OPTS = [
  { id: "gradient-pink", name: "粉紫漸層", bg: "linear-gradient(135deg,#fbcfe3,#e8ddf8 60%,#c9b6e4)" },
  { id: "checker", name: "格子布", bg: "repeating-linear-gradient(45deg,#f8dce8 0 8px,#fcebf3 8px 16px)" },
  { id: "night", name: "紫夜", bg: "linear-gradient(160deg,#2b2536,#655b70 55%,#b388d9)" },
  { id: "milk", name: "牛奶白", bg: "#fffafd" },
];
export const THEME_OPTS = [
  { id: "pink", name: "深粉" },
  { id: "lavender", name: "薰衣草" },
];

export function SettingsWindow({ wallpaper, theme, onPick }: {
  wallpaper: string;
  theme: string;
  onPick: (wallpaper: string, theme: string) => void;
}) {
  return (
    <div className="space-y-3">
      <div>
        <p className="mb-1 text-[12px] font-bold">🖼 桌布（馬上換＋自動存）</p>
        <div className="grid grid-cols-4 gap-1.5">
          {WALLPAPER_OPTS.map((o) => (
            <button
              key={o.id}
              onClick={() => onPick(o.id, theme)}
              className={`flex flex-col items-center gap-0.5 rounded-[3px] border-2 p-1 ${wallpaper === o.id ? "border-[#e75480]" : "border-white"}`}
            >
              <span className="h-10 w-full rounded-[2px] border border-[#c9b6e4]" style={{ background: o.bg }} />
              <span className="text-[10px] font-bold">{o.name}</span>
            </button>
          ))}
        </div>
      </div>
      <div>
        <p className="mb-1 text-[12px] font-bold">🎨 視窗主題</p>
        <div className="flex gap-1.5">
          {THEME_OPTS.map((o) => (
            <button
              key={o.id}
              onClick={() => onPick(wallpaper, o.id)}
              className={`bevel-btn flex-1 rounded-[3px] px-2 py-1 text-[12px] font-bold ${theme === o.id ? "pressed" : ""}`}
            >
              {o.name}
            </button>
          ))}
        </div>
      </div>
      <p className="well px-2 py-1 text-[11px]">便利貼＋小工具是 V5，便利貼資料已在後端備好。</p>
    </div>
  );
}
