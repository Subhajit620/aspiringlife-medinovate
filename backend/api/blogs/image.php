<?php
declare(strict_types=1);
require_once __DIR__ . '/../../config/config.php';

// Safely serves public blog cover images stored in backend/uploads/blogs/
$file = basename((string) ($_GET['file'] ?? ''));
if ($file === '' || !preg_match('/^[a-f0-9]{32}\.(jpg|jpeg|png|webp)$/i', $file)) {
    http_response_code(404);
    exit;
}

$blogsDir = realpath(UPLOADS_DIR . '/blogs');
$fullPath = $blogsDir ? realpath($blogsDir . '/' . $file) : false;

if (!$fullPath || !$blogsDir || !str_starts_with($fullPath, $blogsDir) || !is_file($fullPath)) {
    http_response_code(404);
    exit;
}

$ext = strtolower(pathinfo($fullPath, PATHINFO_EXTENSION));
$mime = match ($ext) {
    'jpg', 'jpeg' => 'image/jpeg',
    'png' => 'image/png',
    'webp' => 'image/webp',
    default => 'application/octet-stream',
};

header('Content-Type: ' . $mime);
header('Cache-Control: public, max-age=86400');
header('Content-Length: ' . filesize($fullPath));
readfile($fullPath);
exit;
