CREATE TABLE garments (
    id serial PRIMARY KEY,
    name varchar(50) NOT NULL CHECK (btrim(name) <> ''),
    category text NOT NULL CHECK (category IN ('top','bottom','outer','shoes','bag','accessory')),
    color varchar(12) NOT NULL CHECK (btrim(color) <> ''),
    season text NOT NULL CHECK (season IN ('四季','春夏','秋冬')),
    catalog text UNIQUE,
    photo bytea,
    revision int NOT NULL DEFAULT 1,
    CHECK (num_nonnulls(catalog, photo) = 1),
    UNIQUE (id, category)
);

CREATE TABLE looks (
    id serial PRIMARY KEY,
    name varchar(50) NOT NULL CHECK (btrim(name) <> '')
);

-- Exactly one slot per category, including when editing a garment later.
CREATE TABLE look_items (
    look_id int NOT NULL REFERENCES looks ON DELETE CASCADE,
    garment_id int NOT NULL,
    category text NOT NULL,
    PRIMARY KEY (look_id, category),
    FOREIGN KEY (garment_id, category) REFERENCES garments(id, category)
);

CREATE TABLE calendar (
    day date PRIMARY KEY,
    look_id int NOT NULL REFERENCES looks,
    worn boolean NOT NULL DEFAULT false,
    CHECK (NOT worn OR day <= (now() AT TIME ZONE 'Asia/Taipei')::date)
);
