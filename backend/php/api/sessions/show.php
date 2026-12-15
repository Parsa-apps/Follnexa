<?php
declare(strict_types=1);

require_once __DIR__ . '/../_shared.php';
applyCors();
enforceHttps();
requireMethod('DELETE');

$user = requireUser();
$userId = (string) $user['id'];
$sessionId = routeParam('id');
if ($sessionId === null || $sessionId === '') {
    apiError(400, 'validation_error', 'A session id is required.', ['field' => 'id']);
    exit;
}

$token = bearerToken();
if ($token !== null) {
    $current = dbValue(
        'SELECT id FROM sessions WHERE user_id = ? AND token_hash = ? AND revoked_at IS NULL LIMIT 1',
        [$userId, sha256Hex($token)]
    );
    if ($current !== null && (string) $current === $sessionId) {
        apiError(400, 'validation_error', 'Use logout to end the current session.');
        exit;
    }
}

$revoked = dbExec(
    'UPDATE sessions SET revoked_at = ?
     WHERE id = ? AND user_id = ? AND revoked_at IS NULL',
    [nowIso(), $sessionId, $userId]
);
if ($revoked === 0) {
    apiError(404, 'not_found', 'Session not found.');
    exit;
}
writeAudit($userId, 'session.revoke', 'session', $sessionId);
apiOk(['revoked' => true]);
