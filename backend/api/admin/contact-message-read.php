<?php
declare(strict_types=1);
require_once __DIR__ . '/../_bootstrap.php';
require_once __DIR__ . '/../../models/Collections.php';

// Body: { id }

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    Response::methodNotAllowed();
}

Auth::requireRole('admin');
Auth::verifyCsrf();

$body = Validator::body();
Validator::required($body, ['id']);
$id = Validator::str($body, 'id');

$isRead = isset($body['is_read']) ? (bool)$body['is_read'] : true;

$result = DB::collection(Collections::CONTACT_MESSAGES)->updateOne(
    ['_id' => Validator::objectId($id)],
    ['$set' => ['is_read' => $isRead]]
);

if ($result->getMatchedCount() === 0) {
    Response::notFound('Message not found');
}

Response::ok(['is_read' => $isRead], $isRead ? 'Marked as read' : 'Marked as unread');
