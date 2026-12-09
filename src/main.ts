import { CustomerService } from "./application/services/customers.service.js";
import { CustomerRepository } from "./infrastructure/repositories/customer.repository.js";
import db from "./infrastructure/database/connection.js";
import { runMigrations } from "./infrastructure/database/migration-runner.js";
import { CustomerCLI } from "./presentation/cli/customer.cli.js";
import {
    runMenu,
    type MenuOption,
    type MenuOptionsResult,
} from "./presentation/cli/menu.js";
import { Prompt } from "./presentation/cli/prompt.js";
import { CustomerController } from "./presentation/controllers/customer.controller.js";

class Main {
    private readonly prompt: Prompt;
    private readonly customerCLI: CustomerCLI;

    constructor() {
        runMigrations();

        this.prompt = new Prompt();

        const customerRepository = new CustomerRepository(db);
        const customerService = new CustomerService(customerRepository);
        const customerController = new CustomerController(customerService);

        this.customerCLI = new CustomerCLI(customerController, this.prompt);
    }

    async init(): Promise<void> {
        const title = `================================
        GARAGE MANAGER
================================`;

        const menuOptions: MenuOption[] = [
            {
                label: "Gerenciar clientes",
                action: () => this.customerCLI.init(),
            },
            {
                label: "Gerenciar veículos",
                action: async () => console.log("Opção 2"),
            },
            {
                label: "Ordens de serviço",
                action: async () => console.log("Opção 3"),
            },
        ];

        const getOptions = (): MenuOptionsResult => {
            return {
                success: true,
                options: menuOptions,
            };
        };

        try {
            await runMenu(title, getOptions, this.prompt);
        } finally {
            this.prompt.close();
            db.close();
        }
    }
}

await new Main().init();
