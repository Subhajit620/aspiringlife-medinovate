<?php
declare(strict_types=1);
require_once __DIR__ . '/../_bootstrap.php';
require_once __DIR__ . '/../../models/Collections.php';

if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
    Response::methodNotAllowed();
}

Auth::requireRole('admin');

$filter = [];
if (!empty($_GET['status']) && in_array($_GET['status'], ['published', 'draft'], true)) {
    $filter['status'] = (string) $_GET['status'];
}
if (!empty($_GET['q'])) {
    $q = preg_quote(trim((string) $_GET['q']), '/');
    $filter['$or'] = [
        ['title' => ['$regex' => $q, '$options' => 'i']],
        ['slug' => ['$regex' => $q, '$options' => 'i']],
        ['category' => ['$regex' => $q, '$options' => 'i']],
        ['focus_keyword' => ['$regex' => $q, '$options' => 'i']],
    ];
}

$limit = min(200, max(1, (int) ($_GET['limit'] ?? 100)));
$cursor = DB::collection(Collections::BLOGS)->find($filter, [
    'sort' => ['created_at' => -1],
    'limit' => $limit,
]);

$blogs = array_map(function ($b) {
    $b['id'] = (string) $b['_id'];
    unset($b['_id']);
    $b['created_at'] = isset($b['created_at']) ? $b['created_at']->toDateTime()->format(DATE_ATOM) : null;
    $b['updated_at'] = isset($b['updated_at']) ? $b['updated_at']->toDateTime()->format(DATE_ATOM) : null;
    $b['published_at'] = isset($b['published_at']) && $b['published_at'] instanceof \MongoDB\BSON\UTCDateTime
        ? $b['published_at']->toDateTime()->format(DATE_ATOM)
        : null;
    return $b;
}, $cursor->toArray());

Response::ok([
    'blogs' => $blogs,
    'total' => count($blogs),
]);
