import type { Database } from "better-sqlite3";
import type { Car } from "../../domain/entities/car.js";
import type { Motorcycle } from "../../domain/entities/motorcycle.js";
import {
    VehicleType,
    type Vehicle,
} from "../../domain/entities/vehicle.js";
import type { IVehicleRepository } from "../../domain/repositories/vehicle.repository.js";
import { PersistenceError } from "../../shared/errors/persistence.error.js";

interface VehicleRow {
    id: string;
    owner_id: string;
    brand: string;
    model: string;
    year: number;
    plate: string;
    type: string;
    doors: number | null;
    transmission: string | null;
    engine_capacity: number | null;
    category: string | null;
    created_at: string;
}

const vehicleColumns = `
    id, owner_id, brand, model, year, plate, type,
    doors, transmission, engine_capacity, category, created_at
`;

export class VehicleRepository implements IVehicleRepository {
    constructor(private db: Database) {}

    private toVehicle(row: VehicleRow): Vehicle {
        const commonFields = {
            id: row.id,
            ownerId: row.owner_id,
            brand: row.brand,
            model: row.model,
            year: row.year,
            plate: row.plate,
            createdAt: new Date(row.created_at),
        };

        if (row.type === VehicleType.CAR) {
            return {
                ...commonFields,
                type: VehicleType.CAR,
                doors: row.doors!,
                transmission: row.transmission!,
            } satisfies Car;
        }

        if (row.type === VehicleType.MOTORCYCLE) {
            return {
                ...commonFields,
                type: VehicleType.MOTORCYCLE,
                engineCapacity: row.engine_capacity!,
                category: row.category!,
            } satisfies Motorcycle;
        }

        throw new Error(`Tipo de veículo desconhecido: ${row.type}`);
    }

    private getTypeSpecificColumns(
        vehicle: Vehicle,
    ): [number | null, string | null, number | null, string | null] {
        if (vehicle.type === VehicleType.CAR) {
            return [vehicle.doors, vehicle.transmission, null, null];
        }

        return [null, null, vehicle.engineCapacity, vehicle.category];
    }

    findAll(ownerId: string): Vehicle[] {
        try {
            const rows = this.db
                .prepare(
                    `
                    SELECT ${vehicleColumns}
                    FROM vehicles
                    WHERE owner_id = ?
                    ORDER BY brand, model, id
                    `,
                )
                .all(ownerId) as VehicleRow[];

            return rows.map((row) => this.toVehicle(row));
        } catch (cause) {
            throw new PersistenceError(
                "Falha ao buscar veículos do cliente.",
                { cause },
            );
        }
    }

    findById(id: string): Vehicle | null {
        try {
            const row = this.db
                .prepare(
                    `
                    SELECT ${vehicleColumns}
                    FROM vehicles
                    WHERE id = ?
                    `,
                )
                .get(id) as VehicleRow | undefined;

            return row ? this.toVehicle(row) : null;
        } catch (cause) {
            throw new PersistenceError("Falha ao buscar veículo.", { cause });
        }
    }

    findIdByPlate(plate: string): string | null {
        try {
            const id = this.db
                .prepare("SELECT id FROM vehicles WHERE plate = ?")
                .pluck()
                .get(plate) as string | undefined;

            return id ?? null;
        } catch (cause) {
            throw new PersistenceError(
                "Falha ao verificar a placa do veículo.",
                { cause },
            );
        }
    }

    create(vehicle: Vehicle): void {
        try {
            const statement = this.db.prepare(
                `
                INSERT INTO vehicles (
                    id, owner_id, brand, model, year, plate, type,
                    doors, transmission, engine_capacity, category, created_at
                )
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                `,
            );

            statement.run(
                vehicle.id,
                vehicle.ownerId,
                vehicle.brand,
                vehicle.model,
                vehicle.year,
                vehicle.plate,
                vehicle.type,
                ...this.getTypeSpecificColumns(vehicle),
                vehicle.createdAt.toISOString(),
            );
        } catch (cause) {
            throw new PersistenceError("Falha ao salvar veículo.", { cause });
        }
    }

    update(id: string, vehicle: Vehicle): Vehicle | null {
        try {
            const row = this.db
                .prepare(
                    `
                    UPDATE vehicles
                    SET
                        brand = ?,
                        model = ?,
                        year = ?,
                        plate = ?,
                        type = ?,
                        doors = ?,
                        transmission = ?,
                        engine_capacity = ?,
                        category = ?
                    WHERE id = ?
                    RETURNING ${vehicleColumns}
                    `,
                )
                .get(
                    vehicle.brand,
                    vehicle.model,
                    vehicle.year,
                    vehicle.plate,
                    vehicle.type,
                    ...this.getTypeSpecificColumns(vehicle),
                    id,
                ) as VehicleRow | undefined;

            return row ? this.toVehicle(row) : null;
        } catch (cause) {
            throw new PersistenceError("Falha ao atualizar veículo.", {
                cause,
            });
        }
    }

    delete(id: string): boolean {
        try {
            const result = this.db
                .prepare("DELETE FROM vehicles WHERE id = ?")
                .run(id);

            return result.changes > 0;
        } catch (cause) {
            throw new PersistenceError("Falha ao deletar veículo.", {
                cause,
            });
        }
    }
}
