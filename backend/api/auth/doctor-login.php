<?php
declare(strict_types=1);
require_once __DIR__ . '/../_bootstrap.php';
require_once __DIR__ . '/../../models/Collections.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    Response::methodNotAllowed();
}

$body = Validator::body();
Validator::required($body, ['mobile', 'password']);

$mobile = preg_replace('/\D/', '', Validator::str($body, 'mobile'));
$password = (string) ($body['password'] ?? '');

if (!Validator::isMobile($mobile)) {
    Response::error('Enter a valid mobile number', 422);
}

RateLimiter::enforce('doctor-login:' . $mobile, 5, 300);

$doctor = DB::collection(Collections::DOCTORS)->findOne(['mobile' => $mobile]);

if (!$doctor || empty($doctor['password_hash']) || !Auth::verifyPassword($password, (string) $doctor['password_hash'])) {
    ActivityLogger::log('doctor_login_failed', 'doctors', '', ['mobile' => $mobile]);
    Response::error('Invalid mobile number or password', 401);
}

if (!$doctor['is_active']) {
    Response::forbidden('Your account has been deactivated by the admin. Please contact support.');
}

RateLimiter::reset('doctor-login:' . $mobile);
Auth::login('doctor', (string) $doctor['_id'], ['name' => $doctor['name']]);
ActivityLogger::log('doctor_login', 'doctors', (string) $doctor['_id']);

Response::ok([
    'name' => $doctor['name'],
    'role' => 'doctor',
    'is_verified' => $doctor['is_verified'],
    'csrf_token' => Auth::csrfToken(),
], 'Welcome back, ' . $doctor['name']);
