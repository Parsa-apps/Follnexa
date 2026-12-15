<?php
declare(strict_types=1);

require_once __DIR__ . '/../_shared.php';
applyCors();
enforceHttps();
requireMethod('GET', 'POST');

$user = requireUser();
$userId = (string) $user['id'];

if (($_SERVER['REQUEST_METHOD'] ?? 'GET') === 'POST') {
    $updated = dbExec(
        'UPDATE notifications SET read_at = ? WHERE user_id = ? AND read_at IS NULL',
        [nowIso(), $userId]
    );
    apiOk(['markedRead' => $updated]);
    exit;
}

$notifications = [];
foreach (dbAll(
    'SELECT id, type, title, body, href, read_at, created_at
     FROM notifications WHERE user_id = ?
     ORDER BY (read_at IS NULL) DESC, created_at DESC, id DESC
     LIMIT 100',
    [$userId]
) as $row) {
    $notifications[] = [
        'id'        => (string) $row['id'],
        'type'      => (string) $row['type'],
        'title'     => (string) $row['title'],
        'body'      => (string) $row['body'],
        'href'      => $row['href'],
        'readAt'    => $row['read_at'],
        'createdAt' => (string) $row['created_at'],
    ];
}

apiOk(['notifications' => $notifications]);
