import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import test, { type TestContext } from "node:test";
import Database from "better-sqlite3";

import { VehicleType } from "../../src/domain/entities/vehicle.js";
import { VehicleRepository } from "../../src/infrastructure/repositories/vehicle.repository.js";
import { VehicleService } from "../../src/application/services/vehicles.service.js";
import { VehicleController } from "../../src/presentation/controllers/vehicle.controller.js";

function createVehicleController(testContext: TestContext): {
    controller: VehicleController;
    database: Database.Database;
} {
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

    database
        .prepare(
            "INSERT INTO customers (id, name, email, phone) VALUES (?, ?, ?, ?)",
        )
        .run("customer-1", "Ana Souza", "ana@example.com", "11999999999");
    database
        .prepare(
            "INSERT INTO customers (id, name, email, phone) VALUES (?, ?, ?, ?)",
        )
        .run("customer-2", "Bruno Lima", "bruno@example.com", "11988888888");

    return {
        controller: new VehicleController(
            new VehicleService(new VehicleRepository(database)),
        ),
        database,
    };
}

test("executa CRUD de carros e motocicletas pela aplicação", (testContext) => {
    const { controller, database } = createVehicleController(testContext);
    const carResult = controller.create({
        ownerId: "customer-1",
        type: VehicleType.CAR,
        brand: "Honda",
        model: "Civic",
        year: 2020,
        plate: "abc-1a11",
        doors: 4,
        transmission: "Automática",
    });

    assert.ok(carResult.success);
    assert.equal(carResult.data.createdAt instanceof Date, true);
    assert.equal(carResult.data.plate, "ABC1A11");
    assert.equal(
        database
            .prepare("SELECT plate FROM vehicles WHERE id = ?")
            .pluck()
            .get(carResult.data.id),
        "ABC1A11",
    );

    const motorcycleResult = controller.create({
        ownerId: "customer-1",
        type: VehicleType.MOTORCYCLE,
        brand: "Yamaha",
        model: "MT-03",
        year: 2022,
        plate: "XYZ-9Z87",
        engineCapacity: 321,
        category: "Street",
    });

    assert.ok(motorcycleResult.success);

    const otherOwnerVehicleResult = controller.create({
        ownerId: "customer-2",
        type: VehicleType.CAR,
        brand: "Toyota",
        model: "Corolla",
        year: 2021,
        plate: "DEF-5F78",
        doors: 4,
        transmission: "Automática",
    });
    assert.ok(otherOwnerVehicleResult.success);

    const listResult = controller.findAll("customer-1");
    assert.ok(listResult.success);
    assert.deepEqual(
        listResult.data.map(({ id }) => id),
        [carResult.data.id, motorcycleResult.data.id],
    );

    const findResult = controller.findById(carResult.data.id);
    assert.ok(findResult.success);
    assert.equal(findResult.data.type, VehicleType.CAR);
    if (findResult.data.type === VehicleType.CAR) {
        assert.equal(findResult.data.doors, 4);
    }

    const updateResult = controller.update(carResult.data.id, {
        model: "Civic Touring",
        doors: 2,
        plate: "NEW-1A11",
    });
    assert.ok(updateResult.success);
    assert.equal(updateResult.data.model, "Civic Touring");
    assert.equal(updateResult.data.plate, "NEW1A11");
    if (updateResult.data.type === VehicleType.CAR) {
        assert.equal(updateResult.data.doors, 2);
    }

    assert.deepEqual(controller.delete(carResult.data.id), {
        success: true,
        data: null,
    });
    assert.deepEqual(controller.findById(carResult.data.id), {
        success: false,
        message: "Veículo não encontrado.",
    });
});

test("valida placas, dados específicos e remoção de veículos em uso", (testContext) => {
    const { controller, database } = createVehicleController(testContext);
    const carResult = controller.create({
        ownerId: "customer-1",
        type: VehicleType.CAR,
        brand: "Honda",
        model: "Civic",
        year: 2020,
        plate: "ABC-1A11",
        doors: 4,
        transmission: "Manual",
    });
    assert.ok(carResult.success);

    assert.deepEqual(
        controller.create({
            ownerId: "customer-1",
            type: VehicleType.CAR,
            brand: "Toyota",
            model: "Corolla",
            year: 2021,
            plate: "ABC1A11",
            doors: 4,
            transmission: "Automática",
        }),
        {
            success: false,
            message: "Já existe um veículo cadastrado com esta placa.",
        },
    );

    const invalidMotorcycle = controller.create({
        ownerId: "customer-1",
        type: VehicleType.MOTORCYCLE,
        brand: "Yamaha",
        model: "MT-03",
        year: 2022,
        plate: "XYZ-9Z87",
        engineCapacity: 0,
        category: "Street",
    });
    assert.deepEqual(invalidMotorcycle, {
        success: false,
        message: "Os dados da motocicleta são inválidos.",
    });

    const invalidOwner = controller.create({
        ownerId: "missing-customer",
        type: VehicleType.CAR,
        brand: "Toyota",
        model: "Corolla",
        year: 2021,
        plate: "DEF-5F78",
        doors: 4,
        transmission: "Automática",
    });
    assert.deepEqual(invalidOwner, {
        success: false,
        message: "Não foi possível cadastrar o veículo.",
    });

    assert.deepEqual(
        controller.create({
            ownerId: "customer-1",
            type: VehicleType.CAR,
            brand: "Ford",
            model: "Focus",
            year: 2020,
            plate: "ABC1234",
            doors: 4,
            transmission: "Manual",
        }),
        {
            success: false,
            message: "A placa deve seguir o padrão Mercosul AAA-1A11.",
        },
    );

    database
        .prepare("INSERT INTO mechanics (id, name, phone) VALUES (?, ?, ?)")
        .run("mechanic-1", "Carlos Lima", "11988888888");
    database
        .prepare(
            `
            INSERT INTO work_orders (id, vehicle_id, mechanic_id, description)
            VALUES (?, ?, ?, ?)
            `,
        )
        .run(
            "work-order-1",
            carResult.data.id,
            "mechanic-1",
            "Revisão do veículo",
        );

    assert.deepEqual(controller.delete(carResult.data.id), {
        success: false,
        message:
            "Não foi possível remover o veículo. Verifique se há ordens de serviço vinculadas.",
    });
    assert.equal(controller.findById(carResult.data.id).success, true);
});
