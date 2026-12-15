<?php
declare(strict_types=1);

require_once __DIR__ . '/../_shared.php';
applyCors();
enforceHttps();
requireMethod('POST');

const PLATFORM_FEE_RATE = 0.10;

$user = requireUser();
$orderId = (string) routeParam('id');
$body = jsonBody();
$action = strtolower(trim((string) ($body['action'] ?? '')));

$order = findOrder($orderId);
if ($order === null) {
    apiError(404, 'not_found', 'Order not found.');
    exit;
}
requireOrderAccess($order, $user);

$userId = (string) $user['id'];
$isAdmin = (string) $user['role'] === 'admin';
$isBuyer = (string) $order['buyer_id'] === $userId;
$isSeller = (string) $order['seller_id'] === $userId;
$status = (string) $order['status'];
$now = nowIso();

/* ---------- Review (buyer, after completion) ---------- */
if ($action === 'review') {
    if (!$isBuyer) {
        apiError(403, 'forbidden', 'Only the buyer can review this order.');
        exit;
    }
    if ($status !== 'completed') {
        apiError(409, 'invalid_transition', 'Only completed orders can be reviewed.');
        exit;
    }
    if (dbOne('SELECT id FROM reviews WHERE order_id = ? LIMIT 1', [$orderId]) !== null) {
        apiError(409, 'already_reviewed', 'This order has already been reviewed.');
        exit;
    }
    $rating = (int) ($body['rating'] ?? 0);
    $comment = trim((string) ($body['comment'] ?? ''));
    if ($rating < 1 || $rating > 5) {
        apiError(400, 'validation_error', 'Rating must be between 1 and 5.', ['field' => 'rating']);
        exit;
    }
    if (mb_strlen($comment) < 3 || mb_strlen($comment) > 2000) {
        apiError(400, 'validation_error', 'Comment must be between 3 and 2000 characters.', ['field' => 'comment']);
        exit;
    }

    $db->beginTransaction();
    try {
        dbExec(
            'INSERT INTO reviews (id, order_id, service_id, author_id, seller_id, rating, comment, created_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
            [newId(), $orderId, (string) $order['service_id'], $userId, (string) $order['seller_id'], $rating, $comment, $now]
        );
        $agg = dbOne(
            'SELECT COUNT(*) AS c, COALESCE(AVG(rating), 0) AS avg_rating FROM reviews WHERE service_id = ?',
            [(string) $order['service_id']]
        );
        dbExec(
            'UPDATE services SET rating = ?, reviews_count = ?, updated_at = ? WHERE id = ?',
            [round((float) $agg['avg_rating'], 2), (int) $agg['c'], $now, (string) $order['service_id']]
        );
        notify(
            (string) $order['seller_id'],
            'order',
            'New review received',
            (string) $user['name'] . ' rated your order ' . $rating . '/5.',
            '/orders/' . $orderId
        );
        writeAudit($userId, 'order.review', 'order', $orderId, ['rating' => $rating]);
        $db->commit();
    } catch (Throwable $e) {
        $db->rollBack();
        error_log('[follnexa] review failed: ' . $e->getMessage());
        apiError(500, 'server_error', 'Could not save the review.');
        exit;
    }

    apiOk(['reviewed' => true]);
    exit;
}

/* ---------- State machine ---------- */
$rules = [
    'accept'   => ['from' => ['pending'],                        'to' => 'in_progress', 'actor' => 'seller'],
    'deliver'  => ['from' => ['in_progress'],                    'to' => 'delivered',   'actor' => 'seller'],
    'complete' => ['from' => ['delivered'],                      'to' => 'completed',   'actor' => 'buyer',  'payout' => true],
    'cancel'   => ['from' => ['pending'],                        'to' => 'cancelled',   'actor' => 'buyer',  'refund' => true],
    'dispute'  => ['from' => ['in_progress', 'delivered'],       'to' => 'disputed',    'actor' => 'buyer'],
    'refund'   => ['from' => ['disputed', 'delivered', 'in_progress'], 'to' => 'cancelled', 'actor' => 'admin', 'refund' => true],
    'release'  => ['from' => ['disputed'],                       'to' => 'completed',   'actor' => 'admin',  'payout' => true],
];

if (!isset($rules[$action])) {
    apiError(400, 'validation_error', 'Unknown order action.', ['field' => 'action']);
    exit;
}
$rule = $rules[$action];

$allowedActor = match ($rule['actor']) {
    'seller' => $isSeller || $isAdmin,
    'buyer'  => $isBuyer || $isAdmin,
    default  => $isAdmin,
};
if (!$allowedActor) {
    apiError(403, 'forbidden', 'You are not allowed to perform this action.');
    exit;
}
if (!in_array($status, $rule['from'], true)) {
    apiError(409, 'invalid_transition', 'This action is not allowed while the order is ' . $status . '.');
    exit;
}

$note = trim((string) ($body['note'] ?? ''));
$note = $note === '' ? null : mb_substr($note, 0, 1000);
$price = (int) $order['price_points'];
$earnings = (int) $order['seller_earnings'];

$db->beginTransaction();
try {
    if (!empty($rule['refund'])) {
        // Escrow always returns to the buyer, even when an admin issues the refund.
        $refundTarget = $isBuyer ? $userId : (string) $order['buyer_id'];
        recordPoints($refundTarget, $price, 'refund', 'Refund for order ' . $orderId, 'order', $orderId, 'order:' . $orderId . ':refund');
    }
    if (!empty($rule['payout'])) {
        recordPoints(
            (string) $order['seller_id'],
            $earnings,
            'order_earning',
            'Earnings for order ' . $orderId . ' (platform fee ' . (int) $order['fee_points'] . ' points)',
            'order',
            $orderId,
            'order:' . $orderId . ':earning'
        );
    }

    $sets = ['status = ?', 'updated_at = ?'];
    $params = [$rule['to'], $now];
    if ($rule['to'] === 'completed') {
        $sets[] = 'completed_at = ?';
        $params[] = $now;
    }
    if ($rule['to'] === 'cancelled') {
        $sets[] = 'cancelled_at = ?';
        $params[] = $now;
    }
    $params[] = $orderId;
    dbExec('UPDATE orders SET ' . implode(', ', $sets) . ' WHERE id = ?', $params);

    dbExec(
        'INSERT INTO order_events (id, order_id, actor_id, from_status, to_status, note, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?)',
        [newId(), $orderId, $userId, $status, $rule['to'], $note, $now]
    );

    if ($action === 'dispute') {
        if ($note === null) {
            $db->rollBack();
            apiError(400, 'validation_error', 'A dispute reason is required.', ['field' => 'note']);
            exit;
        }
        dbExec(
            'INSERT INTO disputes (id, order_id, opened_by, reason, status, created_at)
             VALUES (?, ?, ?, ?, \'open\', ?)',
            [newId(), $orderId, $userId, $note, $now]
        );
    }

    if ($action === 'refund' || ($action === 'release' && $isAdmin)) {
        $resolution = $action === 'refund' ? 'refunded' : 'released';
        dbExec(
            'UPDATE disputes SET status = ?, resolution = ?, resolved_by = ?, resolved_at = ?
             WHERE order_id = ? AND status = \'open\'',
            [$action === 'refund' ? 'resolved_refund' : 'resolved_release', 'Resolved by platform admin.', $userId, $now, $orderId]
        );
    }

    $counterpartId = $isBuyer ? (string) $order['seller_id'] : (string) $order['buyer_id'];
    notify(
        $counterpartId,
        'order',
        'Order ' . str_replace('_', ' ', $rule['to']),
        'Order "' . (string) $order['service_title'] . '" moved from ' . str_replace('_', ' ', $status)
            . ' to ' . str_replace('_', ' ', $rule['to']) . '.',
        '/orders/' . $orderId
    );
    writeAudit($userId, 'order.' . $action, 'order', $orderId, ['from' => $status, 'to' => $rule['to']]);

    $db->commit();
} catch (Throwable $e) {
    $db->rollBack();
    error_log('[follnexa] order action failed: ' . $e->getMessage());
    apiError(500, 'server_error', 'Could not update the order.');
    exit;
}

$fresh = findOrder($orderId);
if ($fresh === null) {
    apiError(500, 'server_error', 'Could not load the order.');
    exit;
}

apiOk(orderDetailPayload($fresh));
