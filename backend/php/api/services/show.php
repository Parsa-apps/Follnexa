<?php
declare(strict_types=1);

require_once __DIR__ . '/../_shared.php';
applyCors();
enforceHttps();
requireMethod('GET');

$serviceId = (string) routeParam('id');
$row = dbOne(serviceSelectSql() . ' WHERE s.id = ? LIMIT 1', [$serviceId]);
if ($row === null) {
    apiError(404, 'not_found', 'Service not found.');
    exit;
}

$user = optionalUser();
$isOwner = $user !== null && (string) $user['id'] === (string) $row['seller_id'];
$isAdmin = $user !== null && (string) $user['role'] === 'admin';
if ((string) $row['status'] !== 'active' && !$isOwner && !$isAdmin) {
    apiError(404, 'not_found', 'Service not found.');
    exit;
}

$sellerRow = dbOne(creatorSelectSql() . ' WHERE u.id = ? LIMIT 1', [(string) $row['seller_id']]);

$reviews = [];
foreach (dbAll(
    'SELECT r.id, r.rating, r.comment, r.created_at, u.name AS author_name, u.avatar_url AS author_avatar_url
     FROM reviews r
     JOIN users u ON u.id = r.author_id
     WHERE r.service_id = ? ORDER BY r.created_at DESC LIMIT 20',
    [$serviceId]
) as $reviewRow) {
    $reviews[] = [
        'id'              => (string) $reviewRow['id'],
        'rating'          => (int) $reviewRow['rating'],
        'comment'         => (string) $reviewRow['comment'],
        'createdAt'       => (string) $reviewRow['created_at'],
        'authorName'      => (string) $reviewRow['author_name'],
        'authorAvatarUrl' => $reviewRow['author_avatar_url'],
    ];
}

apiOk([
    'service' => mapService($row),
    'seller'  => $sellerRow === null ? null : mapSellerInfo($sellerRow),
    'reviews' => $reviews,
]);
