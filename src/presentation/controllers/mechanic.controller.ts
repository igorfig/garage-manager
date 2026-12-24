import type { MechanicService } from "../../application/services/mechanic.service.js";
import type { Mechanic } from "../../domain/entities/mechanic.js";
import { toResult, type Result } from "./result.js";

export class MechanicController {
    constructor(private mechanicService: MechanicService) {}

    findAll(): Result<Mechanic[]> {
        return toResult(() => this.mechanicService.findAll());
    }

    findById(id: string): Result<Mechanic> {
        return toResult(() => this.mechanicService.findById(id));
    }
}
