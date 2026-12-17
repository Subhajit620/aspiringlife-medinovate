<?php
declare(strict_types=1);
require_once __DIR__ . '/../_bootstrap.php';
require_once __DIR__ . '/../../models/Collections.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    Response::methodNotAllowed();
}

Auth::requireRole('doctor');
Auth::verifyCsrf();

$body = Validator::body();
$doctorId = Auth::userId();
$now = new \MongoDB\BSON\UTCDateTime();

$updates = [
    'updated_at' => $now,
];

if (isset($body['specialization'])) $updates['specialization'] = Validator::str($body, 'specialization');
if (isset($body['hospital'])) $updates['hospital'] = Validator::str($body, 'hospital');
if (isset($body['city'])) $updates['city'] = Validator::str($body, 'city');
if (isset($body['qualification'])) $updates['qualification'] = Validator::str($body, 'qualification');
if (isset($body['consultation_fee'])) $updates['consultation_fee'] = max(0, (int)$body['consultation_fee']);
if (isset($body['video_fee'])) $updates['video_fee'] = max(0, (int)$body['video_fee']);
if (isset($body['experience_years'])) $updates['experience_years'] = max(0, (int)$body['experience_years']);

DB::collection(Collections::DOCTORS)->updateOne(
    ['_id' => Validator::objectId($doctorId)],
    ['$set' => $updates]
);

ActivityLogger::log('doctor_profile_updated', 'doctors', $doctorId);
Response::ok(['updated' => true], 'Doctor profile updated successfully.');