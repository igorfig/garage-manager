import Database from "better-sqlite3";

const db: Database.Database = new Database("database/garage.db");

db.pragma("foreign_keys = ON");

export default db;
