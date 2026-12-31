from collections import Counter

import psycopg
from fastapi import FastAPI, HTTPException
from psycopg.rows import dict_row

app = FastAPI(title="FORME · Wardrobe insights")


@app.get('/health')
def health():
    return {'status': 'ok', 'service': 'python-fastapi'}


@app.get('/stats')
def stats():
    try:
        with psycopg.connect(connect_timeout=3, row_factory=dict_row) as conn:
            rows = conn.execute('''
                SELECT g.id, g.color, count(c.day) AS wears
                  FROM garments g
                  LEFT JOIN look_items i ON i.garment_id = g.id
                  LEFT JOIN calendar c ON c.look_id = i.look_id AND c.worn
                 GROUP BY g.id
                 ORDER BY wears DESC, g.id
            ''').fetchall()
            days = conn.execute('SELECT count(*) AS n FROM calendar WHERE worn').fetchone()['n']
    except psycopg.Error as error:
        raise HTTPException(503, '無法讀取 PostgreSQL 穿搭紀錄') from error
    colors = Counter()
    for row in rows:
        if row['wears']:
            colors[row['color']] += row['wears']
    return {
        'days': days,
        'colors': colors.most_common(),
        'ranking': [{'id': row['id'], 'wears': row['wears']} for row in rows if row['wears']],
        'unworn': [row['id'] for row in rows if not row['wears']],
    }
