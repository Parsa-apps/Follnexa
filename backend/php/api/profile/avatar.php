<?php
declare(strict_types=1);

require_once __DIR__ . '/../_shared.php';
applyCors();
enforceHttps();
requireMethod('POST');

$user = requireUser();
$userId = (string) $user['id'];

if (!isset($_FILES['avatar']) || !is_array($_FILES['avatar'])) {
    apiError(400, 'validation_error', 'An avatar file is required.', ['field' => 'avatar']);
    exit;
}
$file = $_FILES['avatar'];
if ((int) ($file['error'] ?? UPLOAD_ERR_NO_FILE) !== UPLOAD_ERR_OK) {
    apiError(400, 'validation_error', 'The uploaded file could not be read.', ['field' => 'avatar']);
    exit;
}
$maxBytes = 2 * 1024 * 1024;
if ((int) ($file['size'] ?? 0) <= 0 || (int) $file['size'] > $maxBytes) {
    apiError(413, 'file_too_large', 'Avatar must be between 1 byte and 2 MB.');
    exit;
}
$tmp = (string) ($file['tmp_name'] ?? '');
if ($tmp === '' || !is_uploaded_file($tmp)) {
    apiError(400, 'validation_error', 'Invalid upload.');
    exit;
}

$finfo = new finfo(FILEINFO_MIME_TYPE);
$mime = (string) $finfo->file($tmp);
$extension = match ($mime) {
    'image/jpeg' => 'jpg',
    'image/png'  => 'png',
    'image/webp' => 'webp',
    default      => null,
};
if ($extension === null) {
    apiError(415, 'unsupported_media', 'Use a JPEG, PNG or WebP image.');
    exit;
}

$directory = dirname(__DIR__) . '/public/api/uploads/avatars';
if (!is_dir($directory) && !mkdir($directory, 0770, true) && !is_dir($directory)) {
    apiError(500, 'server_error', 'Could not prepare the upload directory.');
    exit;
}
$filename = newId() . '.' . $extension;
$destination = $directory . '/' . $filename;
if (!move_uploaded_file($tmp, $destination)) {
    apiError(500, 'server_error', 'Could not store the uploaded avatar.');
    exit;
}
chmod($destination, 0640);

$relativePath = '/api/uploads/avatars/' . $filename;
$previous = dbValue('SELECT avatar_url FROM users WHERE id = ? LIMIT 1', [$userId]);
dbExec(
    'UPDATE users SET avatar_url = ?, updated_at = ? WHERE id = ?',
    [$relativePath, nowIso(), $userId]
);
writeAudit($userId, 'profile.avatar', 'user', $userId);

if (is_string($previous) && str_starts_with($previous, '/api/uploads/avatars/')) {
    $oldFile = dirname(__DIR__) . '/public' . $previous;
    if (is_file($oldFile)) {
        @unlink($oldFile);
    }
}

apiOk(['avatarUrl' => absoluteUrl($relativePath)]);
