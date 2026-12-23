import type { WorkOrderCustomerFlow } from "./work-order-customer-flow.cli.js";
import type { WorkOrderVehicleFlow } from "./work-order-vehicle-flow.cli.js";
import type { WorkOrderServiceFlow } from "./work-order-service-flow.cli.js";
import type { WorkOrderMechanicFlow } from "./work-order-mechanic-flow.cli.js";
import type { WorkOrderReviewFlow } from "./work-order-review-flow.cli.js";
import {
    formatBrazilianPhone,
    formatMercosulPlate,
} from "../../shared/utils/brazilian-data.js";
import type { WorkOrderController } from "../controllers/work-order.controller.js";
import type { WorkOrderDetailsDTO } from "../../application/dtos/work-order/work-order-details.dto.js";

const currencyFormatter = new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
});

export class WorkOrderCLI {
    constructor(
        private readonly customerFlow: WorkOrderCustomerFlow,
        private readonly vehicleFlow: WorkOrderVehicleFlow,
        private readonly serviceFlow: WorkOrderServiceFlow,
        private readonly mechanicFlow: WorkOrderMechanicFlow,
        private readonly reviewFlow: WorkOrderReviewFlow,
        private readonly workOrderController: WorkOrderController,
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

    listAllWorkOrders(): void {
        // A consulta composta mora na aplicação: aqui só renderiza o DTO.
        const result = this.workOrderController.listWithDetails();

        if (!result.success) {
            console.log(result.message);
            return;
        }

        this.renderWorkOrders(result.data);
    }

    private renderWorkOrders(workOrders: WorkOrderDetailsDTO[]): void {
        const renderedWorkOrders = workOrders
            .map((workOrder) => {
                const vehicle = workOrder.vehicle
                    ? `Veículo: ${workOrder.vehicle.brand} ${workOrder.vehicle.model} — ${formatMercosulPlate(workOrder.vehicle.plate)}`
                    : "Veículo: Veículo não encontrado.";

                const owner = !workOrder.vehicle
                    ? ""
                    : workOrder.vehicle.owner
                      ? `Proprietário: ${workOrder.vehicle.owner.name} — ${workOrder.vehicle.owner.email} — ${formatBrazilianPhone(workOrder.vehicle.owner.phone)}`
                      : "Proprietário: Cliente não cadastrado!";

                const mechanic = workOrder.mechanic
                    ? `Mecânico: ${workOrder.mechanic.name} — ${formatBrazilianPhone(workOrder.mechanic.phone)}`
                    : "Mecânico: Mecânico não encontrado.";

                const services = workOrder.services
                    .map(
                        (service, index) =>
                            `${index + 1}. ${service.name} — Quantidade: ${service.quantity} — Unitário: ${currencyFormatter.format(service.unitPrice)} — Subtotal: ${currencyFormatter.format(service.subtotal)}`,
                    )
                    .join("\n");

                return [
                    "=== ORDEM DE SERVIÇO ===",
                    `Descrição: ${workOrder.description}`,
                    `Status: ${workOrder.status}`,
                    vehicle,
                    owner,
                    mechanic,
                    "Serviços:",
                    services,
                    `Total: ${currencyFormatter.format(workOrder.totalAmount)}`,
                ]
                    .filter(Boolean)
                    .join("\n");
            })
            .join("\n\n");

        console.log(
            renderedWorkOrders || "Nenhuma ordem de serviço cadastrada.",
        );
    }
}
