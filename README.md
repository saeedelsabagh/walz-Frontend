# Walz Frontend

React + Vite storefront and admin UI. Companion API: [walz-Backend](https://github.com/saeedelsabagh/walz-Backend).

## Run locally

Requires Node.js 20.19+ or 22.12+ (Vite 8 compatible).

```sh
npm ci
npm run dev
```

Open the URL printed by Vite, normally http://localhost:5173. Development requests currently use http://localhost:8083/api; start the backend separately.

## Environment

Copy .env.example to .env.local and set VITE_API_URL to the deployed backend URL ending in /api before building production. Vite embeds these values at build time, so rebuild when changing them. VITE_VAPID_PUBLIC_KEY is a legacy optional public build value; notification activation now fetches the current public key from the authenticated backend configuration endpoint. Never place database passwords, the admin key, or private push keys in VITE_ variables. Real .env files are ignored by Git.

## Admin pages

ADMIN_PATH and ADMIN_KEY_PATH in src/routes.js define separate long random paths for dashboard login and key settings. The former paths return a not-found page. Prefix these paths with your frontend domain when opening them. Routes are visible in browser code; API authorization requires the current admin key.

The key-change page requires the current key, a new key of 16–128 characters without whitespace, and its confirmation. After success, use the new key to log in. Initial/real keys are not included in this repository; configure the backend WALZ_ADMIN_KEY for an empty credential table.

## Admin session on refresh

A successful login stores the existing bearer key in tab-scoped sessionStorage. Refresh verifies it against the backend before showing admin data. Logout, a successful key change, or an authenticated API 401 clears it. No authenticated flag is trusted from storage and no key is put in localStorage. Browser scripts on the same origin can read sessionStorage, so protect against XSS and use a trusted device. When storage is blocked, manual login works but does not survive refresh. Existing navigation away from admin still clears access.

Seven focused Chrome checks against an isolated local backend passed, including refresh revalidation, logout, invalid stored keys, revoked keys, key changes and unavailable storage. The route tests and production build also passed. No backend/authentication protocol changes were made.

## Build and verify

```sh
npm test
npm run build
npm run preview
```

11 frontend tests and the production build passed. Real Chrome checks at desktop/mobile sizes verified login/logout, key-change validation and rotation, old-key rejection, cart/checkout, and test-order visibility in the admin dashboard (21 checks using an isolated backend database).

## Hosting

Publish dist/ and configure SPA fallback: direct page requests should serve index.html, while assets retain their own paths. Set VITE_API_URL before the production build. Use HTTPS and ensure the backend CORS configuration allows your frontend origin. Current backend CORS supports HTTPS vercel.app subdomains and localhost; other origins require configuration changes.

Local dependencies, build outputs, local environment files, and generated admin-access notes are excluded from Git.

## iPhone mobile notifications

Open the admin URL in Safari, Add to Home Screen, then launch WALZ from that icon on iOS 16.4+. Log in and tap the mobile-notifications button. Notifications cover orders, customer reviews and complaints; a test button avoids creating test business records. Icons use a green W in the existing palette. The backend must have a matching configured VAPID pair, whose private key remains server-only. Permission is requested directly from the tap. The worker opens the matching admin tab and never bypasses authentication. No private key is cached or returned by the configuration endpoint.

Local checks include 4 Chrome UI scenarios with simulated iPhone notification APIs and an isolated backend; actual iPhone/APNs delivery remains a post-deployment phone test.
# Current VPS deployment

See [README_DEPLOYMENT.md](README_DEPLOYMENT.md) for the shared central Caddy
layout, existing volumes, environment settings and notification setup.
