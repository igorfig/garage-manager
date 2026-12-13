import type { Database } from "better-sqlite3";
import type { Mechanic } from "../../../domain/entities/mechanic.js";
import { PersistenceError } from "../../../shared/errors/persistence.error.js";

const initialMechanics: readonly Mechanic[] = [
    {
        id: "mechanic-seed-001",
        name: "Rafael Nogueira",
        phone: "31900000101",
    },
    {
        id: "mechanic-seed-002",
        name: "Jorge Freitas",
        phone: "31900000102",
    },
    {
        id: "mechanic-seed-003",
        name: "Diego Martins",
        phone: "31900000103",
    },
    {
        id: "mechanic-seed-004",
        name: "Igor Figueiredo",
        phone: "31900000104",
    },
    {
        id: "mechanic-seed-005",
        name: "Felipe Carvalho",
        phone: "31900000105",
    },
];

export function seedMechanics(db: Database): void {
    try {
        const insertMechanic = db.prepare(`
            INSERT INTO mechanics (id, name, phone)
            VALUES (?, ?, ?)
            ON CONFLICT (id) DO NOTHING
        `);

        const insertInitialMechanics = db.transaction(() => {
            for (const mechanic of initialMechanics) {
                insertMechanic.run(mechanic.id, mechanic.name, mechanic.phone);
            }
        });

        insertInitialMechanics();
    } catch (cause) {
        throw new PersistenceError("Falha ao inserir os mecânicos iniciais.", {
            cause,
        });
    }
}
