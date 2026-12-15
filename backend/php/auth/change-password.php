<?php
declare(strict_types=1);

require_once __DIR__ . '/../config.php';
applyCors();
enforceHttps();
requireMethod('POST');

$user = requireUser();
$body = jsonBody();
$current = (string) ($body['currentPassword'] ?? '');
$newPassword = (string) ($body['newPassword'] ?? '');

if (mb_strlen($newPassword) < 8) {
    apiError(400, 'validation_error', 'New password must be at least 8 characters.', ['field' => 'newPassword']);
    exit;
}
if (preg_match('/[A-Za-z]/', $newPassword) !== 1 || preg_match('/[0-9]/', $newPassword) !== 1) {
    apiError(400, 'validation_error', 'New password must contain at least one letter and one number.', ['field' => 'newPassword']);
    exit;
}

$row = dbOne('SELECT password_hash FROM users WHERE id = ? LIMIT 1', [$user['id']]);
if ($row === null || !verifyPassword($current, (string) $row['password_hash'])) {
    apiError(401, 'invalid_credentials', 'Current password is incorrect.');
    exit;
}

dbExec(
    'UPDATE users SET password_hash = ?, updated_at = ? WHERE id = ?',
    [hashPassword($newPassword), nowIso(), $user['id']]
);

// Keep the current session; every other device must sign in again.
revokeAllSessions($db, $user['id'], $user['sessionId']);
notify($user['id'], 'account', 'Password changed', 'Your password was changed from your account settings.');

apiOk([]);
