import type { ServiceService } from "../../application/services/services.service.js";
import type { Service } from "../../domain/entities/service.js";

type Result<T> =
    | { success: true; data: T }
    | { success: false; message: string };

export class ServiceController {
    constructor(private serviceService: ServiceService) {}

    listAll(): Result<Service[]> {
        try {
            return {
                success: true,
                data: this.serviceService.listAll(),
            };
        } catch (error) {
            return {
                success: false,
                message:
                    error instanceof Error ? error.message : "Erro inesperado",
            };
        }
    }

    findBy(id: string): Result<Service> {
        try {
            return {
                success: true,
                data: this.serviceService.findBy(id),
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
