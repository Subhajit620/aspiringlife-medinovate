<?php
declare(strict_types=1);
require_once __DIR__ . '/../_bootstrap.php';
require_once __DIR__ . '/../../models/Collections.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    Response::methodNotAllowed();
}

Auth::requireRole('patient', 'doctor', 'admin');
Auth::verifyCsrf();

$body = Validator::body();
Validator::required($body, ['old_password', 'new_password']);

$oldPassword = (string)($body['old_password'] ?? '');
$newPassword = (string)($body['new_password'] ?? '');

if (strlen($newPassword) < 6) {
    Response::error('New password must be at least 6 characters long', 422);
}

$role = Auth::role();
$userId = Auth::userId();
$col = null;
$doc = null;

if ($role === 'patient') {
    $col = DB::collection(Collections::PATIENTS);
    $doc = $col->findOne(['_id' => Validator::objectId($userId)]);
} elseif ($role === 'doctor') {
    $col = DB::collection(Collections::DOCTORS);
    $doc = $col->findOne(['_id' => Validator::objectId($userId)]);
} elseif ($role === 'admin') {
    $col = DB::collection(Collections::ADMINS);
    $doc = $col->findOne(['_id' => Validator::objectId($userId)]);
}

if (!$doc || !Auth::verifyPassword($oldPassword, $doc['password_hash'] ?? '')) {
    Response::error('Current password is incorrect', 401);
}

$newHash = Auth::hashPassword($newPassword);
$now = new \MongoDB\BSON\UTCDateTime();

$col->updateOne(
    ['_id' => $doc['_id']],
    ['$set' => ['password_hash' => $newHash, 'updated_at' => $now]]
);

ActivityLogger::log('password_changed', $role . 's', $userId);
Response::ok(['updated' => true], 'Your password has been changed successfully.');