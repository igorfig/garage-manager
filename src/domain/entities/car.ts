import type { Vehicle } from "./vehicle.js";

export interface Car extends Vehicle {
    doors: number;
    transmission: string;
}
