import type { CreateCustomerDTO } from "../../application/dtos/customers/create-customer.dto.js";
import type { Customer } from "../../domain/entities/customer.js";
import type { CustomerController } from "../controllers/customer.controller.js";
import { sleep } from "../../shared/utils/sleep.js";
import { formatBrazilianPhone } from "../../shared/utils/brazilian-data.js";
import { runMenu, type MenuOption, type MenuOptionsResult } from "./menu.js";
import type { Prompt } from "./prompt.js";

export type CustomerSelection =
    | { kind: "existing"; customer: Customer }
    | { kind: "new"; customer: CreateCustomerDTO };

export class WorkOrderCustomerFlow {
    constructor(
        private readonly customerController: CustomerController,
        private readonly prompt: Prompt,
    ) {}

    async selectOrCreate(): Promise<CustomerSelection | undefined> {
        const result = this.customerController.findAll();

        if (!result.success) {
            console.log(result.message);
            return undefined;
        }

        let selectedCustomer: CustomerSelection | undefined;
        const options: MenuOption[] = result.data.map((customer) => ({
            label: `${customer.name} — ${customer.email} — ${formatBrazilianPhone(customer.phone)}`,
            action: async () => {
                selectedCustomer = { kind: "existing", customer };
            },
        }));

        options.push({
            label: "Cadastrar novo cliente",
            action: async () => {
                selectedCustomer = await this.collectDraft();
            },
        });

        const getOptions = (): MenuOptionsResult => ({
            success: true,
            options,
        });

        await sleep(500);
        await runMenu(
            "=== SELECIONE OU CADASTRE O CLIENTE ===",
            getOptions,
            this.prompt,
            true,
        );

        return selectedCustomer;
    }

    private async collectDraft(): Promise<CustomerSelection | undefined> {
        const name = await this.prompt.ask({ text: "Nome: " });
        const email = await this.prompt.ask({ text: "E-mail: " });
        const phone = await this.prompt.askPhone({ text: "Telefone: " });

        if (!(await this.prompt.confirm("Usar este cliente na ordem?"))) {
            return undefined;
        }

        return {
            kind: "new",
            customer: { name, email, phone },
        };
    }
}
