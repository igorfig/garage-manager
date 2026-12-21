import type { WorkOrderItem } from "../../domain/entities/work-order.js";
import { type VehicleType } from "../../domain/entities/vehicle.js";
import type { ServiceController } from "../controllers/service.controller.js";
import { sleep } from "../../shared/utils/sleep.js";
import { runMenu, type MenuOption, type MenuOptionsResult } from "./menu.js";
import type { Prompt } from "./prompt.js";

export type WorkOrderServiceSelection = Omit<WorkOrderItem, "subtotal">;

const currencyFormatter = new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
});

export class WorkOrderServiceFlow {
    constructor(
        private readonly serviceController: ServiceController,
        private readonly prompt: Prompt,
    ) {}

    async selectFor(
        vehicleType: VehicleType,
    ): Promise<WorkOrderServiceSelection[] | undefined> {
        const result = this.serviceController.findAll();

        if (!result.success) {
            console.log(result.message);
            return undefined;
        }

        const compatibleServices = result.data.filter(
            (service) => service.vehicleType === vehicleType,
        );

        if (compatibleServices.length === 0) {
            console.log(
                "Não há serviços compatíveis com o tipo deste veículo.",
            );
            return undefined;
        }

        const selectedServices: WorkOrderServiceSelection[] = [];
        const selectedServiceIds = new Set<string>();

        const options: MenuOption[] = compatibleServices.map((service) => ({
            label: `${service.name} — ${currencyFormatter.format(service.price)}`,
            action: async () => {
                if (selectedServiceIds.has(service.id)) {
                    console.log("Este serviço já foi selecionado.");
                    return;
                }

                selectedServices.push({
                    serviceId: service.id,
                    name: service.name,
                    unitPrice: service.price,
                    quantity: 1,
                });
                selectedServiceIds.add(service.id);

                const subtotal = service.price;
                console.log(
                    `Serviço selecionado: ${service.name} — Subtotal: ${currencyFormatter.format(subtotal)}`,
                );
            },
        }));
        options.push({
            label: "Avançar para seleção do mecânico",
            action: async () => {},
            closeMenu: true,
        });

        const getOptions = (): MenuOptionsResult => ({
            success: true,
            options,
        });

        await sleep(500);
        await runMenu("=== SELECIONE OS SERVIÇOS ===", getOptions, this.prompt);

        if (selectedServices.length === 0) {
            console.log("A ordem de serviço precisa ter ao menos um serviço.");
            return undefined;
        }

        return selectedServices;
    }
}
