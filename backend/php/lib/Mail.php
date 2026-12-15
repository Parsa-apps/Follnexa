<?php
declare(strict_types=1);

/**
 * Email delivery for the Follnexa API.
 *
 * Drivers (MAIL_DRIVER):
 *   - outbox  (default) writes .eml files to backend/php/storage/emails
 *   - webhook POSTs JSON to WEBHOOK_URL
 *   - smtp    speaks SMTP directly (STARTTLS on 587, implicit TLS on 465)
 *
 * Credentials come only from environment variables. Message bodies never contain
 * bearer tokens, and tokens are never written to the log.
 */

function outboxDir(): string
{
    return FOLLNEXA_ROOT . '/storage/emails';
}

function mailFrom(): string
{
    return (string) env('MAIL_FROM', 'no-reply@follnexa.example.com');
}

function writeOutbox(array $input): array
{
    $dir = outboxDir();
    if (!is_dir($dir) && !@mkdir($dir, 0770, true) && !is_dir($dir)) {
        error_log('[follnexa] mail: cannot create outbox directory');
        return ['delivered' => false, 'developmentLink' => $input['link'] ?? null];
    }
    $kind = preg_replace('/[^a-z0-9_-]/i', '', (string) ($input['kind'] ?? 'mail'));
    $path = sprintf('%s/%s_%s.eml', $dir, $kind, bin2hex(random_bytes(6)));
    $contents = sprintf(
        "To: %s\nFrom: %s\nSubject: %s\n\n%s\n\n%s\n",
        (string) $input['to'],
        mailFrom(),
        (string) $input['subject'],
        (string) $input['text'],
        (string) ($input['link'] ?? '')
    );
    if (@file_put_contents($path, $contents) === false) {
        return ['delivered' => false, 'developmentLink' => $input['link'] ?? null];
    }
    return ['delivered' => true, 'developmentLink' => $input['link'] ?? null];
}

function smtpRead($socket): string
{
    $response = '';
    while (($line = fgets($socket, 1024)) !== false) {
        $response .= $line;
        if (strlen($line) >= 4 && $line[3] === ' ') {
            break;
        }
    }
    return $response;
}

function smtpCommand($socket, string $command, array $expect): bool
{
    fwrite($socket, $command . "\r\n");
    $response = smtpRead($socket);
    $code = (int) substr($response, 0, 3);
    return in_array($code, $expect, true);
}

function smtpSend(array $input): array
{
    $host = (string) env('SMTP_HOST', '');
    if ($host === '') {
        error_log('[follnexa] mail:smtp SMTP_HOST is not configured');
        return ['delivered' => false];
    }
    $port = envInt('SMTP_PORT', 587);
    $user = (string) env('SMTP_USER', '');
    $pass = (string) env('SMTP_PASSWORD', '');
    $encryption = strtolower((string) env('SMTP_ENCRYPTION', $port === 465 ? 'ssl' : 'tls'));
    $scheme = $encryption === 'ssl' ? 'ssl' : 'tcp';
    $context = stream_context_create(['ssl' => ['verify_peer' => true, 'verify_peer_name' => true]]);
    $socket = @stream_socket_client(
        $scheme . '://' . $host . ':' . $port,
        $errno,
        $errstr,
        15,
        STREAM_CLIENT_CONNECT,
        $context
    );
    if ($socket === false) {
        error_log('[follnexa] mail:smtp connect failed (' . $errno . ')');
        return ['delivered' => false];
    }
    stream_set_timeout($socket, 15);
    $hostname = (string) (gethostname() ?: 'localhost');

    $ok = (int) substr(smtpRead($socket), 0, 3) === 220
        && smtpCommand($socket, 'EHLO ' . $hostname, [250]);

    if ($ok && $encryption === 'tls' && $port !== 465) {
        $ok = smtpCommand($socket, 'STARTTLS', [220]);
        if ($ok) {
            $ok = @stream_socket_enable_crypto($socket, true, STREAM_CRYPTO_METHOD_TLS_CLIENT) === true;
            if ($ok) {
                $ok = smtpCommand($socket, 'EHLO ' . $hostname, [250]);
            }
        }
    }

    if ($ok && $user !== '') {
        $ok = smtpCommand($socket, 'AUTH LOGIN', [334])
            && smtpCommand($socket, base64_encode($user), [334])
            && smtpCommand($socket, base64_encode($pass), [235]);
    }

    $ok = $ok
        && smtpCommand($socket, 'MAIL FROM:<' . mailFrom() . '>', [250])
        && smtpCommand($socket, 'RCPT TO:<' . (string) $input['to'] . '>', [250, 251]);

    if ($ok) {
        $ok = smtpCommand($socket, 'DATA', [354]);
    }

    if ($ok) {
        $body = str_replace("\n", "\r\n", (string) $input['text'] . "\n\n" . (string) ($input['link'] ?? ''));
        $headers = 'From: ' . mailFrom() . "\r\n"
            . 'To: ' . $input['to'] . "\r\n"
            . 'Subject: ' . $input['subject'] . "\r\n"
            . "Content-Type: text/plain; charset=utf-8\r\n";
        fwrite($socket, $headers . "\r\n" . $body . "\r\n.\r\n");
        $ok = (int) substr(smtpRead($socket), 0, 3) === 250;
    }

    smtpCommand($socket, 'QUIT', [221]);
    fclose($socket);
    if (!$ok) {
        error_log('[follnexa] mail:smtp delivery failed');
    }
    return ['delivered' => $ok, 'developmentLink' => null];
}

function webhookSend(array $input): array
{
    $url = (string) env('WEBHOOK_URL', '');
    if ($url === '' || !function_exists('curl_init')) {
        error_log('[follnexa] mail:webhook WEBHOOK_URL or curl extension missing');
        return ['delivered' => false];
    }
    $ch = curl_init($url);
    curl_setopt_array($ch, [
        CURLOPT_POST           => true,
        CURLOPT_HTTPHEADER     => ['Content-Type: application/json'],
        CURLOPT_POSTFIELDS     => json_encode([
            'to'      => $input['to'],
            'subject' => $input['subject'],
            'text'    => (string) $input['text'] . "\n\n" . (string) ($input['link'] ?? ''),
        ], JSON_UNESCAPED_UNICODE),
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_TIMEOUT        => 10,
    ]);
    $result = curl_exec($ch);
    $status = (int) curl_getinfo($ch, CURLINFO_RESPONSE_CODE);
    curl_close($ch);
    $delivered = $result !== false && $status >= 200 && $status < 300;
    if (!$delivered) {
        error_log('[follnexa] mail:webhook delivery failed with status ' . $status);
    }
    return ['delivered' => $delivered, 'developmentLink' => null];
}

function sendMail(array $input): array
{
    $driver = strtolower((string) env('MAIL_DRIVER', 'outbox'));
    $message = [
        'to'      => (string) $input['to'],
        'subject' => (string) $input['subject'],
        'text'    => (string) $input['text'],
        'link'    => $input['link'] ?? '',
        'kind'    => $input['kind'] ?? 'mail',
    ];

    return match ($driver) {
        'smtp'    => smtpSend($message),
        'webhook' => webhookSend($message),
        default   => writeOutbox($message),
    };
}
