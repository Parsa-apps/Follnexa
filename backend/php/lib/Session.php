<?php
declare(strict_types=1);

/**
 * Session / bearer-token management for the Follnexa API.
 *
 * Tokens are opaque random strings. Only the SHA-256 hash is stored, exactly like
 * the Next.js web backend, so the same security model applies to both clients.
 */

function newId(): string
{
    return bin2hex(random_bytes(16));
}

function sha256Hex(string $value): string
{
    return hash('sha256', $value);
}

function nowIso(): string
{
    return (new DateTimeImmutable('now', new DateTimeZone('UTC')))->format('Y-m-d H:i:s');
}

/** Token TTL for new sessions, taken from TOKEN_TTL_DAYS (default 30). */
function sessionTtlDays(): int
{
    $days = (int) (env('TOKEN_TTL_DAYS', 30));
    return $days >= 1 && $days <= 365 ? $days : 30;
}

function createSession(PDO $db, string $userId, array $meta = []): array
{
    $token = bin2hex(random_bytes(32));
    $sessionId = newId();
    $now = new DateTimeImmutable('now', new DateTimeZone('UTC'));
    $expires = $now->modify('+' . sessionTtlDays() . ' days');

    // Cap active sessions per user (oldest sessions beyond the cap are revoked).
    $limit = (int) env('MAX_ACTIVE_SESSIONS_PER_USER', 10);
    $limit = $limit >= 1 ? $limit : 10;
    $active = $db->prepare(
        'SELECT id FROM sessions WHERE user_id = ? AND revoked_at IS NULL AND expires_at > ? ORDER BY created_at DESC'
    );
    $active->execute([$userId, $now->format('Y-m-d H:i:s')]);
    $revoke = $db->prepare('UPDATE sessions SET revoked_at = ? WHERE id = ?');
    foreach ($active->fetchAll() as $i => $row) {
        if ($i >= $limit) {
            $revoke->execute([$now->format('Y-m-d H:i:s'), $row['id']]);
        }
    }

    $insert = $db->prepare(
        'INSERT INTO sessions (id, user_id, token_hash, expires_at, ip, user_agent, created_at, last_seen_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
    );
    $insert->execute([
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

    $stmt = $db->prepare(
        'SELECT u.id, u.email, u.name, u.role, u.status, u.avatar_url, u.bio, u.city,
                u.points_balance, u.referral_code, u.email_verified, u.created_at,
                s.id AS session_id, s.last_seen_at
         FROM sessions s
         JOIN users u ON u.id = s.user_id
         WHERE s.token_hash = ? AND s.revoked_at IS NULL AND s.expires_at > ?
         LIMIT 1'
    );
    $stmt->execute([sha256Hex($token), nowIso()]);
    $row = $stmt->fetch();
    if ($row === false || $row === null || (string) $row['status'] !== 'active') {
        return null;
    }

    // Refresh last_seen (throttled: no more than once per 5 minutes).
    $now = new DateTimeImmutable('now', new DateTimeZone('UTC'));
    $stale = true;
    if ($row['last_seen_at'] !== null) {
        $last = new DateTimeImmutable((string) $row['last_seen_at'], new DateTimeZone('UTC'));
        if ($now->getTimestamp() - $last->getTimestamp() <= 5 * 60) {
            $stale = false;
        }
    }
    if ($stale) {
        $db->prepare('UPDATE sessions SET last_seen_at = ? WHERE id = ?')
            ->execute([$now->format('Y-m-d H:i:s'), $row['session_id']]);
    }

    return [
        'id'            => (string) $row['id'],
        'email'         => (string) $row['email'],
        'name'          => (string) $row['name'],
        'role'          => (string) $row['role'],
        'status'        => (string) $row['status'],
        'avatarUrl'     => $row['avatar_url'],
        'bio'           => $row['bio'],
        'city'          => $row['city'],
        'pointsBalance' => (int) $row['points_balance'],
        'referralCode'  => $row['referral_code'],
        'emailVerified' => (bool) $row['email_verified'],
        'createdAt'     => (string) $row['created_at'],
        'sessionId'     => (string) $row['session_id'],
    ];
}

function revokeSession(PDO $db, string $sessionId): bool
{
    $stmt = $db->prepare('SELECT id FROM sessions WHERE id = ? LIMIT 1');
    $stmt->execute([$sessionId]);
    if ($stmt->fetch() === false) {
        return false;
    }
    $db->prepare('UPDATE sessions SET revoked_at = ? WHERE id = ?')
        ->execute([nowIso(), $sessionId]);
    return true;
}

function revokeAllSessions(PDO $db, string $userId, ?string $keepSessionId = null): int
{
    if ($keepSessionId === null) {
        $stmt = $db->prepare('UPDATE sessions SET revoked_at = ? WHERE user_id = ? AND revoked_at IS NULL');
        $stmt->execute([nowIso(), $userId]);
    } else {
        $stmt = $db->prepare('UPDATE sessions SET revoked_at = ? WHERE user_id = ? AND id <> ? AND revoked_at IS NULL');
        $stmt->execute([nowIso(), $userId, $keepSessionId]);
    }
    return $stmt->rowCount();
}

/** Active sessions for the account screen, shaped for the Android client. */
function listSessions(PDO $db, string $userId): array
{
    $stmt = $db->prepare(
        'SELECT id, ip, user_agent, created_at, last_seen_at, expires_at
         FROM sessions WHERE user_id = ? AND revoked_at IS NULL AND expires_at > ?
         ORDER BY last_seen_at DESC'
    );
    $stmt->execute([$userId, nowIso()]);
    $out = [];
    foreach ($stmt->fetchAll() as $row) {
        $out[] = [
            'id'         => (string) $row['id'],
            'ip'         => $row['ip'],
            'userAgent'  => $row['user_agent'],
            'createdAt'  => (string) $row['created_at'],
            'lastSeenAt' => (string) ($row['last_seen_at'] ?? ''),
            'expiresAt'  => (string) $row['expires_at'],
        ];
    }
    return $out;
}
