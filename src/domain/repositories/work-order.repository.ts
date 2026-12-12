import type { WorkOrder } from "../entities/work-order.js";

export interface IWorkOrderRepository {
    findAll(): WorkOrder[];
    create(workOrder: WorkOrder): void;
    delete(id: string): boolean;
}
