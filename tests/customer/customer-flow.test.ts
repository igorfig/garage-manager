import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test, { type TestContext } from "node:test";
import Database from "better-sqlite3";

import { CustomerService } from "../../src/application/services/customers.service.js";
import { CustomerRepository } from "../../src/infrastructure/repositories/customer.repository.js";
import { CustomerController } from "../../src/presentation/controllers/customer.controller.js";
import { CustomerCLI } from "../../src/presentation/cli/customer.cli.js";
import { Prompt } from "../../src/presentation/cli/prompt.js";

function createCustomerController(testContext: TestContext) {
    const database = new Database(":memory:");
    testContext.after(() => {
        database.close();
    });

    const migration = readFileSync(
        new URL(
            "../../src/infrastructure/database/migrations/001_create_customers.sql",
            import.meta.url,
        ),
        "utf8",
    );
    database.exec(migration);

    const repository = new CustomerRepository(database);
    const service = new CustomerService(repository);

    return new CustomerController(service);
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

test("executa o ciclo de vida do cliente pela aplicação", (testContext) => {
    const controller = createCustomerController(testContext);
    const customerInput = {
        name: "Ana Souza",
        email: "ana@example.com",
        phone: "11999999999",
    };

    assert.deepEqual(controller.create(customerInput), {
        success: true,
        data: undefined,
    });

    const findResult = controller.findByEmail(customerInput.email);
    assert.ok(findResult.success);
    const customer = findResult.data;

    assert.equal(customer.name, customerInput.name);
    assert.equal(customer.email, customerInput.email);
    assert.equal(customer.phone, customerInput.phone);
    assert.ok(customer.createdAt instanceof Date);

    const updateResult = controller.update(customer.id, {
        name: "Ana Oliveira",
        phone: "11988888888",
    });
    assert.ok(updateResult.success);
    assert.equal(updateResult.data.name, "Ana Oliveira");
    assert.equal(updateResult.data.email, customerInput.email);
    assert.equal(updateResult.data.phone, "11988888888");

    const listResult = controller.findAll();
    assert.ok(listResult.success);
    assert.deepEqual(
        listResult.data.map(({ id }) => id),
        [customer.id],
    );

    assert.deepEqual(controller.delete(customer.id), {
        success: true,
        data: null,
    });
    assert.deepEqual(controller.findAll(), { success: true, data: [] });
    assert.deepEqual(controller.findByEmail(customerInput.email), {
        success: false,
        message: "Cliente não cadastrado!",
    });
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
    assert.deepEqual(controller.create(customerInput), {
        success: true,
        data: undefined,
    });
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

    const updateResult = controller.update(customerResult.data.id, {
        phone: "(21) 9 1234-5678",
    });
    assert.ok(updateResult.success);
    assert.equal(updateResult.data.phone, "21912345678");

    assert.deepEqual(
        controller.update(customerResult.data.id, {
            phone: "(31) 3333-4444",
        }),
        {
            success: false,
            message:
                "Telefone deve seguir o formato brasileiro (DD) 9 9999-9999.",
        },
    );

    const unchangedCustomer = controller.findByEmail(customer.email);
    assert.ok(unchangedCustomer.success);
    assert.equal(unchangedCustomer.data.phone, "21912345678");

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

test("rejeita atualização para e-mail já usado por outro cliente", (testContext) => {
    const controller = createCustomerController(testContext);
    const firstCustomer = {
        name: "Carla Souza",
        email: "carla@example.com",
        phone: "11966666666",
    };
    const secondCustomer = {
        name: "Daniel Lima",
        email: "daniel@example.com",
        phone: "11955555555",
    };

    assert.equal(controller.create(firstCustomer).success, true);
    assert.equal(controller.create(secondCustomer).success, true);

    const firstCustomerResult = controller.findByEmail(firstCustomer.email);
    assert.ok(firstCustomerResult.success);

    assert.deepEqual(
        controller.update(firstCustomerResult.data.id, {
            email: secondCustomer.email,
        }),
        {
            success: false,
            message: "Já existe um cliente cadastrado com este e-mail.",
        },
    );

    const unchangedFirstCustomer = controller.findByEmail(firstCustomer.email);
    const unchangedSecondCustomer = controller.findByEmail(
        secondCustomer.email,
    );
    assert.ok(unchangedFirstCustomer.success);
    assert.ok(unchangedSecondCustomer.success);
    assert.equal(unchangedFirstCustomer.data.email, firstCustomer.email);
    assert.equal(unchangedSecondCustomer.data.email, secondCustomer.email);
});

test("retorna falha ao atualizar ou remover um cliente inexistente", (testContext) => {
    const controller = createCustomerController(testContext);

    assert.deepEqual(controller.update("missing-id", { name: "Cliente" }), {
        success: false,
        message: "Cliente não encontrado",
    });
    assert.deepEqual(controller.delete("missing-id"), {
        success: false,
        message: "Cliente não encontrado.",
    });
});

test("exibe telefone com máscara em cada fluxo do CLI", async (testContext) => {
    const controller = createCustomerController(testContext);
    const customer = {
        name: "Ada Lovelace",
        email: "ada@example.com",
        phone: "11999999999",
    };
    assert.equal(controller.create(customer).success, true);
    const customerResult = controller.findByEmail(customer.email);
    assert.ok(customerResult.success);
    const customerId = customerResult.data.id;

    const prompt = new Prompt();
    testContext.after(() => prompt.close());
    const answers = [customer.email];
    prompt.ask = async () => {
        const answer = answers.shift();

        if (answer === undefined) {
            throw new Error("Não há mais respostas de teste.");
        }

        return answer;
    };
    prompt.askPhone = async () => "";
    prompt.confirm = async () => false;

    const cli = new CustomerCLI(controller, prompt);
    const maskedPhone = "(11) 9 9999-9999";
    const rawPhone = customer.phone;
    const findOutput = await captureConsoleOutput(() =>
        cli.findCustomer(),
    );
    assert.ok(
        findOutput.join("\n").includes(
            `[ ${customerId.slice(0, 7)} ] ${customer.name} ${customer.email} ${maskedPhone}`,
        ),
    );

    const listOutput = await captureConsoleOutput(() =>
        cli.listCustomers(),
    );
    assert.ok(
        listOutput.join("\n").includes(
            `[ ${customerId.slice(0, 7)} ] ${customer.name} ${customer.email} ${maskedPhone}`,
        ),
    );

    answers.push("1", "", "", "0");
    const updateOutput = await captureConsoleOutput(() =>
        cli.updateCustomer(),
    );
    assert.ok(
        updateOutput.join("\n").includes(
            `${customer.name}, ${customer.email}, ${maskedPhone}`,
        ),
    );

    answers.push("1", "0");
    const deleteOutput = await captureConsoleOutput(() =>
        cli.deleteCustomer(),
    );
    assert.ok(
        deleteOutput.join("\n").includes(
            `Cliente: ${customer.name} ${customer.email} ${maskedPhone}`,
        ),
    );

    for (const flowOutput of [
        findOutput,
        listOutput,
        updateOutput,
        deleteOutput,
    ]) {
        assert.equal(flowOutput.join("\n").includes(rawPhone), false);
    }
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
