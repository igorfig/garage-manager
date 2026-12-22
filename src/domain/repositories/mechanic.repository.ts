import type { Mechanic } from "../entities/mechanic.js";

export interface IMechanicRepository {
    findAll(): Mechanic[];
    findById(id: string): Mechanic | null;
}
