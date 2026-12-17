<?php
declare(strict_types=1);
require_once __DIR__ . '/../_bootstrap.php';
require_once __DIR__ . '/../../models/Collections.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    Response::methodNotAllowed();
}

$body = Validator::body();
Validator::required($body, ['username', 'password']);

// Stored under the historical `email` field/index (models/Collections.php),
// but treated as a plain username now — no email-shape requirement.
$username = strtolower(trim(Validator::str($body, 'username')));
$password = (string) ($body['password'] ?? '');

RateLimiter::enforce('admin-login:' . $username, 5, 300);

$admin = DB::collection(Collections::ADMINS)->findOne([
    '$or' => [
        ['email' => $username],
        ['email' => $username . '@gmail.com'],
        ['name' => $username]
    ]
]);

if (!$admin || empty($admin['password_hash']) || !Auth::verifyPassword($password, (string) $admin['password_hash'])) {
    ActivityLogger::log('admin_login_failed', 'admins', '', ['username' => $username]);
    Response::error('Invalid email/username or password', 401);
}


RateLimiter::reset('admin-login:' . $username);
Auth::login('admin', (string) $admin['_id'], ['name' => $admin['name']]);
ActivityLogger::log('admin_login', 'admins', (string) $admin['_id']);

Response::ok([
    'name' => $admin['name'],
    'role' => 'admin',
    'csrf_token' => Auth::csrfToken(),
], 'Welcome back, ' . $admin['name']);
