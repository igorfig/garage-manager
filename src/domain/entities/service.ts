import type { VehicleType } from "./vehicle.js";

export interface Service {
    readonly id: string;
    readonly name: string;
    readonly description?: string;
    readonly vehicleType: VehicleType;
    readonly price: number;
}
