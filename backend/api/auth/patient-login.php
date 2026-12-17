<?php
declare(strict_types=1);
require_once __DIR__ . '/../_bootstrap.php';
require_once __DIR__ . '/../../models/Collections.php';

// Response shape matches what js/auth.js already expects from the old
// Apps Script endpoint: {success, message, name, hasProfile}.

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    Response::methodNotAllowed();
}

$body = Validator::body();
Validator::required($body, ['mobile', 'password']);

$mobileRaw = Validator::str($body, 'mobile');
$password = (string) ($body['password'] ?? '');
$mobile = Validator::isEmail($mobileRaw) ? strtolower($mobileRaw) : preg_replace('/\D/', '', $mobileRaw);

RateLimiter::enforce('patient-login:' . $mobile, 8, 300);

$patient = DB::collection(Collections::PATIENTS)->findOne(['mobile' => $mobile]);

if (!$patient || empty($patient['password_hash']) || !Auth::verifyPassword($password, (string) $patient['password_hash'])) {
    ActivityLogger::log('patient_login_failed', 'patients', '', ['mobile' => $mobile]);
    Response::json(['success' => false, 'message' => 'Invalid mobile/email or password'], 401);
}

RateLimiter::reset('patient-login:' . $mobile);
Auth::login('patient', (string) $patient['_id'], ['name' => $patient['name']]);
ActivityLogger::log('patient_login', 'patients', (string) $patient['_id']);

Response::json([
    'success' => true,
    'message' => 'Login successful',
    'name' => $patient['name'],
    'hasProfile' => (bool) ($patient['has_profile'] ?? false),
    'csrf_token' => Auth::csrfToken(),
], 200);
