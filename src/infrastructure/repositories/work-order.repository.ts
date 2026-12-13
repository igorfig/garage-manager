import type { Database } from "better-sqlite3";
import {
    WorkOrderStatus,
    type WorkOrder,
    type WorkOrderItem,
} from "../../domain/entities/work-order.js";
import type { IWorkOrderRepository } from "../../domain/repositories/work-order.repository.js";
import { PersistenceError } from "../../shared/errors/persistence.error.js";

interface WorkOrderWithItemRow {
    id: string;
    vehicle_id: string;
    mechanic_id: string;
    description: string;
    status: string;
    total_amount: number;
    created_at: string;
    completed_at: string | null;
    service_id: string | null;
    item_name: string | null;
    unit_price: number | null;
    quantity: number | null;
    subtotal: number | null;
}

export class WorkOrderRepository implements IWorkOrderRepository {
    constructor(private db: Database) {}

    findAll(): WorkOrder[] {
        try {
            const rows = this.db
                .prepare(
                    `
                    SELECT
                        work_order.id,
                        work_order.vehicle_id,
                        work_order.mechanic_id,
                        work_order.description,
                        work_order.status,
                        work_order.total_amount,
                        work_order.created_at,
                        work_order.completed_at,
                        item.service_id,
                        item.name AS item_name,
                        item.unit_price,
                        item.quantity,
                        item.subtotal
                    FROM work_orders AS work_order
                    LEFT JOIN work_order_items AS item
                        ON item.work_order_id = work_order.id
                    ORDER BY work_order.created_at, work_order.id, item.service_id
                    `,
                )
                .all() as WorkOrderWithItemRow[];

            const workOrders = new Map<string, WorkOrder>();

            for (const row of rows) {
                let workOrder = workOrders.get(row.id);

                if (!workOrder) {
                    workOrder = {
                        id: row.id,
                        vehicleId: row.vehicle_id,
                        mechanicId: row.mechanic_id,
                        description: row.description,
                        services: [],
                        status: row.status as WorkOrderStatus,
                        totalAmount: row.total_amount,
                        createdAt: new Date(row.created_at),
                        completedAt: row.completed_at
                            ? new Date(row.completed_at)
                            : null,
                    };
                    workOrders.set(row.id, workOrder);
                }

                if (row.service_id !== null) {
                    const item: WorkOrderItem = {
                        serviceId: row.service_id,
                        name: row.item_name!,
                        unitPrice: row.unit_price!,
                        quantity: row.quantity!,
                        subtotal: row.subtotal!,
                    };
                    workOrder.services.push(item);
                }
            }

            return [...workOrders.values()];
        } catch (cause) {
            throw new PersistenceError(
                "Falha ao buscar ordens de serviço.",
                { cause },
            );
        }
    }

    create(workOrder: WorkOrder): void {
        try {
            const saveWorkOrder = this.db.transaction((order: WorkOrder) => {
                this.db
                    .prepare(
                        `
                        INSERT INTO work_orders (
                            id,
                            vehicle_id,
                            mechanic_id,
                            description,
                            status,
                            total_amount,
                            created_at,
                            completed_at
                        )
                        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
                        `,
                    )
                    .run(
                        order.id,
                        order.vehicleId,
                        order.mechanicId,
                        order.description,
                        order.status,
                        order.totalAmount,
                        order.createdAt.toISOString(),
                        order.completedAt?.toISOString() ?? null,
                    );

                const insertItem = this.db.prepare(
                    `
                    INSERT INTO work_order_items (
                        work_order_id,
                        service_id,
                        name,
                        unit_price,
                        quantity,
                        subtotal
                    )
                    VALUES (?, ?, ?, ?, ?, ?)
                    `,
                );

                for (const item of order.services) {
                    insertItem.run(
                        order.id,
                        item.serviceId,
                        item.name,
                        item.unitPrice,
                        item.quantity,
                        item.subtotal,
                    );
                }
            });

            saveWorkOrder(workOrder);
        } catch (cause) {
            throw new PersistenceError(
                "Falha ao salvar ordem de serviço.",
                { cause },
            );
        }
    }

    delete(id: string): boolean {
        try {
            const result = this.db
                .prepare("DELETE FROM work_orders WHERE id = ?")
                .run(id);

            return result.changes > 0;
        } catch (cause) {
            throw new PersistenceError(
                "Falha ao deletar ordem de serviço.",
                { cause },
            );
        }
    }
}