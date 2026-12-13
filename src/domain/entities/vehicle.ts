import type { Car } from "./car.js";
import type { Motorcycle } from "./motorcycle.js";

export enum VehicleType {
    CAR = "CAR",
    MOTORCYCLE = "MOTORCYCLE",
}

export interface VehicleBase {
    readonly id: string;
    ownerId: string;
    brand: string;
    model: string;
    year: number;
    plate: string;
    readonly createdAt: Date;
}

export type Vehicle = Car | Motorcycle;
