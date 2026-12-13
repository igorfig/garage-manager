import type { WorkOrderCustomerFlow } from "./work-order-customer-flow.cli.js";
import type { WorkOrderVehicleFlow } from "./work-order-vehicle-flow.cli.js";
import type { WorkOrderServiceFlow } from "./work-order-service-flow.cli.js";
import type { WorkOrderMechanicFlow } from "./work-order-mechanic-flow.cli.js";
import type { WorkOrderReviewFlow } from "./work-order-review-flow.cli.js";
import { formatMercosulPlate } from "../../shared/utils/brazilian-data.js";

export class WorkOrderCLI {
    constructor(
        private readonly customerFlow: WorkOrderCustomerFlow,
        private readonly vehicleFlow: WorkOrderVehicleFlow,
        private readonly serviceFlow: WorkOrderServiceFlow,
        private readonly mechanicFlow: WorkOrderMechanicFlow,
        private readonly reviewFlow: WorkOrderReviewFlow,
    ) {}

    async startNewWorkOrder(): Promise<void> {
        const customer = await this.customerFlow.selectOrCreate();

        if (!customer) {
            console.log("Abertura da ordem cancelada.");
            return;
        }

        const vehicle = await this.vehicleFlow.selectOrCreate(customer);

        if (!vehicle) {
            console.log("Abertura da ordem cancelada.");
            return;
        }

        const customerLabel =
            customer.kind === "new" ? "Cliente (novo)" : "Cliente";
        const vehicleLabel =
            vehicle.kind === "new" ? "Veículo (novo)" : "Veículo";
        const vehicleDescription = `${vehicle.vehicle.brand} ${vehicle.vehicle.model} — ${formatMercosulPlate(vehicle.vehicle.plate)}`;

        console.log(
            `${customerLabel}: ${customer.customer.name}\n${vehicleLabel}: ${vehicleDescription}`,
        );

        const selectedServices = await this.serviceFlow.selectFor(
            vehicle.vehicle.type,
        );

        if (!selectedServices) {
            console.log("Abertura da ordem cancelada.");
            return;
        }

        console.log("Serviços selecionados:");
        selectedServices.forEach((service, index) => {
            console.log(
                `${index + 1}. ${service.name} — Quantidade: ${service.quantity}`,
            );
        });

        const mechanic = await this.mechanicFlow.select();

        if (!mechanic) {
            console.log("Abertura da ordem cancelada.");
            return;
        }

        await this.reviewFlow.confirmAndCreate(
            customer,
            vehicle,
            selectedServices,
            mechanic,
        );
    }
}
