import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import test, { type TestContext } from "node:test";
import Database from "better-sqlite3";

import {
    WorkOrderStatus,
    type WorkOrder,
} from "../../src/domain/entities/work-order.js";
import { WorkOrderService } from "../../src/application/services/work-order.service.js";
import { WorkOrderRepository } from "../../src/infrastructure/repositories/work-order.repository.js";
import { WorkOrderController } from "../../src/presentation/controllers/work-order.controller.js";
import { PersistenceError } from "../../src/shared/errors/persistence.error.js";
import type { IVehicleRepository } from "../../src/domain/repositories/vehicle.repository.js";
import type { ICustomerRepository } from "../../src/domain/repositories/customer.repository.js";
import type { IMechanicRepository } from "../../src/domain/repositories/mechanic.repository.js";

// Estes testes exercitam criação/listagem simples/exclusão; a consulta
// composta tem testes próprios em work-order-details.test.ts.
const vehicleRepository: IVehicleRepository = {
    findAll: () => [],
    findById: () => null,
    findIdByPlate: () => null,
    create: () => undefined,
    update: () => null,
    delete: () => false,
};
const customerRepository: ICustomerRepository = {
    create: () => undefined,
    findAll: () => [],
    findById: () => null,
    findByEmail: () => null,
    findIdByEmail: () => null,
};
const mechanicRepository: IMechanicRepository = {
    findAll: () => [],
    findById: () => null,
};

function createWorkOrderService(repository: WorkOrderRepository) {
    return new WorkOrderService(
        repository,
        vehicleRepository,
        customerRepository,
        mechanicRepository,
    );
}

function createRepository(testContext: TestContext): WorkOrderRepository {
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
        .prepare("INSERT INTO mechanics (id, name, phone) VALUES (?, ?, ?)")
        .run("mechanic-1", "Carlos Lima", "11988888888");
    database
        .prepare(
            `
            INSERT INTO services (id, name, category, price)
            VALUES (?, ?, ?, ?)
            `,
        )
        .run("service-1", "Troca de óleo", "CAR", 120);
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
            "AUTOMATIC",
            null,
            null,
        );

    return new WorkOrderRepository(database);
}

function createWorkOrder(overrides: Partial<WorkOrder> = {}): WorkOrder {
    return {
        id: "work-order-1",
        vehicleId: "vehicle-1",
        mechanicId: "mechanic-1",
        description: "Revisão do veículo",
        services: [
            {
                serviceId: "service-1",
                name: "Troca de óleo",
                unitPrice: 120,
                quantity: 1,
                subtotal: 120,
            },
        ],
        status: WorkOrderStatus.OPEN,
        totalAmount: 120,
        createdAt: new Date("2026-12-12T12:00:00.000Z"),
        completedAt: null,
        ...overrides,
    };
}

test("cria e lista ordens de serviço com seus itens", (testContext) => {
    const repository = createRepository(testContext);
    const workOrder = createWorkOrder();

    repository.create(workOrder);

    assert.deepEqual(repository.findAll(), [workOrder]);
});

test("deleta uma ordem e seus itens e informa quando ela não existe", (testContext) => {
    const repository = createRepository(testContext);
    repository.create(createWorkOrder());

    assert.equal(repository.delete("work-order-1"), true);
    assert.deepEqual(repository.findAll(), []);
    assert.equal(repository.delete("work-order-1"), false);
});

test("desfaz a ordem quando um item não pode ser salvo", (testContext) => {
    const repository = createRepository(testContext);
    const workOrder = createWorkOrder({
        services: [
            {
                serviceId: "missing-service",
                name: "Serviço inválido",
                unitPrice: 50,
                quantity: 1,
                subtotal: 50,
            },
        ],
    });

    assert.throws(() => repository.create(workOrder), PersistenceError);
    assert.deepEqual(repository.findAll(), []);
});

test("executa criação, listagem e exclusão pela aplicação", (testContext) => {
    const repository = createRepository(testContext);
    const controller = new WorkOrderController(
        createWorkOrderService(repository),
    );

    const createResult = controller.create({
        vehicleId: "vehicle-1",
        mechanicId: "mechanic-1",
        description: "Revisão do veículo",
        services: [
            {
                serviceId: "service-1",
                name: "Troca de óleo",
                unitPrice: 120,
                quantity: 2,
            },
        ],
    });

    assert.ok(createResult.success);
    assert.equal(createResult.data.status, WorkOrderStatus.OPEN);
    assert.equal(createResult.data.services[0]?.subtotal, 240);
    assert.equal(createResult.data.totalAmount, 240);

    const listResult = controller.findAll();
    assert.ok(listResult.success);
    assert.deepEqual(listResult.data, [createResult.data]);

    assert.deepEqual(controller.delete(createResult.data.id), {
        success: true,
        data: null,
    });
    assert.deepEqual(controller.findAll(), { success: true, data: [] });
});

test("valida os itens e informa erros de persistência no controller", (testContext) => {
    const repository = createRepository(testContext);
    const controller = new WorkOrderController(
        createWorkOrderService(repository),
    );

    const invalidItemResult = controller.create({
        vehicleId: "vehicle-1",
        mechanicId: "mechanic-1",
        description: "Revisão do veículo",
        services: [
            {
                serviceId: "service-1",
                name: "Troca de óleo",
                unitPrice: 120,
                quantity: 0,
            },
        ],
    });
    assert.deepEqual(invalidItemResult, {
        success: false,
        message: "Os dados de um dos itens são inválidos.",
    });

    const emptyServicesResult = controller.create({
        vehicleId: "vehicle-1",
        mechanicId: "mechanic-1",
        description: "Revisão do veículo",
        services: [],
    });
    assert.deepEqual(emptyServicesResult, {
        success: false,
        message: "A ordem de serviço deve conter ao menos um serviço.",
    });

    const duplicateServicesResult = controller.create({
        vehicleId: "vehicle-1",
        mechanicId: "mechanic-1",
        description: "Revisão do veículo",
        services: [
            {
                serviceId: "service-1",
                name: "Troca de óleo",
                unitPrice: 120,
                quantity: 1,
            },
            {
                serviceId: "service-1",
                name: "Troca de óleo",
                unitPrice: 120,
                quantity: 1,
            },
        ],
    });
    assert.deepEqual(duplicateServicesResult, {
        success: false,
        message: "Não é permitido adicionar o mesmo serviço mais de uma vez.",
    });

    const missingServiceResult = controller.create({
        vehicleId: "vehicle-1",
        mechanicId: "mechanic-1",
        description: "Revisão do veículo",
        services: [
            {
                serviceId: "missing-service",
                name: "Serviço inexistente",
                unitPrice: 50,
                quantity: 1,
            },
        ],
    });
    assert.deepEqual(missingServiceResult, {
        success: false,
        message: "Não foi possível cadastrar a ordem de serviço.",
    });
    assert.deepEqual(controller.findAll(), { success: true, data: [] });
});
