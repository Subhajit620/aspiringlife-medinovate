<?php
declare(strict_types=1);
require_once __DIR__ . '/../_bootstrap.php';
require_once __DIR__ . '/../../models/Collections.php';
require_once __DIR__ . '/../../includes/UploadHandler.php';

// multipart/form-data POST: label, file (report)

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    Response::methodNotAllowed();
}

Auth::requireRole('patient');
Auth::verifyCsrf();

$label = htmlspecialchars(strip_tags((string) ($_POST['label'] ?? 'Uploaded document')), ENT_QUOTES, 'UTF-8');
$path = UploadHandler::store('file', 'reports');

if (!$path) {
    Response::error('Please choose a file to upload', 422);
}

$insert = DB::collection(Collections::MEDICAL_RECORDS)->insertOne([
    'patient_id' => Auth::userId(),
    'label' => $label,
    'file_path' => $path,
    'created_at' => new \MongoDB\BSON\UTCDateTime(),
]);

ActivityLogger::log('medical_record_uploaded', 'medical_records', (string) $insert->getInsertedId());

Response::created(['id' => (string) $insert->getInsertedId()], 'Document uploaded');
