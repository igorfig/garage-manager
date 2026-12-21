import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import test, { type TestContext } from "node:test";
import Database from "better-sqlite3";

import { ServiceService } from "../../src/application/services/service.service.js";
import { VehicleType } from "../../src/domain/entities/vehicle.js";
import { ServiceRepository } from "../../src/infrastructure/repositories/service.repository.js";
import { seedServices } from "../../src/infrastructure/database/seeds/services.seed.js";
import { ServiceController } from "../../src/presentation/controllers/service.controller.js";

function createDatabase(testContext: TestContext): Database.Database {
    const database = new Database(":memory:");
    database.pragma("foreign_keys = ON");
    testContext.after(() => database.close());

    const migrationsDirectory = new URL(
        "../../src/infrastructure/database/migrations/",
        import.meta.url,
    );
    const migrationFiles = readdirSync(migrationsDirectory)
        .filter((file) => file.endsWith(".sql"))
        .sort();

    for (const migrationFile of migrationFiles) {
        database.exec(
            readFileSync(new URL(migrationFile, migrationsDirectory), "utf8"),
        );
    }

    return database;
}

test("executa listagem e busca de serviços pelo controller", (testContext) => {
    const database = createDatabase(testContext);
    seedServices(database);
    const controller = new ServiceController(
        new ServiceService(new ServiceRepository(database)),
    );

    const listResult = controller.findAll();
    assert.ok(listResult.success);
    assert.equal(listResult.data.length, 5);
    assert.equal(listResult.data[0]?.vehicleType, VehicleType.CAR);

    const findResult = controller.findById("service-seed-004");
    assert.ok(findResult.success);
    assert.deepEqual(findResult.data, {
        id: "service-seed-004",
        name: "Troca de óleo da motocicleta",
        description: "Substituição do óleo do motor da motocicleta.",
        vehicleType: VehicleType.MOTORCYCLE,
        price: 90,
    });

    assert.deepEqual(controller.findById("missing-service"), {
        success: false,
        message: "Serviço não encontrado.",
    });
});

test("remove as colunas descontinuadas sem perder serviços ou itens de ordens", (testContext) => {
    const database = createDatabaseBeforeServicesMigration(testContext);

    database
        .prepare(
            "INSERT INTO customers (id, name, email, phone) VALUES (?, ?, ?, ?)",
        )
        .run("customer-1", "Ana Souza", "ana@example.com", "11999999999");
    database
        .prepare("INSERT INTO mechanics (id, name, phone) VALUES (?, ?, ?)")
        .run("mechanic-1", "Carlos Lima", "11988888888");
    database
        .prepare(
            `
            INSERT INTO vehicles (
                id, owner_id, brand, model, year, plate, type,
                doors, transmission, engine_capacity, category
            )
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            `,
        )
        .run(
            "vehicle-1",
            "customer-1",
            "Honda",
            "Civic",
            2020,
            "ABC1234",
            "CAR",
            4,
            "Manual",
            null,
            null,
        );
    database
        .prepare(
            `
            INSERT INTO services (
                id, name, description, category, price,
                estimated_duration, is_active
            )
            VALUES (?, ?, ?, ?, ?, ?, ?)
            `,
        )
        .run(
            "service-1",
            "Troca de óleo",
            null,
            "CAR",
            180,
            45,
            0,
        );
    database
        .prepare(
            `
            INSERT INTO work_orders (id, vehicle_id, mechanic_id, description)
            VALUES (?, ?, ?, ?)
            `,
        )
        .run("work-order-1", "vehicle-1", "mechanic-1", "Revisão");
    database
        .prepare(
            `
            INSERT INTO work_order_items (
                work_order_id, service_id, name, unit_price, quantity, subtotal
            )
            VALUES (?, ?, ?, ?, ?, ?)
            `,
        )
        .run("work-order-1", "service-1", "Troca de óleo", 180, 1, 180);

    const migration = readFileSync(
        new URL(
            "../../src/infrastructure/database/migrations/008_simplify_services.sql",
            import.meta.url,
        ),
        "utf8",
    );
    database.transaction(() => database.exec(migration))();

    const serviceColumns = database
        .prepare("PRAGMA table_info(services)")
        .all() as { name: string }[];
    assert.deepEqual(
        serviceColumns.map((column) => column.name),
        ["id", "name", "description", "category", "price"],
    );
    assert.deepEqual(
        database
            .prepare(
                "SELECT id, name, description, category, price FROM services",
            )
            .get(),
        {
            id: "service-1",
            name: "Troca de óleo",
            description: null,
            category: "CAR",
            price: 180,
        },
    );
    assert.deepEqual(
        database
            .prepare(
                `
                SELECT work_order_id, service_id, name, unit_price, quantity, subtotal
                FROM work_order_items
                `,
            )
            .get(),
        {
            work_order_id: "work-order-1",
            service_id: "service-1",
            name: "Troca de óleo",
            unit_price: 180,
            quantity: 1,
            subtotal: 180,
        },
    );
    assert.deepEqual(database.pragma("foreign_key_check"), []);
});

function createDatabaseBeforeServicesMigration(
    testContext: TestContext,
): Database.Database {
    const database = new Database(":memory:");
    database.pragma("foreign_keys = ON");
    testContext.after(() => database.close());

    const migrationsDirectory = new URL(
        "../../src/infrastructure/database/migrations/",
        import.meta.url,
    );
    const migrationFiles = readdirSync(migrationsDirectory)
        .filter(
            (file) =>
                file.endsWith(".sql") &&
                file < "008_simplify_services.sql",
        )
        .sort();

    for (const migrationFile of migrationFiles) {
        database.exec(
            readFileSync(new URL(migrationFile, migrationsDirectory), "utf8"),
        );
    }

    return database;
}
