<?php
declare(strict_types=1);

require_once __DIR__ . '/../config.php';
applyCors();
enforceHttps();
requireMethod('POST');

$body = jsonBody();
$token = trim((string) ($body['token'] ?? ''));
$password = (string) ($body['password'] ?? '');

if ($token === '') {
    apiError(400, 'validation_error', 'Reset token is required.', ['field' => 'token']);
    exit;
}
if (mb_strlen($password) < 8) {
    apiError(400, 'validation_error', 'Password must be at least 8 characters.', ['field' => 'password']);
    exit;
}
if (preg_match('/[A-Za-z]/', $password) !== 1 || preg_match('/[0-9]/', $password) !== 1) {
    apiError(400, 'validation_error', 'Password must contain at least one letter and one number.', ['field' => 'password']);
    exit;
}

$row = dbOne(
    'SELECT id FROM users WHERE password_reset_token = ? AND password_reset_expires > ? LIMIT 1',
    [sha256Hex($token), nowIso()]
);
if ($row === null) {
    apiError(400, 'invalid_token', 'This reset link is invalid or has expired.');
    exit;
}

$userId = (string) $row['id'];
dbExec(
    'UPDATE users SET password_hash = ?, password_reset_token = NULL, password_reset_expires = NULL, updated_at = ? WHERE id = ?',
    [hashPassword($password), nowIso(), $userId]
);

// Force a fresh sign-in everywhere after a reset.
revokeAllSessions($db, $userId);
notify($userId, 'account', 'Password reset', 'Your password was reset. If this was not you, contact support immediately.');

apiOk([]);
