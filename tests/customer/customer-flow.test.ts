import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test, { type TestContext } from "node:test";
import Database from "better-sqlite3";

import { CustomerService } from "../../src/application/services/customer.service.js";
import { CustomerRepository } from "../../src/infrastructure/repositories/customer.repository.js";
import { CustomerController } from "../../src/presentation/controllers/customer.controller.js";
import { Prompt } from "../../src/presentation/cli/prompt.js";

function createCustomerController(testContext: TestContext) {
    const database = new Database(":memory:");
    testContext.after(() => database.close());

    const migration = readFileSync(
        new URL(
            "../../src/infrastructure/database/migrations/001_create_customers.sql",
            import.meta.url,
        ),
        "utf8",
    );
    database.exec(migration);

    return new CustomerController(
        new CustomerService(new CustomerRepository(database)),
    );
}

async function captureConsoleOutput(action: () => Promise<void>) {
    const output: string[] = [];
    const originalLog = console.log;
    console.log = (...values) => output.push(values.map(String).join(" "));

    try {
        await action();
    } finally {
        console.log = originalLog;
    }

    return output;
}

test("cadastra, lista e busca clientes pelo fluxo da aplicação", (testContext) => {
    const controller = createCustomerController(testContext);
    const customerInput = {
        name: "Ana Souza",
        email: "ana@example.com",
        phone: "11999999999",
    };

    const createResult = controller.create(customerInput);
    assert.ok(createResult.success);
    assert.equal(createResult.data.name, customerInput.name);
    assert.equal(createResult.data.email, customerInput.email);
    assert.equal(createResult.data.phone, customerInput.phone);

    const findByEmailResult = controller.findByEmail(customerInput.email);
    assert.ok(findByEmailResult.success);
    const customer = findByEmailResult.data;

    assert.equal(customer.name, customerInput.name);
    assert.equal(customer.email, customerInput.email);
    assert.equal(customer.phone, customerInput.phone);
    assert.ok(customer.createdAt instanceof Date);

    assert.deepEqual(controller.findById(customer.id), {
        success: true,
        data: customer,
    });

    const listResult = controller.findAll();
    assert.ok(listResult.success);
    assert.deepEqual(listResult.data, [customer]);
});

test("rejeita dados vazios e e-mail já cadastrado", (testContext) => {
    const controller = createCustomerController(testContext);
    const customerInput = {
        name: "Bruno Lima",
        email: "bruno@example.com",
        phone: "11977777777",
    };

    assert.deepEqual(
        controller.create({ ...customerInput, name: " " }),
        {
            success: false,
            message:
                "Informações insuficientes para cadastrar um novo cliente!",
        },
    );
    const createResult = controller.create(customerInput);
    assert.ok(createResult.success);
    assert.equal(createResult.data.name, customerInput.name);
    assert.equal(createResult.data.email, customerInput.email);
    assert.equal(createResult.data.phone, customerInput.phone);
    assert.deepEqual(controller.create({ ...customerInput, name: "Bruno" }), {
        success: false,
        message: "Cliente já está cadastrado",
    });
});

test("normaliza telefones formatados e rejeita números fora do padrão", (testContext) => {
    const controller = createCustomerController(testContext);
    const customer = {
        name: "Marina Costa",
        email: "marina@example.com",
        phone: "(31) 9 9999-9999",
    };

    assert.equal(controller.create(customer).success, true);

    const customerResult = controller.findByEmail(customer.email);
    assert.ok(customerResult.success);
    assert.equal(customerResult.data.phone, "31999999999");

    assert.deepEqual(
        controller.create({
            ...customer,
            email: "invalid-phone@example.com",
            phone: "(31) 3333-4444",
        }),
        {
            success: false,
            message:
                "Telefone deve seguir o formato brasileiro (DD) 9 9999-9999.",
        },
    );
});

test("valida e normaliza telefone no Prompt em entrada não interativa", async (testContext) => {
    if (process.stdin.isTTY) {
        testContext.skip(
            "O teste cobre a validação de linha; a entrada interativa usa eventos de teclado.",
        );
        return;
    }

    const prompt = new Prompt();
    testContext.after(() => prompt.close());
    const answers = ["(31) 3333-4444", "(31) 9 9999-9999"];
    let askCount = 0;
    prompt.ask = async () => {
        askCount += 1;
        const answer = answers.shift();

        if (answer === undefined) {
            throw new Error("Não há mais respostas de teste.");
        }

        return answer;
    };

    let normalizedPhone = "";
    const output = await captureConsoleOutput(async () => {
        normalizedPhone = await prompt.askPhone({ text: "Telefone: " });
    });

    assert.equal(normalizedPhone, "31999999999");
    assert.equal(askCount, 2);
    assert.deepEqual(output, [
        "Informe um telefone no formato (DD) 9 9999-9999.",
    ]);
});

test("mascara e bloqueia caracteres inválidos durante a digitação interativa", async () => {
    const prompt = new Prompt();
    const input = process.stdin;
    const outputStream = process.stdout;
    const output: string[] = [];
    const rawModeChanges: boolean[] = [];
    const originalProperties = [
        {
            target: input,
            name: "isTTY",
            descriptor: Object.getOwnPropertyDescriptor(input, "isTTY"),
        },
        {
            target: input,
            name: "setRawMode",
            descriptor: Object.getOwnPropertyDescriptor(input, "setRawMode"),
        },
        {
            target: input,
            name: "resume",
            descriptor: Object.getOwnPropertyDescriptor(input, "resume"),
        },
        {
            target: outputStream,
            name: "write",
            descriptor: Object.getOwnPropertyDescriptor(outputStream, "write"),
        },
    ];

    Object.defineProperty(input, "isTTY", {
        configurable: true,
        value: true,
    });
    Object.defineProperty(input, "setRawMode", {
        configurable: true,
        value: (enabled: boolean) => rawModeChanges.push(enabled),
    });
    Object.defineProperty(input, "resume", {
        configurable: true,
        value: () => input,
    });
    Object.defineProperty(outputStream, "write", {
        configurable: true,
        value: (chunk: unknown) => {
            output.push(String(chunk));
            return true;
        },
    });

    try {
        const phonePromise = prompt.askPhone({ text: "Telefone: " });

        process.nextTick(() => {
            input.emit("keypress", "3", { name: "3" });
            input.emit("keypress", "1", { name: "1" });
            input.emit("keypress", "8", { name: "8" });

            for (const digit of "999999999") {
                input.emit("keypress", digit, { name: digit });
            }

            input.emit("keypress", "\r", { name: "return" });
        });

        assert.equal(await phonePromise, "31999999999");
        assert.ok(output.join("").includes("(31) 9 9999-9999"));
        assert.ok(output.includes("\u0007"));
        assert.deepEqual(rawModeChanges, [true, false]);
    } finally {
        prompt.close();

        for (const { target, name, descriptor } of originalProperties) {
            if (descriptor) {
                Object.defineProperty(target, name, descriptor);
            } else {
                Reflect.deleteProperty(target, name);
            }
        }
    }
});
