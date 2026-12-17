<?php
declare(strict_types=1);

/** Small helper so every endpoint returns JSON in the same shape. */
final class Response
{
    public static function json(array $payload, int $status = 200): never
    {
        http_response_code($status);
        header('Content-Type: application/json; charset=utf-8');
        echo json_encode($payload, JSON_UNESCAPED_SLASHES);
        exit;
    }

    public static function ok(array $data = [], string $message = ''): never
    {
        self::json(['success' => true, 'message' => $message, 'data' => $data], 200);
    }

    public static function created(array $data = [], string $message = 'Created'): never
    {
        self::json(['success' => true, 'message' => $message, 'data' => $data], 201);
    }

    public static function error(string $message, int $status = 400, array $errors = []): never
    {
        self::json(['success' => false, 'message' => $message, 'errors' => $errors], $status);
    }

    public static function unauthorized(string $message = 'Authentication required'): never
    {
        self::error($message, 401);
    }

    public static function forbidden(string $message = 'You do not have permission to do that'): never
    {
        self::error($message, 403);
    }

    public static function notFound(string $message = 'Not found'): never
    {
        self::error($message, 404);
    }

    public static function methodNotAllowed(): never
    {
        self::error('Method not allowed', 405);
    }

    public static function serverError(string $message = 'Something went wrong. Please try again.'): never
    {
        self::error($message, 500);
    }
}
