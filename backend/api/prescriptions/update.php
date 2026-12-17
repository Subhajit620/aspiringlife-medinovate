<?php
declare(strict_types=1);
require_once __DIR__ . '/../_bootstrap.php';
require_once __DIR__ . '/../../models/Collections.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    Response::methodNotAllowed();
}

Auth::requireRole('doctor', 'admin');
Auth::verifyCsrf();

$body = Validator::body();
Validator::required($body, ['appointment_id', 'diagnosis']);

$appointmentId = trim(Validator::str($body, 'appointment_id'));
$existing = DB::collection(Collections::PRESCRIPTIONS)->findOne(['appointment_id' => $appointmentId]);
if (!$existing) {
    Response::notFound('Prescription not found');
}
if (Auth::role() === 'doctor' && ($existing['doctor_id'] ?? '') !== Auth::userId()) {
    Response::forbidden('You can only update your own prescriptions');
}

$diagnosis = Validator::cleanStr($body, 'diagnosis');
$symptoms = Validator::cleanStr($body, 'symptoms');
$advice = Validator::cleanStr($body, 'advice');
$rawMedicines = is_array($body['medicines'] ?? null) ? $body['medicines'] : [];
$medicines = array_map(fn ($m) => [
    'name' => htmlspecialchars(strip_tags((string) ($m['name'] ?? '')), ENT_QUOTES, 'UTF-8'),
    'dosage' => htmlspecialchars(strip_tags((string) ($m['dosage'] ?? '')), ENT_QUOTES, 'UTF-8'),
    'frequency' => htmlspecialchars(strip_tags((string) ($m['frequency'] ?? '')), ENT_QUOTES, 'UTF-8'),
    'duration' => htmlspecialchars(strip_tags((string) ($m['duration'] ?? '')), ENT_QUOTES, 'UTF-8'),
    'instructions' => htmlspecialchars(strip_tags((string) ($m['instructions'] ?? '')), ENT_QUOTES, 'UTF-8'),
], $rawMedicines);
$followUpReq = !empty($body['follow_up_required']);
$followUpDate = Validator::cleanStr($body, 'follow_up_date');

$now = new \MongoDB\BSON\UTCDateTime();

$res = DB::collection(Collections::PRESCRIPTIONS)->updateOne(
    ['appointment_id' => $appointmentId],
    ['$set' => [
        'diagnosis' => $diagnosis,
        'symptoms' => $symptoms,
        'advice' => $advice,
        'medicines' => $medicines,
        'follow_up_required' => $followUpReq,
        'follow_up_date' => $followUpDate,
        'updated_at' => $now,
    ]]
);

ActivityLogger::log('prescription_updated', 'prescriptions', $appointmentId);
Response::ok(['updated' => true], 'Prescription updated successfully.');