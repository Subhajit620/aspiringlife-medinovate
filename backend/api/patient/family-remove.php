<?php
declare(strict_types=1);
require_once __DIR__ . '/../_bootstrap.php';
require_once __DIR__ . '/../../models/Collections.php';

// Body: { id }

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    Response::methodNotAllowed();
}

Auth::requireRole('patient');
Auth::verifyCsrf();

$body = Validator::body();
Validator::required($body, ['id']);
$id = Validator::str($body, 'id');

// Scoped to patient_id too — a patient can only ever delete their own
// family member, never guess another patient's record id.
$result = DB::collection(Collections::FAMILY_MEMBERS)->deleteOne([
    '_id' => Validator::objectId($id),
    'patient_id' => Auth::userId(),
]);

if ($result->getDeletedCount() === 0) {
    Response::notFound('Family member not found');
}

Response::ok([], 'Removed');
