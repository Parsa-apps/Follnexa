<?php
declare(strict_types=1);

require_once __DIR__ . '/_shared.php';
applyCors();
enforceHttps();
requireMethod('GET');

$user = requireUser();
$userId = (string) $user['id'];
$pageSize = 30;
$page = max(1, (int) ($_GET['page'] ?? 1));
$offset = ($page - 1) * $pageSize;

$balance = (int) dbValue('SELECT points_balance FROM users WHERE id = ?', [$userId]);
$earned = (int) dbValue('SELECT COALESCE(SUM(amount), 0) FROM transactions WHERE user_id = ? AND amount > 0', [$userId]);
$spent = (int) dbValue('SELECT COALESCE(SUM(-amount), 0) FROM transactions WHERE user_id = ? AND amount < 0', [$userId]);
$total = (int) dbValue('SELECT COUNT(*) FROM transactions WHERE user_id = ?', [$userId]);

$items = [];
foreach (dbAll(
    'SELECT id, amount, type, description, balance_after, reference_type, reference_id, created_at
     FROM transactions WHERE user_id = ?
     ORDER BY created_at DESC, id DESC
     LIMIT ' . $pageSize . ' OFFSET ' . $offset,
    [$userId]
) as $row) {
    $items[] = [
        'id'            => (string) $row['id'],
        'amount'        => (int) $row['amount'],
        'type'          => (string) $row['type'],
        'description'   => (string) $row['description'],
        'balanceAfter'  => (int) $row['balance_after'],
        'createdAt'     => (string) $row['created_at'],
        'referenceType' => $row['reference_type'],
        'referenceId'   => $row['reference_id'],
    ];
}

apiOk([
    'balance'  => $balance,
    'earned'   => $earned,
    'spent'    => $spent,
    'items'    => $items,
    'total'    => $total,
    'page'     => $page,
    'pageSize' => $pageSize,
    'pages'    => pageCount($total, $pageSize),
]);
