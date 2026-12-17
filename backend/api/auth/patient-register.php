<?php
declare(strict_types=1);
require_once __DIR__ . '/../_bootstrap.php';
require_once __DIR__ . '/../../models/Collections.php';

// Kept response-shape-compatible with the existing index.html register form
// (js/auth.js expects {success, message}) — no front-end change required.

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    Response::methodNotAllowed();
}

$body = Validator::body();
Validator::required($body, ['name', 'mobile', 'password']);

$name = Validator::cleanStr($body, 'name');
$mobileRaw = Validator::str($body, 'mobile');
$password = (string) ($body['password'] ?? '');
$promo = Validator::bool($body, 'promo', false);

if (strlen($name) < 2) {
    Response::error('Name must be at least 2 characters', 422);
}

$isEmail = Validator::isEmail($mobileRaw);
$mobile = $isEmail ? strtolower($mobileRaw) : preg_replace('/\D/', '', $mobileRaw);

if (!$isEmail && !Validator::isMobile($mobile)) {
    Response::error('Enter a valid phone number or email address', 422);
}

if (strlen($password) < 8 || !preg_match('/[A-Z]/', $password) || !preg_match('/[0-9]/', $password) || !preg_match('/[^A-Za-z0-9]/', $password)) {
    Response::error('Password must be 8+ characters with an uppercase letter, a number and a symbol', 422);
}

RateLimiter::enforce('register:' . $mobile, 5, 600);

$patients = DB::collection(Collections::PATIENTS);
if ($patients->findOne(['mobile' => $mobile])) {
    Response::error('An account already exists for this ' . ($isEmail ? 'email' : 'mobile number') . '. Please log in instead.', 409);
}

try {
    $patients->insertOne([
        'name' => $name,
        'mobile' => $mobile,
        'is_email_login' => $isEmail,
        'password_hash' => Auth::hashPassword($password),
        'promo_opt_in' => $promo,
        'has_profile' => false,
        'created_at' => new \MongoDB\BSON\UTCDateTime(),
    ]);
} catch (\MongoDB\Driver\Exception\BulkWriteException $e) {
    // The findOne() above is a fast pre-check, not the real guarantee — the
    // unique index on patients.mobile (models/Collections.php) is what
    // actually prevents two concurrent registrations for the same
    // mobile/email from both succeeding.
    if ($e->getCode() === 11000) {
        Response::error('An account already exists for this ' . ($isEmail ? 'email' : 'mobile number') . '. Please log in instead.', 409);
    }
    throw $e;
}

ActivityLogger::log('patient_register', 'patients', '', ['mobile' => $mobile]);

Response::created([], 'Account created! You can now log in.');
