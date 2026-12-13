import type { Service } from "../../domain/entities/service.js";
import type { IServiceRepository } from "../../domain/repositories/service.repository.js";
import { PersistenceError } from "../../shared/errors/persistence.error.js";

export class ServiceService {
    constructor(private serviceRepository: IServiceRepository) {}

    listAll(): Service[] {
        try {
            return this.serviceRepository.listAll();
        } catch (error) {
            if (error instanceof PersistenceError) {
                throw new Error("Não foi possível encontrar serviços.", {
                    cause: error,
                });
            }

            throw error;
        }
    }

    findBy(id: string): Service {
        if (!id.trim()) {
            throw new Error("O identificador do serviço é obrigatório.");
        }

        try {
            const service = this.serviceRepository.findBy(id);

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
