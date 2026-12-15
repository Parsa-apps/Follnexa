<?php
declare(strict_types=1);

/**
 * Follnexa custom backend bootstrap (PHP 8.3+).
 *
 * Loads environment, establishes a single PDO connection to MariaDB/MySQL,
 * and provides JSON envelope helpers. No secrets are stored in this file;
 * all configuration comes from environment variables (see .env.example).
 */

if (php_sapi_name() !== 'cli' && php_sapi_name() !== 'cli-server') {
    if (ini_get('session.use_cookies') === '1' || session_status() === PHP_SESSION_ACTIVE) {
        // We manage our own bearer tokens; PHP sessions are not used by the API.
        session_start(['cookie_secure' => true, 'cookie_httponly' => true, 'cookie_samesite' => 'Lax']);
    }
}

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

function envRequired(string $key): string
{
    $value = env($key);
    if ($value === null || $value === '') {
        throw new RuntimeException("Missing required environment variable: $key");
    }
    return (string) $value;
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
    jsonResponse($data, $status);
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
    if ($origins === ['*'] || $origin === '') {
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
function enforceHttps(): void
{
    if ((string) env('APP_ENV', 'production') === 'production') {
        $https = (isset($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off' && $_SERVER['HTTPS'] !== '0')
            || (isset($_SERVER['HTTP_X_FORWARDED_PROTO']) && $_SERVER['HTTP_X_FORWARDED_PROTO'] === 'https');
        if (!$https) {
            apiError(426, 'https_required', 'HTTPS is required.');
            exit;
        }
    }
}

/* ---------- Request body ---------- */
function jsonBody(): array
{
    $raw = file_get_contents('php://input');
    if ($raw === false || $raw === '') {
        return [];
    }
    $data = json_decode($raw, true);
    return is_array($data) ? $data : [];
}

/* ---------- Local libraries ---------- */
require __DIR__ . '/lib/Password.php';
require __DIR__ . '/lib/Session.php';
require __DIR__ . '/lib/RateLimit.php';
require __DIR__ . '/lib/Mail.php';

/* ---------- Database (single PDO instance) ---------- */
$db = null;

function db(): PDO
{
    global $db;
    if ($db === null) {
        $dsn = sprintf(
            'mysql:host=%s;port=%d;dbname=%s;charset=utf8mb4',
            env('DB_HOST', '127.0.0.1'),
            (int) env('DB_PORT', 3306),
            env('DB_NAME')
        );
        $options = [
            PDO::ATTR_ERRMODE            => PDO::ERRMODE_EXCEPTION,
            PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
            PDO::ATTR_EMULATE_PREPARES   => false,
        ];
        $db = new PDO($dsn, env('DB_USER'), env('DB_PASSWORD'), $options);
    }
    return $db;
}
