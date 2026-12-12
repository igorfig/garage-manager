import type { Mechanic } from "../entities/mechanic.js";

export interface IMechanicRepository {
    listAll(): Mechanic[];
    findBy(id: string): Mechanic | null;
}
