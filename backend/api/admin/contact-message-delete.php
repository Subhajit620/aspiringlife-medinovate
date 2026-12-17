<?php
declare(strict_types=1);
require_once __DIR__ . '/../_bootstrap.php';
require_once __DIR__ . '/../../models/Collections.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    Response::methodNotAllowed();
}

Auth::requireRole('admin');
Auth::verifyCsrf();

$body = Validator::body();
Validator::required($body, ['id']);

$id = (string)($body['id'] ?? '');
if (!Validator::isMongoId($id)) {
    Response::error('Invalid inquiry ID', 422);
}

$col = DB::collection(Collections::CONTACT_MESSAGES);
$res = $col->deleteOne(['_id' => Validator::objectId($id)]);

if ($res->getDeletedCount() === 0) {
    Response::notFound('Inquiry not found');
}

ActivityLogger::log('contact_message_deleted', 'contact_messages', $id);
Response::ok(['deleted' => true], 'Inquiry removed successfully');