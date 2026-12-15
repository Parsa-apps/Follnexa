<?php
declare(strict_types=1);

require __DIR__ . '/../config.php';
applyCors();
enforceHttps();

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    apiError(405, 'method_not_allowed', 'Use POST.');
    exit;
}

$body = jsonBody();
$token = trim((string) ($body['token'] ?? ''));
$password = (string) ($body['password'] ?? '');

if ($token === '') {
    apiError(400, 'token_required', 'Reset token is required.');
    exit;
}
if ($password === '' || mb_strlen($password) < 8) {
    apiError(400, 'password_short', 'Password must be at least 8 characters.');
    exit;
}
if (!preg_match('/[A-Za-z]/', $password) || !preg_match('/[0-9]/', $password)) {
    apiError(400, 'password_weak', 'Password must contain at least one letter and one number.');
    exit;
}

$row = $db->prepare(
    'SELECT id FROM users
     WHERE password_reset_token = ? AND password_reset_expires > ? LIMIT 1'
)->execute([sha256Hex($token), nowIso()])->fetch();

if ($row === false || $row === null) {
    apiError(400, 'invalid_token', 'This reset link is invalid or has expired.');
    exit;
}

$userId = (string) $row['id'];
$db->prepare(
    'UPDATE users SET password_hash = ?, password_reset_token = NULL, password_reset_expires = NULL, updated_at = ? WHERE id = ?'
)->execute([hashPassword($password), nowIso(), $userId]);

// Invalidate all sessions except none — user must sign in again with the new password.
revokeAllSessions($db, $userId);

apiOk(['reset' => true]);
