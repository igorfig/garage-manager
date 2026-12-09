import type { Database } from "better-sqlite3";
import type { Customer } from "../../domain/entities/customer.js";
import type {
    CustomerUpdateData,
    ICustomerRepository,
} from "../../domain/repositories/customer.repository.js";
import { PersistenceError } from "../../shared/errors/persistence.error.js";

interface CustomerRow {
    id: string;
    name: string;
    email: string;
    phone: string;
    created_at: string;
}

function toCustomer(row: CustomerRow): Customer {
    return {
        id: row.id,
        name: row.name,
        email: row.email,
        phone: row.phone,
        createdAt: new Date(row.created_at),
    };
}

export class CustomerRepository implements ICustomerRepository {
    constructor(private db: Database) {}
    findAll(): Customer[] {
        try {
            const rows = this.db
                .prepare(
                    `
            SELECT id, name, email, phone, created_at
            FROM customers
            ORDER BY name    
        `,
                )
                .all() as CustomerRow[];

            return rows.map(toCustomer);
        } catch (cause) {
            throw new PersistenceError("Falha ao buscar clientes.", { cause });
        }
    }

    findByEmail(email: string): Customer | null {
        try {
            const statement = this.db.prepare(`
            SELECT id, name, email, phone, created_at 
            FROM customers 
            WHERE email = ?    
        `);

            const row = statement.get(email) as CustomerRow | null;

            return row ? toCustomer(row) : null;
        } catch (cause) {
            throw new PersistenceError("Falha ao buscar cliente.", { cause });
        }
    }

    existsByEmail(email: string): string | null {
        try {
            const id = this.db
                .prepare(
                    `
            SELECT id
            FROM customers
            WHERE email = ?
        `,
                )
                .pluck()
                .get(email) as string | undefined;

            return id ?? null;
        } catch (cause) {
            throw new PersistenceError("Falha ao buscar ID do cliente.", {
                cause,
            });
        }
    }

    create(customer: Customer): void {
        try {
            const statement = this.db.prepare(`
            INSERT INTO customers (id, name, email, phone, created_at)
            VALUES (?, ?, ?, ?, ?)
        `);

            statement.run(
                customer.id,
                customer.name,
                customer.email,
                customer.phone,
                customer.createdAt.toISOString(),
            );
        } catch (cause) {
            throw new PersistenceError("Falha ao salvar cliente.", { cause });
        }
    }

    update(id: string, data: CustomerUpdateData) {
        try {
            const statement = this.db.prepare(`
                UPDATE customers
                SET
                    name = COALESCE(?, name),
                    email = COALESCE(?, email),
                    phone = COALESCE(?, phone)
                WHERE id = ?
                RETURNING id, name, email, phone, created_at
            `);

            const row = statement.get(
                data.name ?? null,
                data.email ?? null,
                data.phone ?? null,
                id,
            ) as CustomerRow | null;

            return row ? toCustomer(row) : null;
        } catch (cause) {
            throw new PersistenceError("Falha ao atualizar cliente.", {
                cause,
            });
        }
    }

    delete(id: string) {
        try {
            const statement = this.db.prepare(
                `
                DELETE FROM customers
                WHERE id = ?    
            `,
            );
            const result = statement.run(id);

            return result.changes > 0;
        } catch (cause) {
            throw new PersistenceError("Falha ao deletar cliente.", {
                cause,
            });
        }
    }
}
