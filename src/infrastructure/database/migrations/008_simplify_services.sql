CREATE TABLE services_new (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    description TEXT,
    category TEXT NOT NULL CHECK (category IN ('CAR', 'MOTORCYCLE')),
    price REAL NOT NULL CHECK (price >= 0)
);

INSERT INTO services_new (id, name, description, category, price)
SELECT id, name, description, category, price
FROM services;

CREATE TABLE work_order_items_backup AS
SELECT work_order_id, service_id, name, unit_price, quantity, subtotal
FROM work_order_items;

DROP TABLE work_order_items;
DROP TABLE services;
ALTER TABLE services_new RENAME TO services;

CREATE TABLE work_order_items (
    work_order_id TEXT NOT NULL,
    service_id TEXT NOT NULL,
    name TEXT NOT NULL,
    unit_price REAL NOT NULL CHECK (unit_price >= 0),
    quantity INTEGER NOT NULL CHECK (quantity > 0),
    subtotal REAL NOT NULL CHECK (subtotal >= 0),
    PRIMARY KEY (work_order_id, service_id),
    FOREIGN KEY (work_order_id) REFERENCES work_orders (id) ON DELETE CASCADE,
    FOREIGN KEY (service_id) REFERENCES services (id) ON DELETE RESTRICT
);

INSERT INTO work_order_items (
    work_order_id, service_id, name, unit_price, quantity, subtotal
)
SELECT work_order_id, service_id, name, unit_price, quantity, subtotal
FROM work_order_items_backup;

DROP TABLE work_order_items_backup;

CREATE INDEX idx_work_order_items_service_id ON work_order_items (service_id);
