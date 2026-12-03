/**
 * Idempotent database seed.
 *
 * Usage (from apps/web): npm run db:seed
 *
 * The seed only inserts demo data when the users table is empty, so it is safe
 * to run against a development database repeatedly. Set FOLLNEXA_SKIP_SEED=true
 * to bootstrap only the schema.
 */
import { createDatabase } from "../src/server/db";
import { seedDatabase } from "../src/server/seed";

const db = createDatabase();
seedDatabase(db);

const users = db.prepare("SELECT COUNT(*) AS count FROM users").get() as { count: number };
const services = db.prepare("SELECT COUNT(*) AS count FROM services").get() as { count: number };

console.log(`Database ready: ${users.count} user(s), ${services.count} service(s).`);
console.log("Demo accounts (development only):");
console.log("  admin@follnexa.app  / Follnexa!Admin2026");
console.log("  sara@follnexa.app   / Follnexa!Demo2026");
