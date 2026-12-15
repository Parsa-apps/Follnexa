<?php
declare(strict_types=1);

require_once __DIR__ . '/../config.php';
applyCors();
enforceHttps();
requireMethod('GET');

$user = requireUser();

apiOk([
    'user'                => $user,
    'unreadNotifications' => unreadNotificationCount($user['id']),
]);
