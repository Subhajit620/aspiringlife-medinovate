<?php
declare(strict_types=1);
require_once __DIR__ . '/../_bootstrap.php';
require_once __DIR__ . '/../../models/Collections.php';

// GET — role-aware: patients see their own bookings, doctors see their own
// patient list, admins see everything (optionally filtered).
// Optional query params: status, date (YYYY-MM-DD), scope=today|upcoming|completed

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
// admin: no identity filter, sees all

if (!empty($_GET['status'])) {
    $filter['status'] = (string) $_GET['status'];
}
if (!empty($_GET['date'])) {
    $filter['appointment_date'] = (string) $_GET['date'];
}

$today = date('Y-m-d');
switch ($_GET['scope'] ?? '') {
    case 'today':
        $filter['appointment_date'] = $today;
        $filter['status'] = ['$in' => ['pending', 'accepted']];
        break;
    case 'upcoming':
        $filter['appointment_date'] = ['$gte' => $today];
        $filter['status'] = ['$in' => ['pending', 'accepted']];
        break;
    case 'completed':
        $filter['status'] = 'completed';
        break;
}

$page = max(1, (int) ($_GET['page'] ?? 1));
$limit = min(100, max(1, (int) ($_GET['limit'] ?? 25)));

$cursor = DB::collection(Collections::APPOINTMENTS)->find($filter, [
    'sort' => ['appointment_date' => -1, 'time_slot' => 1],
    'skip' => ($page - 1) * $limit,
    'limit' => $limit,
]);

$appointments = array_map(function ($a) {
    $a['id'] = (string) $a['_id'];
    unset($a['_id']);
    $a['created_at'] = isset($a['created_at']) ? $a['created_at']->toDateTime()->format(DATE_ATOM) : null;
    $a['updated_at'] = isset($a['updated_at']) ? $a['updated_at']->toDateTime()->format(DATE_ATOM) : null;
    return $a;
}, $cursor->toArray());

// So the UI never links to a prescription that doesn't exist yet (patient side)
// and can label the doctor's button "Add" vs "Edit" without a second round-trip.
if ($appointments) {
    $ids = array_column($appointments, 'appointment_id');
    $withRx = DB::collection(Collections::PRESCRIPTIONS)->distinct('appointment_id', ['appointment_id' => ['$in' => $ids]]);
    $withRx = array_flip($withRx);
    foreach ($appointments as &$a) {
        $a['has_prescription'] = isset($withRx[$a['appointment_id']]);
    }
    unset($a);
}

$total = DB::collection(Collections::APPOINTMENTS)->countDocuments($filter);

Response::ok([
    'appointments' => $appointments,
    'page' => $page,
    'total' => $total,
    'total_pages' => (int) ceil($total / $limit),
]);
