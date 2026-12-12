import type { WorkOrderCustomerFlow } from "./work-order-customer-flow.cli.js";
import type { WorkOrderVehicleFlow } from "./work-order-vehicle-flow.cli.js";
import { formatMercosulPlate } from "../../shared/utils/brazilian-data.js";

export class WorkOrderCLI {
    constructor(
        private readonly customerFlow: WorkOrderCustomerFlow,
        private readonly vehicleFlow: WorkOrderVehicleFlow,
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
        console.log(
            "Nenhum dado novo foi salvo. A confirmação da ordem de serviço será implementada nas próximas etapas.",
        );
    }
}
