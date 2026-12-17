<?php
declare(strict_types=1);
require_once __DIR__ . '/../_bootstrap.php';
require_once __DIR__ . '/../../models/Collections.php';

// Body: { days: [{ day_of_week: 0-6, is_working, sessions: [{start,end}], slot_duration_min }] }
//
// `sessions` lets a doctor run split shifts (e.g. a morning clinic 10:00–13:00
// and an evening clinic 17:00–20:00). The legacy single-block payload
// { start_time, end_time } is still accepted and treated as one session.

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    Response::methodNotAllowed();
}

Auth::requireRole('doctor');
Auth::verifyCsrf();

$body = Validator::body();
$days = $body['days'] ?? [];
if (!is_array($days)) {
    Response::error('days must be an array', 422);
}

/**
 * Pull a clean, sorted, non-overlapping session list out of one day's payload.
 * Aborts the request (422) on a malformed or overlapping range.
 */
function cleanSessions(array $day, int $dow): array
{
    $raw = $day['sessions'] ?? null;
    if (!is_array($raw) || !$raw) {
        // Legacy shape: a single start_time/end_time pair.
        $s = $day['start_time'] ?? null;
        $e = $day['end_time'] ?? null;
        $raw = ($s && $e) ? [['start' => $s, 'end' => $e]] : [['start' => '09:00', 'end' => '17:00']];
    }

    $sessions = [];
    foreach ($raw as $item) {
        $start = is_array($item) ? trim((string) ($item['start'] ?? '')) : '';
        $end = is_array($item) ? trim((string) ($item['end'] ?? '')) : '';
        if (!preg_match('/^\d{2}:\d{2}$/', $start) || !preg_match('/^\d{2}:\d{2}$/', $end)) {
            Response::error("Day {$dow}: every session needs a valid HH:MM start and end time", 422);
        }
        if ($start >= $end) {
            Response::error("Day {$dow}: session start ({$start}) must be before its end ({$end})", 422);
        }
        $sessions[] = ['start' => $start, 'end' => $end];
    }

    usort($sessions, fn ($a, $b) => strcmp($a['start'], $b['start']));

    for ($i = 1; $i < count($sessions); $i++) {
        if ($sessions[$i]['start'] < $sessions[$i - 1]['end']) {
            Response::error("Day {$dow}: sessions overlap ({$sessions[$i - 1]['start']}–{$sessions[$i - 1]['end']} and {$sessions[$i]['start']}–{$sessions[$i]['end']})", 422);
        }
    }

    if (count($sessions) > 4) {
        Response::error("Day {$dow}: at most 4 sessions per day", 422);
    }

    return $sessions;
}

$doctorId = Auth::userId();
$col = DB::collection(Collections::SCHEDULES);

foreach ($days as $d) {
    $dow = (int) ($d['day_of_week'] ?? -1);
    if ($dow < 0 || $dow > 6) {
        continue;
    }

    $isWorking = (bool) ($d['is_working'] ?? true);
    $sessions = cleanSessions($d, $dow);
    $slotMin = max(10, min(120, (int) ($d['slot_duration_min'] ?? 30)));

    $col->updateOne(
        ['doctor_id' => $doctorId, 'day_of_week' => $dow],
        ['$set' => [
            'doctor_id' => $doctorId,
            'day_of_week' => $dow,
            'is_working' => $isWorking,
            'sessions' => $sessions,
            'slot_duration_min' => $slotMin,
            // Legacy mirror — first session start / last session end — so anything
            // still reading start_time/end_time keeps working.
            'start_time' => $sessions[0]['start'],
            'end_time' => $sessions[count($sessions) - 1]['end'],
            'updated_at' => new \MongoDB\BSON\UTCDateTime(),
        ]],
        ['upsert' => true]
    );
}

ActivityLogger::log('doctor_schedule_updated', 'schedules', $doctorId);

Response::ok([], 'Availability updated');
