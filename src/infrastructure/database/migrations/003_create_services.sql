CREATE TABLE services (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    description TEXT,
    category TEXT NOT NULL CHECK (category IN ('CAR', 'MOTORCYCLE')),
    price REAL NOT NULL CHECK (price >= 0),
    estimated_duration INTEGER CHECK (
        estimated_duration IS NULL OR estimated_duration > 0
    ),
    is_active INTEGER NOT NULL DEFAULT 1 CHECK (is_active IN (0, 1)),
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
