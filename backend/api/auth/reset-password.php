<?php
declare(strict_types=1);
require_once __DIR__ . '/../_bootstrap.php';
require_once __DIR__ . '/../../includes/OtpService.php';
require_once __DIR__ . '/../../models/Collections.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    Response::methodNotAllowed();
}

$body = Validator::body();
Validator::required($body, ['identifier', 'role', 'otp', 'new_password']);

$identifier = trim((string)($body['identifier'] ?? ''));
$role = strtolower(trim((string)($body['role'] ?? 'patient')));
$otp = trim((string)($body['otp'] ?? ''));
$newPassword = (string)($body['new_password'] ?? '');

if (!in_array($role, ['patient', 'doctor', 'admin'], true)) {
    Response::error('Invalid user role', 422);
}

if ($role === 'admin') {
    $identifier = strtolower($identifier);
} else {
    $identifier = Validator::isEmail($identifier) ? strtolower($identifier) : preg_replace('/\D/', '', $identifier);
}

if (strlen($newPassword) < 6) {
    Response::error('New password must be at least 6 characters', 422);
}

if (!OtpService::verify($identifier, $otp)) {
    Response::error('Invalid or expired OTP code. Please request a new one.', 401);
}

$hash = Auth::hashPassword($newPassword);
$now = new \MongoDB\BSON\UTCDateTime();

if ($role === 'patient') {
    $res = DB::collection(Collections::PATIENTS)->updateOne(
        ['$or' => [['mobile' => $identifier], ['email' => $identifier]]],
        ['$set' => ['password_hash' => $hash, 'updated_at' => $now]]
    );
} elseif ($role === 'doctor') {
    $res = DB::collection(Collections::DOCTORS)->updateOne(
        ['$or' => [['mobile' => $identifier], ['email' => $identifier]]],
        ['$set' => ['password_hash' => $hash, 'updated_at' => $now]]
    );
} elseif ($role === 'admin') {
    $res = DB::collection(Collections::ADMINS)->updateOne(
        ['$or' => [['email' => $identifier], ['name' => $identifier]]],
        ['$set' => ['password_hash' => $hash, 'updated_at' => $now]]
    );
}

// Clean up OTP record
DB::collection('otp_codes')->deleteOne(['mobile' => $identifier]);
RateLimiter::reset('forgot-pw:' . $identifier);

Response::ok(['updated' => true], 'Password has been successfully reset. You can now log in.');