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
$id = Validator::str($body, 'id');

if (!Validator::isMongoId($id)) {
    Response::error('Invalid blog id', 422);
}

$res = DB::collection(Collections::BLOGS)->deleteOne(['_id' => Validator::objectId($id)]);
if ($res->getDeletedCount() === 0) {
    Response::notFound('Blog post not found');
}

ActivityLogger::log('blog_deleted', 'blogs', $id);
Response::ok(['deleted' => true], 'Blog post deleted');
