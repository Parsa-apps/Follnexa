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
$email = trim(strtolower((string) ($body['email'] ?? '')));
if ($email === '' || !filter_var($email, FILTER_VALIDATE_EMAIL)) {
    apiError(400, 'email_invalid', 'Please enter a valid email address.');
    exit;
}

$ip = $_SERVER['REMOTE_ADDR'] ?? 'unknown';
consumeRateLimit($db, 'password-reset:email', $email, (int) env('RATE_LIMIT_PASSWORD_RESET_PER_EMAIL', 3), 900);

$row = $db->prepare('SELECT id, status FROM users WHERE email = ? LIMIT 1')
    ->execute([$email])->fetch();

// Always return success so email existence cannot be enumerated.
if ($row !== false && $row !== null && (string) $row['status'] === 'active') {
    $resetRaw = bin2hex(random_bytes(32));
    $db->prepare(
        'UPDATE users SET password_reset_token = ?, password_reset_expires = ? WHERE id = ?'
    )->execute([sha256Hex($resetRaw), (new DateTimeImmutable('now', new DateTimeZone('UTC')))->modify('+60 minutes')->format('Y-m-d H:i:s'), (string) $row['id']]);

    sendMail([
        'db' => $db,
        'userId' => (string) $row['id'],
        'to' => $email,
        'kind' => 'reset',
        'subject' => 'Reset your Follnexa password',
        'text' => 'Use this link within 60 minutes to choose a new password. If you did not request this, ignore it.',
        'link' => rtrim((string) env('APP_URL', 'http://localhost:3000'), '/') . '/reset-password?token=' . urlencode($resetRaw),
    ]);
}

apiOk(['sent' => true]);
