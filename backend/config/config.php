<?php
/**
 * Bootstraps Composer autoload + .env, and exposes small env() / config() helpers.
 * Every API entry point requires this file first.
 */
declare(strict_types=1);

require_once __DIR__ . '/../vendor/autoload.php';

use Dotenv\Dotenv;

$root = dirname(__DIR__);

if (file_exists($root . '/.env')) {
    Dotenv::createImmutable($root)->safeLoad();
}

/** Read an env var with a fallback. */
function env(string $key, mixed $default = null): mixed
{
    $value = $_ENV[$key] ?? $_SERVER[$key] ?? getenv($key);
    if ($value === false || $value === null || $value === '') {
        return $default;
    }
    return $value;
}

define('PORT', (int) env('PORT', 5000));
define('APP_ENV', env('APP_ENV', 'development'));
define('IS_PRODUCTION', APP_ENV === 'production');
define('APP_URL', env('APP_URL', 'http://localhost:8000'));
define('APP_KEY', env('APP_KEY', 'insecure-dev-key-change-me'));

define('MONGODB_URI', env('MONGODB_URI', 'mongodb://127.0.0.1:27017'));
define('MONGODB_DB', env('MONGODB_DB', 'aspiring_life'));

define('JWT_SECRET', env('JWT_SECRET', APP_KEY));
define('SESSION_LIFETIME_MIN', (int) env('SESSION_LIFETIME_MIN', 120));

// WebRTC signaling service (video-signaling/server.js). Its JWT_SECRET must
// match JWT_SECRET above so it can verify the room token issued by
// backend/api/appointments/video-access.php.
define('SIGNALING_URL', env('SIGNALING_URL', 'http://localhost:4000'));


define('UPLOADS_DIR', __DIR__ . '/../uploads');
define('MAX_UPLOAD_BYTES', 5 * 1024 * 1024); // 5 MB
define('ALLOWED_UPLOAD_MIME', ['application/pdf', 'image/jpeg', 'image/png', 'image/webp']);

// PHP-level error visibility (never leak stack traces in production responses)
ini_set('display_errors', IS_PRODUCTION ? '0' : '1');
error_reporting(E_ALL);

/**
 * Absolute origin + path prefix for this deployment (e.g.
 * "http://localhost/aspiringmedinovatehealthcare"), derived from the actual
 * request rather than the static APP_URL above — correct regardless of which
 * subfolder XAMPP (or production) serves the site from. Used for links that
 * leave the app, like a meeting URL in a notification or email.
 */
/**
 * Detects 'https' vs 'http' accurately even behind Nginx/Cloudflare SSL reverse proxies.
 */
function requestScheme(): string
{
    $fwdProto = strtolower(trim((string) ($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '')));
    if ($fwdProto !== '') {
        return str_starts_with($fwdProto, 'https') ? 'https' : 'http';
    }
    if (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off') {
        return 'https';
    }
    if ((string) ($_SERVER['SERVER_PORT'] ?? '') === '443') {
        return 'https';
    }
    return 'http';
}

function siteBaseUrl(): string
{
    $scheme = requestScheme();
    $host = $_SERVER['HTTP_HOST'] ?? 'localhost';
    $uri = $_SERVER['REQUEST_URI'] ?? '';
    $root = preg_replace('#/backend/api/.*#', '', $uri);
    return $scheme . '://' . $host . $root;
}
