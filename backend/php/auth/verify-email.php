<?php
declare(strict_types=1);

require_once __DIR__ . '/../config.php';
applyCors();
enforceHttps();
requireMethod('POST');

$body = jsonBody();
$token = trim((string) ($body['token'] ?? ''));
if ($token === '') {
    apiError(400, 'validation_error', 'Verification token is required.', ['field' => 'token']);
    exit;
}

$row = dbOne(
    'SELECT id, referred_by, email_verified FROM users
     WHERE email_verification_token = ? AND email_verification_expires > ? LIMIT 1',
    [sha256Hex($token), nowIso()]
);
if ($row === null) {
    apiError(400, 'invalid_token', 'This verification link is invalid or has expired.');
    exit;
}

$userId = (string) $row['id'];
$now = nowIso();

$db->beginTransaction();
try {
    dbExec(
        'UPDATE users SET email_verified = 1, email_verified_at = ?, email_verification_token = NULL,
                email_verification_expires = NULL, updated_at = ? WHERE id = ?',
        [$now, $now, $userId]
    );

    // Referral rewards are released once the invited account proves its email.
    $referral = dbOne(
        'SELECT id, referrer_id, status FROM referrals WHERE referred_id = ? AND status = \'pending\' LIMIT 1',
        [$userId]
    );
    if ($referral !== null) {
        $referrerReward = envInt('REFERRAL_REWARD_REFERRER', 200);
        $referredReward = envInt('REFERRAL_REWARD_REFERRED', 100);
        $referrerId = (string) $referral['referrer_id'];

        recordPoints(
            $referrerId,
            $referrerReward,
            'referral_bonus',
            'Referral reward: invited creator verified their email',
            'referral',
            (string) $referral['id'],
            'referral:' . $referral['id'] . ':referrer'
        );
        recordPoints(
            $userId,
            $referredReward,
            'referral_join',
            'Welcome bonus for joining with an invite code',
            'referral',
            (string) $referral['id'],
            'referral:' . $referral['id'] . ':referred'
        );

        dbExec(
            'UPDATE referrals SET status = \'rewarded\', reward_referrer = ?, reward_referred = ?, rewarded_at = ? WHERE id = ?',
            [$referrerReward, $referredReward, $now, (string) $referral['id']]
        );
        notify($referrerId, 'account', 'Referral reward', 'You earned ' . $referrerReward . ' points because your invite verified their email.');
    }

    dbExec(
        'INSERT INTO audit_logs (id, actor_id, action, entity_type, entity_id, meta, ip, created_at)
         VALUES (?, ?, \'user.verify_email\', \'user\', ?, NULL, ?, ?)',
        [newId(), $userId, $userId, clientIp(), $now]
    );

    $db->commit();
} catch (Throwable $e) {
    $db->rollBack();
    error_log('[follnexa] email verification failed: ' . $e->getMessage());
    apiError(500, 'server_error', 'Verification failed. Please try again.');
    exit;
}

apiOk([]);
