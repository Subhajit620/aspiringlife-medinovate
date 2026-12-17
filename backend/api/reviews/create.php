<?php
declare(strict_types=1);
require_once __DIR__ . '/../_bootstrap.php';
require_once __DIR__ . '/../../models/Collections.php';

// Body: { appointment_id, rating (1-5), comment? }
// A patient can only review a doctor they actually had a COMPLETED
// appointment with — checked server-side, not just hidden in the UI.

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    Response::methodNotAllowed();
}

Auth::requireRole('patient');
Auth::verifyCsrf();

$body = Validator::body();
Validator::required($body, ['appointment_id', 'rating']);

$rating = Validator::int($body, 'rating');
if ($rating < 1 || $rating > 5) {
    Response::error('Rating must be between 1 and 5', 422);
}

$appointmentId = Validator::str($body, 'appointment_id');
$appt = DB::collection(Collections::APPOINTMENTS)->findOne([
    'appointment_id' => $appointmentId,
    'patient_id' => Auth::userId(),
    'status' => 'completed',
]);

if (!$appt) {
    Response::error('You can only review a doctor after a completed appointment with them', 422);
}

$reviewsCol = DB::collection(Collections::REVIEWS);
if ($reviewsCol->findOne(['appointment_id' => $appointmentId])) {
    Response::error('You already reviewed this appointment', 409);
}

$reviewsCol->insertOne([
    'appointment_id' => $appointmentId,
    'doctor_id' => $appt['doctor_id'],
    'patient_id' => Auth::userId(),
    'patient_name' => $appt['patient_name'],
    'rating' => $rating,
    'comment' => Validator::cleanStr($body, 'comment'),
    'created_at' => new \MongoDB\BSON\UTCDateTime(),
]);

// Recompute the doctor's aggregate rating from all their reviews — kept
// simple (read all, average) since a doctor's review volume here is small;
// swap for a running-average $inc pair if that ever stops being true.
$agg = $reviewsCol->aggregate([
    ['$match' => ['doctor_id' => $appt['doctor_id']]],
    ['$group' => ['_id' => null, 'avg' => ['$avg' => '$rating'], 'count' => ['$sum' => 1]]],
])->toArray();

if ($agg) {
    DB::collection(Collections::DOCTORS)->updateOne(
        ['_id' => new \MongoDB\BSON\ObjectId($appt['doctor_id'])],
        ['$set' => ['rating' => round($agg[0]['avg'], 1), 'review_count' => $agg[0]['count']]]
    );
}

ActivityLogger::log('review_created', 'reviews', $appointmentId);

Response::created([], 'Thanks for your feedback!');
