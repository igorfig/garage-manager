import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import test, { type TestContext } from "node:test";
import Database from "better-sqlite3";

import { CustomerService } from "../../src/application/services/customer.service.js";
import { VehicleService } from "../../src/application/services/vehicle.service.js";
import { VehicleType } from "../../src/domain/entities/vehicle.js";
import { CustomerRepository } from "../../src/infrastructure/repositories/customer.repository.js";
import { VehicleRepository } from "../../src/infrastructure/repositories/vehicle.repository.js";
import { CustomerController } from "../../src/presentation/controllers/customer.controller.js";
import { VehicleController } from "../../src/presentation/controllers/vehicle.controller.js";
import { ServiceController } from "../../src/presentation/controllers/service.controller.js";
import { ServiceService } from "../../src/application/services/service.service.js";
import { ServiceRepository } from "../../src/infrastructure/repositories/service.repository.js";
import { seedServices } from "../../src/infrastructure/database/seeds/services.seed.js";
import { seedMechanics } from "../../src/infrastructure/database/seeds/mechanics.seed.js";
import { WorkOrderCLI } from "../../src/presentation/cli/work-orders.cli.js";
import { WorkOrderCustomerFlow } from "../../src/presentation/cli/work-order-customer-flow.cli.js";
import { WorkOrderVehicleFlow } from "../../src/presentation/cli/work-order-vehicle-flow.cli.js";
import {
    WorkOrderServiceFlow,
    type WorkOrderServiceSelection,
} from "../../src/presentation/cli/work-order-service-flow.cli.js";
import { Prompt } from "../../src/presentation/cli/prompt.js";
import { MechanicController } from "../../src/presentation/controllers/mechanic.controller.js";
import { MechanicService } from "../../src/application/services/mechanic.service.js";
import { MechanicRepository } from "../../src/infrastructure/repositories/mechanic.repository.js";
import { WorkOrderMechanicFlow } from "../../src/presentation/cli/work-order-mechanic-flow.cli.js";
import { WorkOrderReviewFlow } from "../../src/presentation/cli/work-order-review-flow.cli.js";
import { WorkOrderController } from "../../src/presentation/controllers/work-order.controller.js";
import { WorkOrderService } from "../../src/application/services/work-order.service.js";
import { WorkOrderRepository } from "../../src/infrastructure/repositories/work-order.repository.js";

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
    seedServices(database);
    seedMechanics(database);

    return {
        database,
        customerController: new CustomerController(
            new CustomerService(new CustomerRepository(database)),
        ),
        vehicleController: new VehicleController(
            new VehicleService(new VehicleRepository(database)),
        ),
        serviceController: new ServiceController(
            new ServiceService(new ServiceRepository(database)),
        ),
        mechanicController: new MechanicController(
            new MechanicService(new MechanicRepository(database)),
        ),
        workOrderController: new WorkOrderController(
            new WorkOrderService(
                new WorkOrderRepository(database),
                new VehicleRepository(database),
                new CustomerRepository(database),
                new MechanicRepository(database),
            ),
        ),
    };
}

function createWorkOrderCLI(
    controllers: ReturnType<typeof createControllers>,
    prompt: Prompt,
): WorkOrderCLI {
    return new WorkOrderCLI(
        new WorkOrderCustomerFlow(
            controllers.customerController,
            prompt,
        ),
        new WorkOrderVehicleFlow(
            controllers.vehicleController,
            prompt,
        ),
        new WorkOrderServiceFlow(
            controllers.serviceController,
            prompt,
        ),
        new WorkOrderMechanicFlow(
            controllers.mechanicController,
            prompt,
        ),
        new WorkOrderReviewFlow(
            controllers.customerController,
            controllers.vehicleController,
            controllers.workOrderController,
            prompt,
        ),
        controllers.workOrderController,
    );
}

test("mantém cliente e veículo novos sem persistir antes da confirmação da OS", async (testContext) => {
    const controllers = createControllers(testContext);
    const {
        database,
        customerController,
        workOrderController,
    } = controllers;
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
        "1",
        "4",
        "1",
        "Revisão do veículo",
    ];
    prompt.ask = async () => {
        const answer = answers.shift();

        if (answer === undefined) {
            throw new Error("Não há mais respostas de teste.");
        }

        return answer;
    };

    const confirmations = [true, true, false];
    prompt.confirm = async () => {
        const confirmation = confirmations.shift();

        if (confirmation === undefined) {
            throw new Error("Não há mais confirmações de teste.");
        }

        return confirmation;
    };

    const cli = createWorkOrderCLI(controllers, prompt);

    await cli.startNewWorkOrder();

    assert.deepEqual(customerController.findAll(), {
        success: true,
        data: [],
    });
    assert.equal(
        database.prepare("SELECT COUNT(*) FROM vehicles").pluck().get(),
        0,
    );
    assert.deepEqual(workOrderController.findAll(), {
        success: true,
        data: [],
    });
});

test("exibe telefone e placa com máscara ao selecionar dados existentes para OS", async (testContext) => {
    const controllers = createControllers(testContext);
    const {
        customerController,
        vehicleController,
        workOrderController,
    } = controllers;
    const customerCreation = customerController.create({
        name: "Ana Souza",
        email: "ana@example.com",
        phone: "11999999999",
    });
    assert.ok(customerCreation.success);
    const customerResult = customerController.findByEmail("ana@example.com");
    assert.ok(
        customerResult.success,
        JSON.stringify(customerResult),
    );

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
    const answers = [
        "1",
        "1",
        "1",
        "4",
        "1",
        "Revisão do veículo",
    ];
    prompt.ask = async () => {
        const answer = answers.shift();

        if (answer === undefined) {
            throw new Error("Não há mais respostas de teste.");
        }

        return answer;
    };
    prompt.confirm = async () => true;

    const cli = createWorkOrderCLI(controllers, prompt);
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
    assert.ok(displayedOutput.includes("Mecânico: Diego Martins"));
    assert.ok(displayedOutput.includes("Ordem de serviço criada com sucesso!"));
    assert.ok(displayedOutput.includes("Total: R$"));
    assert.equal(displayedOutput.includes("11999999999"), false);
    assert.equal(displayedOutput.includes("ABC1A11"), false);

    const workOrdersResult = workOrderController.findAll();
    assert.ok(workOrdersResult.success);
    assert.equal(workOrdersResult.data.length, 1);
    assert.equal(workOrdersResult.data[0]?.description, "Revisão do veículo");
});

test("lista ordens enriquecidas com veículo, proprietário e mecânico", (testContext) => {
    const controllers = createControllers(testContext);
    const {
        customerController,
        vehicleController,
        mechanicController,
        workOrderController,
    } = controllers;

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

    const workOrderResult = workOrderController.create({
        vehicleId: vehicleResult.data.id,
        mechanicId: "mechanic-seed-001",
        description: "Revisão do veículo",
        services: [
            {
                serviceId: "service-seed-001",
                name: "Troca de óleo",
                unitPrice: 180,
                quantity: 2,
            },
        ],
    });
    assert.ok(workOrderResult.success);

    const mechanicResult = mechanicController.findById(
        "mechanic-seed-001",
    );
    assert.ok(mechanicResult.success);

    const prompt = new Prompt();
    testContext.after(() => prompt.close());
    const cli = createWorkOrderCLI(controllers, prompt);
    const output: unknown[][] = [];
    const originalLog = console.log;
    console.log = (...values) => output.push(values);

    try {
        cli.listAllWorkOrders();
    } finally {
        console.log = originalLog;
    }

    assert.equal(output.length, 1);
    const renderedOutput = output[0]?.[0];
    assert.ok(typeof renderedOutput === "string");
    assert.ok(renderedOutput.includes("=== ORDEM DE SERVIÇO ==="));
    assert.ok(renderedOutput.includes("Descrição: Revisão do veículo"));
    assert.ok(renderedOutput.includes("Status: OPEN"));
    assert.ok(renderedOutput.includes("Veículo: Honda Civic — ABC-1A11"));
    assert.ok(
        renderedOutput.includes(
            "Proprietário: Ana Souza — ana@example.com — (11) 9 9999-9999",
        ),
    );
    assert.ok(
        renderedOutput.includes(
            "Mecânico: Rafael Nogueira — (31) 9 0000-0101",
        ),
    );
    assert.ok(
        renderedOutput.includes(
            "1. Troca de óleo — Quantidade: 2",
        ),
    );
    assert.ok(renderedOutput.includes("Total: R$"));
});

test("exibe mensagem quando não há ordens cadastradas", (testContext) => {
    const controllers = createControllers(testContext);
    const prompt = new Prompt();
    testContext.after(() => prompt.close());
    const cli = createWorkOrderCLI(controllers, prompt);
    const output: unknown[][] = [];
    const originalLog = console.log;
    console.log = (...values) => output.push(values);

    try {
        cli.listAllWorkOrders();
    } finally {
        console.log = originalLog;
    }

    assert.deepEqual(output, [
        ["Nenhuma ordem de serviço cadastrada."],
    ]);
});

test("exibe erro ao listar ordens quando a consulta falha", (testContext) => {
    const controllers = createControllers(testContext);
    controllers.database.exec("DROP TABLE work_orders");

    const prompt = new Prompt();
    testContext.after(() => prompt.close());
    const cli = createWorkOrderCLI(controllers, prompt);
    const output: unknown[][] = [];
    const originalLog = console.log;
    console.log = (...values) => output.push(values);

    try {
        cli.listAllWorkOrders();
    } finally {
        console.log = originalLog;
    }

    assert.deepEqual(output, [
        ["Não foi possível encontrar ordens de serviço."],
    ]);
});

test("cancela a abertura ao sair da seleção de cliente", async (testContext) => {
    const controllers = createControllers(testContext);
    const prompt = new Prompt();
    testContext.after(() => prompt.close());
    prompt.ask = async () => "0";

    const cli = createWorkOrderCLI(controllers, prompt);
    const output: unknown[][] = [];
    const originalLog = console.log;
    console.log = (...values) => output.push(values);

    try {
        await cli.startNewWorkOrder();
    } finally {
        console.log = originalLog;
    }

    assert.ok(
        output.some(
            (values) =>
                values.length === 1 &&
                values[0] === "Abertura da ordem cancelada.",
        ),
    );
});

test("cancela a abertura ao sair da seleção de veículo", async (testContext) => {
    const controllers = createControllers(testContext);
    const customerCreation = controllers.customerController.create({
        name: "Ana Souza",
        email: "ana@example.com",
        phone: "11999999999",
    });
    assert.ok(customerCreation.success);

    const prompt = new Prompt();
    testContext.after(() => prompt.close());
    const answers = ["1", "0"];
    prompt.ask = async () => {
        const answer = answers.shift();

        if (answer === undefined) {
            throw new Error("Não há mais respostas de teste.");
        }

        return answer;
    };

    const cli = createWorkOrderCLI(controllers, prompt);
    const output: unknown[][] = [];
    const originalLog = console.log;
    console.log = (...values) => output.push(values);

    try {
        await cli.startNewWorkOrder();
    } finally {
        console.log = originalLog;
    }

    assert.ok(
        output.some(
            (values) =>
                values.length === 1 &&
                values[0] === "Abertura da ordem cancelada.",
        ),
    );
});

test("cancela a abertura ao sair da seleção de serviços", async (testContext) => {
    const controllers = createControllers(testContext);
    const customerCreation = controllers.customerController.create({
        name: "Ana Souza",
        email: "ana@example.com",
        phone: "11999999999",
    });
    assert.ok(customerCreation.success);
    const customerResult = controllers.customerController.findByEmail(
        "ana@example.com",
    );
    assert.ok(customerResult.success);
    const vehicleResult = controllers.vehicleController.create({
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
    const answers = ["1", "1", "0"];
    prompt.ask = async () => {
        const answer = answers.shift();

        if (answer === undefined) {
            throw new Error("Não há mais respostas de teste.");
        }

        return answer;
    };

    const cli = createWorkOrderCLI(controllers, prompt);
    const output: unknown[][] = [];
    const originalLog = console.log;
    console.log = (...values) => output.push(values);

    try {
        await cli.startNewWorkOrder();
    } finally {
        console.log = originalLog;
    }

    assert.ok(
        output.some(
            (values) =>
                values.length === 1 &&
                values[0] === "Abertura da ordem cancelada.",
        ),
    );
});

test("cancela a abertura ao sair da seleção de mecânico", async (testContext) => {
    const controllers = createControllers(testContext);
    const customerCreation = controllers.customerController.create({
        name: "Ana Souza",
        email: "ana@example.com",
        phone: "11999999999",
    });
    assert.ok(customerCreation.success);
    const customerResult = controllers.customerController.findByEmail(
        "ana@example.com",
    );
    assert.ok(customerResult.success);
    const vehicleResult = controllers.vehicleController.create({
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
    const answers = ["1", "1", "1", "4", "0"];
    prompt.ask = async () => {
        const answer = answers.shift();

        if (answer === undefined) {
            throw new Error("Não há mais respostas de teste.");
        }

        return answer;
    };

    const cli = createWorkOrderCLI(controllers, prompt);
    const output: unknown[][] = [];
    const originalLog = console.log;
    console.log = (...values) => output.push(values);

    try {
        await cli.startNewWorkOrder();
    } finally {
        console.log = originalLog;
    }

    assert.ok(
        output.some(
            (values) =>
                values.length === 1 &&
                values[0] === "Abertura da ordem cancelada.",
        ),
    );
});

test("seleciona múltiplos serviços compatíveis com quantidade padrão e rejeita duplicidade", async (testContext) => {
    const { serviceController } = createControllers(testContext);
    const prompt = new Prompt();
    testContext.after(() => prompt.close());

    const answers = ["1", "2", "1", "4"];
    prompt.ask = async () => {
        const answer = answers.shift();

        if (answer === undefined) {
            throw new Error("Não há mais respostas de teste.");
        }

        return answer;
    };

    const serviceFlow = new WorkOrderServiceFlow(
        serviceController,
        prompt,
    );
    const output: string[] = [];
    const originalLog = console.log;
    console.log = (...values) => output.push(values.map(String).join(" "));

    let selectedServices: WorkOrderServiceSelection[] | undefined;

    try {
        selectedServices = await serviceFlow.selectFor(VehicleType.CAR);
    } finally {
        console.log = originalLog;
    }

    assert.deepEqual(selectedServices, [
        {
            serviceId: "service-seed-002",
            name: "Alinhamento e balanceamento",
            unitPrice: 150,
            quantity: 1,
        },
        {
            serviceId: "service-seed-003",
            name: "Revisão do sistema de freios",
            unitPrice: 250,
            quantity: 1,
        },
    ]);

    const displayedOutput = output.join("\n");
    assert.ok(displayedOutput.includes("Este serviço já foi selecionado."));
    assert.equal(displayedOutput.includes("Troca de óleo da motocicleta"), false);
});
