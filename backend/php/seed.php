<?php
declare(strict_types=1);

/**
 * Demo account seeder for the standalone Follnexa API (CLI only).
 *
 * The registration endpoint works, but a freshly deployed database contains
 * zero users, so first-run logins against documented demo accounts always fail
 * with `invalid_credentials`. This script idempotently creates the two demo
 * accounts that the web build seeds (README documents them on the login form):
 *
 *   admin@follnexa.app  — admin role, full admin API access
 *   sara@follnexa.app   — member role
 *
 * Passwords come from FOLLNEXA_ADMIN_PASSWORD / FOLLNEXA_DEMO_PASSWORD. When
 * a variable is missing a random one is generated, printed once, and never
 * stored anywhere except as a hash. Existing rows are never overwritten
 * (use --reset-password <email> to force a new hash for one account).
 *
 * Usage:
 *   php seed.php
 *   php seed.php --reset-password admin@follnexa.app
 */

if (PHP_SAPI !== 'cli') {
    http_response_code(404);
    exit("CLI only.\n");
}

require_once __DIR__ . '/config.php';

/** @var PDO|null $db */
if ($db === null) {
    exit("Database unavailable.\n");
}

function seedUserId(string $email): ?string
{
    $row = dbOne('SELECT id FROM users WHERE email = ? LIMIT 1', [$email]);
    return $row === null ? null : (string) $row['id'];
}

function uniqueReferralCode(): string
{
    for ($attempt = 0; $attempt < 10; $attempt++) {
        $candidate = strtoupper(bin2hex(random_bytes(4)));
        if (dbOne('SELECT 1 FROM users WHERE referral_code = ? LIMIT 1', [$candidate]) === null) {
            return $candidate;
        }
    }
    exit("Could not allocate a referral code.\n");
}

function upsertUser(string $email, string $name, string $role, string $password, string $referralCode): string
{
    $existing = seedUserId($email);
    if ($existing !== null) {
        return $existing;
    }
    $id = bin2hex(random_bytes(16));
    $now = nowIso();
    dbExec(
        'INSERT INTO users
           (id, email, password_hash, name, role, status, points_balance, referral_code,
            email_verified, email_verification_token, email_verification_expires,
            email_verified_at, signup_ip, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, \'active\', 0, ?, 1, NULL, NULL, ?, ?, ?, ?)',
        [$id, $email, hashPassword($password), $name, $role, $referralCode, $now, 'seeded', $now, $now]
    );
    dbExec('INSERT INTO notification_preferences (user_id) VALUES (?)', [$id]);
    return $id;
}

function generatePassword(): string
{
    // 16 chars, always includes letters and digits so it passes the register/login validation.
    $alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789';
    $raw = '';
    for ($i = 0; $i < 16; $i++) {
        $raw .= $alphabet[random_int(0, strlen($alphabet) - 1)];
    }
    return $raw;
}

$resetTarget = null;
foreach (array_slice($argv, 1) as $arg) {
    if ($arg === '--reset-password') {
        continue;
    }
    $resetTarget = strtolower(trim($arg));
}

if ($resetTarget !== null) {
    $id = seedUserId($resetTarget);
    if ($id === null) {
        exit("No user with email {$resetTarget}.\n");
    }
    $password = (string) (env('FOLLNEXA_SEED_PASSWORD') ?? '') ?: generatePassword();
    dbExec('UPDATE users SET password_hash = ?, updated_at = ? WHERE id = ?', [hashPassword($password), nowIso(), $id]);
    echo "Reset password for {$resetTarget}. New password: {$password}\n";
    exit(0);
}

$adminPassword = (string) (env('FOLLNEXA_ADMIN_PASSWORD') ?? '');
$demoPassword = (string) (env('FOLLNEXA_DEMO_PASSWORD') ?? '');
$generatedAdmin = $adminPassword === '';
$generatedDemo = $demoPassword === '';
if ($generatedAdmin) {
    $adminPassword = generatePassword();
}
if ($generatedDemo) {
    $demoPassword = generatePassword();
}

$adminId = upsertUser('admin@follnexa.app', 'Farshad Parsa', 'admin', $adminPassword, 'PARSA2026');
$memberId = upsertUser('sara@follnexa.app', 'Sara Ahmadi', 'member', $demoPassword, 'SARA2026');

echo "Seed complete.\n";
echo "admin@follnexa.app (admin, id {$adminId}) password: " . ($generatedAdmin ? $adminPassword . '  [generated — store it now, shown once]' : '(from FOLLNEXA_ADMIN_PASSWORD)') . "\n";
echo "sara@follnexa.app (member, id {$memberId}) password: " . ($generatedDemo ? $demoPassword . '  [generated — store it now, shown once]' : '(from FOLLNEXA_DEMO_PASSWORD)') . "\n";
