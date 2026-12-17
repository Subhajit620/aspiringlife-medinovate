<?php
declare(strict_types=1);
require_once __DIR__ . '/../_bootstrap.php';
require_once __DIR__ . '/../../models/Collections.php';

// Admin-only. Body: { id, is_verified?: bool, is_active?: bool }
// Toggles either/both flags — used for "Verify Doctor Accounts" and
// "Activate / Deactivate Doctors".

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    Response::methodNotAllowed();
}

Auth::requireRole('admin');
Auth::verifyCsrf();

$body = Validator::body();
Validator::required($body, ['id']);
$id = Validator::str($body, 'id');
if (!Validator::isMongoId($id)) {
    Response::error('Invalid doctor id', 422);
}

$set = [];
if (array_key_exists('is_verified', $body)) {
    $set['is_verified'] = Validator::bool($body, 'is_verified');
}
if (array_key_exists('is_active', $body)) {
    $set['is_active'] = Validator::bool($body, 'is_active');
}
if (!$set) {
    Response::error('Nothing to update — pass is_verified and/or is_active', 422);
}

$result = DB::collection(Collections::DOCTORS)->updateOne(['_id' => Validator::objectId($id)], ['$set' => $set]);
if ($result->getMatchedCount() === 0) {
    Response::notFound('Doctor not found');
}

ActivityLogger::log('doctor_status_changed', 'doctors', $id, $set);

Response::ok(['id' => $id, ...$set], 'Doctor status updated');
