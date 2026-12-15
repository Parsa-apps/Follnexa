<?php
declare(strict_types=1);

require_once __DIR__ . '/../_shared.php';
applyCors();
enforceHttps();
requireMethod('GET');

[$page, $pageSize, $offset] = pagination(12, 60);

$q = trim((string) ($_GET['q'] ?? ''));
$category = trim((string) ($_GET['category'] ?? ''));
$sort = (string) ($_GET['sort'] ?? 'newest');

$where = ['s.status = \'active\''];
$params = [];

if ($q !== '') {
    $where[] = '(s.title LIKE ? OR s.description LIKE ? OR s.title_fa LIKE ?)';
    $pattern = likePattern($q);
    array_push($params, $pattern, $pattern, $pattern);
}
if ($category !== '') {
    $where[] = 's.category = ?';
    $params[] = $category;
}

$orderBy = match ($sort) {
    'price_asc'  => 's.price_points ASC, s.created_at DESC',
    'price_desc' => 's.price_points DESC, s.created_at DESC',
    'rating'     => 's.rating DESC, s.reviews_count DESC, s.created_at DESC',
    default      => 's.created_at DESC',
};

$whereSql = ' WHERE ' . implode(' AND ', $where);
$total = (int) dbValue('SELECT COUNT(*) FROM services s' . $whereSql, $params);

$rows = dbAll(
    serviceSelectSql() . $whereSql . ' ORDER BY ' . $orderBy . ' LIMIT ' . $pageSize . ' OFFSET ' . $offset,
    $params
);

// Category facet counts for the same search term (category filter excluded on purpose).
$categoryWhere = ['s.status = \'active\''];
$categoryParams = [];
if ($q !== '') {
    $categoryWhere[] = '(s.title LIKE ? OR s.description LIKE ? OR s.title_fa LIKE ?)';
    $pattern = likePattern($q);
    array_push($categoryParams, $pattern, $pattern, $pattern);
}
$categories = [];
foreach (dbAll(
    'SELECT s.category, COUNT(*) AS c FROM services s WHERE ' . implode(' AND ', $categoryWhere) . ' GROUP BY s.category ORDER BY c DESC',
    $categoryParams
) as $row) {
    $categories[] = ['category' => (string) $row['category'], 'count' => (int) $row['c']];
}

apiOk([
    'items'      => array_map('mapService', $rows),
    'total'      => $total,
    'page'       => $page,
    'pageSize'   => $pageSize,
    'pages'      => pageCount($total, $pageSize),
    'categories' => $categories,
]);
