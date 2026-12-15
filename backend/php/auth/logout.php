<?php
declare(strict_types=1);

require_once __DIR__ . '/../config.php';
applyCors();
enforceHttps();
requireMethod('POST');

$user = requireUser();
revokeSession($db, $user['sessionId']);

apiOk([]);
