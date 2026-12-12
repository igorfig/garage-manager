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

test("exibe telefone de cliente com máscara nos fluxos do CLI", async (testContext) => {
    const controller = createCustomerController(testContext);
    const customer = {
        name: "Ada Lovelace",
        email: "ada@example.com",
        phone: "11999999999",
    };
    assert.equal(controller.create(customer).success, true);

    const prompt = new Prompt();
    testContext.after(() => prompt.close());
    const answers = [
        customer.email,
        "1",
        "",
        "",
        "0",
        "1",
        "0",
    ];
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
    const output: string[] = [];
    const originalLog = console.log;
    console.log = (...values) => output.push(values.map(String).join(" "));

    try {
        await cli.findCustomer();
        await cli.listCustomers();
        await cli.updateCustomer();
        await cli.deleteCustomer();
    } finally {
        console.log = originalLog;
    }

    const displayedOutput = output.join("\n");
    assert.ok(displayedOutput.includes("(11) 9 9999-9999"));
    assert.ok(displayedOutput.includes("Ada Lovelace, ada@example.com, (11) 9 9999-9999"));
    assert.ok(displayedOutput.includes("Cliente: Ada Lovelace ada@example.com (11) 9 9999-9999"));
    assert.equal(displayedOutput.includes("11999999999"), false);
});
