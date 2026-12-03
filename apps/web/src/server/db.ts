import { mkdirSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { nowIso } from "./util";
import { seedDatabase } from "./seed";

export type Db = DatabaseSync;

const globalForDb = globalThis as unknown as { __follnexaDb?: DatabaseSync };

export function dbPath(): string {
  return process.env.FOLLNEXA_DB_PATH ?? path.join(process.cwd(), "data", "follnexa.db");
}

export function migrationsDir(): string {
  return process.env.FOLLNEXA_MIGRATIONS_DIR ?? path.join(process.cwd(), "db", "migrations");
}

function runMigrations(db: DatabaseSync): void {
  db.exec(`CREATE TABLE IF NOT EXISTS schema_migrations (
    version TEXT PRIMARY KEY,
    applied_at TEXT NOT NULL
  )`);
  const dir = migrationsDir();
  let files: string[] = [];
  try {
    files = readdirSync(dir)
      .filter((file) => file.endsWith(".sql"))
      .sort();
  } catch {
    throw new Error(
      `Database migrations not found at ${dir}. Run commands from apps/web or set FOLLNEXA_MIGRATIONS_DIR.`,
    );
  }
  const applied = new Set(
    db
      .prepare("SELECT version FROM schema_migrations")
      .all()
      .map((row) => String((row as { version: string }).version)),
  );
  for (const file of files) {
    if (applied.has(file)) continue;
    const sql = readFileSync(path.join(dir, file), "utf8");
    db.exec("BEGIN IMMEDIATE");
    try {
      db.exec(sql);
      db.prepare("INSERT INTO schema_migrations (version, applied_at) VALUES (?, ?)").run(file, nowIso());
      db.exec("COMMIT");
    } catch (error) {
      db.exec("ROLLBACK");
      throw error;
    }
  }
}

export function createDatabase(file = dbPath()): DatabaseSync {
  if (file !== ":memory:") mkdirSync(path.dirname(file), { recursive: true });
  const db = new DatabaseSync(file);
  db.exec("PRAGMA foreign_keys = ON");
  db.exec("PRAGMA busy_timeout = 5000");
  if (file !== ":memory:") db.exec("PRAGMA journal_mode = WAL");
  runMigrations(db);
  return db;
}

export function getDb(): DatabaseSync {
  if (!globalForDb.__follnexaDb) {
    const db = createDatabase();
    seedDatabase(db);
    globalForDb.__follnexaDb = db;
  }
  return globalForDb.__follnexaDb;
}

export { nowIso, newId, scalar, json, transaction } from "./util";
export type { CountRow } from "./util";
