<?php
declare(strict_types=1);

require_once __DIR__ . '/../_shared.php';
applyCors();
enforceHttps();
requireMethod('PATCH', 'DELETE');

$user = requireUser();
$userId = (string) $user['id'];
$id = routeParam('id');
if ($id === null || $id === '') {
    apiError(400, 'validation_error', 'A content id is required.', ['field' => 'id']);
    exit;
}
$existing = mapContentItemRow($id, $userId);
if ($existing === null) {
    apiError(404, 'not_found', 'Content item not found.');
    exit;
}

if (($_SERVER['REQUEST_METHOD'] ?? 'PATCH') === 'DELETE') {
    dbExec(
        'UPDATE content_items SET status = \'archived\', updated_at = ? WHERE id = ? AND user_id = ?',
        [nowIso(), $id, $userId]
    );
    writeAudit($userId, 'content.archive', 'content', $id);
    apiOk(['archived' => true]);
    exit;
}

$body = jsonBody();
$title = array_key_exists('title', $body) ? requireString($body, 'title', 1, 200) : (string) $existing['title'];
$text = array_key_exists('body', $body) ? requireString($body, 'body', 1, 20000) : (string) $existing['body'];
$hashtags = array_key_exists('hashtags', $body) ? trim((string) ($body['hashtags'] ?? '')) : (string) $existing['hashtags'];
if (mb_strlen($hashtags) > 500) {
    apiError(400, 'validation_error', 'Hashtags must be at most 500 characters.', ['field' => 'hashtags']);
    exit;
}
$status = array_key_exists('status', $body) ? (string) ($body['status'] ?? 'draft') : (string) $existing['status'];
if (!in_array($status, ['draft', 'scheduled', 'published', 'archived'], true)) {
    apiError(400, 'validation_error', 'Invalid content status.', ['field' => 'status']);
    exit;
}
$scheduledFor = $existing['scheduledFor'];
if (array_key_exists('scheduledFor', $body)) {
    $raw = trim((string) ($body['scheduledFor'] ?? ''));
    if ($raw === '') {
        $scheduledFor = null;
    } else {
        $parsed = DateTimeImmutable::createFromFormat('Y-m-d H:i:s', $raw, new DateTimeZone('UTC'));
        if ($parsed === false) {
            apiError(400, 'validation_error', 'scheduledFor must use Y-m-d H:i:s (UTC).', ['field' => 'scheduledFor']);
            exit;
        }
        $scheduledFor = $parsed->format('Y-m-d H:i:s');
    }
}

dbExec(
    'UPDATE content_items
        SET title = ?, body = ?, hashtags = ?, status = ?, scheduled_for = ?, updated_at = ?
      WHERE id = ? AND user_id = ?',
    [$title, $text, $hashtags, $status, $scheduledFor, nowIso(), $id, $userId]
);
writeAudit($userId, 'content.update', 'content', $id, ['status' => $status]);
apiOk(['item' => mapContentItemRow($id, $userId)]);
