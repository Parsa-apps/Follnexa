<?php
declare(strict_types=1);

require_once __DIR__ . '/_shared.php';
applyCors();
enforceHttps();
requireMethod('GET', 'PATCH');

$user = requireUser();
$userId = (string) $user['id'];

if (($_SERVER['REQUEST_METHOD'] ?? 'GET') === 'PATCH') {
    $body = jsonBody();
    $fields = [];
    $params = [];
    foreach (['orders', 'campaigns', 'marketing', 'account'] as $key) {
        if (array_key_exists($key, $body)) {
            $fields[] = $key . ' = ?';
            $params[] = filter_var($body[$key], FILTER_VALIDATE_BOOLEAN) ? 1 : 0;
        }
    }
    if ($fields === []) {
        apiError(400, 'validation_error', 'No preference fields were provided.');
        exit;
    }
    $params[] = $userId;
    dbExec('UPDATE notification_preferences SET ' . implode(', ', $fields) . ' WHERE user_id = ?', $params);
}

// Create defaults on first read so the row always exists for older accounts.
dbExec('INSERT IGNORE INTO notification_preferences (user_id) VALUES (?)', [$userId]);
$row = dbOne('SELECT orders, campaigns, marketing, account FROM notification_preferences WHERE user_id = ?', [$userId]);

apiOk([
    'orders'    => (int) ($row['orders'] ?? 1) === 1,
    'campaigns' => (int) ($row['campaigns'] ?? 1) === 1,
    'marketing' => (int) ($row['marketing'] ?? 0) === 1,
    'account'   => (int) ($row['account'] ?? 1) === 1,
]);
