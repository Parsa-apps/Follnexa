<?php
declare(strict_types=1);

/**
 * Follnexa API front controller.
 *
 * The Android client uses REST paths such as /api/auth/login and
 * /api/orders/{id}/actions. This router resolves those paths to the small
 * handler scripts under api/ and auth/ and passes captured path parameters
 * through routeSetParams() so handlers never read REQUEST_URI themselves.
 */

require_once __DIR__ . '/config.php';
applyCors();
enforceHttps();

/** @var array<string, array{0:string,1:string}> pattern => [allowed methods CSV, handler file] */
$routes = [
    // Authentication and account
    '#^/api/auth/(login|register|logout|me|change-password|forgot-password|reset-password|verify-email)$#' => 'auth',
    '#^/api/auth/health$#'                   => ['GET', 'auth/health.php'],
    '#^/api/health$#'                        => ['GET', 'auth/health.php'],

    // Marketplace
    '#^/api/services$#'                      => ['GET', 'api/services/index.php'],
    '#^/api/services/([^/]+)$#'              => ['GET', 'api/services/show.php', ['id']],
    '#^/api/orders$#'                        => ['GET,POST', 'api/orders/dispatch.php'],
    '#^/api/orders/create$#'                 => ['POST', 'api/orders/create.php'],
    '#^/api/orders/([^/]+)/actions$#'        => ['POST', 'api/orders/actions.php', ['id']],
    '#^/api/orders/([^/]+)$#'                => ['GET', 'api/orders/show.php', ['id']],
    '#^/api/creators$#'                      => ['GET', 'api/creators/index.php'],
    '#^/api/creators/([^/]+)$#'              => ['GET', 'api/creators/show.php', ['id']],
    '#^/api/campaigns$#'                     => ['GET', 'api/campaigns/index.php'],
    '#^/api/campaigns/([^/]+)/actions$#'     => ['POST', 'api/campaigns/actions.php', ['id']],
    '#^/api/campaigns/([^/]+)$#'             => ['GET', 'api/campaigns/show.php', ['id']],

    // Account data
    '#^/api/points$#'                        => ['GET', 'api/points.php'],
    '#^/api/referrals$#'                     => ['GET', 'api/referrals.php'],
    '#^/api/notifications$#'                 => ['GET,POST', 'api/notifications/index.php'],
    '#^/api/notifications/([^/]+)$#'         => ['PATCH', 'api/notifications/show.php', ['id']],
    '#^/api/notification-preferences$#'      => ['GET,PATCH', 'api/notification-preferences.php'],
    '#^/api/profile$#'                       => ['GET,PATCH', 'api/profile/index.php'],
    '#^/api/profile/avatar$#'                => ['POST', 'api/profile/avatar.php'],
    '#^/api/sessions$#'                      => ['GET,DELETE', 'api/sessions/index.php'],
    '#^/api/sessions/([^/]+)$#'              => ['DELETE', 'api/sessions/show.php', ['id']],

    // Studio
    '#^/api/content$#'                       => ['GET,POST', 'api/content/index.php'],
    '#^/api/content/([^/]+)$#'               => ['PATCH,DELETE', 'api/content/show.php', ['id']],
    '#^/api/studio/ideas$#'                  => ['POST', 'api/studio/ideas.php'],
];

$path = parse_url((string) ($_SERVER['REQUEST_URI'] ?? '/'), PHP_URL_PATH);
if (!is_string($path)) {
    $path = '/';
}
$path = '/' . trim($path, '/');
if ($path === '/') {
    $path = '';
}
$method = strtoupper((string) ($_SERVER['REQUEST_METHOD'] ?? 'GET'));

foreach ($routes as $pattern => $definition) {
    if (preg_match($pattern, $path, $matches) !== 1) {
        continue;
    }

    if ($definition === 'auth') {
        $name = $matches[1];
        $file = __DIR__ . '/auth/' . $name . '.php';
        $allowed = ['GET', 'POST'];
        $params = [];
    } else {
        $file = __DIR__ . '/' . $definition[1];
        $allowed = array_map('trim', explode(',', $definition[0]));
        $params = [];
        foreach ($definition[2] ?? [] as $index => $paramName) {
            $params[$paramName] = rawurldecode($matches[$index + 1]);
        }
    }

    if (!in_array($method, $allowed, true)) {
        header('Allow: ' . implode(', ', $allowed));
        apiError(405, 'method_not_allowed', 'Use ' . implode(' or ', $allowed) . '.');
        exit;
    }
    if (!is_file($file)) {
        apiError(500, 'server_error', 'Route handler is not available.');
        exit;
    }

    routeSetParams($params);
    require $file;
    exit;
}

apiError(404, 'not_found', 'The requested API route does not exist.');
