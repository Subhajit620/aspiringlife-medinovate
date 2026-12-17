<?php
/**
 * MongoDB Atlas connection module for Aspiring Medinovate Healthcare.
 * Manages clean database connectivity, credential validation, and error handling.
 */
declare(strict_types=1);

require_once __DIR__ . '/config.php';

use MongoDB\Client;
use MongoDB\Database;

final class DB
{
    private static ?Client $client = null;
    private static ?Database $db = null;
    private static bool $isConnected = false;

    public static function client(): Client
    {
        if (self::$client === null) {
            $uri = defined('MONGODB_URI') ? trim((string) MONGODB_URI) : '';
            if ($uri === '') {
                error_log('[MongoDB Atlas] Error: MONGODB_URI environment variable is not defined.');
                throw new RuntimeException('Database connection string is missing in configuration.');
            }

            $driverOptions = [
                'typeMap' => ['root' => 'array', 'document' => 'array', 'array' => 'array'],
            ];

            try {
                self::$client = new Client($uri, [], $driverOptions);
                self::$client->selectDatabase('admin')->command(['ping' => 1]);
                self::$isConnected = true;
            } catch (Throwable $e) {
                try {
                    $caCandidates = [
                        '/etc/ssl/certs/ca-certificates.crt',   // Debian / Ubuntu
                        '/etc/pki/tls/certs/ca-bundle.crt',     // RHEL / CentOS / Rocky
                        'C:/xampp/apache/bin/curl-ca-bundle.crt', // Windows XAMPP
                    ];
                    $caFile = null;
                    foreach ($caCandidates as $candidate) {
                        if (is_file($candidate)) {
                            $caFile = $candidate;
                            break;
                        }
                    }
                    if ($caFile !== null) {
                        $uriOpts = ['tlsCAFile' => $caFile];
                    } elseif (!IS_PRODUCTION) {
                        $uriOpts = ['tlsAllowInvalidCertificates' => true];
                    } else {
                        throw $e;
                    }
                    self::$client = new Client($uri, $uriOpts, $driverOptions);
                    self::$client->selectDatabase('admin')->command(['ping' => 1]);
                    self::$isConnected = true;
                } catch (Throwable $e2) {
                    error_log('[MongoDB Atlas] Connection failed: ' . $e2->getMessage());
                    self::$client = null;
                    self::$isConnected = false;
                    throw new RuntimeException('Unable to establish connection to MongoDB Atlas. Please check network/credentials.');
                }
            }
        }
        return self::$client;
    }

    public static function db(): Database
    {
        if (self::$db === null) {
            $dbName = defined('MONGODB_DB') ? MONGODB_DB : 'aspiring_life';
            self::$db = self::client()->selectDatabase($dbName);
        }
        return self::$db;
    }

    public static function collection(string $name): \MongoDB\Collection
    {
        return self::db()->selectCollection($name);
    }

    public static function isConnected(): bool
    {
        if (!self::$isConnected) {
            try {
                self::client();
            } catch (Throwable) {
                return false;
            }
        }
        return self::$isConnected;
    }
}
