# Infralyze web

Frontend for the Infralyze library. Sign-in uses the FastAPI auth service you already run. This project does not add another backend.

## Auth

The existing service verifies the JWT and `login_method`.

| Method | Frontend call |
| --- | --- |
| Email + password | `POST /api/v1/auth/register/email`, `POST /api/v1/auth/login/email` |
| Google | `GET /api/v1/auth/google/url`, then `POST /api/v1/auth/google/callback` |
| Phone | `POST /api/v1/auth/phone/send-otp`, then `POST /api/v1/auth/phone/verify-otp` |

Session restore, profile, and logout use `/api/v1/auth/me`, `/api/v1/auth/refresh`, and `/api/v1/auth/logout`. A profile with `role: "admin"` opens `/admin`.

## Run

Start your auth service on port 8000, then:

```powershell
cd D:\web_infralyze\frontend
npm install
npm run dev
```

Open http://localhost:5173. Vite proxies `/auth-service` to `http://127.0.0.1:8000`.

Add `http://localhost:5173/auth/google/callback` to the Supabase redirect allow list before using Google sign-in.

```powershell
npm run lint
npm run format
```

The SOR, circulars, codes, labs, and quiz ship with the frontend as sample records. Admin edits to circulars, questions, notices, and feedback stay in this browser.

## Deploy on Render (frontend)

This app is a Vite SPA. Deploy it as a **Static Site**.

### Fix “Not Found” on `/circulars/view/...` (and other deep links)

Local Vite rewrites unknown paths to `index.html`. Render does **not**, unless you add a rewrite.

In **Render Dashboard** → your static site (`web-infralyze`) → **Redirects/Rewrites** → **Add Rule**:

| Field | Value |
| --- | --- |
| Source | `/*` |
| Destination | `/index.html` |
| Action | **Rewrite** |

Save. No redeploy needed for rewrite rules. Then open again:  
`https://web-infralyze.onrender.com/circulars/view/<id>`

Without this rule, a new tab to any client route returns plain `Not Found`.

### Option A — Blueprint (`render.yaml`)

1. Push this repo to GitHub (already: `web_infralyze`).
2. Render Dashboard → **New** → **Blueprint**.
3. Select the repo. Render reads `render.yaml`.
4. Confirm env vars:
   - `VITE_AUTH_BASE_URL` = `https://backend-infralyze.onrender.com`
   - `VITE_WHATSAPP_CHANNEL_URL` = your WhatsApp channel URL
5. Deploy. After it finishes, note the site URL (e.g. `https://infralyze-web.onrender.com`).

### Option B — Manual Static Site

1. Render → **New** → **Static Site** → connect `web_infralyze`.
2. Settings:
   - **Root Directory:** `frontend`
   - **Build Command:** `npm ci && npm run build`
   - **Publish Directory:** `dist`
3. **Redirects/Rewrites:** Add rewrite `/*` → `/index.html` (SPA routes).
4. **Environment** (build-time — required for Vite):
   - `VITE_AUTH_BASE_URL` = `https://backend-infralyze.onrender.com`
   - `VITE_WHATSAPP_CHANNEL_URL` = `https://whatsapp.com/channel/0029VbD7FkQC1Fu8rVMF5K3Y`
5. Deploy.

### After deploy — backend CORS & auth

On the FastAPI backend (`backend-infralyze`):

1. Add the Render frontend URL to `CORS_ORIGINS` / `FRONTEND_URL` (e.g. `https://infralyze-web.onrender.com`).
2. If you use Google login, add  
   `https://<your-frontend>.onrender.com/auth/google/callback`  
   to the Supabase (or OAuth) redirect allow list.

Vite bakes `VITE_*` into the build — change env → **redeploy** the static site.
