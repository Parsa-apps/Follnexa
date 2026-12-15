<?php
declare(strict_types=1);

require_once __DIR__ . '/../_shared.php';
applyCors();
enforceHttps();
requireMethod('GET');

[$page, $pageSize, $offset] = pagination(12, 60);
$user = optionalUser();
$viewerId = $user === null ? '' : (string) $user['id'];

$q = trim((string) ($_GET['q'] ?? ''));
$category = trim((string) ($_GET['category'] ?? ''));
$status = trim((string) ($_GET['status'] ?? ''));

$where = [];
$params = [];

if ($status !== '' && in_array($status, ['draft', 'open', 'in_progress', 'completed', 'cancelled', 'removed'], true)) {
    $where[] = 'c.status = ?';
    $params[] = $status;
} else {
    $where[] = 'c.status IN (\'open\', \'in_progress\', \'completed\')';
}
if ($q !== '') {
    $where[] = '(c.title LIKE ? OR c.description LIKE ?)';
    $pattern = likePattern($q);
    array_push($params, $pattern, $pattern);
}
if ($category !== '') {
    $where[] = 'c.category = ?';
    $params[] = $category;
}

$whereSql = ' WHERE ' . implode(' AND ', $where);
$total = (int) dbValue('SELECT COUNT(*) FROM campaigns c' . $whereSql, $params);

$rows = dbAll(
    campaignSelectSql() . $whereSql . ' ORDER BY c.created_at DESC LIMIT ' . $pageSize . ' OFFSET ' . $offset,
    array_merge([$viewerId], $params)
);

apiOk([
    'items'    => array_map('mapCampaign', $rows),
    'total'    => $total,
    'page'     => $page,
    'pageSize' => $pageSize,
    'pages'    => pageCount($total, $pageSize),
]);
