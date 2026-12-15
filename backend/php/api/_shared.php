<?php
declare(strict_types=1);

/**
 * Shared query mappers for the Follnexa marketplace endpoints.
 * Every handler includes this file; it boots config.php once.
 */

require_once __DIR__ . '/../config.php';

function jsonList(?string $raw): array
{
    if ($raw === null || $raw === '') {
        return [];
    }
    $decoded = json_decode($raw, true);
    return is_array($decoded) ? array_values($decoded) : [];
}

function jsonEncodeList(array $values): string
{
    return json_encode(array_values($values), JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES) ?: '[]';
}

function serviceSelectSql(): string
{
    return 'SELECT s.id, s.seller_id, s.title, s.title_fa, s.description, s.description_fa, s.category,
                   s.price_points, s.delivery_days, s.status, s.cover_color, s.rating, s.reviews_count,
                   s.created_at, s.updated_at, u.name AS seller_name, u.avatar_url AS seller_avatar_url
            FROM services s
            JOIN users u ON u.id = s.seller_id';
}

function mapService(array $row): array
{
    return [
        'id'             => (string) $row['id'],
        'sellerId'       => (string) $row['seller_id'],
        'sellerName'     => (string) ($row['seller_name'] ?? ''),
        'sellerAvatarUrl'=> $row['seller_avatar_url'] ?? null,
        'title'          => (string) $row['title'],
        'titleFa'        => (string) ($row['title_fa'] ?? ''),
        'description'    => (string) $row['description'],
        'descriptionFa'  => (string) ($row['description_fa'] ?? ''),
        'category'       => (string) $row['category'],
        'pricePoints'    => (int) $row['price_points'],
        'deliveryDays'   => (int) $row['delivery_days'],
        'status'         => (string) $row['status'],
        'coverColor'     => (string) $row['cover_color'],
        'rating'         => (float) $row['rating'],
        'reviewsCount'   => (int) $row['reviews_count'],
        'createdAt'      => (string) $row['created_at'],
    ];
}

function orderSelectSql(): string
{
    return 'SELECT o.id, o.service_id, o.buyer_id, o.seller_id, o.status, o.price_points, o.fee_points,
                   o.seller_earnings, o.brief, o.deadline, o.created_at, o.updated_at,
                   s.title AS service_title, b.name AS buyer_name, sel.name AS seller_name,
                   (SELECT COUNT(*) FROM reviews r WHERE r.order_id = o.id) AS review_count
            FROM orders o
            JOIN services s ON s.id = o.service_id
            JOIN users b ON b.id = o.buyer_id
            JOIN users sel ON sel.id = o.seller_id';
}

function mapOrder(array $row): array
{
    return [
        'id'             => (string) $row['id'],
        'serviceId'      => (string) $row['service_id'],
        'serviceTitle'   => (string) ($row['service_title'] ?? ''),
        'buyerId'        => (string) $row['buyer_id'],
        'buyerName'      => (string) ($row['buyer_name'] ?? ''),
        'sellerId'       => (string) $row['seller_id'],
        'sellerName'     => (string) ($row['seller_name'] ?? ''),
        'status'         => (string) $row['status'],
        'pricePoints'    => (int) $row['price_points'],
        'feePoints'      => (int) $row['fee_points'],
        'sellerEarnings' => (int) $row['seller_earnings'],
        'brief'          => (string) $row['brief'],
        'deadline'       => $row['deadline'],
        'createdAt'      => (string) $row['created_at'],
        'updatedAt'      => (string) $row['updated_at'],
        'hasReview'      => (int) ($row['review_count'] ?? 0) > 0,
    ];
}

function findOrder(string $orderId): ?array
{
    return dbOne(orderSelectSql() . ' WHERE o.id = ? LIMIT 1', [$orderId]);
}

function requireOrderAccess(array $orderRow, array $user): void
{
    if ((string) $user['role'] === 'admin') {
        return;
    }
    if ((string) $orderRow['buyer_id'] !== (string) $user['id']
        && (string) $orderRow['seller_id'] !== (string) $user['id']) {
        apiError(404, 'not_found', 'Order not found.');
        exit;
    }
}

function orderDetailPayload(array $orderRow): array
{
    $orderId = (string) $orderRow['id'];

    $events = [];
    foreach (dbAll(
        'SELECT e.id, e.from_status, e.to_status, e.note, e.created_at, COALESCE(u.name, \'\') AS actor_name
         FROM order_events e
         LEFT JOIN users u ON u.id = e.actor_id
         WHERE e.order_id = ? ORDER BY e.created_at ASC, e.id ASC',
        [$orderId]
    ) as $row) {
        $events[] = [
            'id'         => (string) $row['id'],
            'fromStatus' => (string) $row['from_status'],
            'toStatus'   => (string) $row['to_status'],
            'note'       => $row['note'],
            'createdAt'  => (string) $row['created_at'],
            'actorName'  => (string) $row['actor_name'],
        ];
    }

    $disputeRow = dbOne(
        'SELECT id, reason, status, resolution, created_at, resolved_at
         FROM disputes WHERE order_id = ? ORDER BY created_at DESC LIMIT 1',
        [$orderId]
    );
    $dispute = $disputeRow === null ? null : [
        'id'         => (string) $disputeRow['id'],
        'reason'     => (string) $disputeRow['reason'],
        'status'     => (string) $disputeRow['status'],
        'resolution' => $disputeRow['resolution'],
        'createdAt'  => (string) $disputeRow['created_at'],
        'resolvedAt' => $disputeRow['resolved_at'],
    ];

    $reviewRow = dbOne(
        'SELECT id, rating, comment, created_at FROM reviews WHERE order_id = ? LIMIT 1',
        [$orderId]
    );
    $review = $reviewRow === null ? null : [
        'id'        => (string) $reviewRow['id'],
        'rating'    => (int) $reviewRow['rating'],
        'comment'   => (string) $reviewRow['comment'],
        'createdAt' => (string) $reviewRow['created_at'],
    ];

    return [
        'order'   => mapOrder($orderRow),
        'events'  => $events,
        'dispute' => $dispute,
        'review'  => $review,
    ];
}

function campaignSelectSql(): string
{
    return 'SELECT c.id, c.brand_id, c.title, c.description, c.category, c.budget_points, c.status,
                   c.deadline, c.requirements, c.escrow_points, c.created_at, c.updated_at,
                   u.name AS brand_name,
                   (SELECT COUNT(*) FROM campaign_applications a
                     WHERE a.campaign_id = c.id AND a.status <> \'withdrawn\') AS applications_count,
                   (SELECT COUNT(*) FROM campaign_applications a2
                     WHERE a2.campaign_id = c.id AND a2.creator_id = ? AND a2.status <> \'withdrawn\') AS has_applied
            FROM campaigns c
            JOIN users u ON u.id = c.brand_id';
}

function mapCampaign(array $row): array
{
    return [
        'id'                => (string) $row['id'],
        'brandId'           => (string) $row['brand_id'],
        'brandName'         => (string) ($row['brand_name'] ?? ''),
        'title'             => (string) $row['title'],
        'description'       => (string) $row['description'],
        'category'          => (string) $row['category'],
        'budgetPoints'      => (int) $row['budget_points'],
        'status'            => (string) $row['status'],
        'deadline'          => $row['deadline'],
        'requirements'      => (string) $row['requirements'],
        'escrowPoints'      => (int) $row['escrow_points'],
        'createdAt'         => (string) $row['created_at'],
        'updatedAt'         => (string) $row['updated_at'],
        'applicationsCount' => (int) ($row['applications_count'] ?? 0),
        'hasApplied'        => (int) ($row['has_applied'] ?? 0) > 0,
    ];
}

function creatorSelectSql(): string
{
    return 'SELECT u.id AS user_id, u.name, u.avatar_url, u.city, u.bio,
                   COALESCE(cp.headline, \'\') AS headline,
                   COALESCE(cp.categories, \'[]\') AS categories,
                   COALESCE(cp.portfolio, \'[]\') AS portfolio,
                   COALESCE(cp.followers_range, \'\') AS followers_range,
                   COALESCE(cp.engagement_rate, 0) AS engagement_rate,
                   COALESCE(cp.verified, 0) AS verified,
                   COALESCE(cp.rating, 0) AS rating,
                   COALESCE(cp.completed_orders, 0) AS completed_orders,
                   (SELECT COUNT(*) FROM services s WHERE s.seller_id = u.id AND s.status = \'active\') AS services_count
            FROM users u
            LEFT JOIN creator_profiles cp ON cp.user_id = u.id';
}

function mapCreator(array $row): array
{
    return [
        'userId'          => (string) $row['user_id'],
        'name'            => (string) $row['name'],
        'avatarUrl'       => $row['avatar_url'],
        'headline'        => (string) $row['headline'],
        'bio'             => (string) ($row['bio'] ?? ''),
        'categories'      => jsonList($row['categories']),
        'portfolio'       => jsonList($row['portfolio']),
        'followersRange'  => (string) $row['followers_range'],
        'engagementRate'  => (float) $row['engagement_rate'],
        'verified'        => (int) $row['verified'] === 1,
        'city'            => $row['city'],
        'rating'          => (float) $row['rating'],
        'completedOrders' => (int) $row['completed_orders'],
        'servicesCount'   => (int) $row['services_count'],
    ];
}

function mapSellerInfo(array $row): array
{
    $creator = mapCreator($row);
    return [
        'id'             => $creator['userId'],
        'name'           => $creator['name'],
        'avatarUrl'      => $creator['avatarUrl'],
        'bio'            => $creator['bio'],
        'city'           => $creator['city'],
        'headline'       => $creator['headline'],
        'followersRange' => $creator['followersRange'],
        'engagementRate' => $creator['engagementRate'],
        'verified'       => $creator['verified'],
        'categories'     => $creator['categories'],
        'portfolio'      => $creator['portfolio'],
    ];
}

/** Escape a LIKE pattern for a bound parameter. */
function likePattern(string $value): string
{
    return '%' . str_replace(['\\', '%', '_'], ['\\\\', '\\%', '\\_'], $value) . '%';
}

function mapContentItem(array $row): array
{
    return [
        'id'          => (string) $row['id'],
        'userId'      => (string) $row['user_id'],
        'title'       => (string) $row['title'],
        'body'        => (string) $row['body'],
        'hashtags'    => (string) $row['hashtags'],
        'status'      => (string) $row['status'],
        'scheduledFor'=> $row['scheduled_for'],
        'createdAt'   => (string) $row['created_at'],
        'updatedAt'   => (string) $row['updated_at'],
    ];
}

function mapContentItemRow(string $id, string $userId): ?array
{
    $row = dbOne(
        'SELECT id, user_id, title, body, hashtags, status, scheduled_for, created_at, updated_at
         FROM content_items WHERE id = ? AND user_id = ? LIMIT 1',
        [$id, $userId]
    );
    return $row === null ? null : mapContentItem($row);
}

function writeAudit(?string $actorId, string $action, string $entityType, string $entityId, array $meta = []): void
{
    dbExec(
        'INSERT INTO audit_logs (id, actor_id, action, entity_type, entity_id, meta, ip, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
        [newId(), $actorId, $action, $entityType, $entityId, json_encode($meta, JSON_UNESCAPED_UNICODE), clientIp(), nowIso()]
    );
}
