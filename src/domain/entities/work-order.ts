export enum WorkOrderStatus {
    OPEN = "OPEN",
    IN_PROGRESS = "IN_PROGRESS",
    COMPLETED = "COMPLETED",
    CANCELLED = "CANCELLED",
}

export interface WorkOrderItem {
    serviceId: string;
    name: string;
    unitPrice: number;
    quantity: number;
    subtotal: number;
}

export interface WorkOrder {
    readonly id: string;
    vehicleId: string;
    mechanicId: string;
    description: string;
    services: WorkOrderItem[];
    status: WorkOrderStatus;
    totalAmount: number;
    readonly createdAt: Date;
    completedAt: Date | null;
}
