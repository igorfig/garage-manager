import type { CreateVehicleDTO } from "../../application/dtos/vehicles/create-vehicle.dto.js";
import type { UpdateVehicleDTO } from "../../application/dtos/vehicles/update-vehicle.dto.js";
import type { VehicleService } from "../../application/services/vehicles.service.js";
import type { Vehicle } from "../../domain/entities/vehicle.js";

type Result<T> =
    | { success: true; data: T }
    | { success: false; message: string };

export class VehicleController {
    constructor(private vehicleService: VehicleService) {}

    findAll(ownerId: string): Result<Vehicle[]> {
        try {
            return {
                success: true,
                data: this.vehicleService.findAll(ownerId),
            };
        } catch (error) {
            return {
                success: false,
                message:
                    error instanceof Error ? error.message : "Erro inesperado",
            };
        }
    }

    findById(id: string): Result<Vehicle> {
        try {
            return {
                success: true,
                data: this.vehicleService.findById(id),
            };
        } catch (error) {
            return {
                success: false,
                message:
                    error instanceof Error ? error.message : "Erro inesperado",
            };
        }
    }

    create(data: CreateVehicleDTO): Result<Vehicle> {
        try {
            return {
                success: true,
                data: this.vehicleService.create(data),
            };
        } catch (error) {
            return {
                success: false,
                message:
                    error instanceof Error ? error.message : "Erro inesperado",
            };
        }
    }

    update(id: string, data: UpdateVehicleDTO): Result<Vehicle> {
        try {
            return {
                success: true,
                data: this.vehicleService.update(id, data),
            };
        } catch (error) {
            return {
                success: false,
                message:
                    error instanceof Error ? error.message : "Erro inesperado",
            };
        }
    }

    delete(id: string): Result<null> {
        try {
            this.vehicleService.delete(id);
            return { success: true, data: null };
        } catch (error) {
            return {
                success: false,
                message:
                    error instanceof Error ? error.message : "Erro inesperado",
            };
        }
    }
}
