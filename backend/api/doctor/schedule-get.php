<?php
declare(strict_types=1);
require_once __DIR__ . '/../_bootstrap.php';
require_once __DIR__ . '/../../models/Collections.php';
require_once __DIR__ . '/../../includes/SlotService.php';

if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
    Response::methodNotAllowed();
}

Auth::requireRole('doctor', 'admin');
$doctorId = $_GET['doctor_id'] ?? Auth::userId();
if (Auth::role() === 'doctor') {
    $doctorId = Auth::userId(); // doctors can only ever read their own schedule
}

$rows = DB::collection(Collections::SCHEDULES)->find(['doctor_id' => $doctorId])->toArray();
$byDay = [];
foreach ($rows as $r) {
    $sessions = SlotService::normalizeSessions($r);
    if (!$sessions) {
        $sessions = [['start' => '09:00', 'end' => '17:00']];
    }
    $byDay[(int) $r['day_of_week']] = [
        'is_working' => $r['is_working'] ?? true,
        'sessions' => $sessions,
        'slot_duration_min' => $r['slot_duration_min'] ?? 30,
        // Legacy fields, still returned for any older caller.
        'start_time' => $sessions[0]['start'],
        'end_time' => $sessions[count($sessions) - 1]['end'],
    ];
}

Response::ok(['schedule' => $byDay]);
