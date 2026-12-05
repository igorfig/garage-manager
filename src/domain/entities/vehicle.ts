export enum VehicleType {
    CAR = "CAR",
    MOTORCYCLE = "MOTORCYCLE",
}

export interface Vehicle {
    readonly id: string;
    ownerId: string;
    brand: string;
    model: string;
    year: number;
    plate: string;
    type: VehicleType;
    readonly createdAt: Date;
}
