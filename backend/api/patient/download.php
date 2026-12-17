<?php
declare(strict_types=1);
require_once __DIR__ . '/../_bootstrap.php';
require_once __DIR__ . '/../../models/Collections.php';

// GET ?source=upload|appointment&id=...
// Deliberately resolves the file path server-side from a DB record the
// caller must own, rather than trusting a path from the query string —
// otherwise a patient could edit the URL to fetch another patient's file.

if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
    Response::methodNotAllowed();
}

Auth::requireRole('patient');
$patientId = Auth::userId();

$source = (string) ($_GET['source'] ?? '');
$id = (string) ($_GET['id'] ?? '');

$relativePath = null;
$downloadName = 'document';

if ($source === 'upload' && Validator::isMongoId($id)) {
    $record = DB::collection(Collections::MEDICAL_RECORDS)->findOne([
        '_id' => Validator::objectId($id),
        'patient_id' => $patientId,
    ]);
    if ($record) {
        $relativePath = $record['file_path'];
        $downloadName = $record['label'] ?? 'document';
    }
} elseif ($source === 'appointment') {
    $appt = DB::collection(Collections::APPOINTMENTS)->findOne([
        'appointment_id' => $id,
        'patient_id' => $patientId,
    ]);
    if ($appt && !empty($appt['report_path'])) {
        $relativePath = $appt['report_path'];
        $downloadName = 'report-' . $id;
    }
}

if (!$relativePath) {
    Response::notFound('File not found');
}

$fullPath = realpath(UPLOADS_DIR . '/' . $relativePath);
$uploadsRoot = realpath(UPLOADS_DIR);
// Belt-and-braces: even though $relativePath came from our own DB (not the
// client), confirm the resolved path is still inside UPLOADS_DIR before
// streaming it — cheap insurance against a future bug elsewhere writing a
// bad path into the database.
if (!$fullPath || !$uploadsRoot || !str_starts_with($fullPath, $uploadsRoot) || !is_file($fullPath)) {
    Response::notFound('File not found');
}

$ext = strtolower(pathinfo($fullPath, PATHINFO_EXTENSION));
$mime = match ($ext) {
    'pdf' => 'application/pdf',
    'jpg', 'jpeg' => 'image/jpeg',
    'png' => 'image/png',
    'webp' => 'image/webp',
    default => 'application/octet-stream',
};

header('Content-Type: ' . $mime);
header('Content-Disposition: inline; filename="' . preg_replace('/[^a-zA-Z0-9._-]/', '_', $downloadName) . '.' . $ext . '"');
header('Content-Length: ' . filesize($fullPath));
readfile($fullPath);
exit;
