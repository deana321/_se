SELECT json_build_object(
    'items', COALESCE((
        SELECT json_agg(json_build_object(
            'id', id, 'name', name, 'category', category, 'color', color, 'season', season,
            'image', CASE WHEN catalog IS NOT NULL THEN '/catalog/' || catalog || '.webp'
                          ELSE '/api/items/' || id || '/photo?v=' || revision END
        ) ORDER BY catalog IS NULL DESC, CASE WHEN catalog IS NULL THEN -id ELSE id END)
        FROM garments
    ), '[]'),
    'looks', COALESCE((
        SELECT json_agg(json_build_object('id', id, 'name', name, 'items', (
            SELECT array_agg(garment_id ORDER BY garment_id) FROM look_items WHERE look_id = looks.id
        )) ORDER BY id DESC) FROM looks
    ), '[]'),
    'calendar', COALESCE((SELECT json_agg(calendar ORDER BY day) FROM calendar), '[]')
)
