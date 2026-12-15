<?php
declare(strict_types=1);

require_once __DIR__ . '/../_shared.php';
applyCors();
enforceHttps();
requireMethod('POST');

$user = requireUser();
$campaignId = (string) routeParam('id');
$body = jsonBody();
$action = strtolower(trim((string) ($body['action'] ?? '')));

$campaign = dbOne('SELECT * FROM campaigns WHERE id = ? LIMIT 1', [$campaignId]);
if ($campaign === null) {
    apiError(404, 'not_found', 'Campaign not found.');
    exit;
}

$userId = (string) $user['id'];
$isAdmin = (string) $user['role'] === 'admin';
$isBrand = (string) $campaign['brand_id'] === $userId;
$status = (string) $campaign['status'];
$now = nowIso();

if (!in_array($action, ['apply', 'withdraw', 'decide', 'update', 'complete', 'cancel'], true)) {
    apiError(400, 'validation_error', 'Unknown campaign action.', ['field' => 'action']);
    exit;
}

/* ---------- Creator actions ---------- */
if ($action === 'apply') {
    if ($status !== 'open') {
        apiError(409, 'invalid_transition', 'This campaign is not accepting applications.');
        exit;
    }
    $message = trim((string) ($body['message'] ?? ''));
    if (mb_strlen($message) < 10 || mb_strlen($message) > 2000) {
        apiError(400, 'validation_error', 'Application message must be between 10 and 2000 characters.', ['field' => 'message']);
        exit;
    }
    $existing = dbOne('SELECT id, status FROM campaign_applications WHERE campaign_id = ? AND creator_id = ? LIMIT 1', [$campaignId, $userId]);
    if ($existing !== null && (string) $existing['status'] !== 'withdrawn') {
        apiError(409, 'already_applied', 'You have already applied to this campaign.');
        exit;
    }
    if ($existing !== null) {
        dbExec(
            'UPDATE campaign_applications SET message = ?, status = \'pending\', updated_at = ? WHERE id = ?',
            [$message, $now, (string) $existing['id']]
        );
    } else {
        dbExec(
            'INSERT INTO campaign_applications (id, campaign_id, creator_id, message, status, created_at, updated_at)
             VALUES (?, ?, ?, ?, \'pending\', ?, ?)',
            [newId(), $campaignId, $userId, $message, $now, $now]
        );
    }
    notify(
        (string) $campaign['brand_id'],
        'campaign',
        'New campaign application',
        (string) $user['name'] . ' applied to "' . (string) $campaign['title'] . '".',
        '/campaigns/' . $campaignId
    );
    writeAudit($userId, 'campaign.apply', 'campaign', $campaignId);
    apiOk(['applied' => true]);
    exit;
}

if ($action === 'withdraw') {
    $deleted = dbExec(
        'UPDATE campaign_applications SET status = \'withdrawn\', updated_at = ?
         WHERE campaign_id = ? AND creator_id = ? AND status = \'pending\'',
        [$now, $campaignId, $userId]
    );
    if ($deleted === 0) {
        apiError(409, 'invalid_transition', 'There is no pending application to withdraw.');
        exit;
    }
    writeAudit($userId, 'campaign.withdraw', 'campaign', $campaignId);
    apiOk(['withdrawn' => true]);
    exit;
}

/* ---------- Brand / admin actions from here on ---------- */
if (!$isBrand && !$isAdmin) {
    apiError(403, 'forbidden', 'Only the campaign owner can perform this action.');
    exit;
}

if ($action === 'decide') {
    $applicationId = trim((string) ($body['applicationId'] ?? ''));
    $decision = strtolower(trim((string) ($body['decision'] ?? '')));
    if ($applicationId === '' || !in_array($decision, ['accept', 'reject'], true)) {
        apiError(400, 'validation_error', 'applicationId and decision (accept|reject) are required.');
        exit;
    }
    $application = dbOne(
        'SELECT id, creator_id, status FROM campaign_applications WHERE id = ? AND campaign_id = ? LIMIT 1',
        [$applicationId, $campaignId]
    );
    if ($application === null) {
        apiError(404, 'not_found', 'Application not found.');
        exit;
    }
    if ((string) $application['status'] !== 'pending') {
        apiError(409, 'invalid_transition', 'This application has already been decided.');
        exit;
    }
    if ($decision === 'reject') {
        dbExec('UPDATE campaign_applications SET status = \'rejected\', updated_at = ? WHERE id = ?', [$now, $applicationId]);
        notify(
            (string) $application['creator_id'],
            'campaign',
            'Application declined',
            'Your application for "' . (string) $campaign['title'] . '" was declined.',
            '/campaigns/' . $campaignId
        );
        writeAudit($userId, 'campaign.decide', 'campaign', $campaignId, ['decision' => 'reject']);
        apiOk(['decided' => true]);
        exit;
    }

    $budget = (int) $campaign['budget_points'];
    $db->beginTransaction();
    try {
        recordPoints(
            (string) $campaign['brand_id'],
            -$budget,
            'campaign_escrow',
            'Escrow for campaign ' . (string) $campaign['title'],
            'campaign',
            $campaignId,
            'campaign:' . $campaignId . ':escrow'
        );
        dbExec('UPDATE campaign_applications SET status = \'accepted\', updated_at = ? WHERE id = ?', [$now, $applicationId]);
        dbExec(
            'UPDATE campaign_applications SET status = \'rejected\', updated_at = ?
             WHERE campaign_id = ? AND status = \'pending\' AND id <> ?',
            [$now, $campaignId, $applicationId]
        );
        dbExec(
            'UPDATE campaigns SET status = \'in_progress\', escrow_points = ?, updated_at = ? WHERE id = ?',
            [$budget, $now, $campaignId]
        );
        notify(
            (string) $application['creator_id'],
            'campaign',
            'Application accepted',
            'You were selected for "' . (string) $campaign['title'] . '".',
            '/campaigns/' . $campaignId
        );
        writeAudit($userId, 'campaign.decide', 'campaign', $campaignId, ['decision' => 'accept', 'applicationId' => $applicationId]);
        $db->commit();
    } catch (Throwable $e) {
        $db->rollBack();
        error_log('[follnexa] campaign accept failed: ' . $e->getMessage());
        apiError(500, 'server_error', 'Could not accept the application.');
        exit;
    }
    apiOk(['decided' => true]);
    exit;
}

if ($action === 'update') {
    $note = trim((string) ($body['note'] ?? ''));
    $progress = (int) ($body['progress'] ?? 0);
    if (mb_strlen($note) < 3 || mb_strlen($note) > 2000) {
        apiError(400, 'validation_error', 'Update note must be between 3 and 2000 characters.', ['field' => 'note']);
        exit;
    }
    if ($progress < 0 || $progress > 100) {
        apiError(400, 'validation_error', 'Progress must be between 0 and 100.', ['field' => 'progress']);
        exit;
    }
    if (!in_array($status, ['open', 'in_progress'], true)) {
        apiError(409, 'invalid_transition', 'This campaign is not active.');
        exit;
    }
    dbExec(
        'INSERT INTO campaign_updates (id, campaign_id, author_id, note, progress, created_at)
         VALUES (?, ?, ?, ?, ?, ?)',
        [newId(), $campaignId, $userId, $note, $progress, $now]
    );
    dbExec('UPDATE campaigns SET updated_at = ? WHERE id = ?', [$now, $campaignId]);
    apiOk(['updated' => true]);
    exit;
}

if ($action === 'complete') {
    if ($status !== 'in_progress') {
        apiError(409, 'invalid_transition', 'Only an in-progress campaign can be completed.');
        exit;
    }
    $accepted = dbOne(
        'SELECT creator_id FROM campaign_applications WHERE campaign_id = ? AND status = \'accepted\' LIMIT 1',
        [$campaignId]
    );
    if ($accepted === null) {
        apiError(409, 'invalid_transition', 'No accepted creator for this campaign.');
        exit;
    }
    $escrow = (int) $campaign['escrow_points'];
    $db->beginTransaction();
    try {
        if ($escrow > 0) {
            recordPoints(
                (string) $accepted['creator_id'],
                $escrow,
                'campaign_reward',
                'Reward for campaign ' . (string) $campaign['title'],
                'campaign',
                $campaignId,
                'campaign:' . $campaignId . ':reward'
            );
        }
        dbExec('UPDATE campaigns SET status = \'completed\', escrow_points = 0, updated_at = ? WHERE id = ?', [$now, $campaignId]);
        notify(
            (string) $accepted['creator_id'],
            'campaign',
            'Campaign completed',
            'The campaign "' . (string) $campaign['title'] . '" was completed and ' . $escrow . ' points were credited.',
            '/campaigns/' . $campaignId
        );
        writeAudit($userId, 'campaign.complete', 'campaign', $campaignId, ['escrowPoints' => $escrow]);
        $db->commit();
    } catch (Throwable $e) {
        $db->rollBack();
        error_log('[follnexa] campaign complete failed: ' . $e->getMessage());
        apiError(500, 'server_error', 'Could not complete the campaign.');
        exit;
    }
    apiOk(['completed' => true]);
    exit;
}

// cancel
if (!in_array($status, ['open', 'in_progress'], true)) {
    apiError(409, 'invalid_transition', 'This campaign cannot be cancelled.');
    exit;
}
$escrow = (int) $campaign['escrow_points'];
$db->beginTransaction();
try {
    if ($escrow > 0) {
        recordPoints(
            (string) $campaign['brand_id'],
            $escrow,
            'refund',
            'Escrow refund for cancelled campaign ' . (string) $campaign['title'],
            'campaign',
            $campaignId,
            'campaign:' . $campaignId . ':refund'
        );
    }
    dbExec('UPDATE campaigns SET status = \'cancelled\', escrow_points = 0, updated_at = ? WHERE id = ?', [$now, $campaignId]);
    dbExec(
        'UPDATE campaign_applications SET status = \'rejected\', updated_at = ?
         WHERE campaign_id = ? AND status = \'pending\'',
        [$now, $campaignId]
    );
    writeAudit($userId, 'campaign.cancel', 'campaign', $campaignId, ['refunded' => $escrow]);
    $db->commit();
} catch (Throwable $e) {
    $db->rollBack();
    error_log('[follnexa] campaign cancel failed: ' . $e->getMessage());
    apiError(500, 'server_error', 'Could not cancel the campaign.');
    exit;
}

apiOk(['cancelled' => true]);
