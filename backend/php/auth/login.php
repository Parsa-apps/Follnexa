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
$email = trim((string) ($body['email'] ?? ''));
$password = (string) ($body['password'] ?? '');

if ($email === '' || !filter_var($email, FILTER_VALIDATE_EMAIL)) {
    apiError(400, 'email_invalid', 'Please enter a valid email address.');
    exit;
}
if ($password === '') {
    apiError(400, 'password_required', 'Password is required.');
    exit;
}

$ip = $_SERVER['REMOTE_ADDR'] ?? 'unknown';
$userAgent = $_SERVER['HTTP_USER_AGENT'] ?? '';

consumeRateLimit($db, 'login:ip', $ip, (int) env('RATE_LIMIT_LOGIN_PER_IP', 20), 900);
consumeRateLimit($db, 'login:email', $email, (int) env('RATE_LIMIT_LOGIN_PER_EMAIL', 8), 900);

$row = $db->prepare('SELECT * FROM users WHERE email = ? LIMIT 1')
    ->execute([strtolower($email)])->fetch();

$valid = false;
if ($row !== false && $row !== null) {
    $valid = verifyPassword($password, (string) $row['password_hash']);
}

// Constant-ish work path so timing does not reveal whether an email exists.
if (!$valid) {
    @password_hash(random_bytes(16), PASSWORD_DEFAULT);
    apiError(401, 'invalid_credentials', 'Email or password is incorrect.');
    exit;
}

if ((string) $row['status'] !== 'active') {
    apiError(403, 'account_unavailable', 'This account is not available. Contact support.');
    exit;
}

$session = createSession($db, (string) $row['id'], ['ip' => $ip, 'userAgent' => $userAgent]);
$db->prepare('UPDATE users SET last_login_at = ? WHERE id = ?')
    ->execute([nowIso(), (string) $row['id']]);

$user = userForToken($db, $session['token']);
if ($user === null) {
    apiError(500, 'server_error', 'Could not establish session.');
    exit;
}

apiOk(['user' => $user, 'token' => $session['token']]);
