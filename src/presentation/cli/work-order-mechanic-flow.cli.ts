import type { Mechanic } from "../../domain/entities/mechanic.js";
import type { MechanicController } from "../controllers/mechanic.controller.js";
import { sleep } from "../../shared/utils/sleep.js";
import { formatBrazilianPhone } from "../../shared/utils/brazilian-data.js";
import { runMenu, type MenuOption, type MenuOptionsResult } from "./menu.js";
import type { Prompt } from "./prompt.js";

export class WorkOrderMechanicFlow {
    constructor(
        private readonly mechanicController: MechanicController,
        private readonly prompt: Prompt,
    ) {}

    async select(): Promise<Mechanic | undefined> {
        const result = this.mechanicController.findAll();

        if (!result.success) {
            console.log(result.message);
            return undefined;
        }

        if (result.data.length === 0) {
            console.log("Não há mecânicos disponíveis.");
            return undefined;
        }

        let selectedMechanic: Mechanic | undefined;
        const options: MenuOption[] = result.data.map((mechanic) => ({
            label: `${mechanic.name} — ${formatBrazilianPhone(mechanic.phone)}`,
            action: async () => {
                selectedMechanic = mechanic;
            },
        }));
        const getOptions = (): MenuOptionsResult => ({
            success: true,
            options,
        });

        await sleep(500);
        await runMenu(
            "=== SELECIONE O MECÂNICO ===",
            getOptions,
            this.prompt,
            true,
        );

        return selectedMechanic;
    }
}
