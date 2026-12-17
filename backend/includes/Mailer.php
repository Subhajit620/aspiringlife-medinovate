<?php
declare(strict_types=1);

require_once __DIR__ . '/../config/config.php';

use PHPMailer\PHPMailer\PHPMailer;
use PHPMailer\PHPMailer\Exception as PHPMailerException;

/** Thin wrapper around PHPMailer so callers don't repeat SMTP setup. */
final class Mailer
{
    /** Returns true on success. Never throws — logs and returns false instead, so a mail outage never breaks a booking. */
    public static function send(string $toEmail, string $toName, string $subject, string $htmlBody): bool
    {
        $host = env('SMTP_HOST');
        $user = env('SMTP_USER');

        if (!$host || !$user) {
            error_log("[Mailer] SMTP not configured (backend/.env) — skipped email to {$toEmail}: {$subject}");
            return false;
        }

        $mail = new PHPMailer(true);
        try {
            $mail->isSMTP();
            $mail->Host = $host;
            $mail->SMTPAuth = true;
            $mail->Username = $user;
            $mail->Password = (string) env('SMTP_PASS');
            $mail->SMTPSecure = PHPMailer::ENCRYPTION_STARTTLS;
            $mail->Port = (int) env('SMTP_PORT', 587);

            $mail->setFrom((string) env('SMTP_FROM_EMAIL', $user), (string) env('SMTP_FROM_NAME', 'Aspiring Medinovate'));
            $mail->addAddress($toEmail, $toName);

            $mail->isHTML(true);
            $mail->Subject = $subject;
            $mail->Body = $htmlBody;
            $mail->AltBody = strip_tags($htmlBody);

            $mail->send();
            return true;
        } catch (PHPMailerException $e) {
            error_log('[Mailer] send failed: ' . $mail->ErrorInfo);
            return false;
        }
    }
}
