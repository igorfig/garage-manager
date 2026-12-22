import type { Database } from "better-sqlite3";
import type { Mechanic } from "../../domain/entities/mechanic.js";
import type { IMechanicRepository } from "../../domain/repositories/mechanic.repository.js";
import { PersistenceError } from "../../shared/errors/persistence.error.js";

interface MechanicRow {
    id: string;
    name: string;
    phone: string;
}

export class MechanicRepository implements IMechanicRepository {
    constructor(private db: Database) {}

    private toMechanic(row: MechanicRow): Mechanic {
        return {
            id: row.id,
            name: row.name,
            phone: row.phone,
        };
    }

    findAll(): Mechanic[] {
        try {
            const rows = this.db
                .prepare(
                    `
                    SELECT id, name, phone
                    FROM mechanics
                    ORDER BY name, id
                    `,
                )
                .all() as MechanicRow[];

            return rows.map((row) => this.toMechanic(row));
        } catch (cause) {
            throw new PersistenceError(
                "Falha ao buscar mecânicos.",
                { cause },
            );
        }
    }

    findById(id: string): Mechanic | null {
        try {
            const row = this.db
                .prepare(
                    `
                    SELECT id, name, phone
                    FROM mechanics
                    WHERE id = ?
                    `,
                )
                .get(id) as MechanicRow | undefined;

            return row ? this.toMechanic(row) : null;
        } catch (cause) {
            throw new PersistenceError("Falha ao buscar mecânico.", {
                cause,
            });
        }
    }
}
