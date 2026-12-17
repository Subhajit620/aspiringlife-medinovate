<?php
declare(strict_types=1);
require_once __DIR__ . '/../_bootstrap.php';
require_once __DIR__ . '/../../models/Collections.php';
require_once __DIR__ . '/../../includes/UploadHandler.php';
require_once __DIR__ . '/../../includes/Mailer.php';
require_once __DIR__ . '/../../includes/SlotService.php';

// multipart/form-data POST (so the optional report upload works in the same
// request): doctor_id, type, appointment_date, time_slot, patient_name,
// patient_mobile, patient_email?, health_problem, report? (file)

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    Response::methodNotAllowed();
}

Auth::requireRole('patient');
Auth::verifyCsrf();

$data = $_POST; // multipart form fields land here (not php://input)
Validator::required($data, ['doctor_id', 'type', 'appointment_date', 'time_slot', 'patient_name', 'patient_mobile', 'health_problem']);

$doctorId = (string) $data['doctor_id'];
if (!Validator::isMongoId($doctorId)) {
    Response::error('Invalid doctor id', 422);
}

$type = (string) $data['type'];
if (!in_array($type, ['physical', 'online', 'emergency'], true)) {
    Response::error('type must be physical, online or emergency', 422);
}

$date = (string) $data['appointment_date'];
if (!preg_match('/^\d{4}-\d{2}-\d{2}$/', $date)) {
    Response::error('appointment_date must be YYYY-MM-DD', 422);
}
if (strtotime($date) < strtotime(date('Y-m-d'))) {
    Response::error('appointment_date must be today or in the future', 422);
}

$timeSlot = htmlspecialchars(strip_tags((string) $data['time_slot']), ENT_QUOTES, 'UTF-8');
$patientName = htmlspecialchars(strip_tags((string) $data['patient_name']), ENT_QUOTES, 'UTF-8');
$patientMobile = preg_replace('/\D/', '', (string) $data['patient_mobile']);
$patientEmail = isset($data['patient_email']) ? htmlspecialchars(strip_tags((string) $data['patient_email']), ENT_QUOTES, 'UTF-8') : '';
$healthProblem = htmlspecialchars(strip_tags((string) $data['health_problem']), ENT_QUOTES, 'UTF-8');

$doctorsCol = DB::collection(Collections::DOCTORS);
$doctor = $doctorsCol->findOne(['_id' => Validator::objectId($doctorId)]);
if (!$doctor || !$doctor['is_active'] || !$doctor['is_verified']) {
    Response::error('This doctor is not currently available for booking', 422);
}

$appointmentsCol = DB::collection(Collections::APPOINTMENTS);

// The slot must be a real one this doctor offers that day (matches what
// /doctors/slots.php showed the patient). Emergencies are squeezed in outside
// the published grid, so they skip this check.
if ($type !== 'emergency' && !SlotService::offers($doctorId, $date, $timeSlot)) {
    Response::error("That time isn't available with this doctor — please pick one of the listed slots.", 422);
}

// Fast, friendly pre-check that the slot is still free. The bullet-proof guard
// under real concurrency is the uniq_active_doctor_slot index (see
// models/Collections.php) — the E11000 catch below is what actually holds.
$clash = $appointmentsCol->findOne([
    'doctor_id' => $doctorId,
    'appointment_date' => $date,
    'time_slot' => $timeSlot,
    'status' => ['$in' => ['pending', 'accepted']],
    'slot_locked' => ['$ne' => false],
]);
if ($clash && $type !== 'emergency') {
    Response::error('That time slot was just booked by someone else — please pick another.', 409);
}

$reportPath = UploadHandler::store('report', 'reports');

// Count only live bookings so cancelled/rejected requests don't inflate the queue.
$queueNumber = $appointmentsCol->countDocuments([
    'doctor_id' => $doctorId,
    'appointment_date' => $date,
    'status' => ['$in' => ['pending', 'accepted']],
]) + 1;
$appointmentId = 'APT-' . date('Ymd') . '-' . strtoupper(substr(bin2hex(random_bytes(3)), 0, 5));

$department = null;
if (!empty($doctor['department_id'])) {
    $deptIdStr = (string) $doctor['department_id'];
    $deptFilter = Validator::isMongoId($deptIdStr) ? ['_id' => Validator::objectId($deptIdStr)] : ['slug' => $deptIdStr];
    $department = DB::collection(Collections::DEPARTMENTS)->findOne($deptFilter);
}

$appointmentDoc = [
    'appointment_id' => $appointmentId,
    'queue_number' => $queueNumber,
    'patient_id' => Auth::userId(),
    'patient_name' => $patientName,
    'patient_mobile' => $patientMobile,
    'patient_email' => $patientEmail,
    'doctor_id' => $doctorId,
    'doctor_name' => $doctor['name'],
    'department_id' => $doctor['department_id'] ?? null,
    'department_name' => $department['name'] ?? null,
    'specialization' => $doctor['specialization'],
    'type' => $type,
    'appointment_date' => $date,
    'time_slot' => $timeSlot,
    // Emergencies are fitted in on top of the schedule, so they don't reserve a
    // slot — only slot_locked:true appointments are held to the unique
    // doctor+date+slot index (see models/Collections.php).
    'slot_locked' => $type !== 'emergency',
    'health_problem' => $healthProblem,
    'report_path' => $reportPath,
    'fee' => $doctor['consultation_fee'] ?? 0,
    'status' => 'pending',
    'created_at' => new \MongoDB\BSON\UTCDateTime(),
    'updated_at' => new \MongoDB\BSON\UTCDateTime(),
];

try {
    $appointmentsCol->insertOne($appointmentDoc);
} catch (\MongoDB\Driver\Exception\BulkWriteException $e) {
    // Real safety net for the race the pre-check above can't fully close:
    // the uniq_active_doctor_slot index (see models/Collections.php) rejects
    // this at the database level if someone else's booking landed first.
    if ($e->getCode() === 11000) {
        Response::error('That time slot was just booked by someone else — please pick another.', 409);
    }
    throw $e;
}

DB::collection(Collections::NOTIFICATIONS)->insertMany([
    [
        'recipient_role' => 'doctor', 'recipient_id' => $doctorId,
        'type' => 'appointment_booked', 'title' => 'New appointment request',
        'body' => "{$patientName} requested a {$type} consultation on {$date} at {$timeSlot}.",
        'related_id' => $appointmentId, 'doctor_id' => $doctorId, 'doctor_name' => $doctor['name'], 'is_read' => false,
        'created_at' => new \MongoDB\BSON\UTCDateTime(),
    ],
    [
        'recipient_role' => 'patient', 'recipient_id' => Auth::userId(),
        'type' => 'appointment_booked', 'title' => 'Appointment requested',
        'body' => "Your request with {$doctor['name']} on {$date} at {$timeSlot} is pending confirmation.",
        'related_id' => $appointmentId, 'doctor_id' => $doctorId, 'doctor_name' => $doctor['name'], 'is_read' => false,
        'created_at' => new \MongoDB\BSON\UTCDateTime(),
    ],
    [
        'recipient_role' => 'admin', 'recipient_id' => 'admin',
        'type' => 'appointment_booked', 'title' => "New {$type} booking: {$patientName}",
        'body' => "{$patientName} booked a {$type} consultation with {$doctor['name']} on {$date} ({$timeSlot}).",
        'related_id' => $appointmentId, 'doctor_id' => $doctorId, 'doctor_name' => $doctor['name'],
        'patient_name' => $patientName, 'appointment_date' => $date, 'time_slot' => $timeSlot, 'type' => $type,
        'is_read' => false,
        'created_at' => new \MongoDB\BSON\UTCDateTime(),
    ],
]);

ActivityLogger::log('appointment_booked', 'appointments', $appointmentId, ['doctor_id' => $doctorId]);

$fee = (float) ($doctor['consultation_fee'] ?? 0);
if ($patientEmail) {
    Mailer::send($patientEmail, $patientName, "Appointment Requested — {$appointmentId}", "
        <h2>Appointment Requested</h2>
        <p>Hi {$patientName}, your request has been sent to <strong>{$doctor['name']}</strong>.</p>
        <ul>
            <li><strong>Appointment ID:</strong> {$appointmentId}</li>
            <li><strong>Queue No.:</strong> {$queueNumber}</li>
            <li><strong>Date:</strong> {$date} at {$timeSlot}</li>
            <li><strong>Type:</strong> " . ucfirst($type) . "</li>
            <li><strong>Fee:</strong> ₹{$fee}</li>
        </ul>
        <p>You'll get another email once the doctor confirms.</p>
    ");
}

Response::created([
    'appointment_id' => $appointmentId,
    'queue_number' => $queueNumber,
    'fee' => $fee,
    'status' => 'pending',
], 'Appointment requested — waiting for doctor confirmation');
