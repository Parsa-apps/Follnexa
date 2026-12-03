/**
 * Points-ledger integrity check.
 *
 * Usage (from apps/web): npm run db:check
 *
 * Verifies the two invariants the marketplace relies on:
 *   - each user's cached points_balance equals the sum of their ledger rows;
 *   - no user has a negative cached balance.
 *
 * Exits non-zero when a mismatch is found so it can gate deployments.
 */
import { createDatabase } from "../src/server/db";

const db = createDatabase();

interface UserRow {
  id: string;
  email: string;
  points_balance: number;
}

const users = db
  .prepare("SELECT id, email, points_balance FROM users ORDER BY created_at")
  .all() as unknown as UserRow[];

const mismatch: { id: string; email: string; balance: number; ledger: number }[] = [];
const negative: UserRow[] = [];

for (const user of users) {
  const row = db
    .prepare("SELECT COALESCE(SUM(amount), 0) AS total FROM transactions WHERE user_id = ?")
    .get(user.id) as { total: number };
  if (row.total !== user.points_balance) {
    mismatch.push({ id: user.id, email: user.email, balance: user.points_balance, ledger: row.total });
  }
  if (user.points_balance < 0) negative.push(user);
}

const transactions = db.prepare("SELECT COUNT(*) AS count FROM transactions").get() as { count: number };
const duplicates = db
  .prepare(
    "SELECT COUNT(*) AS count FROM (SELECT idempotency_key FROM transactions GROUP BY idempotency_key HAVING COUNT(*) > 1)",
  )
  .get() as { count: number };

console.log(`Checked ${users.length} user(s) and ${transactions.count} ledger row(s).`);

let failed = false;

if (mismatch.length > 0) {
  failed = true;
  console.error(`\n${mismatch.length} balance/ledger mismatch(es):`);
  for (const m of mismatch) {
    console.error(`  ${m.email}: cached=${m.balance} ledger=${m.ledger}`);
  }
}

if (negative.length > 0) {
  failed = true;
  console.error(`\n${negative.length} negative balance(s):`);
  for (const n of negative) console.error(`  ${n.email}: ${n.points_balance}`);
}

if (duplicates.count > 0) {
  failed = true;
  console.error(`\n${duplicates.count} duplicated idempotency key(s) found.`);
}

if (failed) {
  console.error("\nLedger integrity check FAILED.");
  process.exit(1);
}

console.log("Ledger integrity check passed.");
