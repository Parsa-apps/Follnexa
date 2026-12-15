<?php
declare(strict_types=1);

require_once __DIR__ . '/../_shared.php';
applyCors();
enforceHttps();
requireMethod('GET', 'POST');

$user = requireUser();
$userId = (string) $user['id'];

if (($_SERVER['REQUEST_METHOD'] ?? 'GET') === 'POST') {
    $body = jsonBody();
    $title = requireString($body, 'title', 1, 200);
    $text = requireString($body, 'body', 1, 20000);
    $hashtags = trim((string) ($body['hashtags'] ?? ''));
    if (mb_strlen($hashtags) > 500) {
        apiError(400, 'validation_error', 'Hashtags must be at most 500 characters.', ['field' => 'hashtags']);
        exit;
    }
    $status = (string) ($body['status'] ?? 'draft');
    if (!in_array($status, ['draft', 'scheduled', 'published'], true)) {
        apiError(400, 'validation_error', 'Invalid content status.', ['field' => 'status']);
        exit;
    }
    $scheduledFor = null;
    if ($status === 'scheduled') {
        $raw = trim((string) ($body['scheduledFor'] ?? ''));
        $parsed = $raw === '' ? null : DateTimeImmutable::createFromFormat('Y-m-d H:i:s', $raw, new DateTimeZone('UTC'));
        if ($parsed === false) {
            apiError(400, 'validation_error', 'scheduledFor must use Y-m-d H:i:s (UTC).', ['field' => 'scheduledFor']);
            exit;
        }
        $scheduledFor = $parsed->format('Y-m-d H:i:s');
    }

    $id = newId();
    $now = nowIso();
    dbExec(
        'INSERT INTO content_items
          (id, user_id, title, body, hashtags, status, scheduled_for, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
        [$id, $userId, $title, $text, $hashtags, $status, $scheduledFor, $now, $now]
    );
    writeAudit($userId, 'content.create', 'content', $id, ['status' => $status]);
    apiOk(['item' => mapContentItemRow($id, $userId)], 201);
    exit;
}

$status = trim((string) ($_GET['status'] ?? ''));
$params = [$userId];
$where = 'user_id = ?';
if ($status !== '') {
    if (!in_array($status, ['draft', 'scheduled', 'published', 'archived'], true)) {
        apiError(400, 'validation_error', 'Invalid status filter.', ['field' => 'status']);
        exit;
    }
    $where .= ' AND status = ?';
    $params[] = $status;
}

$items = [];
foreach (dbAll(
    'SELECT id, user_id, title, body, hashtags, status, scheduled_for, created_at, updated_at
     FROM content_items WHERE ' . $where . ' ORDER BY created_at DESC, id DESC LIMIT 100',
    $params
) as $row) {
    $items[] = mapContentItem($row);
}

$summary = [
    'drafts'    => (int) dbValue('SELECT COUNT(*) FROM content_items WHERE user_id = ? AND status = \'draft\'', [$userId]),
    'scheduled' => (int) dbValue('SELECT COUNT(*) FROM content_items WHERE user_id = ? AND status = \'scheduled\'', [$userId]),
    'published' => (int) dbValue('SELECT COUNT(*) FROM content_items WHERE user_id = ? AND status = \'published\'', [$userId]),
    'upcoming'  => (int) dbValue(
        'SELECT COUNT(*) FROM content_items WHERE user_id = ? AND status = \'scheduled\' AND scheduled_for > ?',
        [$userId, nowIso()]
    ),
];

apiOk(['items' => $items, 'summary' => $summary]);
