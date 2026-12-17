<?php
declare(strict_types=1);

require_once __DIR__ . '/../config/config.php';
require_once __DIR__ . '/Response.php';

/**
 * Session bootstrap + role-based access control.
 *
 * One PHP session covers all three roles (admin / doctor / patient) — the
 * role actually logged in is stored alongside the user id, so a doctor
 * session can never satisfy an admin-only endpoint and vice versa.
 */
final class Auth
{
    private static bool $started = false;

    public static function start(): void
    {
        if (self::$started) {
            return;
        }
        self::$started = true;

        session_name('amh_session');
        session_set_cookie_params([
            'lifetime' => SESSION_LIFETIME_MIN * 60,
            'path' => '/',
            'httponly' => true,
            'samesite' => 'Lax',
            'secure' => IS_PRODUCTION, // requires HTTPS in production
        ]);
        session_start();

        // Idle timeout, independent of the cookie's own expiry.
        $lastActivity = $_SESSION['_last_activity'] ?? null;
        if ($lastActivity !== null && (time() - $lastActivity) > SESSION_LIFETIME_MIN * 60) {
            $_SESSION = [];
            session_destroy();
            session_start();
        }
        $_SESSION['_last_activity'] = time();
    }

    public static function login(string $role, string $userId, array $extra = []): void
    {
        self::start();
        session_regenerate_id(true); // prevent session fixation
        $_SESSION['role'] = $role;
        $_SESSION['user_id'] = $userId;
        $_SESSION['csrf_token'] = bin2hex(random_bytes(32));
        foreach ($extra as $k => $v) {
            $_SESSION[$k] = $v;
        }
    }

    public static function logout(): void
    {
        self::start();
        $_SESSION = [];
        if (ini_get('session.use_cookies')) {
            $params = session_get_cookie_params();
            setcookie(session_name(), '', time() - 42000, $params['path'], $params['domain'], $params['secure'], $params['httponly']);
        }
        session_destroy();
    }

    public static function check(): bool
    {
        self::start();
        return isset($_SESSION['role'], $_SESSION['user_id']);
    }

    public static function role(): ?string
    {
        self::start();
        return $_SESSION['role'] ?? null;
    }

    public static function userId(): ?string
    {
        self::start();
        return $_SESSION['user_id'] ?? null;
    }

    public static function name(): string
    {
        self::start();
        return $_SESSION['name'] ?? '';
    }

    public static function csrfToken(): string
    {
        self::start();
        if (empty($_SESSION['csrf_token'])) {
            $_SESSION['csrf_token'] = bin2hex(random_bytes(32));
        }
        return $_SESSION['csrf_token'];
    }

    /** Call at the top of any state-changing endpoint (POST/PUT/DELETE). */
    public static function verifyCsrf(): void
    {
        self::start();
        $sent = $_SERVER['HTTP_X_CSRF_TOKEN'] ?? '';
        $expected = $_SESSION['csrf_token'] ?? '';
        if ($expected === '' || !hash_equals($expected, $sent)) {
            Response::forbidden('Invalid or missing CSRF token');
        }
    }

    /** Aborts with 401/403 unless the session matches one of the given roles. */
    public static function requireRole(string ...$roles): void
    {
        self::start();
        if (!self::check()) {
            Response::unauthorized('Please log in to continue');
        }
        if (!in_array(self::role(), $roles, true)) {
            Response::forbidden('This action requires: ' . implode(' or ', $roles));
        }
    }

    public static function hashPassword(string $plain): string
    {
        return password_hash($plain, PASSWORD_BCRYPT, ['cost' => 12]);
    }

    public static function verifyPassword(string $plain, string $hash): bool
    {
        return password_verify($plain, $hash);
    }
}
