import type { Vehicle } from "../entities/vehicle.js";

export interface IVehicleRepository {
    findAll(ownerId: string): Vehicle[];
    findById(id: string): Vehicle | null;
    findIdByPlate(plate: string): string | null;
    create(vehicle: Vehicle): void;
    update(id: string, vehicle: Vehicle): Vehicle | null;
    delete(id: string): boolean;
}
