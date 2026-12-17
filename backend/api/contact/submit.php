<?php
declare(strict_types=1);
require_once __DIR__ . '/../_bootstrap.php';
require_once __DIR__ . '/../../models/Collections.php';

// Public endpoint (no login required — this is the public contact form).
// Body: { firstName, lastName, email, phone, country, treatment, message }

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    Response::methodNotAllowed();
}

// No login required for this form, but every visitor still gets an anonymous
// session (Auth::start() in _bootstrap.php) — so a CSRF token is available
// via GET /auth/csrf.php the same way it is for logged-in state-changing
// requests. js/api-client.js's apiFetch() fetches and attaches it automatically.
Auth::verifyCsrf();

$body = Validator::body();
Validator::required($body, ['firstName', 'email', 'phone', 'message']);

$email = strtolower(Validator::str($body, 'email'));
if (!Validator::isEmail($email)) {
    Response::error('Enter a valid email address', 422);
}

// Rate-limit by IP, not by email/identity — this endpoint has no session to key on.
RateLimiter::enforce('contact-submit:' . ($_SERVER['REMOTE_ADDR'] ?? 'unknown'), 5, 600);

$doc = [
    'first_name' => Validator::cleanStr($body, 'firstName'),
    'last_name' => Validator::cleanStr($body, 'lastName'),
    'email' => $email,
    'phone' => Validator::cleanStr($body, 'phone'),
    'country' => Validator::cleanStr($body, 'country'),
    'treatment' => Validator::cleanStr($body, 'treatment'),
    'message' => Validator::cleanStr($body, 'message'),
    'is_read' => false,
    'created_at' => new \MongoDB\BSON\UTCDateTime(),
];

if (!empty($body['doctorId']) && Validator::isMongoId($body['doctorId'])) {
    $doc['doctor_id'] = (string)$body['doctorId'];
}
if (!empty($body['doctorName'])) {
    $doc['doctor_name'] = Validator::cleanStr($body, 'doctorName');
}

$insertResult = DB::collection(Collections::CONTACT_MESSAGES)->insertOne($doc);
$inquiryId = (string)$insertResult->getInsertedId();

// Notify Admin in real-time
DB::collection(Collections::NOTIFICATIONS)->insertOne([
    'recipient_role' => 'admin',
    'recipient_id' => 'admin',
    'type' => 'inquiry_received',
    'title' => "New Consultation Inquiry: {$doc['first_name']} {$doc['last_name']}",
    'body' => "{$doc['first_name']} submitted an inquiry for {$doc['treatment']}" . (!empty($doc['doctor_name']) ? " (Requested Doctor: {$doc['doctor_name']})" : "") . ".",
    'related_id' => $inquiryId,
    'doctor_id' => $doc['doctor_id'] ?? null,
    'doctor_name' => $doc['doctor_name'] ?? null,
    'patient_name' => "{$doc['first_name']} {$doc['last_name']}",
    'is_read' => false,
    'created_at' => new \MongoDB\BSON\UTCDateTime(),
]);

ActivityLogger::log('contact_message_submitted', 'contact_messages', $inquiryId, ['email' => $email]);

Response::created(['inquiry_id' => $inquiryId], 'Your request has been submitted successfully. Our medical coordinator will contact you within 2 hours.');
