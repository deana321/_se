import os
from datetime import datetime, timezone
from fastapi import FastAPI

app = FastAPI()

POSTGRES_URL = os.getenv("POSTGRES_URL", "")

@app.get("/")
def root():
    return {"status": "ok", "service": "python-3.11", "time": datetime.now(timezone.utc).isoformat()}

@app.get("/health")
def health():
    pg = "not_configured"
    if POSTGRES_URL:
        try:
            import psycopg
            with psycopg.connect(POSTGRES_URL, connect_timeout=3) as conn:
                with conn.cursor() as cur:
                    cur.execute("SELECT 1;")
                    cur.execute(
                        "CREATE TABLE IF NOT EXISTS system_pings "
                        "(id SERIAL PRIMARY KEY, service TEXT, created_at TIMESTAMPTZ DEFAULT NOW());"
                    )
                    cur.execute(
                        "INSERT INTO system_pings (service) VALUES ('python') RETURNING id;"
                    )
                    conn.commit()
            pg = "postgres ok"
        except Exception as e:
            pg = f"postgres fail: {type(e).__name__}"
    return {
        "status": "ok",
        "service": "python-3.11",
        "postgres": pg,
        "time": datetime.now(timezone.utc).isoformat(),
    }
