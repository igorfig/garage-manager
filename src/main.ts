import { CustomerService } from "./application/services/customer.service.js";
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
import { VehicleService } from "./application/services/vehicle.service.js";
import { VehicleController } from "./presentation/controllers/vehicle.controller.js";
import { WorkOrderCLI } from "./presentation/cli/work-orders.cli.js";
import { WorkOrderCustomerFlow } from "./presentation/cli/work-order-customer-flow.cli.js";
import { WorkOrderVehicleFlow } from "./presentation/cli/work-order-vehicle-flow.cli.js";
import { WorkOrderServiceFlow } from "./presentation/cli/work-order-service-flow.cli.js";
import { ServiceRepository } from "./infrastructure/repositories/service.repository.js";
import { ServiceService } from "./application/services/service.service.js";
import { ServiceController } from "./presentation/controllers/service.controller.js";
import { MechanicRepository } from "./infrastructure/repositories/mechanic.repository.js";
import { MechanicService } from "./application/services/mechanic.service.js";
import { MechanicController } from "./presentation/controllers/mechanic.controller.js";
import { WorkOrderMechanicFlow } from "./presentation/cli/work-order-mechanic-flow.cli.js";
import { WorkOrderReviewFlow } from "./presentation/cli/work-order-review-flow.cli.js";
import { WorkOrderRepository } from "./infrastructure/repositories/work-order.repository.js";
import { WorkOrderService } from "./application/services/work-order.service.js";
import { WorkOrderController } from "./presentation/controllers/work-order.controller.js";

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

        const serviceRepository = new ServiceRepository(db);
        const serviceService = new ServiceService(serviceRepository);
        const serviceController = new ServiceController(serviceService);
        const serviceFlow = new WorkOrderServiceFlow(
            serviceController,
            this.prompt,
        );

        const mechanicRepository = new MechanicRepository(db);
        const mechanicService = new MechanicService(mechanicRepository);
        const mechanicController = new MechanicController(mechanicService);
        const mechanicFlow = new WorkOrderMechanicFlow(
            mechanicController,
            this.prompt,
        );

        const workOrderRepository = new WorkOrderRepository(db);
        const workOrderService = new WorkOrderService(
            workOrderRepository,
            vehicleRepository,
            customerRepository,
            mechanicRepository,
        );
        const workOrderController = new WorkOrderController(workOrderService);
        const reviewFlow = new WorkOrderReviewFlow(
            customerController,
            vehicleController,
            workOrderController,
            this.prompt,
        );

        this.workOrderCLI = new WorkOrderCLI(
            customerFlow,
            vehicleFlow,
            serviceFlow,
            mechanicFlow,
            reviewFlow,
            workOrderController,
        );
    }

    async init(): Promise<void> {
        const title = `================================
        GARAGE MANAGER
================================`;

        const menuOptions: MenuOption[] = [
            {
                label: "Nova ordem de serviço",
                action: async () => await this.workOrderCLI.startNewWorkOrder(),
            },
            {
                label: "Consultar ordens de serviço",
                action: async () => this.workOrderCLI.listAllWorkOrders(),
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
