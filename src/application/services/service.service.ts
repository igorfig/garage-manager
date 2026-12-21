import type { Service } from "../../domain/entities/service.js";
import type { IServiceRepository } from "../../domain/repositories/service.repository.js";
import { PersistenceError } from "../../shared/errors/persistence.error.js";

export class ServiceService {
    constructor(private serviceRepository: IServiceRepository) {}

    findAll(): Service[] {
        try {
            return this.serviceRepository.findAll();
        } catch (error) {
            if (error instanceof PersistenceError) {
                throw new Error("Não foi possível encontrar serviços.", {
                    cause: error,
                });
            }

            throw error;
        }
    }

    findById(id: string): Service {
        if (!id.trim()) {
            throw new Error("O identificador do serviço é obrigatório.");
        }

        try {
            const service = this.serviceRepository.findById(id);

            if (!service) {
                throw new Error("Serviço não encontrado.");
            }

            return service;
        } catch (error) {
            if (error instanceof PersistenceError) {
                throw new Error("Não foi possível encontrar o serviço.", {
                    cause: error,
                });
            }

            throw error;
        }
    }
}
