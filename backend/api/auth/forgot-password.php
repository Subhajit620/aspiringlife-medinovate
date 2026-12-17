<?php
declare(strict_types=1);
require_once __DIR__ . '/../_bootstrap.php';
require_once __DIR__ . '/../../includes/OtpService.php';
require_once __DIR__ . '/../../models/Collections.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    Response::methodNotAllowed();
}

$body = Validator::body();
Validator::required($body, ['identifier', 'role']);

$identifier = trim((string)($body['identifier'] ?? ''));
$role = strtolower(trim((string)($body['role'] ?? 'patient')));

if (!in_array($role, ['patient', 'doctor', 'admin'], true)) {
    Response::error('Invalid user role', 422);
}

$targetCol = null;
$userDoc = null;
$cleanId = $identifier;

if ($role === 'patient') {
    $cleanId = Validator::isEmail($identifier) ? strtolower($identifier) : preg_replace('/\D/', '', $identifier);
    $targetCol = DB::collection(Collections::PATIENTS);
    $userDoc = $targetCol->findOne(['$or' => [['mobile' => $cleanId], ['email' => $cleanId]]]);
} elseif ($role === 'doctor') {
    $cleanId = Validator::isEmail($identifier) ? strtolower($identifier) : preg_replace('/\D/', '', $identifier);
    $targetCol = DB::collection(Collections::DOCTORS);
    $userDoc = $targetCol->findOne(['$or' => [['mobile' => $cleanId], ['email' => $cleanId]]]);
} elseif ($role === 'admin') {
    $cleanId = strtolower($identifier);
    $targetCol = DB::collection(Collections::ADMINS);
    $userDoc = $targetCol->findOne(['$or' => [['email' => $cleanId], ['name' => $cleanId]]]);
}

if (!$userDoc) {
    Response::notFound('No active account found with the provided details');
}

RateLimiter::enforce('forgot-pw:' . $cleanId, 4, 300);

$otpResult = OtpService::generateAndSend($cleanId);
ActivityLogger::log('forgot_password_requested', $role . 's', (string)$userDoc['_id'], ['identifier' => $cleanId]);

Response::ok([
    'sent' => true,
    'identifier' => $cleanId,
    'role' => $role,
    'expires_in' => $otpResult['expires_in'],
    'dev_otp' => $otpResult['dev_otp'],
], 'Password reset code has been sent.');