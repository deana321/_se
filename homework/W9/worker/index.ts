import type { Env } from "./lib/auth";
import {
  json,
  getSession,
  parseCookies,
  checkCsrf,
  checkRateLimit,
  recordLoginFail,
  clearLoginFail,
  hashPassword,
  verifyPassword,
  sha256hex,
  newId,
  sessionCookie,
  clearSessionCookie,
  isSecureReq,
} from "./lib/auth";
import { validatePageContent } from "../shared/types";

const ALLOWED_MIME = new Set(["image/png", "image/jpeg", "image/webp"]);
const MAX_FILE = 8 * 1024 * 1024; // 8MB（免費方案保守值）
const WALLPAPERS = new Set(["gradient-pink", "checker", "night", "milk"]);
const THEMES = new Set(["pink", "lavender"]);
// 手帳紙白名單（V4 紙張選擇器共用）
const PAPERS = new Set([
  "blank", "lined", "grid", "dot", "floral",
  "diary-pink", "planner-lav", "memory-floral", "photo-cream", "travel-kraft", "party-star",
  "checker-bw", "heart-pink", "butterfly-lav", "kira-spark", "retro-win", "wave-zebra",
]);

export default {
  async fetch(req: Request, env: Env): Promise<Response> {
    const url = new URL(req.url);
    const path = url.pathname;

    if (!path.startsWith("/api/")) return new Response(null, { status: 404 });

    // 公開 API
    if (path === "/api/health" && req.method === "GET") {
      return json({ ok: true, app: "Life Atelier", time: new Date().toISOString() });
    }
    if (path === "/api/templates" && req.method === "GET") {
      const rows = await env.DB.prepare("SELECT id, name, description, cover_preview, default_content FROM templates").all();
      return json({ templates: rows.results });
    }
    if (path === "/api/auth/setup" && req.method === "POST") {
      return handleSetup(req, env);
    }
    if (path === "/api/auth/login" && req.method === "POST") {
      return handleLogin(req, env);
    }
    if (path === "/api/auth/logout" && req.method === "POST") {
      const secure = isSecureReq(req);
      const token = parseCookies(req)["la_session"];
      if (token) {
        const h = await sha256hex(token + "|" + env.SESSION_SECRET);
        await env.DB.prepare("DELETE FROM sessions WHERE token_hash=?").bind(h).run();
      }
      return json({ ok: true }, 200, { "set-cookie": clearSessionCookie(secure) });
    }
    if (path === "/api/auth/me" && req.method === "GET") {
      const s = await getSession(env, req);
      if (!s) return json({ loggedIn: false }, 401);
      return json({ loggedIn: true, csrfToken: s.csrf_token });
    }

    // ---- 以下為私人 API，一律驗證 session ----
    const session = await getSession(env, req);
    if (!session) return json({ error: "未登入" }, 401);
    if (!checkCsrf(req, session)) return json({ error: "CSRF 驗證失敗" }, 403);

    // 手帳書櫃
    if (path === "/api/journals" && req.method === "GET") {
      const includeDeleted = url.searchParams.get("deleted") === "1";
      const q = includeDeleted
        ? "SELECT * FROM journals WHERE deleted_at IS NOT NULL ORDER BY updated_at DESC"
        : "SELECT * FROM journals WHERE deleted_at IS NULL ORDER BY updated_at DESC";
      const rows = await env.DB.prepare(q).all();
      return json({ journals: rows.results });
    }
    if (path === "/api/journals" && req.method === "POST") {
      const body = (await req.json().catch(() => null)) as { title?: string; category?: string; templateId?: string; paper?: string } | null;
      if (!body?.title || body.title.length > 80) return json({ error: "標題不合法" }, 400);
      const id = newId("j");
      const now = new Date().toISOString();
      let firstPage = '{"version":1,"background":"blank","nodes":[]}';
      if (body.templateId) {
        const t = await env.DB.prepare("SELECT default_content FROM templates WHERE id=?")
          .bind(body.templateId)
          .first<{ default_content: string }>();
        if (t?.default_content) firstPage = t.default_content;
      }
      // 紙和模板脫鉤：建立時可另選紙（只換紙，版面 nodes 不變）
      if (body.paper) {
        if (!PAPERS.has(body.paper)) return json({ error: "不支援的紙張" }, 400);
        try {
          const c = JSON.parse(firstPage) as { background?: string };
          c.background = body.paper;
          firstPage = JSON.stringify(c);
        } catch {
          return json({ error: "模板內容損壞" }, 500);
        }
      }
      await env.DB.batch([
        env.DB.prepare("INSERT INTO journals (id, title, category, page_count, created_at, updated_at) VALUES (?,?,?,?,?,?)").bind(
          id, body.title.slice(0, 80), (body.category ?? "daily").slice(0, 20), 1, now, now,
        ),
        env.DB.prepare("INSERT INTO journal_pages (id, journal_id, page_index, content_json, updated_at) VALUES (?,?,?,?,?)").bind(
          newId("p"), id, 0, firstPage, now,
        ),
      ]);
      return json({ ok: true, id });
    }
    const journalMatch = path.match(/^\/api\/journals\/([A-Za-z0-9_-]+)(\/pages|\/restore|\/trash|\/duplicate)?$/);
    if (journalMatch) {
      const jid = journalMatch[1];
      const sub = journalMatch[2] ?? "";
      if (req.method === "GET" && sub === "") {
        const j = await env.DB.prepare("SELECT * FROM journals WHERE id=?").bind(jid).first();
        if (!j) return json({ error: "找不到手帳" }, 404);
        const pages = await env.DB.prepare("SELECT * FROM journal_pages WHERE journal_id=? ORDER BY page_index").bind(jid).all();
        return json({ journal: j, pages: pages.results });
      }
      if (req.method === "PATCH" && sub === "") {
        const body = (await req.json().catch(() => null)) as { title?: string; is_favorite?: number; cover_file_id?: string | null } | null;
        if (body?.title !== undefined) {
          if (body.title.length === 0 || body.title.length > 80) return json({ error: "標題不合法" }, 400);
          await env.DB.prepare("UPDATE journals SET title=?, updated_at=? WHERE id=?").bind(body.title, new Date().toISOString(), jid).run();
        }
        if (body?.is_favorite !== undefined) {
          await env.DB.prepare("UPDATE journals SET is_favorite=? WHERE id=?").bind(body.is_favorite ? 1 : 0, jid).run();
        }
        if (body?.cover_file_id !== undefined) {
          if (body.cover_file_id !== null) {
            const f = await env.DB.prepare("SELECT id FROM files WHERE id=?").bind(body.cover_file_id).first();
            if (!f) return json({ error: "封面檔案不存在" }, 400);
          }
          await env.DB.prepare("UPDATE journals SET cover_file_id=?, updated_at=? WHERE id=?").bind(body.cover_file_id, new Date().toISOString(), jid).run();
        }
        return json({ ok: true });
      }
      if (req.method === "POST" && sub === "/duplicate") {
        const j = await env.DB.prepare("SELECT * FROM journals WHERE id=?").bind(jid).first<{
          title: string; cover_file_id: string | null; category: string; is_favorite: number;
        }>();
        if (!j) return json({ error: "找不到手帳" }, 404);
        const nid = newId("j");
        const now = new Date().toISOString();
        const pages = await env.DB.prepare("SELECT page_index, record_date, content_json FROM journal_pages WHERE journal_id=? ORDER BY page_index").bind(jid).all<{
          page_index: number; record_date: string | null; content_json: string;
        }>();
        const stmts = [
          env.DB.prepare("INSERT INTO journals (id, title, cover_file_id, category, is_favorite, page_count, created_at, updated_at) VALUES (?,?,?,?,?,?,?,?)").bind(
            nid, (j.title + " 的複本").slice(0, 80), j.cover_file_id, j.category, 0, pages.results.length, now, now,
          ),
        ];
        for (const p of pages.results) {
          stmts.push(
            env.DB.prepare("INSERT INTO journal_pages (id, journal_id, page_index, record_date, content_json, updated_at) VALUES (?,?,?,?,?,?)").bind(
              newId("p"), nid, p.page_index, p.record_date, p.content_json, now,
            ),
          );
        }
        await env.DB.batch(stmts);
        return json({ ok: true, id: nid });
      }
      if (req.method === "POST" && sub === "/trash") {
        await env.DB.prepare("UPDATE journals SET deleted_at=? WHERE id=?").bind(new Date().toISOString(), jid).run();
        return json({ ok: true });
      }
      if (req.method === "POST" && sub === "/restore") {
        await env.DB.prepare("UPDATE journals SET deleted_at=NULL WHERE id=?").bind(jid).run();
        return json({ ok: true });
      }
      if (req.method === "DELETE" && sub === "") {
        await env.DB.prepare("DELETE FROM journals WHERE id=?").bind(jid).run();
        return json({ ok: true });
      }
      if (req.method === "PUT" && sub === "/pages") {
        // 整頁儲存（含版本化 JSON 驗證 + 自動快照歷史）
        const body = (await req.json().catch(() => null)) as { pageIndex?: number; recordDate?: string; content?: unknown } | null;
        if (body?.pageIndex === undefined || typeof body.pageIndex !== "number") return json({ error: "缺少 pageIndex" }, 400);
        if (!validatePageContent(body.content)) return json({ error: "頁面資料格式不合法" }, 400);
        if (!PAPERS.has((body.content as { background: string }).background)) {
          return json({ error: "不支援的紙張" }, 400);
        }
        const now = new Date().toISOString();
        const existing = await env.DB.prepare("SELECT id FROM journal_pages WHERE journal_id=? AND page_index=?")
          .bind(jid, body.pageIndex)
          .first<{ id: string }>();
        if (existing) {
          await env.DB.prepare("UPDATE journal_pages SET content_json=?, record_date=?, updated_at=? WHERE id=?").bind(
            JSON.stringify(body.content), body.recordDate ?? null, now, existing.id,
          ).run();
        } else {
          await env.DB.prepare("INSERT INTO journal_pages (id, journal_id, page_index, record_date, content_json, updated_at) VALUES (?,?,?,?,?,?)").bind(
            newId("p"), jid, body.pageIndex, body.recordDate ?? null, JSON.stringify(body.content), now,
          ).run();
        }
        await env.DB.prepare("UPDATE journals SET updated_at=?, page_count=(SELECT COUNT(*) FROM journal_pages WHERE journal_id=?) WHERE id=?").bind(now, jid, jid).run();
        return json({ ok: true, savedAt: now });
      }
    }

    // 檔案上傳（私有，經 Worker 代理讀取；禁止公開 R2 URL）
    if (path === "/api/files" && req.method === "GET") {
      const rows = await env.DB.prepare("SELECT id, kind, mime, size, created_at FROM files ORDER BY created_at DESC LIMIT 200").all();
      return json({ files: rows.results });
    }
    if (path === "/api/files" && req.method === "POST") {
      if (!env.FILES) return json({ error: "檔案儲存（R2）尚未啟用" }, 503);
      const form = await req.formData().catch(() => null);
      const file = form?.get("file");
      const kind = String(form?.get("kind") ?? "photo");
      if (!(file instanceof File)) return json({ error: "缺少檔案" }, 400);
      if (!ALLOWED_MIME.has(file.type)) return json({ error: "僅支援 PNG/JPG/WebP" }, 400);
      if (file.size > MAX_FILE) return json({ error: "檔案超過 8MB" }, 400);
      const id = newId("f");
      const ext = file.type === "image/png" ? "png" : file.type === "image/webp" ? "webp" : "jpg";
      const key = `private/${kind}/${id}.${ext}`;
      await env.FILES.put(key, await file.arrayBuffer(), { httpMetadata: { contentType: file.type } });
      await env.DB.prepare("INSERT INTO files (id, r2_key, kind, mime, size) VALUES (?,?,?,?,?)").bind(id, key, kind, file.type, file.size).run();
      return json({ ok: true, fileId: id });
    }
    const fileMatch = path.match(/^\/api\/files\/([A-Za-z0-9_-]+)$/);
    if (fileMatch && req.method === "GET") {
      if (!env.FILES) return json({ error: "檔案儲存（R2）尚未啟用" }, 503);
      const row = await env.DB.prepare("SELECT r2_key, mime FROM files WHERE id=?").bind(fileMatch[1]).first<{ r2_key: string; mime: string }>();
      if (!row) return json({ error: "找不到檔案" }, 404);
      const obj = await env.FILES.get(row.r2_key);
      if (!obj) return json({ error: "檔案遺失" }, 404);
      return new Response(obj.body, { headers: { "content-type": row.mime, "cache-control": "private, max-age=3600" } });
    }

    // 桌面設定 / 便利貼
    if (path === "/api/desktop" && req.method === "GET") {
      const cfg = await env.DB.prepare("SELECT * FROM desktop_config WHERE id='main'").first();
      const notes = await env.DB.prepare("SELECT * FROM sticky_notes ORDER BY updated_at DESC").all();
      return json({ config: cfg, notes: notes.results });
    }
    if (path === "/api/desktop" && req.method === "PUT") {
      const body = (await req.json().catch(() => null)) as Record<string, string> | null;
      const wallpaper = String(body?.wallpaper ?? "gradient-pink");
      const theme = String(body?.theme ?? "pink");
      if (!WALLPAPERS.has(wallpaper) || !THEMES.has(theme)) {
        return json({ error: "不支援的桌布或主題" }, 400);
      }
      const now = new Date().toISOString();
      await env.DB.prepare("UPDATE desktop_config SET wallpaper=?, theme=?, icon_positions=?, widgets=?, updated_at=? WHERE id='main'").bind(
        wallpaper,
        theme,
        JSON.stringify(body?.icon_positions ?? {}).slice(0, 8000),
        JSON.stringify(body?.widgets ?? {}).slice(0, 8000),
        now,
      ).run();
      return json({ ok: true });
    }

    // 素材一覽（V2 唯讀；上傳/分類管理 V5）
    if (path === "/api/assets" && req.method === "GET") {
      const cats = await env.DB.prepare("SELECT * FROM asset_categories ORDER BY name").all();
      const assets = await env.DB.prepare(
        "SELECT a.id, a.name, a.category_id, a.builtin, a.is_favorite, a.use_count, a.file_id, a.created_at FROM assets a WHERE a.deleted_at IS NULL ORDER BY a.created_at DESC LIMIT 200",
      ).all();
      return json({ categories: cats.results, assets: assets.results });
    }

    // 生活日曆：指定月份的頁面紀錄日期（Asia/Taipei 顯示由前端處理）
    if (path === "/api/calendar" && req.method === "GET") {
      const month = url.searchParams.get("month") ?? "";
      if (!/^\d{4}-\d{2}$/.test(month)) return json({ error: "month 格式須為 YYYY-MM" }, 400);
      const rows = await env.DB.prepare(
        "SELECT p.record_date AS date, p.journal_id, j.title FROM journal_pages p JOIN journals j ON j.id=p.journal_id WHERE p.record_date LIKE ? AND j.deleted_at IS NULL ORDER BY p.record_date",
      ).bind(month + "%").all();
      return json({ entries: rows.results });
    }

    return json({ error: "未知 API", version: "v1" }, 404);
  },
} satisfies ExportedHandler<Env>;

async function handleSetup(req: Request, env: Env): Promise<Response> {
  const body = (await req.json().catch(() => null)) as { username?: string; password?: string; setupToken?: string } | null;
  if (!body?.username || !body?.password || !body?.setupToken) return json({ error: "參數不足" }, 400);
  if (body.setupToken !== env.ADMIN_SETUP_TOKEN) return json({ error: "setup token 錯誤" }, 403);
  if (body.password.length < 10) return json({ error: "密碼至少 10 碼" }, 400);
  const exists = await env.DB.prepare("SELECT id FROM admins WHERE id='admin'").first();
  if (exists) return json({ error: "管理員已存在" }, 409);
  const hash = await hashPassword(body.password);
  await env.DB.prepare("INSERT INTO admins (id, username, password_hash) VALUES ('admin',?,?)").bind(body.username.slice(0, 40), hash).run();
  return json({ ok: true });
}

async function handleLogin(req: Request, env: Env): Promise<Response> {
  const ip = req.headers.get("cf-connecting-ip") ?? "local";
  const rl = await checkRateLimit(env, ip);
  if (!rl.ok) return json({ error: `嘗試太頻繁，請 ${rl.retryAfter} 秒後再試` }, 429);
  const body = (await req.json().catch(() => null)) as { username?: string; password?: string } | null;
  if (!body?.username || !body?.password) return json({ error: "請輸入帳號密碼" }, 400);
  const admin = await env.DB.prepare("SELECT username, password_hash FROM admins WHERE id='admin'").first<{ username: string; password_hash: string }>();
  if (!admin || body.username !== admin.username || !(await verifyPassword(body.password, admin.password_hash))) {
    await recordLoginFail(env, ip);
    return json({ error: "帳號或密碼錯誤" }, 401);
  }
  await clearLoginFail(env, ip);
  const token = crypto.randomUUID() + "." + crypto.randomUUID();
  const tokenHash = await sha256hex(token + "|" + env.SESSION_SECRET);
  const csrf = crypto.randomUUID().replace(/-/g, "");
  const expires = new Date(Date.now() + 30 * 24 * 3600 * 1000).toISOString();
  await env.DB.prepare("INSERT INTO sessions (id, token_hash, csrf_token, expires_at, ip, user_agent) VALUES (?,?,?,?,?,?)").bind(
    newId("s"), tokenHash, csrf, expires, ip, (req.headers.get("user-agent") ?? "").slice(0, 200),
  ).run();
  return json({ ok: true, csrfToken: csrf }, 200, { "set-cookie": sessionCookie(token, isSecureReq(req)) });
}
