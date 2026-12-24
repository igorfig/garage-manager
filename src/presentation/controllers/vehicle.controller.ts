import type { CreateVehicleDTO } from "../../application/dtos/vehicles/create-vehicle.dto.js";
import type { UpdateVehicleDTO } from "../../application/dtos/vehicles/update-vehicle.dto.js";
import type { VehicleService } from "../../application/services/vehicle.service.js";
import type { Vehicle } from "../../domain/entities/vehicle.js";
import { toResult, type Result } from "./result.js";

export class VehicleController {
    constructor(private vehicleService: VehicleService) {}

    findAll(ownerId: string): Result<Vehicle[]> {
        return toResult(() => this.vehicleService.findAll(ownerId));
    }

    findById(id: string): Result<Vehicle> {
        return toResult(() => this.vehicleService.findById(id));
    }

    create(data: CreateVehicleDTO): Result<Vehicle> {
        return toResult(() => this.vehicleService.create(data));
    }

    update(id: string, data: UpdateVehicleDTO): Result<Vehicle> {
        return toResult(() => this.vehicleService.update(id, data));
    }

    delete(id: string): Result<null> {
        return toResult(() => {
            this.vehicleService.delete(id);
            return null;
        });
    }
}
