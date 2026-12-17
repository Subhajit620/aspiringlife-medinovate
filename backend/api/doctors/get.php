<?php
declare(strict_types=1);
require_once __DIR__ . '/../_bootstrap.php';
require_once __DIR__ . '/../../models/Collections.php';

if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
    Response::methodNotAllowed();
}

$id = (string) ($_GET['id'] ?? '');
if (!Validator::isMongoId($id)) {
    Response::error('Invalid doctor id', 422);
}

$doctor = DB::collection(Collections::DOCTORS)->findOne(['_id' => Validator::objectId($id)]);
if (!$doctor) {
    Response::notFound('Doctor not found');
}

unset($doctor['password_hash']);
$doctor['id'] = (string) $doctor['_id'];
unset($doctor['_id']);

// Recent public reviews for this doctor.
$reviews = DB::collection(Collections::REVIEWS)
    ->find(['doctor_id' => $id], ['sort' => ['created_at' => -1], 'limit' => 10])
    ->toArray();
$doctor['reviews'] = array_map(fn ($r) => [
    'patient_name' => $r['patient_name'] ?? 'Patient',
    'rating' => $r['rating'],
    'comment' => $r['comment'] ?? '',
    'created_at' => isset($r['created_at']) ? $r['created_at']->toDateTime()->format(DATE_ATOM) : null,
], $reviews);

Response::ok(['doctor' => $doctor]);
