import type { Database } from "better-sqlite3";
import type { Service } from "../../../domain/entities/service.js";
import { VehicleType } from "../../../domain/entities/vehicle.js";
import { PersistenceError } from "../../../shared/errors/persistence.error.js";

const initialServices: readonly Service[] = [
    {
        id: "service-seed-001",
        name: "Troca de óleo",
        description: "Substituição do óleo e do filtro do motor.",
        vehicleType: VehicleType.CAR,
        price: 180,
    },
    {
        id: "service-seed-002",
        name: "Alinhamento e balanceamento",
        description: "Ajuste da geometria e balanceamento das rodas.",
        vehicleType: VehicleType.CAR,
        price: 150,
    },
    {
        id: "service-seed-003",
        name: "Revisão do sistema de freios",
        description: "Inspeção dos componentes do sistema de freios.",
        vehicleType: VehicleType.CAR,
        price: 250,
    },
    {
        id: "service-seed-004",
        name: "Troca de óleo da motocicleta",
        description: "Substituição do óleo do motor da motocicleta.",
        vehicleType: VehicleType.MOTORCYCLE,
        price: 90,
    },
    {
        id: "service-seed-005",
        name: "Revisão geral da motocicleta",
        description: "Inspeção dos componentes principais da motocicleta.",
        vehicleType: VehicleType.MOTORCYCLE,
        price: 220,
    },
];

export function seedServices(db: Database): void {
    try {
        const insertService = db.prepare(`
            INSERT INTO services (id, name, description, category, price)
            VALUES (?, ?, ?, ?, ?)
            ON CONFLICT (id) DO NOTHING
        `);

        const insertInitialServices = db.transaction(() => {
            for (const service of initialServices) {
                insertService.run(
                    service.id,
                    service.name,
                    service.description ?? null,
                    service.vehicleType,
                    service.price,
                );
            }
        });

        insertInitialServices();
    } catch (cause) {
        throw new PersistenceError(
            "Falha ao inserir os serviços iniciais.",
            { cause },
        );
    }
}
