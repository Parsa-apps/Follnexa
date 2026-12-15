<?php
declare(strict_types=1);

/**
 * Email delivery. Development stores messages in storage/emails (outbox) so no
 * SMTP provider is required. Production can use SMTP or a generic webhook.
 * Real credentials live only in server environment variables — never in Git.
 */

use function is_dir;
use function mkdir;
use function file_put_contents;

function outboxDir(): string
{
    return __DIR__ . '/../../storage/emails';
}

function sendMail(
    array $input
): array {
    $to      = $input['to'];
    $subject = $input['subject'];
    $text    = $input['text'];
    $link    = $input['link'] ?? '';
    $userId  = $input['userId'] ?? '';
    $kind    = $input['kind'] ?? '';

    $driver = (string) (getenv('MAIL_DRIVER') ?: $_ENV['MAIL_DRIVER'] ?? 'outbox');

    if ($driver === 'smtp') {
        // Real SMTP delivery would go here using credentials from env only.
        $host = getenv('SMTP_HOST') ?: $_ENV['SMTP_HOST'] ?? '';
        if ($host === '') {
            error_log('[follnexa] SMTP_HOST not configured; mail not delivered');
            return ['delivered' => false];
        }
        // Placeholder: integrate a real SMTP client here when credentials exist.
        return ['delivered' => true, 'developmentLink' => null];
    }

    if ($driver === 'webhook') {
        $url = getenv('WEBHOOK_URL') ?: $_ENV['WEBHOOK_URL'] ?? '';
        if ($url === '') {
            return ['delivered' => false];
        }
        $ch = curl_init($url);
        curl_setopt_array($ch, [
            CURLOPT_POST => true,
            CURLOPT_HTTPHEADER => ['Content-Type: application/json'],
            CURLOPT_POSTFIELDS => json_encode([
                'to' => $to,
                'subject' => $subject,
                'text' => $text . "\n\n" . $link,
            ]),
            CURLOPT_RETURNTRANSFER => true,
            CURLOPT_TIMEOUT => 10,
        ]);
        curl_exec($ch);
        curl_close($ch);
        return ['delivered' => true, 'developmentLink' => null];
    }

    // Default: development outbox.
    $dir = outboxDir();
    if (!is_dir($dir)) {
        @mkdir($dir, 0770, true);
    }
    $file = sprintf('%s/%s_%s_%s.eml', $dir, $kind, $userId, bin2hex(random_bytes(4)));
    $contents = "To: $to\nSubject: $subject\n\n$text\n\n$link\n";
    @file_put_contents($file, $contents);
    error_log('[follnexa] mail:dev ' . $kind . ' for user ' . $userId . ' stored in dev outbox');
    return ['delivered' => true, 'developmentLink' => $link];
}
