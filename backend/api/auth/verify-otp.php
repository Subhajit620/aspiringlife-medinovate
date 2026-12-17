<?php
declare(strict_types=1);
require_once __DIR__ . '/../_bootstrap.php';
require_once __DIR__ . '/../../includes/OtpService.php';
require_once __DIR__ . '/../../models/Collections.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    Response::methodNotAllowed();
}

$body = Validator::body();
Validator::required($body, ['mobile', 'code']);
$mobile = preg_replace('/\D/', '', Validator::str($body, 'mobile'));
$code = Validator::str($body, 'code');

RateLimiter::enforce('verify-otp:' . $mobile, 8, 300);

if (!OtpService::verify($mobile, $code)) {
    Response::error('Invalid or expired OTP', 401);
}

$patients = DB::collection(Collections::PATIENTS);
$patient = $patients->findOne(['mobile' => $mobile]);

if (!$patient) {
    // First time via OTP — create a bare account (no password; OTP-only login).
    $insert = $patients->insertOne([
        'name' => 'Patient',
        'mobile' => $mobile,
        'is_email_login' => false,
        'password_hash' => null,
        'has_profile' => false,
        'created_at' => new \MongoDB\BSON\UTCDateTime(),
    ]);
    $patientId = (string) $insert->getInsertedId();
    $name = 'Patient';
    $hasProfile = false;
} else {
    $patientId = (string) $patient['_id'];
    $name = $patient['name'];
    $hasProfile = (bool) ($patient['has_profile'] ?? false);
}

Auth::login('patient', $patientId, ['name' => $name]);
ActivityLogger::log('patient_otp_login', 'patients', $patientId);

Response::ok([
    'name' => $name,
    'hasProfile' => $hasProfile,
    'csrf_token' => Auth::csrfToken(),
], 'Logged in');
