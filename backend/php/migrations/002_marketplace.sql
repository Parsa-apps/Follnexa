-- Follnexa backend migration 002 — marketplace, creator, campaign and content tables.
-- Additive only: 001_schema.sql is never modified. Safe to re-run on MariaDB 10.6+.
-- All ids are CHAR(32) hex strings (16 random bytes) so they join cleanly to users.id.

CREATE TABLE IF NOT EXISTS schema_migrations (
    version VARCHAR(100) NOT NULL,
    applied_at DATETIME NOT NULL,
    PRIMARY KEY (version)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

INSERT INTO schema_migrations (version, applied_at)
VALUES ('001_schema', UTC_TIMESTAMP()), ('002_marketplace', UTC_TIMESTAMP())
ON DUPLICATE KEY UPDATE version = VALUES(version);

/* ---------- users: onboarding + profile fields ---------- */
ALTER TABLE users
    ADD COLUMN IF NOT EXISTS avatar_url VARCHAR(500) DEFAULT NULL,
    ADD COLUMN IF NOT EXISTS bio TEXT DEFAULT NULL,
    ADD COLUMN IF NOT EXISTS city VARCHAR(80) DEFAULT NULL,
    ADD COLUMN IF NOT EXISTS referred_by CHAR(32) DEFAULT NULL,
    ADD COLUMN IF NOT EXISTS email_verified_at DATETIME DEFAULT NULL;

ALTER TABLE users
    ADD INDEX IF NOT EXISTS idx_users_referred_by (referred_by);

-- MariaDB has no "ADD CONSTRAINT IF NOT EXISTS"; guard the FK so this file is re-runnable.
SET @fk_exists := (
    SELECT COUNT(*) FROM information_schema.REFERENTIAL_CONSTRAINTS
    WHERE CONSTRAINT_SCHEMA = DATABASE() AND CONSTRAINT_NAME = 'fk_users_referred_by'
);
SET @fk_sql := IF(
    @fk_exists = 0,
    'ALTER TABLE users ADD CONSTRAINT fk_users_referred_by FOREIGN KEY (referred_by) REFERENCES users(id) ON DELETE SET NULL',
    'DO 0'
);
PREPARE fk_stmt FROM @fk_sql;
EXECUTE fk_stmt;
DEALLOCATE PREPARE fk_stmt;

/* ---------- services ---------- */
CREATE TABLE IF NOT EXISTS services (
    id CHAR(32) NOT NULL PRIMARY KEY,
    seller_id CHAR(32) NOT NULL,
    title VARCHAR(160) NOT NULL,
    title_fa VARCHAR(160) NOT NULL DEFAULT '',
    description TEXT NOT NULL,
    description_fa TEXT DEFAULT NULL,
    category VARCHAR(40) NOT NULL,
    price_points INT UNSIGNED NOT NULL,
    delivery_days SMALLINT UNSIGNED NOT NULL DEFAULT 3,
    status ENUM('draft','active','paused','removed') NOT NULL DEFAULT 'active',
    cover_color VARCHAR(16) NOT NULL DEFAULT '#0FA37F',
    rating DECIMAL(3,2) NOT NULL DEFAULT 0.00,
    reviews_count INT UNSIGNED NOT NULL DEFAULT 0,
    created_at DATETIME NOT NULL,
    updated_at DATETIME NOT NULL,
    CONSTRAINT fk_services_seller FOREIGN KEY (seller_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_services_status_category (status, category),
    INDEX idx_services_seller (seller_id),
    INDEX idx_services_created (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

/* ---------- orders + escrow bookkeeping ---------- */
CREATE TABLE IF NOT EXISTS orders (
    id CHAR(32) NOT NULL PRIMARY KEY,
    service_id CHAR(32) NOT NULL,
    buyer_id CHAR(32) NOT NULL,
    seller_id CHAR(32) NOT NULL,
    status ENUM('pending','in_progress','delivered','completed','cancelled','disputed') NOT NULL DEFAULT 'pending',
    price_points INT UNSIGNED NOT NULL,
    fee_points INT UNSIGNED NOT NULL DEFAULT 0,
    seller_earnings INT UNSIGNED NOT NULL DEFAULT 0,
    brief TEXT NOT NULL,
    deadline DATETIME DEFAULT NULL,
    created_at DATETIME NOT NULL,
    updated_at DATETIME NOT NULL,
    completed_at DATETIME DEFAULT NULL,
    cancelled_at DATETIME DEFAULT NULL,
    CONSTRAINT fk_orders_service FOREIGN KEY (service_id) REFERENCES services(id),
    CONSTRAINT fk_orders_buyer FOREIGN KEY (buyer_id) REFERENCES users(id),
    CONSTRAINT fk_orders_seller FOREIGN KEY (seller_id) REFERENCES users(id),
    INDEX idx_orders_buyer (buyer_id, created_at),
    INDEX idx_orders_seller (seller_id, created_at),
    INDEX idx_orders_status (status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS order_events (
    id CHAR(32) NOT NULL PRIMARY KEY,
    order_id CHAR(32) NOT NULL,
    actor_id CHAR(32) DEFAULT NULL,
    from_status VARCHAR(24) NOT NULL DEFAULT '',
    to_status VARCHAR(24) NOT NULL,
    note TEXT DEFAULT NULL,
    created_at DATETIME NOT NULL,
    CONSTRAINT fk_order_events_order FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
    CONSTRAINT fk_order_events_actor FOREIGN KEY (actor_id) REFERENCES users(id) ON DELETE SET NULL,
    INDEX idx_order_events_order (order_id, created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS reviews (
    id CHAR(32) NOT NULL PRIMARY KEY,
    order_id CHAR(32) NOT NULL,
    service_id CHAR(32) NOT NULL,
    author_id CHAR(32) NOT NULL,
    seller_id CHAR(32) NOT NULL,
    rating TINYINT UNSIGNED NOT NULL,
    comment TEXT NOT NULL,
    created_at DATETIME NOT NULL,
    CONSTRAINT fk_reviews_order FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
    CONSTRAINT fk_reviews_service FOREIGN KEY (service_id) REFERENCES services(id) ON DELETE CASCADE,
    CONSTRAINT fk_reviews_author FOREIGN KEY (author_id) REFERENCES users(id) ON DELETE CASCADE,
    CONSTRAINT fk_reviews_seller FOREIGN KEY (seller_id) REFERENCES users(id) ON DELETE CASCADE,
    UNIQUE KEY uq_reviews_order (order_id),
    INDEX idx_reviews_service (service_id, created_at),
    INDEX idx_reviews_seller (seller_id),
    CONSTRAINT chk_reviews_rating CHECK (rating BETWEEN 1 AND 5)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS disputes (
    id CHAR(32) NOT NULL PRIMARY KEY,
    order_id CHAR(32) NOT NULL,
    opened_by CHAR(32) NOT NULL,
    reason TEXT NOT NULL,
    status ENUM('open','resolved_refund','resolved_release','rejected') NOT NULL DEFAULT 'open',
    resolution TEXT DEFAULT NULL,
    resolved_by CHAR(32) DEFAULT NULL,
    created_at DATETIME NOT NULL,
    resolved_at DATETIME DEFAULT NULL,
    CONSTRAINT fk_disputes_order FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
    CONSTRAINT fk_disputes_opened_by FOREIGN KEY (opened_by) REFERENCES users(id),
    CONSTRAINT fk_disputes_resolved_by FOREIGN KEY (resolved_by) REFERENCES users(id) ON DELETE SET NULL,
    INDEX idx_disputes_order (order_id),
    INDEX idx_disputes_status (status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS transactions (
    id CHAR(32) NOT NULL PRIMARY KEY,
    user_id CHAR(32) NOT NULL,
    amount INT NOT NULL,
    type VARCHAR(32) NOT NULL,
    reference_type VARCHAR(32) DEFAULT NULL,
    reference_id CHAR(32) DEFAULT NULL,
    description VARCHAR(255) NOT NULL,
    balance_after INT NOT NULL,
    idempotency_key VARCHAR(100) NOT NULL,
    created_by CHAR(32) DEFAULT NULL,
    created_at DATETIME NOT NULL,
    CONSTRAINT fk_transactions_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    CONSTRAINT fk_transactions_created_by FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL,
    UNIQUE KEY uq_transactions_idempotency (idempotency_key),
    INDEX idx_transactions_user (user_id, created_at),
    INDEX idx_transactions_type (type),
    INDEX idx_transactions_ref (reference_type, reference_id),
    CONSTRAINT chk_transactions_amount CHECK (amount <> 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

/* ---------- referrals ---------- */
CREATE TABLE IF NOT EXISTS referrals (
    id CHAR(32) NOT NULL PRIMARY KEY,
    referrer_id CHAR(32) NOT NULL,
    referred_id CHAR(32) NOT NULL,
    code VARCHAR(40) NOT NULL,
    status ENUM('pending','rewarded','flagged','void') NOT NULL DEFAULT 'pending',
    reward_referrer INT UNSIGNED NOT NULL DEFAULT 0,
    reward_referred INT UNSIGNED NOT NULL DEFAULT 0,
    ip VARCHAR(64) DEFAULT NULL,
    flagged_reason VARCHAR(255) DEFAULT NULL,
    created_at DATETIME NOT NULL,
    rewarded_at DATETIME DEFAULT NULL,
    CONSTRAINT fk_referrals_referrer FOREIGN KEY (referrer_id) REFERENCES users(id) ON DELETE CASCADE,
    CONSTRAINT fk_referrals_referred FOREIGN KEY (referred_id) REFERENCES users(id) ON DELETE CASCADE,
    UNIQUE KEY uq_referrals_referred (referred_id),
    INDEX idx_referrals_referrer (referrer_id),
    INDEX idx_referrals_status (status),
    CONSTRAINT chk_referrals_self CHECK (referrer_id <> referred_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

/* ---------- creator profiles ---------- */
CREATE TABLE IF NOT EXISTS creator_profiles (
    user_id CHAR(32) NOT NULL PRIMARY KEY,
    headline VARCHAR(160) NOT NULL DEFAULT '',
    categories TEXT NOT NULL,
    portfolio MEDIUMTEXT NOT NULL,
    followers_range VARCHAR(40) NOT NULL DEFAULT '',
    engagement_rate DECIMAL(6,2) NOT NULL DEFAULT 0.00,
    verified TINYINT(1) NOT NULL DEFAULT 0,
    rating DECIMAL(3,2) NOT NULL DEFAULT 0.00,
    completed_orders INT UNSIGNED NOT NULL DEFAULT 0,
    created_at DATETIME NOT NULL,
    updated_at DATETIME NOT NULL,
    CONSTRAINT fk_creator_profiles_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_creator_profiles_verified (verified),
    INDEX idx_creator_profiles_rating (rating)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

/* ---------- campaigns ---------- */
CREATE TABLE IF NOT EXISTS campaigns (
    id CHAR(32) NOT NULL PRIMARY KEY,
    brand_id CHAR(32) NOT NULL,
    title VARCHAR(160) NOT NULL,
    description TEXT NOT NULL,
    category VARCHAR(40) NOT NULL,
    budget_points INT UNSIGNED NOT NULL,
    status ENUM('draft','open','in_progress','completed','cancelled','removed') NOT NULL DEFAULT 'open',
    deadline DATETIME DEFAULT NULL,
    requirements TEXT NOT NULL,
    escrow_points INT UNSIGNED NOT NULL DEFAULT 0,
    created_at DATETIME NOT NULL,
    updated_at DATETIME NOT NULL,
    CONSTRAINT fk_campaigns_brand FOREIGN KEY (brand_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_campaigns_status (status, created_at),
    INDEX idx_campaigns_brand (brand_id),
    INDEX idx_campaigns_category (category)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS campaign_applications (
    id CHAR(32) NOT NULL PRIMARY KEY,
    campaign_id CHAR(32) NOT NULL,
    creator_id CHAR(32) NOT NULL,
    message TEXT NOT NULL,
    status ENUM('pending','accepted','rejected','withdrawn') NOT NULL DEFAULT 'pending',
    created_at DATETIME NOT NULL,
    updated_at DATETIME NOT NULL,
    CONSTRAINT fk_campaign_apps_campaign FOREIGN KEY (campaign_id) REFERENCES campaigns(id) ON DELETE CASCADE,
    CONSTRAINT fk_campaign_apps_creator FOREIGN KEY (creator_id) REFERENCES users(id) ON DELETE CASCADE,
    UNIQUE KEY uq_campaign_apps (campaign_id, creator_id),
    INDEX idx_campaign_apps_creator (creator_id),
    INDEX idx_campaign_apps_status (campaign_id, status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS campaign_updates (
    id CHAR(32) NOT NULL PRIMARY KEY,
    campaign_id CHAR(32) NOT NULL,
    author_id CHAR(32) NOT NULL,
    note TEXT NOT NULL,
    progress TINYINT UNSIGNED NOT NULL DEFAULT 0,
    created_at DATETIME NOT NULL,
    CONSTRAINT fk_campaign_updates_campaign FOREIGN KEY (campaign_id) REFERENCES campaigns(id) ON DELETE CASCADE,
    CONSTRAINT fk_campaign_updates_author FOREIGN KEY (author_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_campaign_updates_campaign (campaign_id, created_at),
    CONSTRAINT chk_campaign_updates_progress CHECK (progress BETWEEN 0 AND 100)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

/* ---------- content studio ---------- */
CREATE TABLE IF NOT EXISTS content_items (
    id CHAR(32) NOT NULL PRIMARY KEY,
    user_id CHAR(32) NOT NULL,
    title VARCHAR(200) NOT NULL,
    body MEDIUMTEXT NOT NULL,
    hashtags VARCHAR(500) NOT NULL DEFAULT '',
    status ENUM('draft','scheduled','published','archived') NOT NULL DEFAULT 'draft',
    scheduled_for DATETIME DEFAULT NULL,
    created_at DATETIME NOT NULL,
    updated_at DATETIME NOT NULL,
    CONSTRAINT fk_content_items_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_content_items_user (user_id, created_at),
    INDEX idx_content_items_status (user_id, status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

/* ---------- notifications + audit ---------- */
CREATE TABLE IF NOT EXISTS notifications (
    id CHAR(32) NOT NULL PRIMARY KEY,
    user_id CHAR(32) NOT NULL,
    type VARCHAR(32) NOT NULL DEFAULT 'account',
    title VARCHAR(200) NOT NULL,
    body TEXT NOT NULL,
    href VARCHAR(255) DEFAULT NULL,
    read_at DATETIME DEFAULT NULL,
    created_at DATETIME NOT NULL,
    CONSTRAINT fk_notifications_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_notifications_user (user_id, created_at),
    INDEX idx_notifications_unread (user_id, read_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS audit_logs (
    id CHAR(32) NOT NULL PRIMARY KEY,
    actor_id CHAR(32) DEFAULT NULL,
    action VARCHAR(80) NOT NULL,
    entity_type VARCHAR(40) NOT NULL,
    entity_id CHAR(32) DEFAULT NULL,
    meta MEDIUMTEXT DEFAULT NULL,
    ip VARCHAR(64) DEFAULT NULL,
    created_at DATETIME NOT NULL,
    CONSTRAINT fk_audit_logs_actor FOREIGN KEY (actor_id) REFERENCES users(id) ON DELETE SET NULL,
    INDEX idx_audit_logs_actor (actor_id, created_at),
    INDEX idx_audit_logs_entity (entity_type, entity_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
