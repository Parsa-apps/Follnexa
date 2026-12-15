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
if ($token === '') {
    apiError(400, 'token_required', 'Verification token is required.');
    exit;
}

$row = $db->prepare(
    'SELECT id FROM users
     WHERE email_verification_token = ? AND email_verification_expires > ? LIMIT 1'
)->execute([sha256Hex($token), nowIso()])->fetch();

if ($row === false || $row === null) {
    apiError(400, 'invalid_token', 'This verification link is invalid or has expired.');
    exit;
}

$db->prepare(
    'UPDATE users SET email_verified = 1, email_verification_token = NULL, email_verification_expires = NULL, updated_at = ? WHERE id = ?'
)->execute([nowIso(), (string) $row['id']]);

apiOk(['verified' => true]);
