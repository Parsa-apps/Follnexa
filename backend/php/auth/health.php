<?php
declare(strict_types=1);

require __DIR__ . '/../config.php';
applyCors();
enforceHttps();

if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
    apiError(405, 'method_not_allowed', 'Use GET.');
    exit;
}

$userCount = $db->query('SELECT COUNT(*) AS c FROM users')->fetch()['c'] ?? 0;
$migrationCount = $db->query('SELECT COUNT(*) AS c FROM schema_migrations')->fetch()['c'] ?? 0;

apiOk([
    'status' => 'ok',
    'database' => 'mariadb',
    'users' => (int) $userCount,
    'migrations' => (int) $migrationCount,
    'time' => nowIso(),
]);
