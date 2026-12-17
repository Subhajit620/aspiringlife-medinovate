<?php
declare(strict_types=1);
require_once __DIR__ . '/../_bootstrap.php';
require_once __DIR__ . '/../../includes/OtpService.php';

// Patient login/registration via mobile OTP (spec: "Patient Login using
// Mobile Number + OTP"). Available now as an API; the public site's existing
// login modal still uses password auth by default so no UI changes were
// needed — wire this pair of endpoints into a UI whenever you're ready to
// add an "OTP login" tab.

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    Response::methodNotAllowed();
}

$body = Validator::body();
Validator::required($body, ['mobile']);
$mobile = preg_replace('/\D/', '', Validator::str($body, 'mobile'));

if (!Validator::isMobile($mobile)) {
    Response::error('Enter a valid mobile number', 422);
}

RateLimiter::enforce('send-otp:' . $mobile, 3, 300);

$result = OtpService::generateAndSend($mobile);

Response::ok($result, 'OTP sent' . ($result['dev_otp'] ? ' (dev mode — see data.dev_otp)' : ''));
