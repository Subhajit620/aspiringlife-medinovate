<?php
declare(strict_types=1);
require_once __DIR__ . '/../_bootstrap.php';
require_once __DIR__ . '/../../models/Collections.php';

if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
    Response::methodNotAllowed();
}

Auth::requireRole('admin');

$doctors = DB::collection(Collections::DOCTORS);
$patients = DB::collection(Collections::PATIENTS);
$appointments = DB::collection(Collections::APPOINTMENTS);
$payments = DB::collection(Collections::PAYMENTS);

$totalDoctors = $doctors->countDocuments();
$pendingVerification = $doctors->countDocuments(['is_verified' => false]);
$totalPatients = $patients->countDocuments();
$totalAppointments = $appointments->countDocuments();
$onlineConsultations = $appointments->countDocuments(['type' => 'online']);
$pendingAppointments = $appointments->countDocuments(['status' => 'pending']);
$cancelledAppointments = $appointments->countDocuments(['status' => 'cancelled']);

$revenueAgg = $payments->aggregate([
    ['$match' => ['status' => 'paid']],
    ['$group' => ['_id' => null, 'total' => ['$sum' => '$amount']]],
])->toArray();
$revenue = $revenueAgg[0]['total'] ?? 0;

// Daily bookings, last 14 days
$since = new \MongoDB\BSON\UTCDateTime((time() - 14 * 86400) * 1000);
$dailyAgg = $appointments->aggregate([
    ['$match' => ['created_at' => ['$gte' => $since]]],
    ['$group' => [
        '_id' => ['$dateToString' => ['format' => '%Y-%m-%d', 'date' => '$created_at']],
        'count' => ['$sum' => 1],
    ]],
    ['$sort' => ['_id' => 1]],
])->toArray();
$daily = array_map(fn ($d) => ['date' => $d['_id'], 'count' => $d['count']], $dailyAgg);

// Top doctors by appointment count
$topDoctorsAgg = $appointments->aggregate([
    ['$group' => ['_id' => '$doctor_id', 'count' => ['$sum' => 1]]],
    ['$sort' => ['count' => -1]],
    ['$limit' => 5],
])->toArray();
$topDoctors = [];
foreach ($topDoctorsAgg as $row) {
    if (!Validator::isMongoId((string) $row['_id'])) {
        continue;
    }
    $doc = $doctors->findOne(['_id' => new \MongoDB\BSON\ObjectId($row['_id'])], ['projection' => ['name' => 1]]);
    $topDoctors[] = ['name' => $doc['name'] ?? 'Unknown', 'appointments' => $row['count']];
}

// Department-wise appointment counts
$deptAgg = $appointments->aggregate([
    ['$group' => ['_id' => '$department_name', 'count' => ['$sum' => 1]]],
    ['$sort' => ['count' => -1]],
])->toArray();
$byDepartment = array_map(fn ($d) => ['department' => $d['_id'] ?? 'Unspecified', 'count' => $d['count']], $deptAgg);

Response::ok([
    'total_doctors' => $totalDoctors,
    'pending_doctor_verification' => $pendingVerification,
    'total_patients' => $totalPatients,
    'total_appointments' => $totalAppointments,
    'online_consultations' => $onlineConsultations,
    'pending_appointments' => $pendingAppointments,
    'cancelled_appointments' => $cancelledAppointments,
    'revenue' => $revenue,
    'daily_bookings' => $daily,
    'top_doctors' => $topDoctors,
    'by_department' => $byDepartment,
]);
