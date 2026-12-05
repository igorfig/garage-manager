import type { VehicleType } from "./vehicle.js";

export interface Service {
    readonly id: string;
    name: string;
    description?: string;
    category: VehicleType;
    price: number;
    estimatedDuration?: number;
    isActive: boolean;
}
