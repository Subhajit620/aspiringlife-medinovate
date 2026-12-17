<?php
declare(strict_types=1);
require_once __DIR__ . '/../_bootstrap.php';
require_once __DIR__ . '/../../models/Collections.php';

if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
    Response::methodNotAllowed();
}

$filter = ['status' => 'published'];

if (!empty($_GET['category'])) {
    $filter['category'] = (string) $_GET['category'];
}
if (!empty($_GET['tag'])) {
    $filter['tags'] = (string) $_GET['tag'];
}
if (isset($_GET['featured']) && $_GET['featured'] === '1') {
    $filter['is_featured'] = true;
}
if (!empty($_GET['q'])) {
    $q = preg_quote(trim((string) $_GET['q']), '/');
    $filter['$or'] = [
        ['title' => ['$regex' => $q, '$options' => 'i']],
        ['excerpt' => ['$regex' => $q, '$options' => 'i']],
        ['meta_keywords' => ['$regex' => $q, '$options' => 'i']],
        ['category' => ['$regex' => $q, '$options' => 'i']],
    ];
}

$page = max(1, (int) ($_GET['page'] ?? 1));
$limit = min(50, max(1, (int) ($_GET['limit'] ?? 12)));

$col = DB::collection(Collections::BLOGS);
$cursor = $col->find($filter, [
    'sort' => ['is_featured' => -1, 'published_at' => -1, 'created_at' => -1],
    'skip' => ($page - 1) * $limit,
    'limit' => $limit,
    'projection' => ['content' => 0],
]);

$blogs = array_map(function ($b) {
    $b['id'] = (string) $b['_id'];
    unset($b['_id']);
    $b['published_at'] = isset($b['published_at']) && $b['published_at'] instanceof \MongoDB\BSON\UTCDateTime
        ? $b['published_at']->toDateTime()->format(DATE_ATOM)
        : (isset($b['created_at']) ? $b['created_at']->toDateTime()->format(DATE_ATOM) : null);
    $b['created_at'] = isset($b['created_at']) ? $b['created_at']->toDateTime()->format(DATE_ATOM) : null;
    $b['updated_at'] = isset($b['updated_at']) ? $b['updated_at']->toDateTime()->format(DATE_ATOM) : null;
    return $b;
}, $cursor->toArray());

$total = $col->countDocuments($filter);
$categories = $col->distinct('category', ['status' => 'published']);
sort($categories);

Response::ok([
    'blogs' => $blogs,
    'categories' => array_values(array_filter($categories)),
    'page' => $page,
    'limit' => $limit,
    'total' => $total,
    'total_pages' => (int) ceil($total / $limit),
]);
