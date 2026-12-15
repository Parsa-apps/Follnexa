# Follnexa — Custom Backend Deployment (Ubuntu + PHP 8.3 + MariaDB + Nginx)

This directory contains the standalone Follnexa API (PHP 8.3) that replaces any
Supabase dependency for registration, login, users, sessions, and password
recovery. It runs on your own Parsa Apps Ubuntu server behind your own domain.

## Live Parsa Apps deployment (2026-12-15)

The API is deployed at `/var/www/parsa-apps/follnexa` on the Parsa Apps Ubuntu
server and served under `https://parsa-apps.ir/api/`. Nginx routes `/api/*` to
`public/api/index.php` through `/etc/nginx/snippets/follnexa-api.conf`; the
existing site configuration was backed up before the include was added.
`api.parsa-apps.ir` still resolves to a different host and is not used.

Environment variables are stored in `/var/www/parsa-apps/follnexa/.env`
(root:www-data, mode 640) and were generated on the server. Never commit that
file. Apply migrations in order: `001_schema.sql`, then `002_marketplace.sql`.

## Prerequisites (run once on the server)

```bash
sudo apt update
sudo apt install -y php8.3 php8.3-fpm php8.3-pdo php8.3-mysql php8.3-curl php8.3-xml php8.3-mbstring \
                    mariadb-server nginx curl openssl
sudo systemctl enable --now php8.3-fpm
sudo systemctl enable --now mariadb
```

## Database

```bash
sudo mysql -u root
CREATE DATABASE follnexa CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE USER 'follnexa'@'127.0.0.1' IDENTIFIED BY 'STRONG_DB_PASSWORD';
GRANT ALL PRIVILEGES ON follnexa.* TO 'follnexa'@'127.0.0.1';
FLUSH PRIVILEGES;
EXIT;
```

Apply the schema:

```bash
sudo mysql -u follnexa -p follnexa < backend/php/migrations/001_schema.sql
```

## Seed demo accounts (required for first-run login)

The registration endpoint is self-service, but a fresh database contains no
users, so logins against the documented demo accounts fail with
`invalid_credentials`. After applying migrations, run:

```bash
sudo php8.3 /var/www/parsa-apps/follnexa/seed.php
```

The script is idempotent (existing accounts are never overwritten). Set
`FOLLNEXA_ADMIN_PASSWORD` / `FOLLNEXA_DEMO_PASSWORD` in `.env` to choose the
passwords; when missing, random ones are generated and printed once. Reset a
single account with `sudo php8.3 seed.php --reset-password admin@follnexa.app`.


## Application files

Copy `backend/php/` to `/var/www/follnexa/api` (or your preferred path):

```bash
sudo mkdir -p /var/www/follnexa/api
sudo cp -r backend/php/. /var/www/follnexa/api/
sudo chown -R www-data:www-data /var/www/follnexa/api
sudo chmod 770 /var/www/follnexa/api/storage 2>/dev/null || sudo mkdir -p -m 770 /var/www/follnexa/api/storage/emails
```

## Environment

```bash
sudo cp /var/www/follnexa/api/.env.example /var/www/follnexa/api/.env
sudo nano /var/www/follnexa/api/.env
```

Required values:

| Variable | Example |
|---|---|
| `APP_URL` | `https://api.follnexa.example.com` |
| `DB_HOST` | `127.0.0.1` |
| `DB_NAME` | `follnexa` |
| `DB_USER` | `follnexa` |
| `DB_PASSWORD` | *(the strong password chosen above)* |
| `APP_KEY* | `openssl rand -hex 32` |
| `MAIL_DRIVER` | `outbox` (dev) or `smtp` (prod) |
| `CORS_ORIGINS` | your web origin or `*` |

Generate the app key: `php -r 'echo bin2hex(random_bytes(32));'`

`.env` is **never** committed to Git (see root `.gitignore`).

## Nginx site

Example `/etc/nginx/sites-available/follnexa-api`:

```nginx
server {
    listen 80;
    listen [::]:80;
    server_name api.follnexa.example.com;
    return 301 https://$server_name$request_uri;
}

server {
    listen 443 ssl http2;
    listen [::]:443 ssl http2;
    server_name api.follnexa.example.com;

    root /var/www/follnexa/api;
    index index.php;

    ssl_certificate     /etc/letsencrypt/live/api.follnexa.example.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/api.follnexa.example.com/privkey.pem;

    location /api/ {
        try_files $uri $uri/ =404;
        location ~ \.php$ {
            include snippets/fastcgi-php.conf;
            fastcgi_pass unix:/run/php/php8.3-fpm.sock;
            fastcgi_param SCRIPT_FILENAME $document_root$fastcgi_script_name;
            include fastcgi_params;
        }
    }

    location / {
        return 404;
    }
}
```

Enable:

```bash
sudo ln -s /etc/nginx/sites-available/follnexa-api /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl reload nginx
```

## HTTPS (Let's Encrypt)

```bash
sudo apt install -y certbot python3-certbot-nginx
sudo certbot --nginx -d api.follnexa.example.com
```

## Android app connection

The Android client reads `API_BASE_URL` from the Gradle property `apiBaseUrl`
(`apps/android/app/build.gradle.kts`). It is **never hardcoded**.

Build for your server:

```bash
cd apps/android
./gradlew assembleDebug -PapiBaseUrl=https://parsa-apps.ir
```

In GitHub Actions the base URL comes from the repository variable
`FOLLNEXA_API_BASE_URL` (or the `api_base_url` dispatch input). The workflow
fails explicitly when neither is available; it never falls back to the local
emulator URL.

Network security: cleartext is allowed only for `10.0.2.2`, `localhost`,
`127.0.0.1`. Production traffic to your domain goes over HTTPS only
(`android:usesCleartextTraffic="false"`).

## What this backend implements

- `POST /api/auth/login` — email/password login, returns bearer token + user.
- `POST /api/auth/register` — registration with validation, unique email, optional referral code.
- `POST /api/auth/verify-email` — verify email token.
- `POST /api/auth/forgot-password` — send password-reset link (always returns success).
- `POST /api/auth/reset-password` — set new password from valid token.
- `POST /api/auth/logout` — revoke the current bearer session.
- `GET /api/auth/me` — current user from bearer token.
- `POST /api/auth/change-password` — change password (requires current password).
- `GET /api/auth/health` — service health check.

Passwords are hashed with argon2id (PHP 8.3). Tokens are stored as SHA-256 hashes.
Rate limiting is per IP and per email. All sensitive configuration lives in
server environment variables only.

## Backward compatibility

This PHP API emits the same JSON envelope (`{ ok, data, error { code, message } }`)
as the existing Next.js web API, so the Android `FollnexaApi` contract
(`AuthData`, `MeData`, `ApiError` codes such as `invalid_credentials`,
`email_taken`, `rate_limited`, `auth_required`) is preserved.
