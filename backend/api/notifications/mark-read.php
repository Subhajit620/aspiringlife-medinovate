<?php
declare(strict_types=1);
require_once __DIR__ . '/../_bootstrap.php';
require_once __DIR__ . '/../../models/Collections.php';

// Body: { id? }  — omit id to mark ALL of the caller's notifications read.

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    Response::methodNotAllowed();
}

Auth::requireRole('patient', 'doctor', 'admin');
Auth::verifyCsrf();

$body = Validator::body();
$id = Validator::str($body, 'id');
$col = DB::collection(Collections::NOTIFICATIONS);
$scope = Auth::role() === 'admin'
    ? ['recipient_role' => 'admin']
    : ['recipient_role' => Auth::role(), 'recipient_id' => Auth::userId()];

if ($id !== '') {
    if (!Validator::isMongoId($id)) {
        Response::error('Invalid id', 422);
    }
    $col->updateOne([...$scope, '_id' => Validator::objectId($id)], ['$set' => ['is_read' => true]]);
} else {
    $col->updateMany($scope, ['$set' => ['is_read' => true]]);
}

Response::ok([], 'Marked as read');
