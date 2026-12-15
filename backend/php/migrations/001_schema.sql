-- Follnexa custom backend schema (MariaDB / MySQL).
-- Applied once on the production server. No sample users are seeded here.

CREATE TABLE IF NOT EXISTS users (
    id CHAR(32) PRIMARY KEY,
    email VARCHAR(254) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    name VARCHAR(60) NOT NULL,
    role ENUM('member','creator','admin') NOT NULL DEFAULT 'member',
    status ENUM('active','suspended') NOT NULL DEFAULT 'active',
    points_balance INT NOT NULL DEFAULT 0,
    referral_code VARCHAR(12) NOT NULL UNIQUE,
    email_verified TINYINT(1) NOT NULL DEFAULT 0,
    email_verification_token VARCHAR(255) DEFAULT NULL,
    email_verification_expires DATETIME DEFAULT NULL,
    password_reset_token VARCHAR(255) DEFAULT NULL,
    password_reset_expires DATETIME DEFAULT NULL,
    signup_ip VARCHAR(64) DEFAULT NULL,
    created_at DATETIME NOT NULL,
    updated_at DATETIME NOT NULL,
    last_login_at DATETIME DEFAULT NULL,
    INDEX idx_users_email (email),
    INDEX idx_users_referral (referral_code)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS sessions (
    id CHAR(32) PRIMARY KEY,
    user_id CHAR(32) NOT NULL,
    token_hash CHAR(64) NOT NULL,
    expires_at DATETIME NOT NULL,
    ip VARCHAR(64) DEFAULT NULL,
    user_agent VARCHAR(400) DEFAULT NULL,
    created_at DATETIME NOT NULL,
    last_seen_at DATETIME DEFAULT NULL,
    revoked_at DATETIME DEFAULT NULL,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_sessions_user (user_id),
    INDEX idx_sessions_token (token_hash),
    INDEX idx_sessions_expires (expires_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS rate_limits (
    `key` VARCHAR(128) NOT NULL,
    window_start INT UNSIGNED NOT NULL,
    `count` INT UNSIGNED NOT NULL DEFAULT 1,
    PRIMARY KEY (`key`, window_start),
    INDEX idx_rate_window (window_start)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS notification_preferences (
    user_id CHAR(32) PRIMARY KEY,
    orders TINYINT(1) NOT NULL DEFAULT 1,
    campaigns TINYINT(1) NOT NULL DEFAULT 1,
    marketing TINYINT(1) NOT NULL DEFAULT 0,
    account TINYINT(1) NOT NULL DEFAULT 1,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
