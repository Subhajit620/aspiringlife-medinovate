<?php
declare(strict_types=1);

require_once is_file(__DIR__ . '/../config/database.php')
    ? __DIR__ . '/../config/database.php'
    : __DIR__ . '/../config/database.recover.php';

/**
 * OTP generation + delivery for patient mobile login.
 *
 * No SMS provider is wired up yet (SMS_PROVIDER is blank in .env by default).
 * In that "dev mode" the OTP is stored normally but ALSO returned in the API
 * response and written to the PHP error log, purely so this flow is testable
 * end-to-end without a paid SMS account. Wire a real provider in
 * self::deliver() before going to production — and once SMS_PROVIDER is set,
 * the OTP stops being echoed back to the client.
 */
final class OtpService
{
    private const TTL_SECONDS = 300; // 5 minutes

    public static function generateAndSend(string $mobile): array
    {
        $code = str_pad((string) random_int(0, 999999), 6, '0', STR_PAD_LEFT);
        $hash = password_hash($code, PASSWORD_BCRYPT, ['cost' => 10]);

        DB::collection('otp_codes')->updateOne(
            ['mobile' => $mobile],
            ['$set' => [
                'mobile' => $mobile,
                'code_hash' => $hash,
                'expires_at' => new \MongoDB\BSON\UTCDateTime((time() + self::TTL_SECONDS) * 1000),
                'attempts' => 0,
                'created_at' => new \MongoDB\BSON\UTCDateTime(),
            ]],
            ['upsert' => true]
        );

        // Never echo OTPs in API responses in production, even if SMS_PROVIDER is unset.
        $devMode = !IS_PRODUCTION && !env('SMS_PROVIDER');
        self::deliver($mobile, $code, $devMode);

        return [
            'sent' => true,
            'expires_in' => self::TTL_SECONDS,
            'dev_otp' => $devMode ? $code : null, // only populated when no SMS provider is configured
        ];
    }

    public static function verify(string $mobile, string $code): bool
    {
        $col = DB::collection('otp_codes');
        $record = $col->findOne(['mobile' => $mobile]);
        if (!$record) {
            return false;
        }

        if ($record['attempts'] >= 5) {
            return false; // burnt after 5 wrong tries, must request a new OTP
        }

        $expiresAt = $record['expires_at']->toDateTime()->getTimestamp();
        if (time() > $expiresAt) {
            return false;
        }

        $col->updateOne(['mobile' => $mobile], ['$inc' => ['attempts' => 1]]);

        if (!password_verify($code, $record['code_hash'])) {
            return false;
        }

        $col->deleteOne(['mobile' => $mobile]); // one-time use
        return true;
    }

    private static function deliver(string $mobile, string $code, bool $devMode): void
    {
        if ($devMode) {
            error_log("[DEV OTP] {$mobile} -> {$code} (SMS_PROVIDER not configured, see backend/.env)");
            return;
        }

        // TODO: wire a real provider, e.g.:
        // if (env('SMS_PROVIDER') === 'twilio') { ...Twilio\Rest\Client...->messages->create(...); }
        // if (env('SMS_PROVIDER') === 'msg91')  { ...cURL to MSG91's REST API... }
        error_log("[OTP] SMS_PROVIDER is set to '" . env('SMS_PROVIDER') . "' but no delivery code exists yet for it — see OtpService::deliver().");
    }
}
