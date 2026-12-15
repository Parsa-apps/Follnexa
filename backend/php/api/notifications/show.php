<?php
declare(strict_types=1);

require_once __DIR__ . '/../_shared.php';
applyCors();
enforceHttps();
requireMethod('PATCH', 'POST');

$user = requireUser();
$notificationId = (string) routeParam('id');

$owned = dbOne(
    'SELECT id, read_at FROM notifications WHERE id = ? AND user_id = ? LIMIT 1',
    [$notificationId, (string) $user['id']]
);
if ($owned === null) {
    apiError(404, 'not_found', 'Notification not found.');
    exit;
}

if ($owned['read_at'] === null) {
    dbExec('UPDATE notifications SET read_at = ? WHERE id = ?', [nowIso(), $notificationId]);
}

apiOk(['read' => true]);
