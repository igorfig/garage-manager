import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import db from "./connection.js";

const migrationPath = path.join(
    path.dirname(fileURLToPath(import.meta.url)),
    "migrations",
);

export function runMigrations(): void {
    db.exec(`
        CREATE TABLE IF NOT EXISTS schema_migrations (
            name TEXT PRIMARY KEY,
            executed_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
        )
    `);

    const migrations = fs
        .readdirSync(migrationPath)
        .filter((file) => file.endsWith(".sql"))
        .sort();

    const executedMigrations = db
        .prepare("SELECT name FROM schema_migrations")
        .all() as { name: string }[];

    const executedNames = new Set(
        executedMigrations.map((migration) => migration.name),
    );

    for (const migration of migrations) {
        if (executedNames.has(migration)) {
            continue;
        }

        const filePath = path.join(migrationPath, migration);
        const sql = fs.readFileSync(filePath, "utf-8");

        const executeMigration = db.transaction(() => {
            db.exec(sql);
            db.prepare(
                `
                INSERT INTO schema_migrations(name)
                VALUES (?)
                `,
            ).run(migration);
        });

        executeMigration();
        console.log(`Migration executada: ${migration}`);
    }
}
