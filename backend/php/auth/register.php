<?php
declare(strict_types=1);

require_once __DIR__ . '/../config.php';
applyCors();
enforceHttps();
requireMethod('POST');

$body = jsonBody();
$name = trim((string) ($body['name'] ?? ''));
$email = strtolower(trim((string) ($body['email'] ?? '')));
$password = (string) ($body['password'] ?? '');
$inviteCode = trim((string) ($body['referralCode'] ?? ''));

if (mb_strlen($name) < 2 || mb_strlen($name) > 60) {
    apiError(400, 'validation_error', 'Name must be between 2 and 60 characters.', ['field' => 'name']);
    exit;
}
if ($email === '' || filter_var($email, FILTER_VALIDATE_EMAIL) === false) {
    apiError(400, 'validation_error', 'Please enter a valid email address.', ['field' => 'email']);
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

consumeRateLimit($db, 'register:ip', clientIp(), envInt('RATE_LIMIT_REGISTER_PER_IP', 5), envInt('RATE_LIMIT_REGISTER_WINDOW_SECONDS', 3600));

if (dbOne('SELECT id FROM users WHERE email = ? LIMIT 1', [$email]) !== null) {
    apiError(409, 'email_taken', 'An account with this email already exists.');
    exit;
}

$referrer = null;
if ($inviteCode !== '') {
    $referrer = dbOne('SELECT id, status, email_verified FROM users WHERE referral_code = ? LIMIT 1', [$inviteCode]);
    if ($referrer === null) {
        apiError(422, 'validation_error', 'This invite code is not valid.', ['field' => 'referralCode']);
        exit;
    }
    if ((string) $referrer['status'] !== 'active' || (int) $referrer['email_verified'] !== 1) {
        apiError(422, 'validation_error', 'This invite code is not active.', ['field' => 'referralCode']);
        exit;
    }
}

// Unique referral code for the new account.
$ownCode = '';
for ($attempt = 0; $attempt < 10; $attempt++) {
    $candidate = strtoupper(bin2hex(random_bytes(4)));
    if (dbOne('SELECT 1 FROM users WHERE referral_code = ? LIMIT 1', [$candidate]) === null) {
        $ownCode = $candidate;
        break;
    }
}
if ($ownCode === '') {
    apiError(500, 'server_error', 'Could not allocate an invite code. Please retry.');
    exit;
}

$userId = newId();
$now = nowIso();
$verifyRaw = bin2hex(random_bytes(32));
$verifyHash = sha256Hex($verifyRaw);

$db->beginTransaction();
try {
    dbExec(
        'INSERT INTO users
          (id, email, password_hash, name, role, status, points_balance, referral_code, referred_by,
           email_verified, email_verification_token, email_verification_expires, signup_ip, created_at, updated_at)
         VALUES (?, ?, ?, ?, \'member\', \'active\', 0, ?, ?, 0, ?, ?, ?, ?, ?)',
        [
            $userId,
            $email,
            hashPassword($password),
            $name,
            $ownCode,
            $referrer['id'] ?? null,
            $verifyHash,
            (new DateTimeImmutable('now', new DateTimeZone('UTC')))->modify('+24 hours')->format('Y-m-d H:i:s'),
            clientIp(),
            $now,
            $now,
        ]
    );
    dbExec('INSERT INTO notification_preferences (user_id) VALUES (?)', [$userId]);
    if ($referrer !== null) {
        dbExec(
            'INSERT INTO referrals (id, referrer_id, referred_id, code, status, reward_referrer, reward_referred, ip, created_at)
             VALUES (?, ?, ?, ?, \'pending\', 0, 0, ?, ?)',
            [newId(), (string) $referrer['id'], $userId, $inviteCode, clientIp(), $now]
        );
    }
    dbExec(
        'INSERT INTO audit_logs (id, actor_id, action, entity_type, entity_id, meta, ip, created_at)
         VALUES (?, ?, \'user.register\', \'user\', ?, ?, ?, ?)',
        [newId(), $userId, $userId, json_encode(['invited' => $referrer !== null]), clientIp(), $now]
    );
    $db->commit();
} catch (Throwable $e) {
    $db->rollBack();
    error_log('[follnexa] registration failed: ' . $e->getMessage());
    apiError(500, 'server_error', 'Registration failed. Please try again.');
    exit;
}

$session = createSession($db, $userId, ['ip' => clientIp(), 'userAgent' => userAgent()]);

$mail = sendMail([
    'userId'  => $userId,
    'to'      => $email,
    'kind'    => 'verify',
    'subject' => 'Verify your Follnexa email',
    'text'    => 'Welcome to Follnexa. Confirm your email address to activate your account and referral rewards.',
    'link'    => rtrim((string) env('APP_URL', 'http://localhost:3000'), '/') . '/verify-email?token=' . urlencode($verifyRaw),
]);

$user = userForToken($db, $session['token']);
if ($user === null) {
    apiError(500, 'server_error', 'Could not establish a session.');
    exit;
}

$isProduction = (string) env('APP_ENV', 'production') === 'production';

apiOk([
    'user'         => $user,
    'token'        => $session['token'],
    'verification' => [
        'sent'            => (bool) $mail['delivered'],
        'developmentLink' => $isProduction ? null : ($mail['developmentLink'] ?? null),
    ],
], 201);
