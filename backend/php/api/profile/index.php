<?php
declare(strict_types=1);

require_once __DIR__ . '/../_shared.php';
applyCors();
enforceHttps();
requireMethod('GET', 'PATCH');

$user = requireUser();
$userId = (string) $user['id'];

if (($_SERVER['REQUEST_METHOD'] ?? 'GET') === 'PATCH') {
    $body = jsonBody();
    $current = currentUserRow($userId);

    $name = array_key_exists('name', $body)
        ? trim((string) ($body['name'] ?? ''))
        : (string) $current['name'];
    if (mb_strlen($name) < 1 || mb_strlen($name) > 60) {
        apiError(400, 'validation_error', 'Name must be between 1 and 60 characters.', ['field' => 'name']);
        exit;
    }

    $bio = $current['bio'];
    if (array_key_exists('bio', $body)) {
        $bio = trim((string) ($body['bio'] ?? ''));
        if ($bio === '') {
            $bio = null;
        }
        if ($bio !== null && mb_strlen($bio) > 300) {
            apiError(400, 'validation_error', 'Bio must be at most 300 characters.', ['field' => 'bio']);
            exit;
        }
    }

    $city = $current['city'];
    if (array_key_exists('city', $body)) {
        $city = trim((string) ($body['city'] ?? ''));
        if ($city === '') {
            $city = null;
        }
        if ($city !== null && mb_strlen($city) > 80) {
            apiError(400, 'validation_error', 'City must be at most 80 characters.', ['field' => 'city']);
            exit;
        }
    }

    dbExec(
        'UPDATE users SET name = ?, bio = ?, city = ?, updated_at = ? WHERE id = ?',
        [$name, $bio, $city, nowIso(), $userId]
    );
    writeAudit($userId, 'profile.update', 'user', $userId, ['fields' => array_keys($body)]);

    $row = currentUserRow($userId);
    apiOk(['profile' => [
        'id'        => $userId,
        'name'      => (string) $row['name'],
        'bio'       => $row['bio'],
        'city'      => $row['city'],
        'avatarUrl' => absoluteUrl($row['avatar_url']),
    ]]);
    exit;
}

$row = currentUserRow($userId);
apiOk(['profile' => mapUser($row)]);
