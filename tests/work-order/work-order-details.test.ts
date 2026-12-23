import assert from "node:assert/strict";
import test from "node:test";

import { WorkOrderService } from "../../src/application/services/work-order.service.js";
import type { Customer } from "../../src/domain/entities/customer.js";
import type { Mechanic } from "../../src/domain/entities/mechanic.js";
import { VehicleType, type Vehicle } from "../../src/domain/entities/vehicle.js";
import {
    WorkOrderStatus,
    type WorkOrder,
} from "../../src/domain/entities/work-order.js";
import type { ICustomerRepository } from "../../src/domain/repositories/customer.repository.js";
import type { IMechanicRepository } from "../../src/domain/repositories/mechanic.repository.js";
import type { IVehicleRepository } from "../../src/domain/repositories/vehicle.repository.js";
import type { IWorkOrderRepository } from "../../src/domain/repositories/work-order.repository.js";

const customer: Customer = {
    id: "customer-1",
    name: "Ana Souza",
    email: "ana@example.com",
    phone: "11999999999",
    createdAt: new Date("2026-12-12T12:00:00.000Z"),
};

const mechanic: Mechanic = {
    id: "mechanic-1",
    name: "Carlos Lima",
    phone: "11988888888",
};

const vehicle: Vehicle = {
    id: "vehicle-1",
    ownerId: "customer-1",
    brand: "Honda",
    model: "Civic",
    year: 2020,
    plate: "ABC1A11",
    type: VehicleType.CAR,
    doors: 4,
    transmission: "Automática",
    createdAt: new Date("2026-12-12T12:00:00.000Z"),
};

function workOrder(overrides: Partial<WorkOrder> = {}): WorkOrder {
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
                subtotal: 240,
            },
        ],
        status: WorkOrderStatus.OPEN,
        totalAmount: 240,
        createdAt: new Date("2026-12-12T12:00:00.000Z"),
        completedAt: null,
        ...overrides,
    };
}

function createService({
    workOrders,
    vehicles = [vehicle],
    customers = [customer],
    mechanics = [mechanic],
    onVehicleLookup,
}: {
    workOrders: WorkOrder[];
    vehicles?: Vehicle[];
    customers?: Customer[];
    mechanics?: Mechanic[];
    onVehicleLookup?: (id: string) => void;
}): WorkOrderService {
    const workOrderRepository: IWorkOrderRepository = {
        findAll: () => workOrders,
        create: () => undefined,
        delete: () => false,
    };
    const vehicleRepository: IVehicleRepository = {
        findAll: (ownerId) =>
            vehicles.filter((candidate) => candidate.ownerId === ownerId),
        findById: (id) => {
            onVehicleLookup?.(id);
            return vehicles.find((candidate) => candidate.id === id) ?? null;
        },
        findIdByPlate: () => null,
        create: () => undefined,
        update: () => null,
        delete: () => false,
    };
    const customerRepository: ICustomerRepository = {
        create: () => undefined,
        findAll: () => customers,
        findById: (id) =>
            customers.find((candidate) => candidate.id === id) ?? null,
        findByEmail: () => null,
        findIdByEmail: () => null,
    };
    const mechanicRepository: IMechanicRepository = {
        findAll: () => mechanics,
        findById: (id) =>
            mechanics.find((candidate) => candidate.id === id) ?? null,
    };

    return new WorkOrderService(
        workOrderRepository,
        vehicleRepository,
        customerRepository,
        mechanicRepository,
    );
}

test("lista ordens com veículo, proprietário e mecânico resolvidos", () => {
    const vehicleLookups: string[] = [];
    const service = createService({
        workOrders: [
            workOrder(),
            workOrder({ id: "work-order-2", description: "Freios" }),
        ],
        onVehicleLookup: (id) => vehicleLookups.push(id),
    });

    const details = service.listWithDetails();

    assert.equal(details.length, 2);
    assert.deepEqual(details[0], {
        id: "work-order-1",
        description: "Revisão do veículo",
        status: WorkOrderStatus.OPEN,
        vehicle: {
            id: "vehicle-1",
            brand: "Honda",
            model: "Civic",
            plate: "ABC1A11",
            owner: {
                id: "customer-1",
                name: "Ana Souza",
                email: "ana@example.com",
                phone: "11999999999",
            },
        },
        mechanic: {
            id: "mechanic-1",
            name: "Carlos Lima",
            phone: "11988888888",
        },
        services: [
            {
                serviceId: "service-1",
                name: "Troca de óleo",
                unitPrice: 120,
                quantity: 2,
                subtotal: 240,
            },
        ],
        totalAmount: 240,
    });
    // Mesmo veículo em duas ordens: uma busca só, sem N+1 por ordem.
    assert.deepEqual(vehicleLookups, ["vehicle-1"]);
});

test("referência ausente vira null sem quebrar a listagem", () => {
    const service = createService({
        workOrders: [
            workOrder({ id: "work-order-1", mechanicId: "missing-mechanic" }),
            workOrder({ id: "work-order-2", vehicleId: "missing-vehicle" }),
            workOrder({ id: "work-order-3" }),
        ],
        customers: [],
    });

    const details = service.listWithDetails();

    assert.equal(details.length, 3);
    assert.equal(details[0]?.mechanic, null);
    assert.equal(details[0]?.vehicle?.brand, "Honda");
    assert.equal(details[1]?.vehicle, null);
    assert.equal(details[1]?.mechanic?.name, "Carlos Lima");
    // Veículo existe, mas o proprietário não: owner null, resto resolvido.
    assert.equal(details[2]?.vehicle?.owner, null);
    assert.equal(details[2]?.mechanic?.name, "Carlos Lima");
});
