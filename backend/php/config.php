<?php
declare(strict_types=1);

/**
 * Follnexa custom backend bootstrap (PHP 8.3+).
 *
 * Loads environment, establishes a single PDO connection to MariaDB/MySQL,
 * and provides JSON envelope helpers. No secrets are stored in this file;
 * all configuration comes from environment variables (see .env.example).
 */

define('FOLLNEXA_ROOT', __DIR__);
define('FOLLNEXA_BOOTSTRAPPED', true);

/* ---------- Minimal .env loader (no Composer dependency) ---------- */
function loadEnv(string $path): void
{
    if (!is_file($path)) {
        return;
    }
    $lines = file($path, FILE_IGNORE_NEW_LINES | FILE_SKIP_EMPTY_LINES);
    foreach ($lines as $line) {
        $line = trim($line);
        if ($line === '' || str_starts_with($line, '#')) {
            continue;
        }
        if (!str_contains($line, '=')) {
            continue;
        }
        [$key, $value] = explode('=', $line, 2);
        $key = trim($key);
        $value = trim($value, "\"'");
        if ($key !== '' && !isset($_ENV[$key]) && !isset($_SERVER[$key])) {
            $_ENV[$key] = $value;
            $_SERVER[$key] = $value;
        }
    }
}

loadEnv(__DIR__ . '/.env');

function env(string $key, mixed $default = null): mixed
{
    return $_ENV[$key] ?? $_SERVER[$key] ?? $default;
}

function envInt(string $key, int $default): int
{
    $value = env($key, null);
    return $value === null || $value === '' ? $default : (int) $value;
}

/* ---------- JSON envelope helpers ---------- */
/** Send a JSON response with the Follnexa envelope: { ok, data, error? } */
function jsonResponse(mixed $data = null, int $status = 200, ?array $error = null): void
{
    http_response_code($status);
    header('Content-Type: application/json; charset=utf-8', true, $status);
    header('Cache-Control: no-store, max-age=0');
    echo json_encode(
        ['ok' => $error === null, 'data' => $data, 'error' => $error],
        JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_THROW_ON_ERROR
    );
}

function apiOk(mixed $data = null, int $status = 200): void
{
    jsonResponse($data ?? new stdClass(), $status);
}

function apiError(int $status, string $code, string $message, ?array $details = null): void
{
    $error = ['code' => $code, 'message' => $message];
    if ($details !== null) {
        $error['details'] = $details;
    }
    jsonResponse(null, $status, $error);
}

/* ---------- CORS ---------- */
function applyCors(): void
{
    $origins = array_filter(array_map('trim', explode(',', (string) env('CORS_ORIGINS', '*'))));
    $origin = $_SERVER['HTTP_ORIGIN'] ?? null;
    if ($origins === ['*'] || $origin === null || $origin === '') {
        header('Access-Control-Allow-Origin: *');
    } elseif (in_array($origin, $origins, true)) {
        header('Access-Control-Allow-Origin: ' . $origin);
    }
    header('Access-Control-Allow-Methods: GET, POST, PUT, PATCH, DELETE, OPTIONS');
    header('Access-Control-Allow-Headers: Content-Type, Authorization, X-Follnexa-Client');
    header('Access-Control-Allow-Credentials: false');
    header('Access-Control-Max-Age: 86400');
    if (($_SERVER['REQUEST_METHOD'] ?? '') === 'OPTIONS') {
        http_response_code(204);
        exit;
    }
}

/* ---------- HTTPS enforcement in production ---------- */
function isHttps(): bool
{
    return (isset($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off' && $_SERVER['HTTPS'] !== '0')
        || (isset($_SERVER['HTTP_X_FORWARDED_PROTO']) && strtolower((string) $_SERVER['HTTP_X_FORWARDED_PROTO']) === 'https');
}

function enforceHttps(): void
{
    if ((string) env('APP_ENV', 'production') === 'production' && !isHttps()) {
        apiError(426, 'https_required', 'HTTPS is required.');
        exit;
    }
}

/* ---------- Request body / routing context ---------- */
function jsonBody(): array
{
    $raw = file_get_contents('php://input');
    if ($raw === false || $raw === '') {
        return [];
    }
    $data = json_decode($raw, true);
    return is_array($data) ? $data : [];
}

/** @var array<string,string> */
$GLOBALS['FOLLNEXA_ROUTE_PARAMS'] = [];

function routeSetParams(array $params): void
{
    $GLOBALS['FOLLNEXA_ROUTE_PARAMS'] = $params;
}

function routeParam(string $name): ?string
{
    $value = $GLOBALS['FOLLNEXA_ROUTE_PARAMS'][$name] ?? null;
    return $value === null ? null : (string) $value;
}

/* ---------- Input helpers ---------- */
function clientIp(): string
{
    $forwarded = $_SERVER['HTTP_X_FORWARDED_FOR'] ?? '';
    if ($forwarded !== '') {
        $first = trim(explode(',', $forwarded)[0]);
        if (filter_var($first, FILTER_VALIDATE_IP) !== false) {
            return $first;
        }
    }
    return (string) ($_SERVER['REMOTE_ADDR'] ?? 'unknown');
}

function userAgent(): string
{
    return substr((string) ($_SERVER['HTTP_USER_AGENT'] ?? ''), 0, 400);
}

function requireMethod(string ...$methods): void
{
    $current = strtoupper((string) ($_SERVER['REQUEST_METHOD'] ?? 'GET'));
    if (!in_array($current, array_map('strtoupper', $methods), true)) {
        header('Allow: ' . implode(', ', $methods));
        apiError(405, 'method_not_allowed', 'Use ' . implode(' or ', $methods) . '.');
        exit;
    }
}

function requireString(array $body, string $field, int $min = 1, int $max = 5000): string
{
    $value = isset($body[$field]) && is_scalar($body[$field]) ? trim((string) $body[$field]) : '';
    $length = mb_strlen($value);
    if ($length < $min || $length > $max) {
        apiError(400, 'validation_error', 'Invalid value for ' . $field . '.', ['field' => $field, 'min' => $min, 'max' => $max]);
        exit;
    }
    return $value;
}

/** Integer page/pageSize pair plus SQL offset, clamped to a safe range. */
function pagination(int $defaultSize = 12, int $maxSize = 60): array
{
    $page = max(1, (int) ($_GET['page'] ?? 1));
    $pageSize = (int) ($_GET['pageSize'] ?? $defaultSize);
    $pageSize = max(1, min($maxSize, $pageSize === 0 ? $defaultSize : $pageSize));
    return [$page, $pageSize, ($page - 1) * $pageSize];
}

function pageCount(int $total, int $pageSize): int
{
    return $pageSize <= 0 ? 1 : max(1, (int) ceil($total / $pageSize));
}

/* ---------- Local libraries ---------- */
require_once __DIR__ . '/lib/Password.php';
require_once __DIR__ . '/lib/Session.php';
require_once __DIR__ . '/lib/RateLimit.php';
require_once __DIR__ . '/lib/Mail.php';

/* ---------- Database (single PDO instance) ---------- */
function db(): PDO
{
    static $pdo = null;
    if ($pdo === null) {
        $dsn = sprintf(
            'mysql:host=%s;port=%d;dbname=%s;charset=utf8mb4',
            env('DB_HOST', '127.0.0.1'),
            envInt('DB_PORT', 3306),
            env('DB_NAME')
        );
        $pdo = new PDO($dsn, env('DB_USER'), env('DB_PASSWORD'), [
            PDO::ATTR_ERRMODE            => PDO::ERRMODE_EXCEPTION,
            PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
            PDO::ATTR_EMULATE_PREPARES   => false,
        ]);
    }
    return $pdo;
}

/** Global handle so plain handler scripts can use $db directly. */
$db = null;
try {
    $db = db();
} catch (Throwable $e) {
    if (PHP_SAPI === 'cli') {
        throw $e;
    }
    apiError(503, 'database_unavailable', 'The database is unavailable. Please retry shortly.');
    exit;
}

/* ---------- Database helpers (all parameters are bound) ---------- */
function dbOne(string $sql, array $params = []): ?array
{
    $stmt = db()->prepare($sql);
    $stmt->execute($params);
    $row = $stmt->fetch();
    return $row === false ? null : $row;
}

function dbAll(string $sql, array $params = []): array
{
    $stmt = db()->prepare($sql);
    $stmt->execute($params);
    return $stmt->fetchAll();
}

function dbValue(string $sql, array $params = []): mixed
{
    $stmt = db()->prepare($sql);
    $stmt->execute($params);
    $value = $stmt->fetchColumn();
    return $value === false ? null : $value;
}

function dbExec(string $sql, array $params = []): int
{
    $stmt = db()->prepare($sql);
    $stmt->execute($params);
    return $stmt->rowCount();
}

/* ---------- Auth helpers ---------- */
function bearerToken(): ?string
{
    $header = $_SERVER['HTTP_AUTHORIZATION'] ?? $_SERVER['REDIRECT_HTTP_AUTHORIZATION'] ?? '';
    if (preg_match('/^Bearer\s+([A-Za-z0-9._~+\/=-]{20,200})$/i', trim((string) $header), $m) !== 1) {
        return null;
    }
    return $m[1];
}

function optionalUser(): ?array
{
    $token = bearerToken();
    if ($token === null) {
        return null;
    }
    return userForToken(db(), $token);
}

function requireUser(): array
{
    $user = optionalUser();
    if ($user === null) {
        apiError(401, 'auth_required', 'Please sign in to continue.');
        exit;
    }
    return $user;
}

/* ---------- Common response mappers ---------- */
function mapUser(array $row, ?string $sessionId = null): array
{
    $user = [
        'id'            => (string) $row['id'],
        'email'         => $row['email'] !== null ? (string) $row['email'] : null,
        'name'          => (string) ($row['name'] ?? ''),
        'role'          => (string) ($row['role'] ?? 'member'),
        'status'        => (string) ($row['status'] ?? 'active'),
        'avatarUrl'     => $row['avatar_url'] ?? null,
        'bio'           => $row['bio'] ?? null,
        'city'          => $row['city'] ?? null,
        'pointsBalance' => (int) ($row['points_balance'] ?? 0),
        'referralCode'  => $row['referral_code'] ?? null,
        'emailVerified' => (bool) ($row['email_verified'] ?? false),
        'createdAt'     => (string) ($row['created_at'] ?? ''),
    ];
    if ($sessionId !== null) {
        $user['sessionId'] = $sessionId;
    }
    return $user;
}

/** Load the canonical user row for the authenticated principal. */
function currentUserRow(string $userId): array
{
    $row = dbOne(
        'SELECT id, email, name, role, status, avatar_url, bio, city, points_balance,
                referral_code, email_verified, created_at
         FROM users WHERE id = ? LIMIT 1',
        [$userId]
    );
    if ($row === null) {
        apiError(401, 'auth_required', 'Please sign in to continue.');
        exit;
    }
    return $row;
}

/* ---------- Notifications ---------- */
function notify(string $userId, string $type, string $title, string $body, ?string $href = null): void
{
    $prefRow = dbOne('SELECT orders, campaigns, marketing, account FROM notification_preferences WHERE user_id = ?', [$userId]);
    $prefKey = match ($type) {
        'order' => 'orders',
        'campaign' => 'campaigns',
        'marketing' => 'marketing',
        default => 'account',
    };
    if ($prefRow !== null && (int) ($prefRow[$prefKey] ?? 1) === 0) {
        return;
    }
    dbExec(
        'INSERT INTO notifications (id, user_id, type, title, body, href, read_at, created_at)
         VALUES (?, ?, ?, ?, ?, ?, NULL, ?)',
        [newId(), $userId, $type, $title, $body, $href, nowIso()]
    );
}

function unreadNotificationCount(string $userId): int
{
    return (int) dbValue('SELECT COUNT(*) FROM notifications WHERE user_id = ? AND read_at IS NULL', [$userId]);
}

/* ---------- Points ledger (call inside an open transaction) ---------- */
function recordPoints(
    string $userId,
    int $amount,
    string $type,
    string $description,
    ?string $referenceType = null,
    ?string $referenceId = null,
    ?string $idempotencyKey = null
): int {
    if ($amount === 0) {
        apiError(500, 'server_error', 'Ledger amount must not be zero.');
        exit;
    }
    $balance = (int) dbValue('SELECT points_balance FROM users WHERE id = ? FOR UPDATE', [$userId]);
    $after = $balance + $amount;
    if ($after < 0) {
        apiError(422, 'insufficient_points', 'Not enough points for this operation.');
        exit;
    }
    dbExec('UPDATE users SET points_balance = ?, updated_at = ? WHERE id = ?', [$after, nowIso(), $userId]);
    dbExec(
        'INSERT INTO transactions
          (id, user_id, amount, type, reference_type, reference_id, description, balance_after, idempotency_key, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
        [
            newId(), $userId, $amount, $type, $referenceType, $referenceId,
            $description, $after,
            $idempotencyKey ?? ('txn_' . newId()),
            nowIso(),
        ]
    );
    return $after;
}

/* ---------- URLs ---------- */
function publicBaseUrl(): string
{
    $configured = trim((string) env('PUBLIC_BASE_URL', ''));
    if ($configured !== '') {
        return rtrim($configured, '/');
    }
    $host = (string) ($_SERVER['HTTP_HOST'] ?? 'localhost');
    return (isHttps() ? 'https://' : 'http://') . $host;
}

function absoluteUrl(?string $path): ?string
{
    if ($path === null || $path === '') {
        return null;
    }
    if (preg_match('#^https?://#i', $path) === 1) {
        return $path;
    }
    return publicBaseUrl() . '/' . ltrim($path, '/');
}
