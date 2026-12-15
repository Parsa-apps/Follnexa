<?php
declare(strict_types=1);

require __DIR__ . '/../config.php';
applyCors();
enforceHttps();

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    apiError(405, 'method_not_allowed', 'Use POST.');
    exit;
}

$auth = $_SERVER['HTTP_AUTHORIZATION'] ?? '';
if (!preg_match('/^Bearer\s+(.+)$/i', $auth, $m)) {
    apiError(401, 'auth_required', 'Please sign in to continue.');
    exit;
}
$user = userForToken($db, $m[1]);
if ($user === null) {
    apiError(401, 'auth_required', 'Please sign in to continue.');
    exit;
}

revokeSession($db, $user['sessionId']);
apiOk(['loggedOut' => true]);
