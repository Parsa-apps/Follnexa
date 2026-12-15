<?php
declare(strict_types=1);

require_once __DIR__ . '/../_shared.php';
applyCors();
enforceHttps();
requireMethod('GET');

$user = requireUser();
$row = findOrder((string) routeParam('id'));
if ($row === null) {
    apiError(404, 'not_found', 'Order not found.');
    exit;
}
requireOrderAccess($row, $user);

apiOk(orderDetailPayload($row));
