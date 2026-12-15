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
import type { MechanicController } from "../controllers/mechanic.controller.js";
import type { VehicleController } from "../controllers/vehicle.controller.js";
import type { CustomerController } from "../controllers/customer.controller.js";
import type { Customer } from "../../domain/entities/customer.js";
import type { Vehicle } from "../../domain/entities/vehicle.js";
import type { Mechanic } from "../../domain/entities/mechanic.js";
import type { WorkOrder } from "../../domain/entities/work-order.js";

type VehicleData = Omit<Vehicle, "ownerId"> & {
    owner: Customer | string;
};

type WorkOrderData = {
    vehicle: VehicleData | string;
    mechanic: Mechanic | string;
    description: string;
    services: WorkOrder["services"];
    status: WorkOrder["status"];
    totalAmount: number;
};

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
        private readonly mechanicController: MechanicController,
        private readonly vehicleController: VehicleController,
        private readonly customerController: CustomerController,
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
        const result = this.workOrderController.findAll();

        if (!result.success) {
            console.log(result.message);
            return;
        }

        const workOrders = result.data.map((workOrder) => {
            const mechanicResult = this.mechanicController.findById(
                workOrder.mechanicId,
            );

            const vehicleResult = this.vehicleController.findById(
                workOrder.vehicleId,
            );

            const mechanic = mechanicResult.success
                ? mechanicResult.data
                : mechanicResult.message;

            let vehicle: VehicleData | string;

            if (vehicleResult.success) {
                const customerResult = this.customerController.findById(
                    vehicleResult.data.ownerId,
                );

                const vehicleOwner = customerResult.success
                    ? customerResult.data
                    : customerResult.message;

                const { ownerId, ...vehicleWithoutOwnerId } =
                    vehicleResult.data;

                vehicle = {
                    ...vehicleWithoutOwnerId,
                    owner: vehicleOwner,
                };
            } else {
                vehicle = vehicleResult.message;
            }

            return {
                vehicle,
                mechanic: mechanic,
                description: workOrder.description,
                services: workOrder.services,
                status: workOrder.status,
                totalAmount: workOrder.totalAmount,
            };
        });

        this.renderWorkOrders(workOrders);
    }

    private renderWorkOrders(workOrders: WorkOrderData[]): void {
        const renderedWorkOrders = workOrders
            .map((workOrder) => {
                const vehicle =
                    typeof workOrder.vehicle === "string"
                        ? `Veículo: ${workOrder.vehicle}`
                        : `Veículo: ${workOrder.vehicle.brand} ${workOrder.vehicle.model} — ${formatMercosulPlate(workOrder.vehicle.plate)}`;

                const owner =
                    typeof workOrder.vehicle === "string"
                        ? ""
                        : typeof workOrder.vehicle.owner === "string"
                          ? `Proprietário: ${workOrder.vehicle.owner}`
                          : `Proprietário: ${workOrder.vehicle.owner.name} — ${workOrder.vehicle.owner.email} — ${formatBrazilianPhone(workOrder.vehicle.owner.phone)}`;

                const mechanic =
                    typeof workOrder.mechanic === "string"
                        ? `Mecânico: ${workOrder.mechanic}`
                        : `Mecânico: ${workOrder.mechanic.name} — ${formatBrazilianPhone(workOrder.mechanic.phone)}`;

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
