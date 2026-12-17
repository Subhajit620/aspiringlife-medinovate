<?php
declare(strict_types=1);
require_once __DIR__ . '/../_bootstrap.php';
require_once __DIR__ . '/../../models/Collections.php';

// Public endpoint — powers the doctor search/filter UI.
// Filters: department_id, specialization_id, city, hospital, min_experience,
// max_fee, min_rating, q (free-text name/hospital search).

if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
    Response::methodNotAllowed();
}

$filter = ['is_active' => true, 'is_verified' => true];

if (!empty($_GET['department_id']) && Validator::isMongoId($_GET['department_id'])) {
    $filter['department_id'] = $_GET['department_id'];
}
if (!empty($_GET['specialization_id']) && Validator::isMongoId($_GET['specialization_id'])) {
    $filter['specialization_id'] = $_GET['specialization_id'];
}
if (!empty($_GET['city'])) {
    $filter['city'] = ['$regex' => preg_quote((string) $_GET['city'], '/'), '$options' => 'i'];
}
if (!empty($_GET['hospital'])) {
    $filter['hospital'] = ['$regex' => preg_quote((string) $_GET['hospital'], '/'), '$options' => 'i'];
}
if (isset($_GET['min_experience']) && is_numeric($_GET['min_experience'])) {
    $filter['experience_years'] = ['$gte' => (int) $_GET['min_experience']];
}
if (isset($_GET['max_fee']) && is_numeric($_GET['max_fee'])) {
    $filter['consultation_fee'] = ['$lte' => (float) $_GET['max_fee']];
}
if (isset($_GET['min_rating']) && is_numeric($_GET['min_rating'])) {
    $filter['rating'] = ['$gte' => (float) $_GET['min_rating']];
}
if (!empty($_GET['q'])) {
    $filter['$text'] = ['$search' => (string) $_GET['q']];
}

$page = max(1, (int) ($_GET['page'] ?? 1));
$limit = min(100, max(1, (int) ($_GET['limit'] ?? 24)));

$sortField = match ($_GET['sort'] ?? 'rating') {
    'fee_low' => 'consultation_fee',
    'fee_high' => 'consultation_fee',
    'experience' => 'experience_years',
    default => 'rating',
};
$sortDir = ($_GET['sort'] ?? '') === 'fee_low' ? 1 : -1;

$cursor = DB::collection(Collections::DOCTORS)->find($filter, [
    'sort' => [$sortField => $sortDir],
    'skip' => ($page - 1) * $limit,
    'limit' => $limit,
]);

$doctors = array_map(function ($d) {
    return [
        'id' => (string) $d['_id'],
        'name' => $d['name'],
        'qualification' => $d['qualification'],
        'specialization' => $d['specialization'],
        'hospital' => $d['hospital'],
        'city' => $d['city'],
        'category' => $d['department_slug'] ?? '',
        'experience_years' => $d['experience_years'],
        'consultation_fee' => $d['consultation_fee'],
        'rating' => $d['rating'],
        'review_count' => $d['review_count'],
        'featured' => $d['featured'] ?? false,
    ];
}, $cursor->toArray());

$total = DB::collection(Collections::DOCTORS)->countDocuments($filter);

Response::ok([
    'doctors' => $doctors,
    'page' => $page,
    'limit' => $limit,
    'total' => $total,
    'total_pages' => (int) ceil($total / $limit),
]);
