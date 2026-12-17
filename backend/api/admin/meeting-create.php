<?php
declare(strict_types=1);
require_once __DIR__ . '/../_bootstrap.php';
require_once __DIR__ . '/../../models/Collections.php';
require_once __DIR__ . '/../../includes/Mailer.php';

// Admin-only: schedules a video consultation between a contact-form inquiry
// and a doctor, then notifies both dashboards (in-app notification) and
// emails the patient the join link.
//
// Body: { inquiry_id, doctor_id, appointment_date, time_slot, fee? }
//
// Contact-form inquiries are anonymous (no login required to submit one), so
// there may be no patient account to attach this to yet. If none matches the
// inquiry's phone/email, one is created on the spot (random password, mailed
// to the patient) so "appears on their dashboard" is true for every inquiry,
// not just ones from people who happened to register first.

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    Response::methodNotAllowed();
}

Auth::requireRole('admin');
Auth::verifyCsrf();

$body = Validator::body();
Validator::required($body, ['inquiry_id', 'doctor_id', 'appointment_date', 'time_slot']);

$inquiryId = Validator::str($body, 'inquiry_id');
$appointmentsCol = DB::collection(Collections::APPOINTMENTS);
$inquiriesCol = DB::collection(Collections::CONTACT_MESSAGES);

$existingAppt = null;
$inquiry = null;

// 1. Check if inquiry_id is an appointment_id (e.g. APT-...) or appointment ObjectId
if (Validator::isMongoId($inquiryId)) {
    $existingAppt = $appointmentsCol->findOne(['_id' => Validator::objectId($inquiryId)]);
}
if (!$existingAppt) {
    $existingAppt = $appointmentsCol->findOne(['appointment_id' => $inquiryId]);
}

// 2. If not an appointment, check contact_messages
if (!$existingAppt) {
    if (Validator::isMongoId($inquiryId)) {
        $inquiry = $inquiriesCol->findOne(['_id' => Validator::objectId($inquiryId)]);
    }
}

if (!$existingAppt && !$inquiry) {
    Response::notFound('Booking or inquiry not found for ID: ' . $inquiryId);
}

$doctorId = Validator::str($body, 'doctor_id');
if (!Validator::isMongoId($doctorId)) {
    Response::error('Invalid doctor id', 422);
}

// Strict business logic: If a specific doctor was selected, enforce doctor lock
$targetDoctorId = $existingAppt['doctor_id'] ?? $inquiry['doctor_id'] ?? null;
$targetDoctorName = $existingAppt['doctor_name'] ?? $inquiry['doctor_name'] ?? 'Assigned Doctor';
if (!empty($targetDoctorId) && (string)$targetDoctorId !== $doctorId) {
    Response::error('This meeting can only be scheduled with the doctor chosen by the user (' . $targetDoctorName . ').', 422);
}

$doctor = DB::collection(Collections::DOCTORS)->findOne(['_id' => Validator::objectId($doctorId)]);
if (!$doctor || !$doctor['is_active'] || !$doctor['is_verified']) {
    Response::error('This doctor is not currently available for booking', 422);
}

$date = Validator::str($body, 'appointment_date');
if (!preg_match('/^\d{4}-\d{2}-\d{2}$/', $date)) {
    Response::error('appointment_date must be YYYY-MM-DD', 422);
}
$timeSlot = htmlspecialchars(strip_tags(Validator::str($body, 'time_slot')), ENT_QUOTES, 'UTF-8');
$fee = isset($body['fee']) && $body['fee'] !== '' ? Validator::float($body, 'fee') : (float) ($doctor['consultation_fee'] ?? 0);

$whenText = date('d M Y', strtotime($date)) . ' at ' . $timeSlot;
$doctorDisplay = preg_match('/^dr\.?\s/i', $doctor['name']) ? $doctor['name'] : ('Dr. ' . $doctor['name']);

// ── Branch A: If updating an existing appointment booking ──────────────
if ($existingAppt) {
    $appointmentId = $existingAppt['appointment_id'];
    $patientId = (string)($existingAppt['patient_id'] ?? '');
    $patientName = $existingAppt['patient_name'] ?? 'Patient';
    $patientEmail = $existingAppt['patient_email'] ?? '';

    $meetingUrl = siteBaseUrl() . '/video-call.html?appointment=' . urlencode($appointmentId) . '&doctor=' . urlencode($doctor['name']);

    try {
        $appointmentsCol->updateOne(
            ['appointment_id' => $appointmentId],
            ['$set' => [
                'meeting_url' => $meetingUrl,
                'status' => 'accepted',
                'appointment_date' => $date,
                'time_slot' => $timeSlot,
                'slot_locked' => true,
                'fee' => $fee,
                'updated_at' => new \MongoDB\BSON\UTCDateTime(),
            ]]
        );
    } catch (\MongoDB\Driver\Exception\BulkWriteException $e) {
        if ($e->getCode() === 11000) {
            Response::error('That doctor already has an appointment at that date/time — please pick another slot.', 409);
        }
        throw $e;
    }

    DB::collection(Collections::NOTIFICATIONS)->insertMany([
        [
            'recipient_role' => 'patient', 'recipient_id' => $patientId,
            'type' => 'meeting_scheduled', 'title' => 'Video consultation link generated',
            'body' => htmlspecialchars($doctorDisplay, ENT_QUOTES, 'UTF-8') . ' — ' . htmlspecialchars($whenText, ENT_QUOTES, 'UTF-8')
                . '. <a href="' . htmlspecialchars($meetingUrl, ENT_QUOTES, 'UTF-8') . '">Join the meeting</a>',
            'related_id' => $appointmentId, 'is_read' => false,
            'created_at' => new \MongoDB\BSON\UTCDateTime(),
        ],
        [
            'recipient_role' => 'doctor', 'recipient_id' => $doctorId,
            'type' => 'meeting_scheduled', 'title' => 'Video meeting scheduled by admin',
            'body' => 'With ' . htmlspecialchars($patientName, ENT_QUOTES, 'UTF-8') . ' — ' . htmlspecialchars($whenText, ENT_QUOTES, 'UTF-8')
                . '. <a href="' . htmlspecialchars($meetingUrl, ENT_QUOTES, 'UTF-8') . '">Join the meeting</a>',
            'related_id' => $appointmentId, 'is_read' => false,
            'created_at' => new \MongoDB\BSON\UTCDateTime(),
        ],
    ]);

    $emailSent = false;
    if (!empty($patientEmail)) {
        $emailBody = "
            <h2>Your video consultation is scheduled</h2>
            <p>Hi {$patientName},</p>
            <p><strong>{$doctorDisplay}</strong> ({$doctor['specialization']}) will see you on <strong>{$whenText}</strong>.</p>
            <p><a href=\"{$meetingUrl}\" style=\"display:inline-block;background:#0d9488;color:#fff;padding:10px 20px;border-radius:8px;text-decoration:none;font-weight:600;\">Join the meeting</a></p>
            <p>Or open this link at the time of your consultation:<br>{$meetingUrl}</p>
        ";
        $emailSent = Mailer::send($patientEmail, $patientName, 'Your video consultation is scheduled', $emailBody);
    }

    ActivityLogger::log('meeting_scheduled', 'appointments', $appointmentId, [
        'doctor_id' => $doctorId, 'patient_id' => $patientId, 'account_created' => false,
    ]);

    Response::ok([
        'appointment_id' => $appointmentId,
        'meeting_url' => $meetingUrl,
        'patient_account_created' => false,
        'generated_password' => null,
        'email_sent' => $emailSent,
    ], 'Meeting link created successfully');
}

// ── Find (or create) the patient account this meeting belongs to ─────────
$patientsCol = DB::collection(Collections::PATIENTS);
$phone = preg_replace('/\D/', '', (string) ($inquiry['phone'] ?? ''));
$email = strtolower(trim((string) ($inquiry['email'] ?? '')));

$patient = null;
if ($phone !== '') {
    $patient = $patientsCol->findOne(['mobile' => $phone]);
}
if (!$patient && $email !== '') {
    $patient = $patientsCol->findOne(['mobile' => $email]);
}

$generatedPassword = null;
$accountCreated = false;

if (!$patient) {
    $mobileKey = $phone !== '' ? $phone : $email;
    if ($mobileKey === '') {
        Response::error('This inquiry has no phone or email to create a patient account with', 422);
    }

    $name = trim(($inquiry['first_name'] ?? '') . ' ' . ($inquiry['last_name'] ?? ''));
    $generatedPassword = substr(bin2hex(random_bytes(6)), 0, 10) . 'A9!'; // meets the app's own password policy (upper+digit+symbol)

    $patientDoc = [
        'name' => $name !== '' ? $name : 'Patient',
        'mobile' => $mobileKey,
        'is_email_login' => $phone === '',
        'password_hash' => Auth::hashPassword($generatedPassword),
        'promo_opt_in' => false,
        'has_profile' => false,
        'created_via' => 'admin_meeting',
        'created_at' => new \MongoDB\BSON\UTCDateTime(),
    ];

    try {
        $result = $patientsCol->insertOne($patientDoc);
        $patientDoc['_id'] = $result->getInsertedId();
        $patient = $patientDoc;
        $accountCreated = true;
    } catch (\MongoDB\Driver\Exception\BulkWriteException $e) {
        // Lost a race with a genuine registration landing first — fine, use theirs.
        if ($e->getCode() === 11000) {
            $patient = $patientsCol->findOne(['mobile' => $mobileKey]);
        } else {
            throw $e;
        }
    }
}

$patientId = (string) $patient['_id'];
$patientName = $patient['name'] ?: trim(($inquiry['first_name'] ?? '') . ' ' . ($inquiry['last_name'] ?? '')) ?: 'Patient';

// ── Build the appointment (mirrors appointments/book.php's shape) ────────
$appointmentsCol = DB::collection(Collections::APPOINTMENTS);
$queueNumber = $appointmentsCol->countDocuments(['doctor_id' => $doctorId, 'appointment_date' => $date]) + 1;
$appointmentId = 'APT-' . date('Ymd') . '-' . strtoupper(substr(bin2hex(random_bytes(3)), 0, 5));

$department = null;
if (!empty($doctor['department_id'])) {
    $deptIdStr = (string) $doctor['department_id'];
    $deptFilter = Validator::isMongoId($deptIdStr) ? ['_id' => Validator::objectId($deptIdStr)] : ['slug' => $deptIdStr];
    $department = DB::collection(Collections::DEPARTMENTS)->findOne($deptFilter);
}

$healthProblem = trim(($inquiry['treatment'] ?? '') . ($inquiry['message'] ? ' — ' . $inquiry['message'] : ''));
$meetingUrl = siteBaseUrl() . '/video-call.html?appointment=' . urlencode($appointmentId) . '&doctor=' . urlencode($doctor['name']);

$appointmentDoc = [
    'appointment_id' => $appointmentId,
    'queue_number' => $queueNumber,
    'patient_id' => $patientId,
    'patient_name' => $patientName,
    'patient_mobile' => $phone !== '' ? $phone : ($patient['mobile'] ?? ''),
    'patient_email' => $email,
    'doctor_id' => $doctorId,
    'doctor_name' => $doctor['name'],
    'department_id' => $doctor['department_id'] ?? null,
    'department_name' => $department['name'] ?? null,
    'specialization' => $doctor['specialization'],
    'type' => 'online',
    'appointment_date' => $date,
    'time_slot' => $timeSlot,
    'slot_locked' => true,
    'meeting_url' => $meetingUrl,
    'health_problem' => htmlspecialchars(strip_tags($healthProblem), ENT_QUOTES, 'UTF-8'),
    'report_path' => null,
    'fee' => $fee,
    // Admin arranged this directly with both sides already, unlike a normal
    // patient-initiated booking — so it starts confirmed, not pending.
    'status' => 'accepted',
    'source' => 'admin_meeting',
    'inquiry_id' => $inquiryId,
    'created_at' => new \MongoDB\BSON\UTCDateTime(),
    'updated_at' => new \MongoDB\BSON\UTCDateTime(),
];

try {
    $appointmentsCol->insertOne($appointmentDoc);
} catch (\MongoDB\Driver\Exception\BulkWriteException $e) {
    if ($e->getCode() === 11000) {
        Response::error('That doctor already has an appointment at that date/time — please pick another slot.', 409);
    }
    throw $e;
}

// ── Meeting link ───────────────────────────────────────────────────────
$meetingUrl = siteBaseUrl() . '/video-call.html?appointment=' . urlencode($appointmentId) . '&doctor=' . urlencode($doctor['name']);
$whenText = date('d M Y', strtotime($date)) . ' at ' . $timeSlot;
// Seeded doctor names already read "Dr. …" — don't double it up, but stay
// correct for a doctor added later without the prefix (admin/doctors-save.php
// doesn't enforce one).
$doctorDisplay = preg_match('/^dr\.?\s/i', $doctor['name']) ? $doctor['name'] : ('Dr. ' . $doctor['name']);

// ── Notify both dashboards ────────────────────────────────────────────────
DB::collection(Collections::NOTIFICATIONS)->insertMany([
    [
        'recipient_role' => 'patient', 'recipient_id' => $patientId,
        'type' => 'meeting_scheduled', 'title' => 'Video meeting scheduled',
        'body' => htmlspecialchars($doctorDisplay, ENT_QUOTES, 'UTF-8') . ' — ' . htmlspecialchars($whenText, ENT_QUOTES, 'UTF-8')
            . '. <a href="' . htmlspecialchars($meetingUrl, ENT_QUOTES, 'UTF-8') . '">Join the meeting</a>',
        'related_id' => $appointmentId, 'is_read' => false,
        'created_at' => new \MongoDB\BSON\UTCDateTime(),
    ],
    [
        'recipient_role' => 'doctor', 'recipient_id' => $doctorId,
        'type' => 'meeting_scheduled', 'title' => 'Video meeting scheduled by admin',
        'body' => 'With ' . htmlspecialchars($patientName, ENT_QUOTES, 'UTF-8') . ' — ' . htmlspecialchars($whenText, ENT_QUOTES, 'UTF-8')
            . '. <a href="' . htmlspecialchars($meetingUrl, ENT_QUOTES, 'UTF-8') . '">Join the meeting</a>',
        'related_id' => $appointmentId, 'is_read' => false,
        'created_at' => new \MongoDB\BSON\UTCDateTime(),
    ],
]);

// ── Email the patient ────────────────────────────────────────────────────
$emailBody = "
    <h2>Your video consultation is scheduled</h2>
    <p>Hi {$patientName},</p>
    <p><strong>{$doctorDisplay}</strong> ({$doctor['specialization']}) will see you on <strong>{$whenText}</strong>.</p>
    <p><a href=\"{$meetingUrl}\" style=\"display:inline-block;background:#0d9488;color:#fff;padding:10px 20px;border-radius:8px;text-decoration:none;font-weight:600;\">Join the meeting</a></p>
    <p>Or open this link at the time of your consultation:<br>{$meetingUrl}</p>
";
if ($generatedPassword) {
    $loginId = $phone !== '' ? $phone : $email;
    $emailBody .= "
        <hr>
        <p>We've also created an account for you so you can track this and future consultations:</p>
        <ul>
            <li><strong>Login:</strong> {$loginId}</li>
            <li><strong>Temporary password:</strong> {$generatedPassword}</li>
        </ul>
        <p>Please change your password after logging in.</p>
    ";
}
$emailSent = false;
if ($email !== '') {
    $emailSent = Mailer::send($email, $patientName, 'Your video consultation is scheduled', $emailBody);
}

// ── Mark the inquiry as scheduled so the admin UI doesn't offer it again ──
$inquiriesCol->updateOne(
    ['_id' => Validator::objectId($inquiryId)],
    ['$set' => [
        'is_read' => true,
        'scheduled_meeting' => [
            'appointment_id' => $appointmentId,
            'doctor_id' => $doctorId,
            'doctor_name' => $doctor['name'],
            'appointment_date' => $date,
            'time_slot' => $timeSlot,
            'url' => $meetingUrl,
            'scheduled_at' => date('c'),
        ],
    ]]
);

ActivityLogger::log('meeting_scheduled', 'appointments', $appointmentId, [
    'inquiry_id' => $inquiryId, 'doctor_id' => $doctorId, 'patient_id' => $patientId, 'account_created' => $accountCreated,
]);

Response::created([
    'appointment_id' => $appointmentId,
    'meeting_url' => $meetingUrl,
    'patient_account_created' => $accountCreated,
    'generated_password' => $generatedPassword, // null unless a new account was just created — shown to the admin as a fallback if email delivery isn't configured
    'email_sent' => $emailSent,
], 'Meeting scheduled and both dashboards notified');
