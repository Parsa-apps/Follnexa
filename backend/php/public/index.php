<?php
declare(strict_types=1);

/**
 * Generic front controller. Serves /api/* from a document root that points
 * directly at this directory. The Parsa Apps deployment uses api/index.php
 * because the marketing site owns the domain root.
 */

header('X-Content-Type-Options: nosniff');
header('X-Frame-Options: DENY');

require dirname(__DIR__) . '/router.php';
