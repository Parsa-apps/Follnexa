<?php
declare(strict_types=1);

require_once __DIR__ . '/../_shared.php';
applyCors();
enforceHttps();
requireMethod('GET');

[$page, $pageSize, $offset] = pagination(12, 60);
$q = trim((string) ($_GET['q'] ?? ''));
$category = trim((string) ($_GET['category'] ?? ''));

$where = [
    'u.status = \'active\'',
    '(cp.user_id IS NOT NULL OR u.role = \'creator\' OR EXISTS (SELECT 1 FROM services s WHERE s.seller_id = u.id))',
];
$params = [];

if ($q !== '') {
    $where[] = '(u.name LIKE ? OR COALESCE(cp.headline, \'\') LIKE ? OR COALESCE(u.bio, \'\') LIKE ?)';
    $pattern = likePattern($q);
    array_push($params, $pattern, $pattern, $pattern);
}
if ($category !== '') {
    $where[] = 'COALESCE(cp.categories, \'\') LIKE ?';
    $params[] = '%' . json_encode($category, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES) . '%';
}

$whereSql = ' WHERE ' . implode(' AND ', $where);
$total = (int) dbValue(
    'SELECT COUNT(*) FROM users u LEFT JOIN creator_profiles cp ON cp.user_id = u.id' . $whereSql,
    $params
);

$rows = dbAll(
    creatorSelectSql() . $whereSql
    . ' ORDER BY COALESCE(cp.rating, 0) DESC, COALESCE(cp.completed_orders, 0) DESC, u.created_at DESC'
    . ' LIMIT ' . $pageSize . ' OFFSET ' . $offset,
    $params
);

apiOk([
    'items'    => array_map('mapCreator', $rows),
    'total'    => $total,
    'page'     => $page,
    'pageSize' => $pageSize,
    'pages'    => pageCount($total, $pageSize),
]);
