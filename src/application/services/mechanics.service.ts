import type { Mechanic } from "../../domain/entities/mechanic.js";
import type { IMechanicRepository } from "../../domain/repositories/mechanic.repository.js";
import { PersistenceError } from "../../shared/errors/persistence.error.js";

export class MechanicService {
    constructor(private mechanicRepository: IMechanicRepository) {}

    listAll(): Mechanic[] {
        try {
            return this.mechanicRepository.listAll();
        } catch (error) {
            if (error instanceof PersistenceError) {
                throw new Error("Não foi possível encontrar mecânicos.", {
                    cause: error,
                });
            }

            throw error;
        }
    }

    findBy(id: string): Mechanic {
        if (!id.trim()) {
            throw new Error("O identificador do mecânico é obrigatório.");
        }

        try {
            const mechanic = this.mechanicRepository.findBy(id);

            if (!mechanic) {
                throw new Error("Mecânico não encontrado.");
            }

            return mechanic;
        } catch (error) {
            if (error instanceof PersistenceError) {
                throw new Error("Não foi possível encontrar o mecânico.", {
                    cause: error,
                });
            }

            throw error;
        }
    }
}
