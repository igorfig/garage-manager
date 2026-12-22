import { randomUUID } from "node:crypto";
import type { CreateWorkOrderDTO } from "../dtos/work-order/create-work-order.dto.js";
import {
    calculateWorkOrderTotal,
    createWorkOrder,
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
        // As regras da ordem (itens, duplicidade, subtotais, total, status
        // inicial) moram no domínio. Aqui só orquestra: gera id e data,
        // pede a ordem válida e persiste.
        const workOrder = createWorkOrder({
            id: randomUUID(),
            vehicleId: data.vehicleId,
            mechanicId: data.mechanicId,
            description: data.description,
            services: data.services,
            createdAt: new Date(),
        });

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
        return calculateWorkOrderTotal(services);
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
