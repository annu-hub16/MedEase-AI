# MedEase AI — Backend starter

A standalone Node.js + Express + PostgreSQL backend for the MedEase AI React/Vite project.

It provides:

- Email/password registration and login with bcrypt password hashing.
- Server-side sessions stored in PostgreSQL and sent using HTTP-only cookies.
- Persistent medication reminders (create, list, complete/undo, update and delete).
- Private document uploads (PDF, JPG/JPEG and PNG), listing, downloads and deletion.
- Persistent language and notification preferences.
- A dashboard endpoint that returns the same document/reminder/preference fields the current React dashboard needs.
- A health endpoint for checking the server and database connection.

This folder is independent of the Vite frontend. It does not modify the frontend source.

## Requirements

- Node.js 20 or newer.
- PostgreSQL 13 or newer.
- npm.

## 1. Create a PostgreSQL database

For a local PostgreSQL installation, create an empty database:

```bash
sudo -u postgres psql
```

Then, inside `psql`:

```sql
CREATE USER medease_user WITH PASSWORD 'choose_a_strong_password';
CREATE DATABASE medease_ai OWNER medease_user;
\q
```

You can use an existing PostgreSQL user/database instead. The backend creates its application tables when it starts; you do not need to run `sql/schema.sql` manually.

## 2. Configure the backend

From this directory:

```bash
cp .env.example .env
```

Edit `.env` and set at least:

```env
NODE_ENV=development
PORT=5000
FRONTEND_URL=http://localhost:5173
DATABASE_URL=postgresql://medease_user:choose_a_strong_password@localhost:5432/medease_ai
DATABASE_SSL=false
SESSION_SECRET=put_a_long_random_secret_here_at_least_32_characters
```

Generate a strong session secret with:

```bash
node -e "console.log(require('node:crypto').randomBytes(48).toString('hex'))"
```

Copy the generated value into `SESSION_SECRET`. Do not commit `.env` or share it. `.gitignore` already excludes it.

For a remote PostgreSQL service, set `DATABASE_SSL=true` when the provider requires TLS and uses a certificate trusted by your Node.js installation. Keep `DATABASE_SSL=false` for a local database without TLS.

## 3. Install and start

```bash
npm install
npm run dev
```

For normal (non-watch) startup:

```bash
npm start
```

The API listens at `http://localhost:5000` by default. On startup it creates the tables from `sql/schema.sql` if they do not already exist.

Check that the server and database are connected:

```bash
curl http://localhost:5000/api/health
```

Expected response:

```json
{"status":"ok","database":"connected","service":"MedEase AI API"}
```

## 4. Connect the Vite frontend

The backend is separate, so the Vite project must forward `/api` requests to it during development. Update the frontend's `vite.config.js` to include this proxy:

```js
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      '/api': {
        target: 'http://localhost:5000',
        changeOrigin: true,
      },
    },
  },
});
```

Copy `frontend-example/api.js` into the Vite project (for example, `src/api.js`) and import `api` from it in your React components. The helper includes `credentials: 'include'` so the browser sends the HTTP-only session cookie, and it supports both JSON and `FormData` uploads.

Example:

```js
import { api } from './api';

// Read reminders
const { reminders } = await api('/reminders');

// Create a reminder (time must be HH:mm)
const { reminder } = await api('/reminders', {
  method: 'POST',
  body: { name: 'Morning medication', time: '08:00' },
});

// Upload a document
const form = new FormData();
form.append('file', selectedFile);
const { document } = await api('/documents', {
  method: 'POST',
  body: form,
});
```

The backend has authentication enabled. You must register or log in before calling `/api/dashboard`, `/api/reminders`, `/api/documents` or `/api/preferences`.

## 5. Test registration and a protected route

The following uses a cookie jar to preserve the session:

```bash
curl -i -c cookies.txt -b cookies.txt \
  -H 'Content-Type: application/json' \
  -d '{"email":"test@example.com","password":"a-long-test-password","displayName":"Test Patient"}' \
  http://localhost:5000/api/auth/register
```

Then:

```bash
curl -b cookies.txt http://localhost:5000/api/auth/me
curl -b cookies.txt http://localhost:5000/api/dashboard
curl -b cookies.txt http://localhost:5000/api/reminders
```

Create a reminder:

```bash
curl -i -b cookies.txt \
  -H 'Content-Type: application/json' \
  -d '{"name":"Morning medication","time":"08:00"}' \
  http://localhost:5000/api/reminders
```

Upload a test file:

```bash
curl -i -b cookies.txt \
  -F 'file=@/path/to/sample-prescription.pdf' \
  http://localhost:5000/api/documents
```

Log out:

```bash
curl -i -b cookies.txt -X POST http://localhost:5000/api/auth/logout
```

Delete `cookies.txt` when finished testing.

## API reference

All routes are prefixed with `/api`. Except the health and authentication routes, endpoints require a logged-in session.

| Method | Endpoint | Description |
|---|---|---|
| GET | `/health` | API + PostgreSQL health check |
| POST | `/auth/register` | Register and start a session |
| POST | `/auth/login` | Log in and start a session |
| POST | `/auth/logout` | Destroy the session |
| GET | `/auth/me` | Return the current user |
| GET | `/dashboard` | Documents, reminders, preferences and counts |
| GET | `/reminders` | List the current user's reminders |
| POST | `/reminders` | Create a reminder: `{ "name", "time": "HH:mm" }` |
| PATCH | `/reminders/:id` | Update `name`, `time` and/or `done` |
| DELETE | `/reminders/:id` | Delete a reminder |
| GET | `/documents` | List the current user's documents |
| POST | `/documents` | Upload multipart form field named `file` |
| GET | `/documents/:id/download` | Download a document owned by the user |
| DELETE | `/documents/:id` | Delete a document owned by the user |
| GET | `/preferences` | Read language and notification settings |
| PATCH | `/preferences` | Update `language` and/or `notificationsEnabled` |

Supported languages match the current dashboard: English, Hindi, Odia, Bengali, Tamil and Telugu. Reminder creation expects 24-hour `HH:mm` time, and the API returns both a display value (`time`, e.g. `8:00 AM`) and an input value (`time24`, e.g. `08:00`).

## How this maps to the current dashboard

The uploaded `Dashboard.jsx` currently keeps these fields in React state:

- `documents`: `id`, `name`, `date`, `type`.
- `reminders`: `id`, `name`, `time`, `done`.
- `language` and `notifications`.

The API returns those same fields (with additional metadata) so they can be used by the existing UI. The frontend still needs to be wired to call the API: the current `App.jsx` buttons only open the dashboard and do not register or authenticate users, and `Dashboard.jsx` still changes local state instead of making HTTP requests. This backend scaffold does not silently change those files.

## File storage and security notes

- Uploaded files are stored under `storage/uploads` by default. This directory is private and is **not** mounted as a public static folder.
- The backend checks the file's detected content type, not just the extension or browser MIME value. The default maximum is 10 MB.
- Document records and file download/deletion operations are scoped to the authenticated user.
- Passwords are hashed. Session records are stored in PostgreSQL; session cookies are HTTP-only.
- The backend allows the frontend origins listed in `FRONTEND_URL`. For multiple origins, separate them with commas.
- In production, use HTTPS, set `NODE_ENV=production`, use a strong secret, configure `TRUST_PROXY` for your actual reverse proxy, and ensure the frontend and API cookie deployment is configured correctly. If the frontend and API are on different sites (not merely different ports or sibling subdomains), you may need `SESSION_SAME_SITE=none`; this requires HTTPS because the production cookie is Secure. Browser third-party-cookie restrictions may still affect cross-site sessions, so serving the frontend and API on the same site is preferable.

**Medical-data warning:** this is a development starter, not a certified medical-records platform. Local uploads are not encrypted at rest by this scaffold, malware scanning and backups are not configured, and there is no formal compliance assessment. Use synthetic/test documents only until you add appropriate encryption, access controls, audit logging, backups, secure hosting and applicable privacy/compliance safeguards. It does not perform AI/OCR analysis yet; it only stores and retrieves uploaded files.

## Connecting to Supabase (PostgreSQL)

1. In the Supabase dashboard, open your project and select **Connect**.
2. For a long-running Node/Express backend, choose **Direct connection** if the machine running Node has IPv6 connectivity (or your project has the IPv4 add-on). If your machine/network is IPv4-only, choose **Session pooler**. Use the exact URI displayed by Supabase; do not construct the pooler host or username yourself.
3. Copy the URI into `DATABASE_URL` in `.env`. Replace the password placeholder and percent-encode reserved characters in the password (for example `#`, `?`, `&`, `/`, and spaces).
4. Download the project root certificate from **Database > Settings > SSL Configuration** in Supabase. Save the PEM certificate as `certs/supabase-ca.crt` in this backend folder. Create the folder with `mkdir -p certs` if needed.
5. Set these values in `.env`:

```env
DATABASE_SSL=true
DATABASE_CA_CERT=./certs/supabase-ca.crt
```

6. Make sure the `DATABASE_URL` does **not** include `sslmode`, `sslrootcert`, `sslcert`, or `sslkey` query parameters. `src/db.js` removes those parameters defensively so the explicit CA configuration is retained.
7. Start the server with `npm run dev`, then test `curl http://localhost:5000/api/health`.

The backend validates the Supabase certificate chain and hostname. Do not set `rejectUnauthorized: false`; that disables server identity verification. The CA certificate is public and can be committed if desired, but `.env` and database credentials must remain private.

If the password contains reserved URL characters, encode it before placing it in `DATABASE_URL`. For example, `#` becomes `%23`, `@` becomes `%40`, and `/` becomes `%2F`.

