-- SoloLife Postgres schema (Docker 用)
-- 本檔不會在 SQLite 啟動時執行，只給 postgres 用。
-- 手動套用: psql $POSTGRES_URL -f postgres/schema.sql
-- 與 001_init.sql 表結構相同，差異: SERIAL 取代 AUTOINCREMENT，? 改 $n 由程式處理。

CREATE TABLE IF NOT EXISTS transactions (
  id SERIAL PRIMARY KEY,
  kind TEXT NOT NULL CHECK (kind IN ('income','expense')),
  name TEXT NOT NULL,
  amount BIGINT NOT NULL CHECK (amount > 0),
  category TEXT NOT NULL,
  date TEXT NOT NULL,
  note TEXT NOT NULL DEFAULT ''
);

CREATE TABLE IF NOT EXISTS budget (
  id INT PRIMARY KEY CHECK (id = 1),
  monthly_budget BIGINT NOT NULL DEFAULT 20000 CHECK (monthly_budget >= 0)
);
INSERT INTO budget (id, monthly_budget) VALUES (1, 20000) ON CONFLICT (id) DO NOTHING;

CREATE TABLE IF NOT EXISTS ingredients (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT '其他',
  quantity DOUBLE PRECISION NOT NULL CHECK (quantity >= 0),
  unit TEXT NOT NULL,
  purchase_date TEXT NOT NULL,
  expiry_date TEXT NOT NULL,
  note TEXT NOT NULL DEFAULT ''
);

CREATE TABLE IF NOT EXISTS recipes (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL UNIQUE,
  category TEXT NOT NULL DEFAULT '其他',
  time_minutes INT NOT NULL DEFAULT 15,
  difficulty TEXT NOT NULL DEFAULT '簡單',
  servings INT NOT NULL DEFAULT 1,
  ingredients_json TEXT NOT NULL DEFAULT '[]',
  steps_json TEXT NOT NULL DEFAULT '[]',
  note TEXT NOT NULL DEFAULT ''
);

CREATE TABLE IF NOT EXISTS meal_plans (
  id SERIAL PRIMARY KEY,
  date TEXT NOT NULL,
  meal_type TEXT NOT NULL CHECK (meal_type IN ('breakfast','lunch','dinner')),
  recipe_id INT NULL REFERENCES recipes(id) ON DELETE SET NULL,
  is_eating_out INT NOT NULL DEFAULT 0,
  note TEXT NOT NULL DEFAULT '',
  UNIQUE(date, meal_type)
);

CREATE TABLE IF NOT EXISTS shopping_items (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  quantity DOUBLE PRECISION NOT NULL CHECK (quantity > 0),
  unit TEXT NOT NULL,
  estimated_price BIGINT NOT NULL DEFAULT 0 CHECK (estimated_price >= 0),
  is_purchased INT NOT NULL DEFAULT 0,
  note TEXT NOT NULL DEFAULT ''
);

CREATE TABLE IF NOT EXISTS purchases (
  id SERIAL PRIMARY KEY,
  shopping_item_id INT NULL REFERENCES shopping_items(id) ON DELETE SET NULL,
  name TEXT NOT NULL,
  quantity DOUBLE PRECISION NOT NULL CHECK (quantity > 0),
  unit TEXT NOT NULL,
  actual_price BIGINT NOT NULL CHECK (actual_price >= 0),
  expiry_date TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS cooking_logs (
  id SERIAL PRIMARY KEY,
  recipe_id INT NOT NULL REFERENCES recipes(id) ON DELETE CASCADE,
  servings INT NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL
);

-- python 狀態服務用的表，證明 python 有寫入 postgres
CREATE TABLE IF NOT EXISTS system_pings (
  id SERIAL PRIMARY KEY,
  service TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'ok',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
