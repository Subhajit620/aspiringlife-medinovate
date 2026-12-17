<?php
declare(strict_types=1);
require_once __DIR__ . '/../_bootstrap.php';
require_once __DIR__ . '/../../models/Collections.php';
require_once __DIR__ . '/../../includes/SlotService.php';

// GET ?doctor_id=...&date=YYYY-MM-DD
// Bookable time slots for that doctor/day. Slot generation (incl. split-shift
// schedules) lives in SlotService so book.php validates against the exact same
// logic the patient sees here.

if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
    Response::methodNotAllowed();
}

$doctorId = (string) ($_GET['doctor_id'] ?? '');
$date = (string) ($_GET['date'] ?? '');

if (!Validator::isMongoId($doctorId)) {
    Response::error('Invalid doctor id', 422);
}
if (!preg_match('/^\d{4}-\d{2}-\d{2}$/', $date)) {
    Response::error('date must be YYYY-MM-DD', 422);
}

$timestamp = strtotime($date);
if ($timestamp === false || $timestamp < strtotime(date('Y-m-d'))) {
    Response::error('date must be today or in the future', 422);
}

$doctor = DB::collection(Collections::DOCTORS)->findOne(['_id' => Validator::objectId($doctorId)]);
// Must match book.php's eligibility check exactly — otherwise a patient can see
// "available" slots for a not-yet-verified doctor and then have the booking
// rejected after they've filled out the whole form.
if (!$doctor || !$doctor['is_active'] || !$doctor['is_verified']) {
    Response::notFound('Doctor not found or unavailable');
}

$result = SlotService::available($doctorId, $doctor, $date);

Response::ok([
    'date' => $result['date'],
    'slots' => $result['slots'],
    'fee' => $result['fee'],
    'slot_min' => $result['slot_min'],
    'working' => $result['working'],
    'note' => $result['note'],
]);
