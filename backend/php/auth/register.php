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
$name = trim((string) ($body['name'] ?? ''));
$email = trim(strtolower((string) ($body['email'] ?? '')));
$password = (string) ($body['password'] ?? '');
$referralCode = trim((string) ($body['referralCode'] ?? ''));

if ($name === '' || mb_strlen($name) < 2 || mb_strlen($name) > 60) {
    apiError(400, 'name_required', 'Name must be between 2 and 60 characters.');
    exit;
}
if ($email === '' || !filter_var($email, FILTER_VALIDATE_EMAIL)) {
    apiError(400, 'email_invalid', 'Please enter a valid email address.');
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

$ip = $_SERVER['REMOTE_ADDR'] ?? 'unknown';
$userAgent = $_SERVER['HTTP_USER_AGENT'] ?? '';
consumeRateLimit($db, 'register:ip', $ip, (int) env('RATE_LIMIT_REGISTER_PER_IP', 5), 3600);

$existing = $db->prepare('SELECT id FROM users WHERE email = ? LIMIT 1')
    ->execute([$email])->fetch();
if ($existing !== false && $existing !== null) {
    apiError(409, 'email_taken', 'An account with this email already exists.');
    exit;
}

if ($referralCode !== '') {
    $ref = $db->prepare('SELECT id, status FROM users WHERE referral_code = ? LIMIT 1')
        ->execute([$referralCode])->fetch();
    if ($ref === false || $ref === null) {
        apiError(422, 'invalid_referral', 'This invite code is not valid.');
        exit;
    }
    if ((string) $ref['status'] !== 'active') {
        apiError(422, 'invalid_referral', 'This invite code is not active.');
        exit;
    }
}

// Unique referral code for the new user.
for ($i = 0; $i < 20; $i++) {
    $code = bin2hex(random_bytes(4));
    if ($code === '') continue;
    $taken = $db->prepare('SELECT 1 FROM users WHERE referral_code = ? LIMIT 1')
        ->execute([$code])->fetch();
    if ($taken === false || $taken === null) {
        $referralCode = $code;
        break;
    }
}
if ($referralCode === '') {
    $referralCode = 'F' . substr(base_convert((string) time(), 10, 36), -7);
}

$userId = newId();
$now = new DateTimeImmutable('now', new DateTimeZone('UTC'));
$passwordHash = hashPassword($password);

$db->beginTransaction();
try {
    $db->prepare(
        'INSERT INTO users
          (id, email, password_hash, name, role, status, points_balance, referral_code, signup_ip, created_at, updated_at)
         VALUES (?, ?, ?, ?, \'member\', \'active\', 0, ?, ?, ?, ?)'
    )->execute([$userId, $email, $passwordHash, $name, $referralCode, $ip, $now->format('Y-m-d H:i:s'), $now->format('Y-m-d H:i:s')]);

    $db->prepare('INSERT INTO notification_preferences (user_id) VALUES (?)')
        ->execute([$userId]);

    // Email verification token (sent out-of-band; link opens in browser).
    $verifyRaw = bin2hex(random_bytes(32));
    $db->prepare(
        'UPDATE users SET email_verification_token = ?, email_verification_expires = ? WHERE id = ?'
    )->execute([sha256Hex($verifyRaw), (clone $now)->modify('+24 hours')->format('Y-m-d H:i:s'), $userId]);

    $db->commit();
} catch (\Throwable $e) {
    $db->rollBack();
    apiError(500, 'server_error', 'Registration failed. Please try again.');
    exit;
}

$session = createSession($db, $userId, ['ip' => $ip, 'userAgent' => $userAgent]);
$isProduction = (string) env('APP_ENV', 'production') === 'production';
$mail = sendMail([
    'db' => $db,
    'userId' => $userId,
    'to' => $email,
    'kind' => 'verify',
    'subject' => 'Verify your Follnexa email',
    'text' => 'Welcome to Follnexa. Confirm your email address to unlock referral rewards.',
    'link' => rtrim((string) env('APP_URL', 'http://localhost:3000'), '/') . '/verify-email?token=' . urlencode($verifyRaw),
]);

$user = userForToken($db, $session['token']);
if ($user === null) {
    apiError(500, 'server_error', 'Could not establish session.');
    exit;
}

apiOk([
    'user' => $user,
    'token' => $session['token'],
    'verification' => [
        'sent' => $mail['delivered'],
        'developmentLink' => $isProduction ? null : $mail['developmentLink'] ?? null,
    ],
]);
