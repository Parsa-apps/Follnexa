<?php
declare(strict_types=1);

/**
 * Secure password hashing (bcrypt / argon2id). Algorithms and cost are server-side;
 * clients never see hashes.
 */

use function password_hash;
use function password_verify;
use function PASSWORD_ARGON2ID;
use function PASSWORD_DEFAULT;
use function defined;

function hashPassword(string $password): string
{
    $algo = defined('PASSWORD_ARGON2ID') ? PASSWORD_ARGON2ID : PASSWORD_DEFAULT;
    return password_hash($password, $algo);
}

function verifyPassword(string $password, string $hash): bool
{
    return password_verify($password, $hash);
}
