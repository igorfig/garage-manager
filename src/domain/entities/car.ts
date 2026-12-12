import { VehicleType, type VehicleBase } from "./vehicle.js";

export interface Car extends VehicleBase {
    type: VehicleType.CAR;
    doors: number;
    transmission: string;
}
