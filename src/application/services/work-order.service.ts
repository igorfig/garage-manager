import { randomUUID } from "node:crypto";
import type { CreateWorkOrderDTO } from "../dtos/work-order/create-work-order.dto.js";
import {
    calculateWorkOrderTotal,
    createWorkOrder,
    type WorkOrder,
} from "../../domain/entities/work-order.js";
import type { IWorkOrderRepository } from "../../domain/repositories/work-order.repository.js";
import type { IVehicleRepository } from "../../domain/repositories/vehicle.repository.js";
import type { ICustomerRepository } from "../../domain/repositories/customer.repository.js";
import type { IMechanicRepository } from "../../domain/repositories/mechanic.repository.js";
import type {
    WorkOrderDetailsDTO,
    WorkOrderVehicleDetailsDTO,
} from "../dtos/work-order/work-order-details.dto.js";
import { PersistenceError } from "../../shared/errors/persistence.error.js";

export class WorkOrderService {
    constructor(
        private workOrderRepository: IWorkOrderRepository,
        private vehicleRepository: IVehicleRepository,
        private customerRepository: ICustomerRepository,
        private mechanicRepository: IMechanicRepository,
    ) {}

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

    /**
     * Consulta composta da listagem: resolve veículo, proprietário e
     * mecânico aqui, na aplicação, e devolve um DTO de leitura pronto
     * para qualquer apresentação (CLI hoje, desktop depois) renderizar.
     *
     * Clientes e mecânicos são buscados de uma vez e indexados por id.
     * Veículos são buscados uma vez por veículo distinto, porque o
     * repositório de veículos só lista por proprietário. Referência
     * ausente vira `null` no DTO, sem derrubar a listagem inteira.
     */
    listWithDetails(): WorkOrderDetailsDTO[] {
        try {
            const workOrders = this.workOrderRepository.findAll();

            const customersById = new Map(
                this.customerRepository
                    .findAll()
                    .map((customer) => [customer.id, customer]),
            );
            const mechanicsById = new Map(
                this.mechanicRepository
                    .findAll()
                    .map((mechanic) => [mechanic.id, mechanic]),
            );
            const vehiclesById = new Map<
                string,
                WorkOrderVehicleDetailsDTO | null
            >();

            const resolveVehicle = (
                vehicleId: string,
            ): WorkOrderVehicleDetailsDTO | null => {
                if (!vehiclesById.has(vehicleId)) {
                    const vehicle =
                        this.vehicleRepository.findById(vehicleId);
                    const owner = vehicle
                        ? customersById.get(vehicle.ownerId)
                        : undefined;

                    vehiclesById.set(
                        vehicleId,
                        vehicle
                            ? {
                                  id: vehicle.id,
                                  brand: vehicle.brand,
                                  model: vehicle.model,
                                  plate: vehicle.plate,
                                  owner: owner
                                      ? {
                                            id: owner.id,
                                            name: owner.name,
                                            email: owner.email,
                                            phone: owner.phone,
                                        }
                                      : null,
                              }
                            : null,
                    );
                }

                return vehiclesById.get(vehicleId) ?? null;
            };

            return workOrders.map((workOrder) => {
                const mechanic = mechanicsById.get(workOrder.mechanicId);

                return {
                    id: workOrder.id,
                    description: workOrder.description,
                    status: workOrder.status,
                    vehicle: resolveVehicle(workOrder.vehicleId),
                    mechanic: mechanic
                        ? {
                              id: mechanic.id,
                              name: mechanic.name,
                              phone: mechanic.phone,
                          }
                        : null,
                    services: workOrder.services.map((service) => ({
                        serviceId: service.serviceId,
                        name: service.name,
                        unitPrice: service.unitPrice,
                        quantity: service.quantity,
                        subtotal: service.subtotal,
                    })),
                    totalAmount: workOrder.totalAmount,
                };
            });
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
