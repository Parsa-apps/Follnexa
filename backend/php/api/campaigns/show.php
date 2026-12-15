<?php
declare(strict_types=1);

require_once __DIR__ . '/../_shared.php';
applyCors();
enforceHttps();
requireMethod('GET');

$campaignId = (string) routeParam('id');
$user = optionalUser();
$viewerId = $user === null ? '' : (string) $user['id'];

$row = dbOne(campaignSelectSql() . ' WHERE c.id = ? LIMIT 1', [$viewerId, $campaignId]);
if ($row === null) {
    apiError(404, 'not_found', 'Campaign not found.');
    exit;
}

$isOwner = $user !== null && (string) $row['brand_id'] === (string) $user['id'];
$isAdmin = $user !== null && (string) $user['role'] === 'admin';
if ((string) $row['status'] === 'draft' && !$isOwner && !$isAdmin) {
    apiError(404, 'not_found', 'Campaign not found.');
    exit;
}

$applications = [];
if ($isOwner || $isAdmin || $viewerId !== '') {
    $sql = 'SELECT a.id, a.creator_id, a.message, a.status, a.created_at,
                   u.name AS creator_name, u.avatar_url AS creator_avatar_url,
                   COALESCE(cp.headline, \'\') AS headline,
                   COALESCE(cp.categories, \'[]\') AS categories
            FROM campaign_applications a
            JOIN users u ON u.id = a.creator_id
            LEFT JOIN creator_profiles cp ON cp.user_id = a.creator_id
            WHERE a.campaign_id = ?';
    $params = [$campaignId];
    if (!$isOwner && !$isAdmin) {
        // Creators only see their own application on someone else's campaign.
        $sql .= ' AND a.creator_id = ?';
        $params[] = $viewerId;
    }
    foreach (dbAll($sql . ' ORDER BY a.created_at DESC LIMIT 100', $params) as $appRow) {
        $applications[] = [
            'id'              => (string) $appRow['id'],
            'creatorId'       => (string) $appRow['creator_id'],
            'creatorName'     => (string) $appRow['creator_name'],
            'creatorAvatarUrl'=> $appRow['creator_avatar_url'],
            'headline'        => (string) $appRow['headline'],
            'categories'      => jsonList($appRow['categories']),
            'message'         => (string) $appRow['message'],
            'status'          => (string) $appRow['status'],
            'createdAt'       => (string) $appRow['created_at'],
        ];
    }
}

$updates = [];
foreach (dbAll(
    'SELECT cu.id, cu.note, cu.progress, cu.created_at, u.name AS author_name
     FROM campaign_updates cu
     JOIN users u ON u.id = cu.author_id
     WHERE cu.campaign_id = ? ORDER BY cu.created_at DESC, cu.id DESC LIMIT 50',
    [$campaignId]
) as $updateRow) {
    $updates[] = [
        'id'         => (string) $updateRow['id'],
        'note'       => (string) $updateRow['note'],
        'progress'   => (int) $updateRow['progress'],
        'createdAt'  => (string) $updateRow['created_at'],
        'authorName' => (string) $updateRow['author_name'],
    ];
}

apiOk([
    'campaign'     => mapCampaign($row),
    'applications' => $applications,
    'updates'      => $updates,
]);
