<?php
declare(strict_types=1);
require_once __DIR__ . '/../_bootstrap.php';
require_once __DIR__ . '/../../models/Collections.php';

if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
    Response::methodNotAllowed();
}

$slug = trim((string) ($_GET['slug'] ?? ''));
if ($slug === '') {
    Response::error('slug is required', 422);
}

$col = DB::collection(Collections::BLOGS);
$blog = $col->findOne(['slug' => $slug, 'status' => 'published']);
if (!$blog) {
    Response::notFound('Blog article not found');
}

$col->updateOne(['_id' => $blog['_id']], ['$inc' => ['views' => 1]]);

$blog['id'] = (string) $blog['_id'];
unset($blog['_id']);
$blog['published_at'] = isset($blog['published_at']) && $blog['published_at'] instanceof \MongoDB\BSON\UTCDateTime
    ? $blog['published_at']->toDateTime()->format(DATE_ATOM)
    : (isset($blog['created_at']) ? $blog['created_at']->toDateTime()->format(DATE_ATOM) : null);
$blog['updated_at'] = isset($blog['updated_at']) ? $blog['updated_at']->toDateTime()->format(DATE_ATOM) : null;
$blog['created_at'] = isset($blog['created_at']) ? $blog['created_at']->toDateTime()->format(DATE_ATOM) : null;

$relatedCursor = $col->find(
    ['status' => 'published', 'slug' => ['$ne' => $slug], 'category' => $blog['category'] ?? ''],
    ['sort' => ['published_at' => -1], 'limit' => 3, 'projection' => ['content' => 0]]
);
$related = array_map(function ($r) {
    $r['id'] = (string) $r['_id'];
    unset($r['_id']);
    $r['published_at'] = isset($r['published_at']) && $r['published_at'] instanceof \MongoDB\BSON\UTCDateTime
        ? $r['published_at']->toDateTime()->format(DATE_ATOM)
        : null;
    return $r;
}, $relatedCursor->toArray());

Response::ok([
    'blog' => $blog,
    'related' => $related,
]);
