import type { ServiceService } from "../../application/services/service.service.js";
import type { Service } from "../../domain/entities/service.js";
import { toResult, type Result } from "./result.js";

export class ServiceController {
    constructor(private serviceService: ServiceService) {}

    findAll(): Result<Service[]> {
        return toResult(() => this.serviceService.findAll());
    }

    findById(id: string): Result<Service> {
        return toResult(() => this.serviceService.findById(id));
    }
}
