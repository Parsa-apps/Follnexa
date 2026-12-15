<?php
declare(strict_types=1);

require_once __DIR__ . '/../config.php';
applyCors();
enforceHttps();
requireMethod('POST');

$body = jsonBody();
$email = strtolower(trim((string) ($body['email'] ?? '')));
$password = (string) ($body['password'] ?? '');

if ($email === '' || filter_var($email, FILTER_VALIDATE_EMAIL) === false) {
    apiError(400, 'validation_error', 'Please enter a valid email address.', ['field' => 'email']);
    exit;
}
if ($password === '') {
    apiError(400, 'validation_error', 'Password is required.', ['field' => 'password']);
    exit;
}

consumeRateLimit($db, 'login:ip', clientIp(), envInt('RATE_LIMIT_LOGIN_PER_IP', 20), envInt('RATE_LIMIT_LOGIN_WINDOW_SECONDS', 900));
consumeRateLimit($db, 'login:email', $email, envInt('RATE_LIMIT_LOGIN_PER_EMAIL', 8), envInt('RATE_LIMIT_LOGIN_WINDOW_SECONDS', 900));

$row = dbOne('SELECT * FROM users WHERE email = ? LIMIT 1', [$email]);

$valid = false;
if ($row !== null) {
    $valid = verifyPassword($password, (string) $row['password_hash']);
}

// Constant-ish work path so timing does not reveal whether an email exists.
if (!$valid) {
    password_hash(bin2hex(random_bytes(16)), PASSWORD_DEFAULT);
    apiError(401, 'invalid_credentials', 'Email or password is incorrect.');
    exit;
}

if ((string) $row['status'] !== 'active') {
    apiError(403, 'account_unavailable', 'This account is not available. Contact support.');
    exit;
}

$session = createSession($db, (string) $row['id'], ['ip' => clientIp(), 'userAgent' => userAgent()]);
dbExec('UPDATE users SET last_login_at = ? WHERE id = ?', [nowIso(), (string) $row['id']]);

$user = userForToken($db, $session['token']);
if ($user === null) {
    apiError(500, 'server_error', 'Could not establish a session.');
    exit;
}

apiOk(['user' => $user, 'token' => $session['token']]);
