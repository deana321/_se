-- Life Atelier D1 schema v1
-- 時區一律存 UTC ISO8601，顯示層轉 Asia/Taipei
-- 圖片本體放 R2，D1 只存 key / metadata / 引用關係
-- 注意：D1 不支援 PRAGMA（ journals 等皆用預設模式）

-- 管理員（僅一列）
CREATE TABLE IF NOT EXISTS admins (
  id TEXT PRIMARY KEY,               -- 'admin'
  username TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,       -- PBKDF2-SHA256 salt:iterations:hash (base64)
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);

-- Sessions（後端驗證，HttpOnly cookie 存 token hash）
CREATE TABLE IF NOT EXISTS sessions (
  id TEXT PRIMARY KEY,               -- session id (uuid)
  token_hash TEXT NOT NULL UNIQUE,   -- SHA-256(token)
  csrf_token TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  expires_at TEXT NOT NULL,
  ip TEXT,
  user_agent TEXT
);
CREATE INDEX IF NOT EXISTS idx_sessions_expires ON sessions(expires_at);

-- 登入頻率限制（按 IP）
CREATE TABLE IF NOT EXISTS login_attempts (
  ip TEXT PRIMARY KEY,
  count INTEGER NOT NULL DEFAULT 0,
  first_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  locked_until TEXT
);

-- 手帳
CREATE TABLE IF NOT EXISTS journals (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  cover_file_id TEXT,                -- -> files.id
  category TEXT NOT NULL DEFAULT 'daily',
  is_favorite INTEGER NOT NULL DEFAULT 0,
  page_count INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  deleted_at TEXT                      -- NULL=正常；有值=在資源回收筒
);
CREATE INDEX IF NOT EXISTS idx_journals_updated ON journals(updated_at DESC);
CREATE INDEX IF NOT EXISTS idx_journals_deleted ON journals(deleted_at);
CREATE INDEX IF NOT EXISTS idx_journals_category ON journals(category);

-- 手帳頁面（content 為版本化 JSON，見 shared/pageSchema）
CREATE TABLE IF NOT EXISTS journal_pages (
  id TEXT PRIMARY KEY,
  journal_id TEXT NOT NULL REFERENCES journals(id) ON DELETE CASCADE,
  page_index INTEGER NOT NULL,
  record_date TEXT,                  -- YYYY-MM-DD（日曆用；非建立日期）
  content_json TEXT NOT NULL DEFAULT '{"version":1,"nodes":[]}',
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  UNIQUE(journal_id, page_index)
);
CREATE INDEX IF NOT EXISTS idx_pages_journal ON journal_pages(journal_id, page_index);
CREATE INDEX IF NOT EXISTS idx_pages_record_date ON journal_pages(record_date);

-- 模板（與實際手帳分開保存）
CREATE TABLE IF NOT EXISTS templates (
  id TEXT PRIMARY KEY,               -- daily/weekly/monthly/photo/travel/special
  name TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  cover_preview TEXT NOT NULL DEFAULT '',  -- 內建示範圖路徑（public/ 限定）
  default_content TEXT NOT NULL DEFAULT '{"version":1,"nodes":[]}',
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);

-- 檔案（R2 物件的 metadata；D1 存引用）
CREATE TABLE IF NOT EXISTS files (
  id TEXT PRIMARY KEY,               -- 同 R2 key 前綴
  r2_key TEXT NOT NULL UNIQUE,
  kind TEXT NOT NULL,                -- photo/sticker/wallpaper/cover/export
  mime TEXT NOT NULL,
  size INTEGER NOT NULL,
  width INTEGER,
  height INTEGER,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE INDEX IF NOT EXISTS idx_files_kind ON files(kind);

-- 素材
CREATE TABLE IF NOT EXISTS assets (
  id TEXT PRIMARY KEY,
  file_id TEXT REFERENCES files(id) ON DELETE SET NULL,
  category_id TEXT REFERENCES asset_categories(id) ON DELETE SET NULL,
  name TEXT NOT NULL,
  builtin INTEGER NOT NULL DEFAULT 0,  -- 1=內建示範（可公開）
  is_favorite INTEGER NOT NULL DEFAULT 0,
  use_count INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  deleted_at TEXT
);
CREATE INDEX IF NOT EXISTS idx_assets_category ON assets(category_id);
CREATE INDEX IF NOT EXISTS idx_assets_fav ON assets(is_favorite);

CREATE TABLE IF NOT EXISTS asset_categories (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL UNIQUE,         -- Girly / Retro Y2K / Dreamy / Photo Deco / Journal / Sparkle ...
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);

CREATE TABLE IF NOT EXISTS asset_tags (
  asset_id TEXT NOT NULL REFERENCES assets(id) ON DELETE CASCADE,
  tag TEXT NOT NULL,
  PRIMARY KEY (asset_id, tag)
);

CREATE TABLE IF NOT EXISTS asset_collections (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE TABLE IF NOT EXISTS asset_collection_items (
  collection_id TEXT NOT NULL REFERENCES asset_collections(id) ON DELETE CASCADE,
  asset_id TEXT NOT NULL REFERENCES assets(id) ON DELETE CASCADE,
  PRIMARY KEY (collection_id, asset_id)
);

-- 頁面引用素材（刪素材前檢查）
CREATE TABLE IF NOT EXISTS page_asset_refs (
  page_id TEXT NOT NULL REFERENCES journal_pages(id) ON DELETE CASCADE,
  asset_id TEXT NOT NULL REFERENCES assets(id),
  PRIMARY KEY (page_id, asset_id)
);
CREATE INDEX IF NOT EXISTS idx_refs_asset ON page_asset_refs(asset_id);

-- 桌面設定（單一管理員單列）
CREATE TABLE IF NOT EXISTS desktop_config (
  id TEXT PRIMARY KEY,               -- 'main'
  wallpaper TEXT NOT NULL DEFAULT 'gradient-pink',
  theme TEXT NOT NULL DEFAULT 'pink',
  icon_positions TEXT NOT NULL DEFAULT '{}',  -- JSON {iconId:{x,y}}
  widgets TEXT NOT NULL DEFAULT '{}',
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);

CREATE TABLE IF NOT EXISTS sticky_notes (
  id TEXT PRIMARY KEY,
  content TEXT NOT NULL DEFAULT '',
  x INTEGER NOT NULL DEFAULT 40,
  y INTEGER NOT NULL DEFAULT 40,
  color TEXT NOT NULL DEFAULT 'pink',
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);

-- 歷史版本
CREATE TABLE IF NOT EXISTS journal_versions (
  id TEXT PRIMARY KEY,
  journal_id TEXT NOT NULL REFERENCES journals(id) ON DELETE CASCADE,
  snapshot_json TEXT NOT NULL,       -- 整本快照（含頁面）
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE INDEX IF NOT EXISTS idx_versions_journal ON journal_versions(journal_id, created_at DESC);

-- 內建模板種子（封面預覽僅指向 public/demo，禁止私人圖）
INSERT OR IGNORE INTO templates (id, name, description, cover_preview, default_content) VALUES
  ('daily','Daily Diary','每日日記','/demo/covers/daily.png','{"version":1,"nodes":[{"type":"text","x":60,"y":60,"w":480,"text":"今天的とっておき ♡","fontSize":28}]}'),
  ('weekly','Weekly Journal','生活週記','/demo/covers/weekly.png','{"version":1,"nodes":[]}'),
  ('monthly','Monthly Memories','月度回憶','/demo/covers/monthly.png','{"version":1,"nodes":[]}'),
  ('photo','Photo Diary','照片日記','/demo/covers/photo.png','{"version":1,"nodes":[]}'),
  ('travel','Travel Journal','旅行手帳','/demo/covers/travel.png','{"version":1,"nodes":[]}'),
  ('special','Special Moments','特別紀念','/demo/covers/special.png','{"version":1,"nodes":[]}');

INSERT OR IGNORE INTO asset_categories (id, name) VALUES
  ('girly','Girly'),('retro','Retro Y2K'),('dreamy','Dreamy'),
  ('deco','Photo Deco'),('journal','Journal'),('sparkle','Sparkle');

INSERT OR IGNORE INTO desktop_config (id) VALUES ('main');
