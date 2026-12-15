<?php
declare(strict_types=1);

/**
 * Android uses POST /api/orders for creation, while the internal handler is
 * named create.php. Dispatch by method so both forms resolve identically.
 */

require_once __DIR__ . '/../_shared.php';
requireMethod('GET', 'POST');

if (($_SERVER['REQUEST_METHOD'] ?? 'GET') === 'POST') {
    require __DIR__ . '/create.php';
} else {
    require __DIR__ . '/index.php';
}
