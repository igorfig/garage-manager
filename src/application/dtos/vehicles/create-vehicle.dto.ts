import type { Car } from "../../../domain/entities/car.js";
import type { Motorcycle } from "../../../domain/entities/motorcycle.js";

export type CreateVehicleDTO =
    | Omit<Car, "id" | "createdAt">
    | Omit<Motorcycle, "id" | "createdAt">;
