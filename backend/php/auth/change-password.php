<?php
declare(strict_types=1);

require __DIR__ . '/../config.php';
applyCors();
enforceHttps();

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    apiError(405, 'method_not_allowed', 'Use POST.');
    exit;
}

$auth = $_SERVER['HTTP_AUTHORIZATION'] ?? '';
if (!preg_match('/^Bearer\s+(.+)$/i', $auth, $m)) {
    apiError(401, 'auth_required', 'Please sign in to continue.');
    exit;
}
$user = userForToken($db, $m[1]);
if ($user === null) {
    apiError(401, 'auth_required', 'Please sign in to continue.');
    exit;
}

$body = jsonBody();
$current = (string) ($body['currentPassword'] ?? '');
$newPassword = (string) ($body['newPassword'] ?? '');
if ($newPassword === '' || mb_strlen($newPassword) < 8) {
    apiError(400, 'password_short', 'New password must be at least 8 characters.');
    exit;
}

$row = $db->prepare('SELECT password_hash FROM users WHERE id = ? LIMIT 1')
    ->execute([$user['id']])->fetch();
if ($row === false || $row === null || !verifyPassword($current, (string) $row['password_hash'])) {
    apiError(401, 'invalid_credentials', 'Current password is incorrect.');
    exit;
}

$db->prepare('UPDATE users SET password_hash = ?, updated_at = ? WHERE id = ?')
    ->execute([hashPassword($newPassword), nowIso(), $user['id']]);

// Keep the current session valid; revoke all others so other devices must re-sign-in.
revokeAllSessions($db, $user['id'], $user['sessionId']);

apiOk(['changed' => true]);
