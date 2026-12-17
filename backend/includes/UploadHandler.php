<?php
declare(strict_types=1);

require_once __DIR__ . '/../config/config.php';
require_once __DIR__ . '/Response.php';

/** Validates + stores an uploaded medical report / attachment safely. */
final class UploadHandler
{
    /**
     * @param string $fieldName  the multipart field, e.g. 'report'
     * @param string $subDir     'reports' or 'prescriptions' under UPLOADS_DIR
     * @return string relative path to store in Mongo, e.g. 'reports/6512.../report.pdf'
     */
    public static function store(string $fieldName, string $subDir): ?string
    {
        if (!isset($_FILES[$fieldName]) || $_FILES[$fieldName]['error'] === UPLOAD_ERR_NO_FILE) {
            return null; // optional upload, nothing sent
        }

        $file = $_FILES[$fieldName];

        if ($file['error'] !== UPLOAD_ERR_OK) {
            Response::error('Upload failed (error code ' . $file['error'] . ')', 422);
        }
        if ($file['size'] > MAX_UPLOAD_BYTES) {
            Response::error('File too large — max ' . (MAX_UPLOAD_BYTES / 1024 / 1024) . 'MB', 422);
        }

        $finfo = finfo_open(FILEINFO_MIME_TYPE);
        $mime = finfo_file($finfo, $file['tmp_name']);

        if (!in_array($mime, ALLOWED_UPLOAD_MIME, true)) {
            Response::error('Unsupported file type: ' . $mime, 422);
        }

        $ext = match ($mime) {
            'application/pdf' => 'pdf',
            'image/jpeg' => 'jpg',
            'image/png' => 'png',
            'image/webp' => 'webp',
            default => 'bin',
        };

        $dir = rtrim(UPLOADS_DIR, '/') . '/' . trim($subDir, '/');
        if (!is_dir($dir) && !mkdir($dir, 0755, true) && !is_dir($dir)) {
            Response::serverError('Could not create upload directory');
        }

        // Random name — never trust the client-supplied filename, and this
        // also prevents overwriting another patient's file.
        $name = bin2hex(random_bytes(16)) . '.' . $ext;
        $dest = $dir . '/' . $name;

        if (!move_uploaded_file($file['tmp_name'], $dest)) {
            Response::serverError('Could not save uploaded file');
        }

        return trim($subDir, '/') . '/' . $name;
    }
}
