import type { Database } from "better-sqlite3";
import type { Service } from "../../domain/entities/service.js";
import { VehicleType } from "../../domain/entities/vehicle.js";
import type { IServiceRepository } from "../../domain/repositories/service.repository.js";
import { PersistenceError } from "../../shared/errors/persistence.error.js";

interface ServiceRow {
    id: string;
    name: string;
    description: string | null;
    category: VehicleType;
    price: number;
}

export class ServiceRepository implements IServiceRepository {
    constructor(private db: Database) {}

    private toService(row: ServiceRow): Service {
        return {
            id: row.id,
            name: row.name,
            ...(row.description === null
                ? {}
                : { description: row.description }),
            category: row.category,
            price: row.price,
        };
    }

    listAll(): Service[] {
        try {
            const rows = this.db
                .prepare(
                    `
                    SELECT id, name, description, category, price
                    FROM services
                    ORDER BY name, id
                    `,
                )
                .all() as ServiceRow[];

            return rows.map((row) => this.toService(row));
        } catch (cause) {
            throw new PersistenceError(
                "Falha ao buscar serviços.",
                { cause },
            );
        }
    }

    findBy(id: string): Service | null {
        try {
            const row = this.db
                .prepare(
                    `
                    SELECT id, name, description, category, price
                    FROM services
                    WHERE id = ?
                    `,
                )
                .get(id) as ServiceRow | undefined;

            return row ? this.toService(row) : null;
        } catch (cause) {
            throw new PersistenceError("Falha ao buscar serviço.", {
                cause,
            });
        }
    }
}
