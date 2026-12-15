<?php
declare(strict_types=1);

require_once __DIR__ . '/../_shared.php';
applyCors();
enforceHttps();
requireMethod('GET');

$user = requireUser();
$scope = (string) ($_GET['scope'] ?? 'all');
$userId = (string) $user['id'];

$where = [];
$params = [];

switch ($scope) {
    case 'buying':
        $where[] = 'o.buyer_id = ?';
        $params[] = $userId;
        break;
    case 'selling':
        $where[] = 'o.seller_id = ?';
        $params[] = $userId;
        break;
    case 'active':
        $where[] = '(o.buyer_id = ? OR o.seller_id = ?)';
        $where[] = 'o.status IN (\'pending\', \'in_progress\', \'delivered\', \'disputed\')';
        array_push($params, $userId, $userId);
        break;
    default:
        $where[] = '(o.buyer_id = ? OR o.seller_id = ?)';
        array_push($params, $userId, $userId);
}

$rows = dbAll(
    orderSelectSql() . ' WHERE ' . implode(' AND ', $where) . ' ORDER BY o.created_at DESC LIMIT 200',
    $params
);

apiOk(['orders' => array_map('mapOrder', $rows)]);
