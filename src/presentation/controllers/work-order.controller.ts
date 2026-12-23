import type { CreateWorkOrderDTO } from "../../application/dtos/work-order/create-work-order.dto.js";
import type { WorkOrderService } from "../../application/services/work-order.service.js";
import type { WorkOrder } from "../../domain/entities/work-order.js";
import type { WorkOrderDetailsDTO } from "../../application/dtos/work-order/work-order-details.dto.js";

type Result<T> =
    | { success: true; data: T }
    | { success: false; message: string };

export class WorkOrderController {
    constructor(private workOrderService: WorkOrderService) {}

    findAll(): Result<WorkOrder[]> {
        try {
            return {
                success: true,
                data: this.workOrderService.findAll(),
            };
        } catch (error) {
            return {
                success: false,
                message:
                    error instanceof Error ? error.message : "Erro inesperado",
            };
        }
    }

    listWithDetails(): Result<WorkOrderDetailsDTO[]> {
        try {
            return {
                success: true,
                data: this.workOrderService.listWithDetails(),
            };
        } catch (error) {
            return {
                success: false,
                message:
                    error instanceof Error ? error.message : "Erro inesperado",
            };
        }
    }

    create(data: CreateWorkOrderDTO): Result<WorkOrder> {
        try {
            return {
                success: true,
                data: this.workOrderService.create(data),
            };
        } catch (error) {
            return {
                success: false,
                message:
                    error instanceof Error ? error.message : "Erro inesperado",
            };
        }
    }

    calculateTotal(
        services: CreateWorkOrderDTO["services"],
    ): Result<number> {
        try {
            return {
                success: true,
                data: this.workOrderService.calculateTotal(services),
            };
        } catch (error) {
            return {
                success: false,
                message:
                    error instanceof Error ? error.message : "Erro inesperado",
            };
        }
    }

    delete(id: string): Result<null> {
        try {
            this.workOrderService.delete(id);
            return { success: true, data: null };
        } catch (error) {
            return {
                success: false,
                message:
                    error instanceof Error ? error.message : "Erro inesperado",
            };
        }
    }
}
