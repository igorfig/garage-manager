import type { ServiceService } from "../../application/services/service.service.js";
import type { Service } from "../../domain/entities/service.js";

type Result<T> =
    | { success: true; data: T }
    | { success: false; message: string };

export class ServiceController {
    constructor(private serviceService: ServiceService) {}

    findAll(): Result<Service[]> {
        try {
            return {
                success: true,
                data: this.serviceService.findAll(),
            };
        } catch (error) {
            return {
                success: false,
                message:
                    error instanceof Error ? error.message : "Erro inesperado",
            };
        }
    }

    findById(id: string): Result<Service> {
        try {
            return {
                success: true,
                data: this.serviceService.findById(id),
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
