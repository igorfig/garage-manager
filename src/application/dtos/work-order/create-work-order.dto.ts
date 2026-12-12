import type { WorkOrderItem } from "../../../domain/entities/work-order.js";

export interface CreateWorkOrderDTO {
    vehicleId: string;
    mechanicId: string;
    description: string;
    services: Omit<WorkOrderItem, "subtotal">[];
}
