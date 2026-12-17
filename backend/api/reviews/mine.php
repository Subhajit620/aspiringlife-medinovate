<?php
declare(strict_types=1);
require_once __DIR__ . '/../_bootstrap.php';
require_once __DIR__ . '/../../models/Collections.php';

// GET — just the appointment_ids this patient has already reviewed, so the
// dashboard can hide "Leave a review" for those without a second round-trip.

if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
    Response::methodNotAllowed();
}

Auth::requireRole('patient');

$reviewed = DB::collection(Collections::REVIEWS)->find(
    ['patient_id' => Auth::userId()],
    ['projection' => ['appointment_id' => 1]]
)->toArray();

Response::ok(['reviewed_appointment_ids' => array_column($reviewed, 'appointment_id')]);
