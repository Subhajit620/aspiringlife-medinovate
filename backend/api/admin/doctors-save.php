<?php
declare(strict_types=1);
require_once __DIR__ . '/../_bootstrap.php';
require_once __DIR__ . '/../../models/Collections.php';

// Admin-only. POST without "id" -> create a doctor account.
// POST with "id" -> update that doctor's profile fields.

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    Response::methodNotAllowed();
}

Auth::requireRole('admin');
Auth::verifyCsrf();

$body = Validator::body();
$doctorsCol = DB::collection(Collections::DOCTORS);
$id = Validator::str($body, 'id');

$fields = [
    'name' => Validator::cleanStr($body, 'name'),
    'qualification' => Validator::cleanStr($body, 'qualification'),
    'specialization' => Validator::cleanStr($body, 'specialization'),
    'hospital' => Validator::cleanStr($body, 'hospital'),
    'city' => Validator::cleanStr($body, 'city'),
    'experience_years' => Validator::int($body, 'experience_years'),
    'consultation_fee' => Validator::float($body, 'consultation_fee'),
];
if (!empty($body['department_id']) && Validator::isMongoId($body['department_id'])) {
    $fields['department_id'] = $body['department_id'];
}
if (!empty($body['specialization_id']) && Validator::isMongoId($body['specialization_id'])) {
    $fields['specialization_id'] = $body['specialization_id'];
}

if ($id !== '') {
    // ── Update ──────────────────────────────────────────────────────────
    $updateData = [];
    foreach (['name', 'qualification', 'specialization', 'hospital', 'city'] as $k) {
        if (array_key_exists($k, $body) && $fields[$k] !== '') {
            $updateData[$k] = $fields[$k];
        }
    }
    if (array_key_exists('experience_years', $body) && is_numeric($body['experience_years'])) {
        $updateData['experience_years'] = max(0, (int) $body['experience_years']);
    }
    if (array_key_exists('consultation_fee', $body) && is_numeric($body['consultation_fee'])) {
        $updateData['consultation_fee'] = max(0.0, (float) $body['consultation_fee']);
    }
    if (isset($fields['department_id'])) {
        $updateData['department_id'] = $fields['department_id'];
    }
    if (isset($fields['specialization_id'])) {
        $updateData['specialization_id'] = $fields['specialization_id'];
    }
    if (!empty($body['new_password'])) {
        $newPass = (string)$body['new_password'];
        if (strlen($newPass) >= 6) {
            $updateData['password_hash'] = Auth::hashPassword($newPass);
        }
    }
    $updateData['updated_at'] = new \MongoDB\BSON\UTCDateTime();
    $result = $doctorsCol->updateOne(['_id' => Validator::objectId($id)], ['$set' => $updateData]);
    if ($result->getMatchedCount() === 0) {
        Response::notFound('Doctor not found');
    }
    $logMeta = $updateData;
    unset($logMeta['password_hash'], $logMeta['updated_at']);
    ActivityLogger::log('doctor_updated', 'doctors', $id, $logMeta);
    Response::ok(['id' => $id], 'Doctor updated successfully');
}

// ── Create ──────────────────────────────────────────────────────────────
Validator::required($body, ['name', 'mobile', 'password', 'specialization', 'hospital', 'city']);

$mobile = preg_replace('/\D/', '', Validator::str($body, 'mobile'));
if (!Validator::isMobile($mobile)) {
    Response::error('Enter a valid mobile number', 422);
}
if ($doctorsCol->findOne(['mobile' => $mobile])) {
    Response::error('A doctor with this mobile number already exists', 409);
}

$password = (string) ($body['password'] ?? '');
if (strlen($password) < 8) {
    Response::error('Password must be at least 8 characters', 422);
}

try {
    $insert = $doctorsCol->insertOne(array_merge($fields, [
        'mobile' => $mobile,
        'password_hash' => Auth::hashPassword($password),
        'rating' => 0,
        'review_count' => 0,
        'featured' => false,
        'is_verified' => false, // admin must explicitly verify — see doctors-status.php
        'is_active' => true,
        'created_at' => new \MongoDB\BSON\UTCDateTime(),
    ]));
} catch (\MongoDB\Driver\Exception\BulkWriteException $e) {
    // Same race as patient-register.php — the findOne() above is a fast
    // pre-check, the unique index on doctors.mobile is the real guarantee.
    if ($e->getCode() === 11000) {
        Response::error('A doctor with this mobile number already exists', 409);
    }
    throw $e;
}

$newId = (string) $insert->getInsertedId();
ActivityLogger::log('doctor_created', 'doctors', $newId, ['mobile' => $mobile]);

Response::created(['id' => $newId], 'Doctor account created — pending verification');
