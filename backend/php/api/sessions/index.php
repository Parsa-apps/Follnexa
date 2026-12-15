<?php
declare(strict_types=1);

require_once __DIR__ . '/../_shared.php';
applyCors();
enforceHttps();
requireMethod('GET', 'DELETE');

$user = requireUser();
$userId = (string) $user['id'];
$token = bearerToken();

if (($_SERVER['REQUEST_METHOD'] ?? 'GET') === 'DELETE') {
    if ($token === null) {
        apiError(401, 'auth_required', 'Please sign in to continue.');
        exit;
    }
    $revoked = dbExec(
        'UPDATE sessions SET revoked_at = ?
         WHERE user_id = ? AND token_hash <> ? AND revoked_at IS NULL',
        [nowIso(), $userId, sha256Hex($token)]
    );
    writeAudit($userId, 'session.revoke_others', 'user', $userId, ['revoked' => $revoked]);
    apiOk(['revoked' => $revoked]);
    exit;
}

$sessions = listSessions(db(), $userId);
$currentSessionId = '';
if ($token !== null) {
    $currentSessionId = (string) (dbValue(
        'SELECT id FROM sessions WHERE user_id = ? AND token_hash = ? LIMIT 1',
        [$userId, sha256Hex($token)]
    ) ?? '');
}

apiOk([
    'sessions'         => $sessions,
    'currentSessionId' => $currentSessionId,
]);
