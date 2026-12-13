import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import test, { type TestContext } from "node:test";
import Database from "better-sqlite3";

import { CustomerService } from "../../src/application/services/customers.service.js";
import { VehicleService } from "../../src/application/services/vehicles.service.js";
import { VehicleType } from "../../src/domain/entities/vehicle.js";
import { CustomerRepository } from "../../src/infrastructure/repositories/customer.repository.js";
import { VehicleRepository } from "../../src/infrastructure/repositories/vehicle.repository.js";
import { CustomerController } from "../../src/presentation/controllers/customer.controller.js";
import { VehicleController } from "../../src/presentation/controllers/vehicle.controller.js";
import { WorkOrderCLI } from "../../src/presentation/cli/work-orders.cli.js";
import { WorkOrderCustomerFlow } from "../../src/presentation/cli/work-order-customer-flow.cli.js";
import { WorkOrderVehicleFlow } from "../../src/presentation/cli/work-order-vehicle-flow.cli.js";
import { Prompt } from "../../src/presentation/cli/prompt.js";

function createControllers(testContext: TestContext) {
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

    return {
        database,
        customerController: new CustomerController(
            new CustomerService(new CustomerRepository(database)),
        ),
        vehicleController: new VehicleController(
            new VehicleService(new VehicleRepository(database)),
        ),
    };
}

test("mantém cliente e veículo novos sem persistir antes da confirmação da OS", async (testContext) => {
    const { database, customerController, vehicleController } =
        createControllers(testContext);
    const prompt = new Prompt();
    testContext.after(() => prompt.close());

    const answers = [
        "1",
        "Novo Cliente",
        "novo@example.com",
        "11999999999",
        "1",
        "1",
        "Honda",
        "Civic",
        "2022",
        "ABC1A11",
        "4",
        "Automática",
    ];
    prompt.ask = async () => {
        const answer = answers.shift();

        if (answer === undefined) {
            throw new Error("Não há mais respostas de teste.");
        }

        return answer;
    };

    const confirmations = [true, true];
    prompt.confirm = async () => {
        const confirmation = confirmations.shift();

        if (confirmation === undefined) {
            throw new Error("Não há mais confirmações de teste.");
        }

        return confirmation;
    };

    const customerFlow = new WorkOrderCustomerFlow(
        customerController,
        prompt,
    );
    const vehicleFlow = new WorkOrderVehicleFlow(
        vehicleController,
        prompt,
    );
    const cli = new WorkOrderCLI(customerFlow, vehicleFlow);

    await cli.startNewWorkOrder();

    assert.deepEqual(customerController.findAll(), {
        success: true,
        data: [],
    });
    assert.equal(
        database.prepare("SELECT COUNT(*) FROM vehicles").pluck().get(),
        0,
    );
});

test("exibe telefone e placa com máscara ao selecionar dados existentes para OS", async (testContext) => {
    const { customerController, vehicleController } =
        createControllers(testContext);
    const customerCreation = customerController.create({
        name: "Ana Souza",
        email: "ana@example.com",
        phone: "11999999999",
    });
    assert.ok(customerCreation.success);
    const customerResult = customerController.findByEmail("ana@example.com");
    assert.ok(customerResult.success);

    const vehicleResult = vehicleController.create({
        ownerId: customerResult.data.id,
        type: VehicleType.CAR,
        brand: "Honda",
        model: "Civic",
        year: 2022,
        plate: "ABC1A11",
        doors: 4,
        transmission: "Automática",
    });
    assert.ok(vehicleResult.success);

    const prompt = new Prompt();
    testContext.after(() => prompt.close());
    const answers = ["1", "1"];
    prompt.ask = async () => {
        const answer = answers.shift();

        if (answer === undefined) {
            throw new Error("Não há mais respostas de teste.");
        }

        return answer;
    };

    const customerFlow = new WorkOrderCustomerFlow(
        customerController,
        prompt,
    );
    const vehicleFlow = new WorkOrderVehicleFlow(
        vehicleController,
        prompt,
    );
    const cli = new WorkOrderCLI(customerFlow, vehicleFlow);
    const output: string[] = [];
    const originalLog = console.log;
    console.log = (...values) => output.push(values.map(String).join(" "));

    try {
        await cli.startNewWorkOrder();
    } finally {
        console.log = originalLog;
    }

    const displayedOutput = output.join("\n");
    assert.ok(displayedOutput.includes("ana@example.com — (11) 9 9999-9999"));
    assert.ok(displayedOutput.includes("Honda Civic — ABC-1A11"));
    assert.equal(displayedOutput.includes("11999999999"), false);
    assert.equal(displayedOutput.includes("ABC1A11"), false);
});
