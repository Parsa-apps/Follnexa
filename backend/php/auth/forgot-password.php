<?php
declare(strict_types=1);

require_once __DIR__ . '/../config.php';
applyCors();
enforceHttps();
requireMethod('POST');

$body = jsonBody();
$email = strtolower(trim((string) ($body['email'] ?? '')));
if ($email === '' || filter_var($email, FILTER_VALIDATE_EMAIL) === false) {
    apiError(400, 'validation_error', 'Please enter a valid email address.', ['field' => 'email']);
    exit;
}

consumeRateLimit(
    $db,
    'password-reset:email',
    $email,
    envInt('RATE_LIMIT_PASSWORD_RESET_PER_EMAIL', 3),
    envInt('RATE_LIMIT_PASSWORD_RESET_WINDOW_SECONDS', 900)
);

$row = dbOne('SELECT id, status FROM users WHERE email = ? LIMIT 1', [$email]);

// Always return success so account existence cannot be enumerated.
if ($row !== null && (string) $row['status'] === 'active') {
    $resetRaw = bin2hex(random_bytes(32));
    dbExec(
        'UPDATE users SET password_reset_token = ?, password_reset_expires = ? WHERE id = ?',
        [
            sha256Hex($resetRaw),
            (new DateTimeImmutable('now', new DateTimeZone('UTC')))->modify('+60 minutes')->format('Y-m-d H:i:s'),
            (string) $row['id'],
        ]
    );

    sendMail([
        'userId'  => (string) $row['id'],
        'to'      => $email,
        'kind'    => 'reset',
        'subject' => 'Reset your Follnexa password',
        'text'    => 'Use this link within 60 minutes to choose a new password. If you did not request it, ignore this message.',
        'link'    => rtrim((string) env('APP_URL', 'http://localhost:3000'), '/') . '/reset-password?token=' . urlencode($resetRaw),
    ]);
}

apiOk([]);
