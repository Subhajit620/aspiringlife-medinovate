<?php
declare(strict_types=1);
require_once __DIR__ . '/../_bootstrap.php';
require_once __DIR__ . '/../../models/Collections.php';
use Firebase\JWT\JWT;

// GET or POST: ?appointment_id=... or body { appointment_id }
// Checks if current user is the assigned Doctor or assigned Patient.
// Issues a secure signed short-lived room token.

Auth::requireRole('doctor', 'patient', 'admin');

$appointmentId = (string) ($_GET['appointment_id'] ?? '');
if ($appointmentId === '') {
    $body = Validator::body();
    $appointmentId = (string) ($body['appointment_id'] ?? '');
}

if ($appointmentId === '') {
    Response::error('appointment_id is required', 422);
}

$appt = DB::collection(Collections::APPOINTMENTS)->findOne(['appointment_id' => $appointmentId]);
if (!$appt) {
    Response::notFound('Appointment not found');
}

$role = Auth::role();
$userId = Auth::userId();
$userName = Auth::name();

$isDoctor = ($role === 'doctor' && $appt['doctor_id'] === $userId);
$isPatient = ($role === 'patient' && $appt['patient_id'] === $userId);
$isAdmin = ($role === 'admin');

if (!$isDoctor && !$isPatient && !$isAdmin) {
    Response::forbidden('Access denied: You are not authorized for this consultation session.');
}

// Generate short-lived JWT token valid for 3 hours.
// The signaling server only knows two call roles (doctor / patient). An admin
// dropping in to monitor a consultation joins as a 'doctor' (admitted straight
// away, can admit the waiting patient) — the `room_role` below is what the
// signaling server reads.
$now = time();
$roomRole = $isAdmin ? 'doctor' : $role;
$payload = [
    'iss' => 'AspiringMedinovate',
    'aud' => 'MediasoupSignaling',
    'iat' => $now,
    'exp' => $now + (3 * 3600),
    'appointment_id' => $appointmentId,
    'user_id' => $userId,
    'role' => $roomRole,
    'name' => $userName ?: ($isDoctor ? 'Dr. ' . ($appt['doctor_name'] ?? '') : ($isAdmin ? 'Admin' : ($appt['patient_name'] ?? 'Patient'))),
];

$secret = defined('JWT_SECRET') ? JWT_SECRET : 'default_secret';
$videoToken = JWT::encode($payload, $secret, 'HS256');

Response::ok([
    'appointment_id' => $appointmentId,
    'room_id' => $appointmentId,
    'token' => $videoToken,
    'role' => $roomRole,
    'actual_role' => $role,
    'user_name' => $payload['name'],
    'doctor_name' => $appt['doctor_name'] ?? '',
    'patient_name' => $appt['patient_name'] ?? '',
    'appointment_date' => $appt['appointment_date'] ?? '',
    'time_slot' => $appt['time_slot'] ?? '',
    'status' => $appt['status'] ?? 'pending',
    'type' => $appt['type'] ?? 'online',
    'signaling_url' => defined('SIGNALING_URL') ? SIGNALING_URL : 'http://localhost:4000',
], 'Consultation access granted');