import type { WorkOrder } from "../../domain/entities/work-order.js";
import type { Mechanic } from "../../domain/entities/mechanic.js";
import type { CustomerController } from "../controllers/customer.controller.js";
import type { VehicleController } from "../controllers/vehicle.controller.js";
import type { WorkOrderController } from "../controllers/work-order.controller.js";
import type { CustomerSelection } from "./work-order-customer-flow.cli.js";
import type { VehicleSelection } from "./work-order-vehicle-flow.cli.js";
import type { WorkOrderServiceSelection } from "./work-order-service-flow.cli.js";
import type { Prompt } from "./prompt.js";
import { formatMercosulPlate } from "../../shared/utils/brazilian-data.js";

const currencyFormatter = new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
});

export class WorkOrderReviewFlow {
    constructor(
        private readonly customerController: CustomerController,
        private readonly vehicleController: VehicleController,
        private readonly workOrderController: WorkOrderController,
        private readonly prompt: Prompt,
    ) {}

    async confirmAndCreate(
        customer: CustomerSelection,
        vehicle: VehicleSelection,
        selectedServices: WorkOrderServiceSelection[],
        mechanic: Mechanic,
    ): Promise<WorkOrder | undefined> {
        const description = await this.prompt.ask({
            text: "Descrição da OS: ",
        });
        const totalResult = this.workOrderController.calculateTotal(
            selectedServices,
        );

        if (!totalResult.success) {
            console.log(totalResult.message);
            return undefined;
        }

        console.log("=== RESUMO DA ORDEM DE SERVIÇO ===");
        console.log(
            `Cliente: ${customer.customer.name}\nVeículo: ${vehicle.vehicle.brand} ${vehicle.vehicle.model} — ${formatMercosulPlate(vehicle.vehicle.plate)}\nMecânico: ${mechanic.name}\nDescrição: ${description}`,
        );
        console.log("ITENS");
        selectedServices.forEach((service, index) => {
            const subtotal = service.unitPrice * service.quantity;
            console.log(
                `${index + 1}. ${service.name}\n   Quantidade: ${service.quantity}\n   Preço unitário: ${currencyFormatter.format(service.unitPrice)}\n   Subtotal: ${currencyFormatter.format(subtotal)}`,
            );
        });
        console.log(
            `Total: ${currencyFormatter.format(totalResult.data)}`,
        );

        if (!(await this.prompt.confirm("Confirmar criação da OS?"))) {
            console.log("Criação da ordem cancelada.");
            return undefined;
        }

        const customerId = await this.createCustomerIfNeeded(customer);

        if (!customerId) {
            return undefined;
        }

        const vehicleId = await this.createVehicleIfNeeded(
            vehicle,
            customerId,
        );

        if (!vehicleId) {
            return undefined;
        }

        const createResult = this.workOrderController.create({
            vehicleId,
            mechanicId: mechanic.id,
            description,
            services: selectedServices,
        });

        if (!createResult.success) {
            console.log(createResult.message);
            return undefined;
        }

        console.log("Ordem de serviço criada com sucesso!");
        console.log(
            `ID: ${createResult.data.id}\nStatus: ${createResult.data.status}\nTotal: ${currencyFormatter.format(createResult.data.totalAmount)}`,
        );

        return createResult.data;
    }

    private async createCustomerIfNeeded(
        customer: CustomerSelection,
    ): Promise<string | undefined> {
        if (customer.kind === "existing") {
            return customer.customer.id;
        }

        const createResult = this.customerController.create(
            customer.customer,
        );

        if (!createResult.success) {
            console.log(createResult.message);
            return undefined;
        }

        const findResult = this.customerController.findByEmail(
            customer.customer.email,
        );

        if (!findResult.success) {
            console.log(findResult.message);
            return undefined;
        }

        return findResult.data.id;
    }

    private async createVehicleIfNeeded(
        vehicle: VehicleSelection,
        customerId: string,
    ): Promise<string | undefined> {
        if (vehicle.kind === "existing") {
            return vehicle.vehicle.id;
        }

        const createResult = this.vehicleController.create({
            ...vehicle.vehicle,
            ownerId: customerId,
        });

        if (!createResult.success) {
            console.log(createResult.message);
            return undefined;
        }

        return createResult.data.id;
    }
}
