CREATE TABLE vehicles (
    id TEXT PRIMARY KEY,
    owner_id TEXT NOT NULL,
    brand TEXT NOT NULL,
    model TEXT NOT NULL,
    year INTEGER NOT NULL,
    plate TEXT NOT NULL UNIQUE,
    type TEXT NOT NULL CHECK (type IN ('CAR', 'MOTORCYCLE')),
    doors INTEGER,
    transmission TEXT,
    engine_capacity INTEGER,
    category TEXT,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (owner_id) REFERENCES customers (id) ON DELETE RESTRICT,
    CHECK (
        (
            type = 'CAR'
            AND doors IS NOT NULL AND doors > 0
            AND transmission IS NOT NULL AND length(trim(transmission)) > 0
            AND engine_capacity IS NULL
            AND category IS NULL
        )
        OR
        (
            type = 'MOTORCYCLE'
            AND engine_capacity IS NOT NULL AND engine_capacity > 0
            AND category IS NOT NULL AND length(trim(category)) > 0
            AND doors IS NULL
            AND transmission IS NULL
        )
    )
);

CREATE INDEX idx_vehicles_owner_id ON vehicles (owner_id);
