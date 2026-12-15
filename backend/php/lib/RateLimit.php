<?php
declare(strict_types=1);

/**
 * Durable fixed-window rate limiting backed by MariaDB. Keys are hashed so raw
 * identifiers (emails, IPs) are never stored in the rate-limit table.
 */

function fingerprint(string $value): string
{
    return substr(hash('sha256', $value), 0, 24);
}

function consumeRateLimit(
    PDO $db,
    string $scope,
    string $identifier,
    int $limit,
    int $windowSeconds
): array {
    $windowSeconds = max(1, $windowSeconds);
    $limit = max(1, $limit);
    $windowStart = (int) floor(time() / $windowSeconds) * $windowSeconds;
    $key = $scope . ':' . fingerprint($identifier);

    $db->prepare(
        'INSERT INTO rate_limits (`key`, window_start, `count`) VALUES (?, ?, 1)
         ON DUPLICATE KEY UPDATE `count` = `count` + 1'
    )->execute([$key, $windowStart]);

    $stmt = $db->prepare('SELECT `count` FROM rate_limits WHERE `key` = ? AND window_start = ? LIMIT 1');
    $stmt->execute([$key, $windowStart]);
    $row = $stmt->fetch();
    $count = $row === false || $row === null ? 1 : (int) $row['count'];

    if ($count > $limit) {
        apiError(429, 'rate_limited', 'Too many attempts. Please wait and try again.', [
            'retryAfter' => (string) max(0, $windowStart + $windowSeconds - time()),
        ]);
        exit;
    }

    // Occasional cleanup of expired windows (1% of calls).
    if (mt_rand(1, 100) <= 1) {
        $db->prepare('DELETE FROM rate_limits WHERE window_start < ?')
            ->execute([$windowStart - $windowSeconds * 4]);
    }

    return ['remaining' => max(0, $limit - $count), 'retryAfter' => (string) $windowSeconds];
}
