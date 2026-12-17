<?php
declare(strict_types=1);
require_once __DIR__ . '/../_bootstrap.php';
require_once __DIR__ . '/../../models/Collections.php';
require_once __DIR__ . '/../../includes/Mailer.php';
require_once __DIR__ . '/../../includes/SlotService.php';

// Body: { appointment_id, action: accept|reject|cancel|reschedule|complete, [date, time_slot, note] }
// Who can do what:
//   doctor: accept, reject, complete, reschedule
//   patient: cancel (their own), reschedule (their own, while still pending)
//   admin: any of the above

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    Response::methodNotAllowed();
}

Auth::requireRole('patient', 'doctor', 'admin');
Auth::verifyCsrf();

$body = Validator::body();
Validator::required($body, ['appointment_id', 'action']);
$appointmentId = Validator::str($body, 'appointment_id');
$action = Validator::str($body, 'action');

$col = DB::collection(Collections::APPOINTMENTS);
$appt = $col->findOne(['appointment_id' => $appointmentId]);
if (!$appt) {
    Response::notFound('Appointment not found');
}

$role = Auth::role();
$isOwnerPatient = $role === 'patient' && $appt['patient_id'] === Auth::userId();
$isOwnerDoctor = $role === 'doctor' && $appt['doctor_id'] === Auth::userId();
$isAdmin = $role === 'admin';

$allowedByRole = [
    'accept' => $isOwnerDoctor || $isAdmin,
    'reject' => $isOwnerDoctor || $isAdmin,
    'complete' => $isOwnerDoctor || $isAdmin,
    'cancel' => $isOwnerPatient || $isOwnerDoctor || $isAdmin,
    'reschedule' => $isOwnerPatient || $isOwnerDoctor || $isAdmin,
];

if (!array_key_exists($action, $allowedByRole)) {
    Response::error('Unknown action', 422);
}
if (!$allowedByRole[$action]) {
    Response::forbidden('You cannot perform this action on this appointment');
}
if (in_array($appt['status'], ['completed', 'cancelled', 'rejected'], true) && $action !== 'reschedule') {
    Response::error("This appointment is already {$appt['status']} and can't be changed", 422);
}

$set = ['updated_at' => new \MongoDB\BSON\UTCDateTime()];
$notifyMessage = '';

switch ($action) {
    case 'accept':
        $set['status'] = 'accepted';
        $notifyMessage = "Dr. {$appt['doctor_name']} confirmed your appointment on {$appt['appointment_date']} at {$appt['time_slot']}.";
        break;
    case 'reject':
        $set['status'] = 'rejected';
        $set['reject_reason'] = Validator::cleanStr($body, 'note');
        $notifyMessage = "Your appointment request with Dr. {$appt['doctor_name']} was declined.";
        break;
    case 'cancel':
        $set['status'] = 'cancelled';
        $set['cancel_reason'] = Validator::cleanStr($body, 'note');
        $notifyMessage = "The appointment on {$appt['appointment_date']} at {$appt['time_slot']} was cancelled.";
        break;
    case 'complete':
        $set['status'] = 'completed';
        $notifyMessage = 'Your consultation has been marked complete.';
        break;
    case 'reschedule':
        Validator::required($body, ['date', 'time_slot']);
        $newDate = Validator::str($body, 'date');
        $newSlot = Validator::cleanStr($body, 'time_slot');
        if (!preg_match('/^\d{4}-\d{2}-\d{2}$/', $newDate)) {
            Response::error('date must be YYYY-MM-DD', 422);
        }
        if (strtotime($newDate) < strtotime(date('Y-m-d'))) {
            Response::error('New date must be today or in the future', 422);
        }
        // The new time must be a real slot the doctor offers (emergencies excepted —
        // they were fitted in outside the grid to begin with).
        if (($appt['type'] ?? '') !== 'emergency' && !SlotService::offers($appt['doctor_id'], $newDate, $newSlot)) {
            Response::error("That time isn't in the doctor's schedule — pick one of the available slots.", 422);
        }
        $clash = $col->findOne([
            'appointment_id' => ['$ne' => $appointmentId],
            'doctor_id' => $appt['doctor_id'],
            'appointment_date' => $newDate,
            'time_slot' => $newSlot,
            'status' => ['$in' => ['pending', 'accepted']],
            'slot_locked' => ['$ne' => false],
        ]);
        if ($clash) {
            Response::error('That slot is already taken — pick another time.', 409);
        }
        $set['appointment_date'] = $newDate;
        $set['time_slot'] = $newSlot;
        $set['slot_locked'] = ($appt['type'] ?? '') !== 'emergency';
        $set['status'] = 'pending'; // re-confirms the loop: doctor must accept the new slot
        $notifyMessage = "Appointment rescheduled to {$newDate} at {$newSlot} — awaiting confirmation.";
        break;
}

try {
    $col->updateOne(['appointment_id' => $appointmentId], ['$set' => $set]);
} catch (\MongoDB\Driver\Exception\BulkWriteException $e) {
    // Same DB-level safety net as book.php — see uniq_active_doctor_slot in models/Collections.php.
    if ($e->getCode() === 11000) {
        Response::error('That slot was just taken by someone else — pick another time.', 409);
    }
    throw $e;
}

DB::collection(Collections::NOTIFICATIONS)->insertMany([
    ['recipient_role' => 'patient', 'recipient_id' => $appt['patient_id'], 'type' => "appointment_{$action}", 'title' => 'Appointment update', 'body' => $notifyMessage, 'related_id' => $appointmentId, 'is_read' => false, 'created_at' => new \MongoDB\BSON\UTCDateTime()],
    ['recipient_role' => 'doctor', 'recipient_id' => $appt['doctor_id'], 'type' => "appointment_{$action}", 'title' => 'Appointment update', 'body' => $notifyMessage, 'related_id' => $appointmentId, 'is_read' => false, 'created_at' => new \MongoDB\BSON\UTCDateTime()],
]);

if (!empty($appt['patient_email'])) {
    Mailer::send($appt['patient_email'], $appt['patient_name'], "Appointment {$appointmentId} update", "<p>{$notifyMessage}</p>");
}

ActivityLogger::log("appointment_{$action}", 'appointments', $appointmentId);

Response::ok(['appointment_id' => $appointmentId, 'status' => $set['status']], 'Appointment updated');
