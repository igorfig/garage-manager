import type { CreateWorkOrderDTO } from "../../application/dtos/work-order/create-work-order.dto.js";
import type { WorkOrderDetailsDTO } from "../../application/dtos/work-order/work-order-details.dto.js";
import type { WorkOrderService } from "../../application/services/work-order.service.js";
import type { WorkOrder } from "../../domain/entities/work-order.js";
import { toResult, type Result } from "./result.js";

export class WorkOrderController {
    constructor(private workOrderService: WorkOrderService) {}

    findAll(): Result<WorkOrder[]> {
        return toResult(() => this.workOrderService.findAll());
    }

    listWithDetails(): Result<WorkOrderDetailsDTO[]> {
        return toResult(() => this.workOrderService.listWithDetails());
    }

    create(data: CreateWorkOrderDTO): Result<WorkOrder> {
        return toResult(() => this.workOrderService.create(data));
    }

    calculateTotal(
        services: CreateWorkOrderDTO["services"],
    ): Result<number> {
        return toResult(() => this.workOrderService.calculateTotal(services));
    }

    delete(id: string): Result<null> {
        return toResult(() => {
            this.workOrderService.delete(id);
            return null;
        });
    }
}
