import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import test, { type TestContext } from "node:test";
import Database from "better-sqlite3";

import { MechanicService } from "../../src/application/services/mechanics.service.js";
import { MechanicRepository } from "../../src/infrastructure/repositories/mechanic.repository.js";
import { MechanicController } from "../../src/presentation/controllers/mechanic.controller.js";
import { seedMechanics } from "../../src/infrastructure/database/seeds/mechanics.seed.js";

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

test("aplica o schema básico e popula cinco mecânicos uma única vez", (testContext) => {
    const database = createDatabase(testContext);
    const columns = database
        .prepare("PRAGMA table_info(mechanics)")
        .all() as { name: string }[];

    assert.deepEqual(
        columns.map((column) => column.name),
        ["id", "name", "phone"],
    );

    seedMechanics(database);
    seedMechanics(database);

    const mechanics = database
        .prepare("SELECT id, name, phone FROM mechanics ORDER BY id")
        .all();

    assert.equal(mechanics.length, 5);
    const workOrderForeignKeys = database
        .prepare("PRAGMA foreign_key_list(work_orders)")
        .all() as { table: string }[];
    assert.deepEqual(
        workOrderForeignKeys.map((foreignKey) => foreignKey.table),
        ["mechanics", "vehicles"],
    );
});

test("lista e busca mecânicos pelo fluxo do controller", (testContext) => {
    const database = createDatabase(testContext);
    seedMechanics(database);
    const controller = new MechanicController(
        new MechanicService(new MechanicRepository(database)),
    );

    const listResult = controller.listAll();
    assert.ok(listResult.success);
    assert.equal(listResult.data.length, 5);
    assert.deepEqual(
        Object.keys(listResult.data[0] ?? {}).sort(),
        ["id", "name", "phone"],
    );

    const findResult = controller.findById("mechanic-seed-001");
    assert.ok(findResult.success);
    assert.deepEqual(findResult.data, {
        id: "mechanic-seed-001",
        name: "Rafael Nogueira",
        phone: "31900000101",
    });

    assert.deepEqual(controller.findById("missing-mechanic"), {
        success: false,
        message: "Mecânico não encontrado.",
    });
});
