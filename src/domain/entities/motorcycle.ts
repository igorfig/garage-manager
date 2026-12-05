import type { Vehicle } from "./vehicle.js";

export interface Motorcycle extends Vehicle {
    engineCapacity: number;
    category: string;
}
