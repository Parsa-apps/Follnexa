<?php
declare(strict_types=1);

/**
 * Session / bearer-token management for the Follnexa API.
 *
 * Tokens are opaque random strings. Only the SHA-256 hash is stored, exactly like
 * the Next.js web backend, so the same security model applies to both clients.
 */

use function bin2hex;
use function hash_equals;
use function random_bytes;
use function sha256;
use function sprintf;

function newId(): string
{
    return bin2hex(random_bytes(16));
}

function sha256Hex(string $value): string
{
    return sha256($value);
}

function nowIso(): string
{
    return (new DateTimeImmutable('now', new DateTimeZone('UTC')))->format('Y-m-d H:i:s');
}

function createSession(
    PDO $db,
    string $userId,
    array $meta = []
): array {
    $token = bin2hex(random_bytes(32));
    $sessionId = newId();
    $now = new DateTimeImmutable('now', new DateTimeZone('UTC'));
    $expires = (clone $now)->modify('+30 days');

    // Cap active sessions per user.
    $limit = (int) (getenv('MAX_ACTIVE_SESSIONS_PER_USER') ?: $_ENV['MAX_ACTIVE_SESSIONS_PER_USER'] ?? 10);
    $active = $db->prepare(
        'SELECT id FROM sessions WHERE user_id = ? AND revoked_at IS NULL AND expires_at > ? ORDER BY created_at DESC'
    );
    $active->execute([$userId, $now->format('Y-m-d H:i:s')]);
    foreach ($active->fetchAll() as $i => $row) {
        if ($i >= $limit) {
            $db->prepare('UPDATE sessions SET revoked_at = ? WHERE id = ?')
                ->execute([$now->format('Y-m-d H:i:s'), $row['id']]);
        }
    }

    $db->prepare(
        'INSERT INTO sessions (id, user_id, token_hash, expires_at, ip, user_agent, created_at, last_seen_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
    )->execute([
        $sessionId,
        $userId,
        sha256Hex($token),
        $expires->format('Y-m-d H:i:s'),
        $meta['ip'] ?? null,
        $meta['userAgent'] ?? null,
        $now->format('Y-m-d H:i:s'),
        $now->format('Y-m-d H:i:s'),
    ]);

    return ['token' => $token, 'expiresAt' => $expires->format('Y-m-d H:i:s'), 'sessionId' => $sessionId];
}

function userForToken(PDO $db, string $token): ?array
{
    if ($token === '' || strlen($token) < 20 || strlen($token) > 200) {
        return null;
    }
    $row = $db->prepare(
        'SELECT u.id, u.email, u.name, u.role, u.status, u.avatar_url, u.bio, u.city,
                u.points_balance, u.referral_code, u.email_verified, u.created_at, s.id AS session_id
         FROM sessions s
         JOIN users u ON u.id = s.user_id
         WHERE s.token_hash = ? AND s.revoked_at IS NULL AND s.expires_at > ?'
    )->execute([sha256Hex($token), nowIso()])->fetch();
    if ($row === false || $row === null || $row['status'] !== 'active') {
        return null;
    }

    // Refresh last_seen (throttled: no more than once per 5 minutes).
    $touch = $db->prepare('SELECT last_seen_at FROM sessions WHERE id = ?')
        ->execute([$row['session_id']])->fetch();
    $now = new DateTimeImmutable('now', new DateTimeZone('UTC'));
    $stale = true;
    if ($touch !== false && $touch['last_seen_at'] !== null) {
        $last = new DateTimeImmutable($touch['last_seen_at'], new DateTimeZone('UTC'));
        if ($now->getTimestamp() - $last->getTimestamp() <= 5 * 60) {
            $stale = false;
        }
    }
    if ($stale) {
        $db->prepare('UPDATE sessions SET last_seen_at = ? WHERE id = ?')
            ->execute([$now->format('Y-m-d H:i:s'), $row['session_id']]);
    }

    return [
        'id'             => $row['id'],
        'email'          => $row['email'],
        'name'           => $row['name'],
        'role'           => $row['role'],
        'status'         => $row['status'],
        'avatarUrl'      => $row['avatar_url'],
        'bio'            => $row['bio'],
        'city'           => $row['city'],
        'pointsBalance'  => (int) $row['points_balance'],
        'referralCode'   => $row['referral_code'],
        'emailVerified'  => (bool) $row['email_verified'],
        'createdAt'      => $row['created_at'],
        'sessionId'      => $row['session_id'],
    ];
}

function revokeSession(PDO $db, string $sessionId): bool
{
    $row = $db->prepare('SELECT id FROM sessions WHERE id = ?')->execute([$sessionId])->fetch();
    if ($row === false || $row === null) {
        return false;
    }
    $db->prepare('UPDATE sessions SET revoked_at = ? WHERE id = ?')
        ->execute([nowIso(), $sessionId]);
    return true;
}

function revokeAllSessions(PDO $db, string $userId, ?string $keepSessionId = null): int
{
    if ($keepSessionId === null) {
        $res = $db->prepare('UPDATE sessions SET revoked_at = ? WHERE user_id = ? AND revoked_at IS NULL')
            ->execute([nowIso(), $userId]);
    } else {
        $res = $db->prepare('UPDATE sessions SET revoked_at = ? WHERE user_id = ? AND id <> ? AND revoked_at IS NULL')
            ->execute([nowIso(), $userId, $keepSessionId]);
    }
    return (int) $res->rowCount();
}

function listSessions(PDO $db, string $userId): array
{
    return $db->prepare(
        'SELECT id, ip, user_agent, created_at, last_seen_at, expires_at
         FROM sessions WHERE user_id = ? AND revoked_at IS NULL AND expires_at > ?
         ORDER BY last_seen_at DESC'
    )->execute([$userId, nowIso()])->fetchAll();
}
