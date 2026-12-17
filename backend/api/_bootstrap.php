<?php
declare(strict_types=1);

/**
 * Every file under /backend/api/ starts with:
 *   require __DIR__ . '/../_bootstrap.php';
 * (adjust the relative depth for files nested one level deeper).
 */

require_once __DIR__ . '/../config/config.php';
// Never print PHP notices/warnings/deprecations into JSON API responses (they
// corrupt JSON.parse on the client); keep full logging to the PHP error log.
ini_set('display_errors', '0');
ini_set('log_errors', '1');
// database.php has intermittently gone missing on this box (a stale file lock
// leaves it "delete-pending" so it disappears from the folder). Fall back to
// the recovery copy so the API keeps serving until it's put back.
require_once is_file(__DIR__ . '/../config/database.php')
    ? __DIR__ . '/../config/database.php'
    : __DIR__ . '/../config/database.recover.php';
require_once __DIR__ . '/../includes/Response.php';
require_once __DIR__ . '/../includes/Validator.php';
require_once __DIR__ . '/../includes/Auth.php';
require_once __DIR__ . '/../includes/RateLimiter.php';
require_once __DIR__ . '/../includes/ActivityLogger.php';

Auth::start();

header('X-Content-Type-Options: nosniff');
header('X-Frame-Options: DENY');
header('Referrer-Policy: strict-origin-when-cross-origin');

// The front-end is served from the same origin as this API (see /README-BACKEND.md
// for local dev — both behind one PHP server). Same-origin requests don't need
// CORS headers at all; this just allows local development where the static
// site and PHP might run on different ports, without opening the API to the
// whole internet.
$allowedOrigins = array_filter(array_map('trim', explode(',', (string) env('CORS_ORIGINS', APP_URL))));
$origin = $_SERVER['HTTP_ORIGIN'] ?? '';
if ($origin && in_array($origin, $allowedOrigins, true)) {
    header('Access-Control-Allow-Origin: ' . $origin);
    header('Access-Control-Allow-Credentials: true');
    header('Access-Control-Allow-Headers: Content-Type, X-CSRF-Token');
    header('Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS');
}

if (($_SERVER['REQUEST_METHOD'] ?? '') === 'OPTIONS') {
    http_response_code(204);
    exit;
}

set_exception_handler(function (Throwable $e): void {
    error_log('[Unhandled] ' . $e->getMessage() . ' in ' . $e->getFile() . ':' . $e->getLine());
    Response::serverError();
});
