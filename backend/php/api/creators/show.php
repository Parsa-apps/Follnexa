<?php
declare(strict_types=1);

require_once __DIR__ . '/../_shared.php';
applyCors();
enforceHttps();
requireMethod('GET');

$creatorId = (string) routeParam('id');
$row = dbOne(
    creatorSelectSql() . ' WHERE u.id = ? AND u.status = \'active\' LIMIT 1',
    [$creatorId]
);
if ($row === null) {
    apiError(404, 'not_found', 'Creator not found.');
    exit;
}

$services = [];
foreach (dbAll(
    'SELECT id, title, title_fa, description, description_fa, category, price_points, delivery_days,
            cover_color, rating, reviews_count
     FROM services WHERE seller_id = ? AND status = \'active\' ORDER BY created_at DESC LIMIT 24',
    [$creatorId]
) as $serviceRow) {
    $services[] = [
        'id'            => (string) $serviceRow['id'],
        'title'         => (string) $serviceRow['title'],
        'titleFa'       => (string) ($serviceRow['title_fa'] ?? ''),
        'description'   => (string) $serviceRow['description'],
        'descriptionFa' => (string) ($serviceRow['description_fa'] ?? ''),
        'category'      => (string) $serviceRow['category'],
        'pricePoints'   => (int) $serviceRow['price_points'],
        'deliveryDays'  => (int) $serviceRow['delivery_days'],
        'coverColor'    => (string) $serviceRow['cover_color'],
        'rating'        => (float) $serviceRow['rating'],
        'reviewsCount'  => (int) $serviceRow['reviews_count'],
    ];
}

$campaigns = [];
foreach (dbAll(
    'SELECT c.id, c.title, c.status
     FROM campaigns c
     JOIN campaign_applications a ON a.campaign_id = c.id
     WHERE a.creator_id = ? AND a.status IN (\'pending\', \'accepted\')
     ORDER BY c.created_at DESC LIMIT 24',
    [$creatorId]
) as $campaignRow) {
    $campaigns[] = [
        'id'     => (string) $campaignRow['id'],
        'title'  => (string) $campaignRow['title'],
        'status' => (string) $campaignRow['status'],
    ];
}

apiOk([
    'profile'   => mapCreator($row),
    'services'  => $services,
    'campaigns' => $campaigns,
]);
