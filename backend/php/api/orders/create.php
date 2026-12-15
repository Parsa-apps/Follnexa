<?php
declare(strict_types=1);

require_once __DIR__ . '/../_shared.php';
applyCors();
enforceHttps();
requireMethod('POST');

const PLATFORM_FEE_RATE = 0.10;

$user = requireUser();
$body = jsonBody();
$serviceId = trim((string) ($body['serviceId'] ?? ''));
$brief = trim((string) ($body['brief'] ?? ''));

if ($serviceId === '') {
    apiError(400, 'validation_error', 'A service is required.', ['field' => 'serviceId']);
    exit;
}
if (mb_strlen($brief) < 10 || mb_strlen($brief) > 4000) {
    apiError(400, 'validation_error', 'Brief must be between 10 and 4000 characters.', ['field' => 'brief']);
    exit;
}

$service = dbOne(
    'SELECT id, seller_id, title, price_points, delivery_days, status FROM services WHERE id = ? LIMIT 1',
    [$serviceId]
);
if ($service === null || (string) $service['status'] !== 'active') {
    apiError(404, 'not_found', 'Service not found.');
    exit;
}
if ((string) $service['seller_id'] === (string) $user['id']) {
    apiError(400, 'validation_error', 'You cannot order your own service.', ['field' => 'serviceId']);
    exit;
}

$price = (int) $service['price_points'];
$fee = (int) round($price * PLATFORM_FEE_RATE);
$sellerEarnings = $price - $fee;
$orderId = newId();
$now = new DateTimeImmutable('now', new DateTimeZone('UTC'));
$deadline = $now->modify('+' . max(1, (int) $service['delivery_days']) . ' days')->format('Y-m-d H:i:s');

$db->beginTransaction();
try {
    recordPoints(
        (string) $user['id'],
        -$price,
        'order_spend',
        'Order held in escrow: ' . (string) $service['title'],
        'order',
        $orderId,
        'order:' . $orderId . ':hold'
    );

    dbExec(
        'INSERT INTO orders
          (id, service_id, buyer_id, seller_id, status, price_points, fee_points, seller_earnings,
           brief, deadline, created_at, updated_at)
         VALUES (?, ?, ?, ?, \'pending\', ?, ?, ?, ?, ?, ?, ?)',
        [
            $orderId, $serviceId, (string) $user['id'], (string) $service['seller_id'],
            $price, $fee, $sellerEarnings, $brief, $deadline,
            $now->format('Y-m-d H:i:s'), $now->format('Y-m-d H:i:s'),
        ]
    );
    dbExec(
        'INSERT INTO order_events (id, order_id, actor_id, from_status, to_status, note, created_at)
         VALUES (?, ?, ?, \'\', \'pending\', ?, ?)',
        [newId(), $orderId, (string) $user['id'], 'Order created and points held in escrow.', $now->format('Y-m-d H:i:s')]
    );
    notify(
        (string) $service['seller_id'],
        'order',
        'New order received',
        (string) $user['name'] . ' ordered "' . (string) $service['title'] . '".',
        '/orders/' . $orderId
    );
    writeAudit((string) $user['id'], 'order.create', 'order', $orderId, ['pricePoints' => $price, 'feePoints' => $fee]);

    $db->commit();
} catch (Throwable $e) {
    $db->rollBack();
    error_log('[follnexa] order create failed: ' . $e->getMessage());
    apiError(500, 'server_error', 'Could not create the order.');
    exit;
}

$row = findOrder($orderId);
if ($row === null) {
    apiError(500, 'server_error', 'Could not load the order.');
    exit;
}

apiOk(orderDetailPayload($row), 201);
