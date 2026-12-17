<?php
declare(strict_types=1);

// Fall back to the recovery copy if database.php is missing (see _bootstrap.php).
require_once is_file(__DIR__ . '/../config/database.php')
    ? __DIR__ . '/../config/database.php'
    : __DIR__ . '/../config/database.recover.php';

/**
 * Collection name registry + index definitions.
 *
 * Kept intentionally as one place per the spec's Mongo collection list —
 * `database/migrate.php` calls ensureIndexes() once during setup.
 */
final class Collections
{
    public const ADMINS = 'admins';
    public const DOCTORS = 'doctors';
    public const PATIENTS = 'patients';
    public const DEPARTMENTS = 'departments';
    public const SPECIALIZATIONS = 'specializations';
    public const APPOINTMENTS = 'appointments';
    public const SCHEDULES = 'schedules';
    public const PRESCRIPTIONS = 'prescriptions';
    public const MEDICAL_RECORDS = 'medical_records';
    public const VIDEO_SESSIONS = 'video_sessions';
    public const NOTIFICATIONS = 'notifications';
    public const PAYMENTS = 'payments';
    public const REVIEWS = 'reviews';
    public const ACTIVITY_LOGS = 'activity_logs';
    public const SETTINGS = 'settings';
    public const OTP_CODES = 'otp_codes';
    public const RATE_LIMITS = 'rate_limits';
    public const CONTACT_MESSAGES = 'contact_messages';
    public const FAMILY_MEMBERS = 'family_members';
    public const BLOGS = 'blogs';

    public static function ensureIndexes(): array
    {
        $log = [];
        $db = DB::db();

        $index = function (string $collection, array $indexes) use ($db, &$log) {
            $db->selectCollection($collection)->createIndexes($indexes);
            $log[] = "{$collection}: " . count($indexes) . ' index(es) ensured';
        };

        $index(self::ADMINS, [
            ['key' => ['email' => 1], 'unique' => true, 'name' => 'uniq_email'],
        ]);

        $index(self::DOCTORS, [
            ['key' => ['mobile' => 1], 'unique' => true, 'name' => 'uniq_mobile'],
            ['key' => ['department_id' => 1], 'name' => 'by_department'],
            ['key' => ['specialization_id' => 1], 'name' => 'by_specialization'],
            ['key' => ['city' => 1], 'name' => 'by_city'],
            ['key' => ['is_verified' => 1, 'is_active' => 1], 'name' => 'by_status'],
            ['key' => ['name' => 'text', 'hospital' => 'text', 'specialization' => 'text'], 'name' => 'search_text'],
        ]);

        $index(self::PATIENTS, [
            ['key' => ['mobile' => 1], 'unique' => true, 'name' => 'uniq_mobile'],
        ]);

        $index(self::DEPARTMENTS, [
            ['key' => ['slug' => 1], 'unique' => true, 'name' => 'uniq_slug'],
        ]);

        $index(self::SPECIALIZATIONS, [
            ['key' => ['slug' => 1], 'unique' => true, 'name' => 'uniq_slug'],
            ['key' => ['department_id' => 1], 'name' => 'by_department'],
        ]);

        $index(self::APPOINTMENTS, [
            ['key' => ['patient_id' => 1, 'created_at' => -1], 'name' => 'by_patient'],
            ['key' => ['doctor_id' => 1, 'appointment_date' => 1], 'name' => 'by_doctor_date'],
            ['key' => ['status' => 1], 'name' => 'by_status'],
            ['key' => ['appointment_id' => 1], 'unique' => true, 'name' => 'uniq_appointment_id'],
            // Belt-and-braces against the classic check-then-act race: two
            // concurrent bookings (or a reschedule landing on an already-taken
            // slot) both pass the app-level "is this slot free?" read before
            // either has written. The pre-check in book.php/update-status.php
            // gives a fast, friendly error in the common case; THIS index is
            // what actually makes double-booking impossible under real
            // concurrent load, by rejecting the second write at the DB level.
            //
            // slot_locked scopes the guarantee to appointments that actually
            // reserve a numbered slot. Emergency ("Urgent") bookings are fitted
            // in on top of the schedule with slot_locked:false, so they sit
            // outside this index and never collide. If you change this filter,
            // update database/migrate.php (it drops + rebuilds the index when
            // the definition drifts) and re-run it.
            [
                'key' => ['doctor_id' => 1, 'appointment_date' => 1, 'time_slot' => 1],
                'unique' => true,
                'partialFilterExpression' => ['status' => ['$in' => ['pending', 'accepted']], 'slot_locked' => true],
                'name' => 'uniq_active_doctor_slot',
            ],
        ]);

        $index(self::SCHEDULES, [
            ['key' => ['doctor_id' => 1, 'day_of_week' => 1], 'unique' => true, 'name' => 'uniq_doctor_day'],
        ]);

        $index(self::PRESCRIPTIONS, [
            // Unique: one prescription document per appointment, kept current via
            // upsert in prescriptions/create.php (edits overwrite, never duplicate).
            ['key' => ['appointment_id' => 1], 'unique' => true, 'name' => 'uniq_appointment_id'],
            ['key' => ['patient_id' => 1, 'created_at' => -1], 'name' => 'by_patient'],
        ]);

        $index(self::MEDICAL_RECORDS, [
            ['key' => ['patient_id' => 1, 'created_at' => -1], 'name' => 'by_patient'],
        ]);

        $index(self::VIDEO_SESSIONS, [
            ['key' => ['appointment_id' => 1], 'unique' => true, 'name' => 'uniq_appointment'],
            ['key' => ['room_id' => 1], 'unique' => true, 'name' => 'uniq_room'],
        ]);

        $index(self::NOTIFICATIONS, [
            ['key' => ['recipient_role' => 1, 'recipient_id' => 1, 'created_at' => -1], 'name' => 'by_recipient'],
            ['key' => ['is_read' => 1], 'name' => 'by_read'],
        ]);

        $index(self::PAYMENTS, [
            ['key' => ['appointment_id' => 1], 'name' => 'by_appointment'],
            ['key' => ['status' => 1], 'name' => 'by_status'],
        ]);

        $index(self::REVIEWS, [
            ['key' => ['doctor_id' => 1, 'created_at' => -1], 'name' => 'by_doctor'],
        ]);

        $index(self::ACTIVITY_LOGS, [
            ['key' => ['created_at' => -1], 'name' => 'by_time'],
            ['key' => ['actor_role' => 1, 'actor_id' => 1], 'name' => 'by_actor'],
        ]);

        $index(self::OTP_CODES, [
            ['key' => ['mobile' => 1], 'unique' => true, 'name' => 'uniq_mobile'],
            ['key' => ['expires_at' => 1], 'expireAfterSeconds' => 0, 'name' => 'ttl_expiry'],
        ]);

        $index(self::RATE_LIMITS, [
            ['key' => ['key' => 1], 'name' => 'by_key'],
            ['key' => ['at' => 1], 'expireAfterSeconds' => 900, 'name' => 'ttl_15min'],
        ]);

        $index(self::CONTACT_MESSAGES, [
            ['key' => ['created_at' => -1], 'name' => 'by_time'],
            ['key' => ['is_read' => 1], 'name' => 'by_read'],
        ]);

        $index(self::FAMILY_MEMBERS, [
            ['key' => ['patient_id' => 1], 'name' => 'by_patient'],
        ]);

        $index(self::BLOGS, [
            ['key' => ['slug' => 1], 'unique' => true, 'name' => 'uniq_slug'],
            ['key' => ['status' => 1, 'published_at' => -1], 'name' => 'by_status_published'],
            ['key' => ['category' => 1], 'name' => 'by_category'],
            ['key' => ['title' => 'text', 'excerpt' => 'text', 'content' => 'text', 'meta_keywords' => 'text'], 'name' => 'search_blog_text'],
        ]);

        return $log;
    }
}
