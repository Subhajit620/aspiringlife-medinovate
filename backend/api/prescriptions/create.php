<?php
declare(strict_types=1);
require_once __DIR__ . '/../_bootstrap.php';
require_once __DIR__ . '/../../models/Collections.php';

// Doctor-only. Body: { appointment_id, diagnosis, medicines: [{name,dosage,frequency,duration}],
//                       lab_tests: [string], advice, follow_up_date? }

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    Response::methodNotAllowed();
}

Auth::requireRole('doctor');
Auth::verifyCsrf();

$body = Validator::body();
Validator::required($body, ['appointment_id', 'diagnosis']);

$appointmentId = Validator::str($body, 'appointment_id');
$appointmentsCol = DB::collection(Collections::APPOINTMENTS);
$appt = $appointmentsCol->findOne(['appointment_id' => $appointmentId]);

if (!$appt) {
    Response::notFound('Appointment not found');
}
if ($appt['doctor_id'] !== Auth::userId()) {
    Response::forbidden('This is not your appointment');
}

$medicines = is_array($body['medicines'] ?? null) ? $body['medicines'] : [];
$cleanMedicines = array_map(fn ($m) => [
    'name' => htmlspecialchars(strip_tags((string) ($m['name'] ?? '')), ENT_QUOTES, 'UTF-8'),
    'dosage' => htmlspecialchars(strip_tags((string) ($m['dosage'] ?? '')), ENT_QUOTES, 'UTF-8'),
    'frequency' => htmlspecialchars(strip_tags((string) ($m['frequency'] ?? '')), ENT_QUOTES, 'UTF-8'),
    'duration' => htmlspecialchars(strip_tags((string) ($m['duration'] ?? '')), ENT_QUOTES, 'UTF-8'),
    'instructions' => htmlspecialchars(strip_tags((string) ($m['instructions'] ?? '')), ENT_QUOTES, 'UTF-8'),
], $medicines);

$labTests = is_array($body['lab_tests'] ?? null)
    ? array_map(fn ($t) => htmlspecialchars(strip_tags((string) $t), ENT_QUOTES, 'UTF-8'), $body['lab_tests'])
    : [];

$now = new \MongoDB\BSON\UTCDateTime();

$existing = DB::collection(Collections::PRESCRIPTIONS)->findOne(['appointment_id' => $appointmentId]);

DB::collection(Collections::PRESCRIPTIONS)->updateOne(
    ['appointment_id' => $appointmentId],
    [
        '$set' => [
            'patient_id' => $appt['patient_id'],
            'patient_name' => $appt['patient_name'] ?? 'Patient',
            'patient_age' => $appt['patient_age'] ?? ($body['patient_age'] ?? ''),
            'patient_gender' => $appt['patient_gender'] ?? ($body['patient_gender'] ?? ''),
            'doctor_id' => Auth::userId(),
            'doctor_name' => $appt['doctor_name'] ?? Auth::name(),
            'symptoms' => Validator::cleanStr($body, 'symptoms'),
            'diagnosis' => Validator::cleanStr($body, 'diagnosis'),
            'medicines' => $cleanMedicines,
            'lab_tests' => $labTests,
            'advice' => Validator::cleanStr($body, 'advice'),
            'follow_up_required' => !empty($body['follow_up_required']),
            'follow_up_date' => Validator::str($body, 'follow_up_date'),
            'updated_at' => $now,
        ],
        '$setOnInsert' => ['appointment_id' => $appointmentId, 'created_at' => $now],
    ],
    ['upsert' => true]
);


// Only notify the patient the first time — re-saving an edit shouldn't spam them again.
if (!$existing) {
    DB::collection(Collections::NOTIFICATIONS)->insertOne([
        'recipient_role' => 'patient', 'recipient_id' => $appt['patient_id'],
        'type' => 'prescription_ready', 'title' => 'Prescription ready',
        'body' => "Dr. {$appt['doctor_name']} added a prescription for your {$appt['appointment_date']} consultation.",
        'related_id' => $appointmentId, 'is_read' => false,
        'created_at' => $now,
    ]);
}

ActivityLogger::log($existing ? 'prescription_updated' : 'prescription_created', 'prescriptions', $appointmentId);

Response::ok([], $existing ? 'Prescription updated' : 'Prescription saved');
