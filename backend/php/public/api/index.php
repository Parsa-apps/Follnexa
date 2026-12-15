<?php
declare(strict_types=1);

/**
 * Front controller for the Parsa Apps deployment: the domain root is owned by
 * the marketing site, so /api/* is routed here by Nginx and this file boots
 * the shared router two directories above.
 */

header('X-Content-Type-Options: nosniff');
header('X-Frame-Options: DENY');

require dirname(__DIR__, 2) . '/router.php';
