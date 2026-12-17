<?php
declare(strict_types=1);
require_once __DIR__ . '/../_bootstrap.php';
require_once __DIR__ . '/../../models/Collections.php';

// GET — combines standalone uploads (medical_records collection) with any
// report a patient attached while booking an appointment, into one list so
// "Medical Records" reads as a single place instead of two.

if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
    Response::methodNotAllowed();
}

Auth::requireRole('patient');
$patientId = Auth::userId();

$standalone = DB::collection(Collections::MEDICAL_RECORDS)
    ->find(['patient_id' => $patientId], ['sort' => ['created_at' => -1]])
    ->toArray();

$records = array_map(fn ($r) => [
    'id' => (string) $r['_id'],
    'label' => $r['label'] ?? 'Uploaded document',
    'file_path' => $r['file_path'],
    'source' => 'upload',
    'created_at' => isset($r['created_at']) ? $r['created_at']->toDateTime()->format(DATE_ATOM) : null,
], $standalone);

$appointmentsWithReports = DB::collection(Collections::APPOINTMENTS)->find(
    ['patient_id' => $patientId, 'report_path' => ['$ne' => null]],
    ['sort' => ['created_at' => -1], 'projection' => ['report_path' => 1, 'doctor_name' => 1, 'appointment_date' => 1, 'created_at' => 1, 'appointment_id' => 1]]
)->toArray();

foreach ($appointmentsWithReports as $a) {
    if (empty($a['report_path'])) {
        continue;
    }
    $records[] = [
        'id' => $a['appointment_id'],
        'label' => "Report shared with Dr. {$a['doctor_name']} ({$a['appointment_date']})",
        'file_path' => $a['report_path'],
        'source' => 'appointment',
        'created_at' => isset($a['created_at']) ? $a['created_at']->toDateTime()->format(DATE_ATOM) : null,
    ];
}

usort($records, fn ($a, $b) => strcmp($b['created_at'] ?? '', $a['created_at'] ?? ''));

Response::ok(['records' => $records]);
