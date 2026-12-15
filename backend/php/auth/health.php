<?php
declare(strict_types=1);

require_once __DIR__ . '/../config.php';
applyCors();
enforceHttps();
requireMethod('GET');

$users = 0;
$migrations = 0;
$database = 'down';

try {
    $users = (int) dbValue('SELECT COUNT(*) FROM users');
    $migrations = (int) dbValue('SELECT COUNT(*) FROM schema_migrations');
    $database = 'mariadb';
} catch (Throwable $e) {
    apiError(503, 'database_unavailable', 'The database is not ready.');
    exit;
}

apiOk([
    'status'     => 'ok',
    'database'   => $database,
    'users'      => $users,
    'migrations' => $migrations,
    'time'       => nowIso(),
]);
