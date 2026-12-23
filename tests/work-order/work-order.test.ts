import assert from "node:assert/strict";
import test from "node:test";

import {
    calculateWorkOrderTotal,
    createWorkOrder,
    WorkOrderStatus,
    type NewWorkOrder,
} from "../../src/domain/entities/work-order.js";

function newWorkOrder(overrides: Partial<NewWorkOrder> = {}): NewWorkOrder {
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
                quantity: 2,
            },
            {
                serviceId: "service-2",
                name: "Alinhamento",
                unitPrice: 80,
                quantity: 1,
            },
        ],
        createdAt: new Date("2026-12-22T12:00:00.000Z"),
        ...overrides,
    };
}

test("cria a ordem já válida, com subtotais e total derivados", () => {
    const workOrder = createWorkOrder(newWorkOrder());

    assert.equal(workOrder.id, "work-order-1");
    assert.equal(workOrder.status, WorkOrderStatus.OPEN);
    assert.equal(workOrder.completedAt, null);
    assert.deepEqual(
        workOrder.services.map((service) => service.subtotal),
        [240, 80],
    );
    assert.equal(workOrder.totalAmount, 320);
});

test("rejeita ordem sem serviço, com serviço repetido ou item inválido", () => {
    assert.throws(
        () => createWorkOrder(newWorkOrder({ services: [] })),
        /ao menos um serviço/,
    );

    const repeatedService = {
        serviceId: "service-1",
        name: "Troca de óleo",
        unitPrice: 120,
        quantity: 1,
    };
    assert.throws(
        () =>
            createWorkOrder(
                newWorkOrder({
                    services: [repeatedService, repeatedService],
                }),
            ),
        /mesmo serviço mais de uma vez/,
    );

    assert.throws(
        () =>
            createWorkOrder(
                newWorkOrder({
                    services: [{ ...repeatedService, quantity: 0 }],
                }),
            ),
        /dados de um dos itens são inválidos/,
    );
});

test("rejeita ordem sem veículo, mecânico, descrição ou id", () => {
    assert.throws(
        () => createWorkOrder(newWorkOrder({ description: "  " })),
        /Veículo, mecânico e descrição são obrigatórios/,
    );
    assert.throws(
        () => createWorkOrder(newWorkOrder({ id: "" })),
        /identificador da ordem de serviço é obrigatório/,
    );
});

test("calcula o total da seleção com as mesmas validações de item", () => {
    assert.equal(calculateWorkOrderTotal(newWorkOrder().services), 320);
    assert.equal(calculateWorkOrderTotal([]), 0);
    assert.throws(
        () =>
            calculateWorkOrderTotal([
                {
                    serviceId: "service-1",
                    name: "Troca de óleo",
                    unitPrice: -1,
                    quantity: 1,
                },
            ]),
        /dados de um dos itens são inválidos/,
    );
});
