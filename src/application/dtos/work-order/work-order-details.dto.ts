import type { WorkOrderStatus } from "../../../domain/entities/work-order.js";

/**
 * DTO de leitura da listagem de ordens: a consulta composta já vem
 * resolvida da camada de aplicação e a apresentação só renderiza.
 *
 * Referência ausente é representada com `null`, nunca com uma string de
 * erro misturada ao dado. Quem exibe decide a mensagem para cada ausência.
 */
export interface WorkOrderOwnerDetailsDTO {
    id: string;
    name: string;
    email: string;
    phone: string;
}

export interface WorkOrderVehicleDetailsDTO {
    id: string;
    brand: string;
    model: string;
    plate: string;
    owner: WorkOrderOwnerDetailsDTO | null;
}

export interface WorkOrderMechanicDetailsDTO {
    id: string;
    name: string;
    phone: string;
}

export interface WorkOrderItemDetailsDTO {
    serviceId: string;
    name: string;
    unitPrice: number;
    quantity: number;
    subtotal: number;
}

export interface WorkOrderDetailsDTO {
    id: string;
    description: string;
    status: WorkOrderStatus;
    vehicle: WorkOrderVehicleDetailsDTO | null;
    mechanic: WorkOrderMechanicDetailsDTO | null;
    services: WorkOrderItemDetailsDTO[];
    totalAmount: number;
}
