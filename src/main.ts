import { CustomerService } from "./application/services/customers.service.js";
import { CustomerRepository } from "./infrastructure/repositories/customer.repository.js";
import db from "./infrastructure/database/connection.js";
import { runMigrations } from "./infrastructure/database/migration-runner.js";
import { seedMechanics } from "./infrastructure/database/seeds/mechanics.seed.js";
import { seedServices } from "./infrastructure/database/seeds/services.seed.js";
import {
    runMenu,
    type MenuOption,
    type MenuOptionsResult,
} from "./presentation/cli/menu.js";
import { Prompt } from "./presentation/cli/prompt.js";
import { CustomerController } from "./presentation/controllers/customer.controller.js";
import { VehicleRepository } from "./infrastructure/repositories/vehicle.repository.js";
import { VehicleService } from "./application/services/vehicles.service.js";
import { VehicleController } from "./presentation/controllers/vehicle.controller.js";
import { WorkOrderCLI } from "./presentation/cli/work-orders.cli.js";
import { WorkOrderCustomerFlow } from "./presentation/cli/work-order-customer-flow.cli.js";
import { WorkOrderVehicleFlow } from "./presentation/cli/work-order-vehicle-flow.cli.js";

class Main {
    private readonly prompt: Prompt;
    private readonly workOrderCLI: WorkOrderCLI;

    constructor() {
        runMigrations();
        seedMechanics(db);
        seedServices(db);

        this.prompt = new Prompt();

        const customerRepository = new CustomerRepository(db);
        const customerService = new CustomerService(customerRepository);
        const customerController = new CustomerController(customerService);

        const vehicleRepository = new VehicleRepository(db);
        const vehicleService = new VehicleService(vehicleRepository);
        const vehicleController = new VehicleController(vehicleService);

        const customerFlow = new WorkOrderCustomerFlow(
            customerController,
            this.prompt,
        );
        const vehicleFlow = new WorkOrderVehicleFlow(
            vehicleController,
            this.prompt,
        );

        this.workOrderCLI = new WorkOrderCLI(customerFlow, vehicleFlow);
    }

    async init(): Promise<void> {
        const title = `================================
        GARAGE MANAGER
================================`;

        const menuOptions: MenuOption[] = [
            {
                label: "Nova ordem de serviço",
                action: async () =>
                    await this.workOrderCLI.startNewWorkOrder(),
            },
            {
                label: "Consultar ordens de serviço",
                action: async () =>
                    await console.log(
                        "A consulta de ordens de serviço será implementada na próxima etapa.",
                    ),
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
