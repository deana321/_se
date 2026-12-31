-- 本機初始化管理員（僅開發用；正式環境請用 wrangler secret + /api/auth/setup）
-- 預設帳號 admin / 密碼 LifeAtelier-2026!（首次登入後請立即更換；此檔不可含真實密碼並提交）
-- 注意：password_hash 為 PBKDF2，正式密碼請經由 /api/auth/setup 產生。
SELECT 1;
