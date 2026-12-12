import { VehicleType, type VehicleBase } from "./vehicle.js";

export interface Motorcycle extends VehicleBase {
    type: VehicleType.MOTORCYCLE;
    engineCapacity: number;
    category: string;
}
