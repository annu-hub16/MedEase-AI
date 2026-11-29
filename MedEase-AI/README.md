# MedEase AI – Frontend

React + Vite frontend for MedEase AI. The backend is a separate Express application in `../MedEase-AI-backend` (or your separately extracted backend directory).

## Requirements

- Node.js 20 or newer
- The MedEase AI backend running on `http://localhost:5000`

## Run the frontend

```bash
npm install
cp .env.example .env
npm run dev
```

Open the Vite URL shown in the terminal (normally `http://localhost:5173`). The Vite development server forwards `/api` requests to `http://localhost:5000`.

## Authentication

The app checks `GET /api/auth/me` at startup. Users can register or log in through the landing page. The backend sets an HTTP-only session cookie; the frontend sends it with `credentials: "include"` and does not store passwords or session IDs in local storage.

## Connected features

- Dashboard data: `GET /api/dashboard`
- Reminders: `GET/POST /api/reminders`, `PATCH/DELETE /api/reminders/:id`
- Documents: `GET/POST /api/documents`, `GET /api/documents/:id/download`, `DELETE /api/documents/:id`
- Preferences: `PATCH /api/preferences`
- Authentication: `/api/auth/register`, `/api/auth/login`, `/api/auth/me`, `/api/auth/logout`

## Notes

- The backend must have a valid Supabase PostgreSQL connection and its `FRONTEND_URL` should include `http://localhost:5173`.
- For local development, use the Vite proxy configured in `vite.config.js` so the API and frontend appear same-origin to the browser.
- When deploying, set `VITE_API_BASE_URL` to the deployed API base URL (or use a reverse proxy to keep `/api` same-origin), and configure backend CORS, cookie `SameSite`, `Secure`, and trusted proxy settings accordingly.
- Use test data only until medical-data hosting, storage encryption, access controls, backups, audit logging and applicable privacy/compliance obligations have been addressed.
