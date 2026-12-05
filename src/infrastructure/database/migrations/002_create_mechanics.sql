CREATE TABLE mechanics (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    phone TEXT NOT NULL,
    specialty TEXT,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
