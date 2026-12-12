import type { Service } from "../entities/service.js";

export interface IServiceRepository {
    listAll(): Service[];
    findBy(id: string): Service | null;
}
