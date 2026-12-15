import { randomUUID } from "node:crypto";
import type { CreateWorkOrderDTO } from "../dtos/work-order/create-work-order.dto.js";
import {
    WorkOrderStatus,
    type WorkOrder,
} from "../../domain/entities/work-order.js";
import type { IWorkOrderRepository } from "../../domain/repositories/work-order.repository.js";
import { PersistenceError } from "../../shared/errors/persistence.error.js";

export class WorkOrderService {
    constructor(private workOrderRepository: IWorkOrderRepository) {}

    findAll(): WorkOrder[] {
        try {
            return this.workOrderRepository.findAll();
        } catch (error) {
            if (error instanceof PersistenceError) {
                throw new Error(
                    "Não foi possível encontrar ordens de serviço.",
                    { cause: error },
                );
            }

            throw error;
        }
    }

    create(data: CreateWorkOrderDTO): WorkOrder {
        if (
            !data.vehicleId.trim() ||
            !data.mechanicId.trim() ||
            !data.description.trim()
        ) {
            throw new Error(
                "Veículo, mecânico e descrição são obrigatórios.",
            );
        }

        if (!Array.isArray(data.services)) {
            throw new Error("A lista de serviços informada é inválida.");
        }

        if (data.services.length === 0) {
            throw new Error(
                "A ordem de serviço deve conter ao menos um serviço.",
            );
        }

        const services = this.buildServices(data.services);
        const totalAmount = this.calculateServiceTotal(services);

        const workOrder: WorkOrder = {
            id: randomUUID(),
            vehicleId: data.vehicleId,
            mechanicId: data.mechanicId,
            description: data.description,
            services,
            status: WorkOrderStatus.OPEN,
            totalAmount,
            createdAt: new Date(),
            completedAt: null,
        };

        try {
            this.workOrderRepository.create(workOrder);
            return workOrder;
        } catch (error) {
            if (error instanceof PersistenceError) {
                throw new Error("Não foi possível cadastrar a ordem de serviço.", {
                    cause: error,
                });
            }

            throw error;
        }
    }

    calculateTotal(
        services: CreateWorkOrderDTO["services"],
    ): number {
        if (!Array.isArray(services)) {
            throw new Error("A lista de serviços informada é inválida.");
        }

        return this.calculateServiceTotal(this.buildServices(services));
    }

    private buildServices(
        services: CreateWorkOrderDTO["services"],
    ): WorkOrder["services"] {
        const selectedServiceIds = new Set<string>();

        return services.map((service) => {
            if (
                !service.serviceId.trim() ||
                !service.name.trim() ||
                !Number.isFinite(service.unitPrice) ||
                service.unitPrice < 0 ||
                !Number.isInteger(service.quantity) ||
                service.quantity <= 0
            ) {
                throw new Error("Os dados de um dos itens são inválidos.");
            }

            const serviceId = service.serviceId.trim();

            if (selectedServiceIds.has(serviceId)) {
                throw new Error(
                    "Não é permitido adicionar o mesmo serviço mais de uma vez.",
                );
            }

            selectedServiceIds.add(serviceId);

            const subtotal = service.unitPrice * service.quantity;

            if (!Number.isFinite(subtotal)) {
                throw new Error("O valor total de um dos itens é inválido.");
            }

            return { ...service, serviceId, subtotal };
        });
    }

    private calculateServiceTotal(services: WorkOrder["services"]): number {
        const totalAmount = services.reduce(
            (total, service) => total + service.subtotal,
            0,
        );

        if (!Number.isFinite(totalAmount)) {
            throw new Error("O valor total da ordem de serviço é inválido.");
        }

        return totalAmount;
    }

    delete(id: string): void {
        if (!id.trim()) {
            throw new Error("O identificador da ordem de serviço é obrigatório.");
        }

        try {
            const deleted = this.workOrderRepository.delete(id);

            if (!deleted) {
                throw new Error("Ordem de serviço não encontrada.");
            }
        } catch (error) {
            if (error instanceof PersistenceError) {
                throw new Error("Não foi possível remover a ordem de serviço.", {
                    cause: error,
                });
            }

            throw error;
        }
    }
}
