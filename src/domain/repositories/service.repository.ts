import type { Service } from "../entities/service.js";

export interface IServiceRepository {
    findAll(): Service[];
    findById(id: string): Service | null;
}
