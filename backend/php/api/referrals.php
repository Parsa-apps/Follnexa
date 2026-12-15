<?php
declare(strict_types=1);

require_once __DIR__ . '/_shared.php';
applyCors();
enforceHttps();
requireMethod('GET');

$user = requireUser();
$userId = (string) $user['id'];

$row = dbOne('SELECT referral_code, email_verified FROM users WHERE id = ? LIMIT 1', [$userId]);
if ($row === null) {
    apiError(401, 'auth_required', 'Please sign in to continue.');
    exit;
}

$totalInvited = (int) dbValue('SELECT COUNT(*) FROM referrals WHERE referrer_id = ?', [$userId]);
$pointsEarned = (int) dbValue(
    'SELECT COALESCE(SUM(reward_referrer), 0) FROM referrals WHERE referrer_id = ? AND status = \'rewarded\'',
    [$userId]
);
$pending = (int) dbValue(
    'SELECT COUNT(*) FROM referrals WHERE referrer_id = ? AND status = \'pending\'',
    [$userId]
);

$items = [];
foreach (dbAll(
    'SELECT r.id, r.status, r.reward_referrer, r.reward_referred, r.created_at, r.rewarded_at,
            r.flagged_reason, u.name AS referred_name
     FROM referrals r
     JOIN users u ON u.id = r.referred_id
     WHERE r.referrer_id = ?
     ORDER BY r.created_at DESC LIMIT 100',
    [$userId]
) as $ref) {
    $items[] = [
        'id'             => (string) $ref['id'],
        'referredName'   => (string) $ref['referred_name'],
        'status'         => (string) $ref['status'],
        'rewardReferrer' => (int) $ref['reward_referrer'],
        'rewardReferred' => (int) $ref['reward_referred'],
        'createdAt'      => (string) $ref['created_at'],
        'rewardedAt'     => $ref['rewarded_at'],
        'flaggedReason'  => $ref['flagged_reason'],
    ];
}

apiOk([
    'code'          => (string) $row['referral_code'],
    'emailVerified' => (int) $row['email_verified'] === 1,
    'totalInvited'  => $totalInvited,
    'pointsEarned'  => $pointsEarned,
    'pending'       => $pending,
    'items'         => $items,
]);
