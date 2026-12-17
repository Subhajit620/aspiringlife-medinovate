<?php
declare(strict_types=1);
require_once __DIR__ . '/../_bootstrap.php';
require_once __DIR__ . '/../../models/Collections.php';

// GET — patients see their own, doctors see ones they wrote, admin sees all.
// Optional: ?appointment_id=

if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
    Response::methodNotAllowed();
}

Auth::requireRole('patient', 'doctor', 'admin');

$filter = [];
if (Auth::role() === 'patient') {
    $filter['patient_id'] = Auth::userId();
} elseif (Auth::role() === 'doctor') {
    $filter['doctor_id'] = Auth::userId();
}
if (!empty($_GET['appointment_id'])) {
    $filter['appointment_id'] = (string) $_GET['appointment_id'];
}

$cursor = DB::collection(Collections::PRESCRIPTIONS)->find($filter, ['sort' => ['created_at' => -1]]);

$out = array_map(function ($p) {
    $p['id'] = (string) $p['_id'];
    unset($p['_id']);
    $p['created_at'] = isset($p['created_at']) ? $p['created_at']->toDateTime()->format(DATE_ATOM) : null;
    $p['updated_at'] = isset($p['updated_at']) ? $p['updated_at']->toDateTime()->format(DATE_ATOM) : null;
    return $p;
}, $cursor->toArray());

Response::ok(['prescriptions' => $out]);
