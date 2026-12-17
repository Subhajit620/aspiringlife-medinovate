<?php
declare(strict_types=1);

require_once is_file(__DIR__ . '/../config/database.php')
    ? __DIR__ . '/../config/database.php'
    : __DIR__ . '/../config/database.recover.php';
require_once __DIR__ . '/../models/Collections.php';

/**
 * The one place that turns a doctor's weekly schedule into bookable time slots.
 *
 * Used by:
 *   - /api/doctors/slots.php        (what the patient sees)
 *   - /api/appointments/book.php    (validate the slot the patient picked is real + free)
 *   - /api/appointments/update-status.php (same, for reschedule)
 *
 * A weekly schedule doc (collection `schedules`, one per doctor per day_of_week) looks like:
 *   { doctor_id, day_of_week: 0-6, is_working: bool,
 *     sessions: [ { start: "HH:MM", end: "HH:MM" }, ... ],   // split shifts (morning + evening)
 *     slot_duration_min: int,
 *     start_time, end_time }                                  // legacy mirror (first/last session)
 *
 * Older docs only have start_time/end_time — those are read as a single session so nothing
 * booked before this upgrade breaks.
 */
final class SlotService
{
    private const DEFAULT_START = '09:00';
    private const DEFAULT_END = '17:00';
    private const DEFAULT_SLOT_MIN = 30;

    /**
     * The doctor's effective plan for one calendar date.
     * @return array{working: bool, sessions: list<array{start: string, end: string}>, slot_min: int, note: ?string}
     */
    public static function resolveDay(string $doctorId, string $date): array
    {
        $ts = strtotime($date);
        $dayOfWeek = $ts !== false ? (int) date('w', $ts) : 1;

        $schedule = DB::collection(Collections::SCHEDULES)->findOne([
            'doctor_id' => $doctorId,
            'day_of_week' => $dayOfWeek,
        ]);

        if (!$schedule) {
            return [
                'working' => true,
                'sessions' => [['start' => self::DEFAULT_START, 'end' => self::DEFAULT_END]],
                'slot_min' => self::DEFAULT_SLOT_MIN,
                'note' => null,
            ];
        }

        if (!($schedule['is_working'] ?? true)) {
            return ['working' => false, 'sessions' => [], 'slot_min' => self::DEFAULT_SLOT_MIN, 'note' => 'Doctor is off on this day'];
        }

        $sessions = self::normalizeSessions($schedule);
        if (!$sessions) {
            return ['working' => false, 'sessions' => [], 'slot_min' => self::DEFAULT_SLOT_MIN, 'note' => 'No working hours set for this day'];
        }

        $slotMin = (int) ($schedule['slot_duration_min'] ?? self::DEFAULT_SLOT_MIN);
        $slotMin = max(10, min(120, $slotMin));

        return ['working' => true, 'sessions' => $sessions, 'slot_min' => $slotMin, 'note' => null];
    }

    /**
     * Pull sessions from a schedule doc, tolerating both the new `sessions` array
     * and the legacy `start_time`/`end_time` pair. Invalid entries are dropped.
     * @return list<array{start: string, end: string}>
     */
    public static function normalizeSessions(array $schedule): array
    {
        $raw = $schedule['sessions'] ?? null;
        if (!is_array($raw) || !$raw) {
            $start = $schedule['start_time'] ?? null;
            $end = $schedule['end_time'] ?? null;
            $raw = ($start && $end) ? [['start' => $start, 'end' => $end]] : [];
        }

        $clean = [];
        foreach ($raw as $s) {
            $start = is_array($s) ? (string) ($s['start'] ?? '') : '';
            $end = is_array($s) ? (string) ($s['end'] ?? '') : '';
            if (preg_match('/^\d{2}:\d{2}$/', $start) && preg_match('/^\d{2}:\d{2}$/', $end) && $start < $end) {
                $clean[] = ['start' => $start, 'end' => $end];
            }
        }

        usort($clean, fn ($a, $b) => strcmp($a['start'], $b['start']));
        return $clean;
    }

    /**
     * Flatten sessions into concrete slot start times, e.g. ['10:00','10:30','17:00','17:30'].
     * @param list<array{start: string, end: string}> $sessions
     * @return list<string>
     */
    public static function buildSlots(array $sessions, int $slotMin): array
    {
        $slotMin = max(5, $slotMin);
        $slots = [];
        foreach ($sessions as $session) {
            [$sh, $sm] = array_map('intval', explode(':', $session['start']));
            [$eh, $em] = array_map('intval', explode(':', $session['end']));
            $cursor = $sh * 60 + $sm;
            $end = $eh * 60 + $em;
            while ($cursor < $end) {
                $slots[] = sprintf('%02d:%02d', intdiv($cursor, 60), $cursor % 60);
                $cursor += $slotMin;
            }
        }
        // De-dupe in case sessions were mis-configured to overlap, keep chronological order.
        $slots = array_values(array_unique($slots));
        sort($slots);
        return $slots;
    }

    /**
     * Bookable slots for a doctor on a date: everything they offer minus what's already
     * taken (pending/accepted). rejected/cancelled/completed free the slot up again.
     * @return array{date: string, working: bool, note: ?string, slot_min: int, slots: list<string>, fee: float}
     */
    public static function available(string $doctorId, array $doctor, string $date): array
    {
        $plan = self::resolveDay($doctorId, $date);
        $fee = (float) ($doctor['consultation_fee'] ?? 0);

        if (!$plan['working']) {
            return ['date' => $date, 'working' => false, 'note' => $plan['note'], 'slot_min' => $plan['slot_min'], 'slots' => [], 'fee' => $fee];
        }

        $all = self::buildSlots($plan['sessions'], $plan['slot_min']);

        $booked = DB::collection(Collections::APPOINTMENTS)->find(
            [
                'doctor_id' => $doctorId,
                'appointment_date' => $date,
                'status' => ['$in' => ['pending', 'accepted']],
                'slot_locked' => ['$ne' => false],
            ],
            ['projection' => ['time_slot' => 1]]
        )->toArray();
        $bookedSlots = array_map(static fn ($a) => (string) ($a['time_slot'] ?? ''), $booked);

        $slots = array_values(array_diff($all, $bookedSlots));

        return [
            'date' => $date,
            'working' => true,
            'note' => $slots ? null : ($all ? 'Fully booked on this day' : $plan['note']),
            'slot_min' => $plan['slot_min'],
            'slots' => $slots,
            'fee' => $fee,
        ];
    }

    /**
     * Is $slot a real slot this doctor offers on $date? (Ignores whether it's already
     * booked — the caller's clash check / unique index handles that.) Used to reject
     * hand-crafted booking requests with arbitrary time strings or out-of-hours times.
     */
    public static function offers(string $doctorId, string $date, string $slot): bool
    {
        $plan = self::resolveDay($doctorId, $date);
        if (!$plan['working']) {
            return false;
        }
        return in_array($slot, self::buildSlots($plan['sessions'], $plan['slot_min']), true);
    }
}
