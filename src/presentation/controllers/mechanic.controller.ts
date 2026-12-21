import type { MechanicService } from "../../application/services/mechanic.service.js";
import type { Mechanic } from "../../domain/entities/mechanic.js";

type Result<T> =
    | { success: true; data: T }
    | { success: false; message: string };

export class MechanicController {
    constructor(private mechanicService: MechanicService) {}

    findAll(): Result<Mechanic[]> {
        try {
            return {
                success: true,
                data: this.mechanicService.findAll(),
            };
        } catch (error) {
            return {
                success: false,
                message:
                    error instanceof Error ? error.message : "Erro inesperado",
            };
        }
    }

    findById(id: string): Result<Mechanic> {
        try {
            return {
                success: true,
                data: this.mechanicService.findById(id),
            };
        } catch (error) {
            return {
                success: false,
                message:
                    error instanceof Error ? error.message : "Erro inesperado",
            };
        }
    }
}
