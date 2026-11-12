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

Copy .env.example to .env.local and set VITE_API_URL to the deployed backend URL ending in /api before building production. Vite embeds these values at build time, so rebuild when changing them. VITE_VAPID_PUBLIC_KEY is optional and public. Never place database passwords, the admin key, or private push keys in VITE_ variables. Real .env files are ignored by Git.

## Admin pages

ADMIN_PATH and ADMIN_KEY_PATH in src/routes.js define separate long random paths for dashboard login and key settings. The former paths return a not-found page. Prefix these paths with your frontend domain when opening them. Routes are visible in browser code; API authorization requires the current admin key.

The key-change page requires the current key, a new key of 16–128 characters without whitespace, and its confirmation. After success, use the new key to log in. Initial/real keys are not included in this repository; configure the backend WALZ_ADMIN_KEY for an empty credential table.

## Build and verify

```sh
npm test
npm run build
npm run preview
```

3 route tests and the production build passed. Real Chrome checks at desktop/mobile sizes verified login/logout, key-change validation and rotation, old-key rejection, cart/checkout, and test-order visibility in the admin dashboard (21 checks using an isolated backend database).

## Hosting

Publish dist/ and configure SPA fallback: direct page requests should serve index.html, while assets retain their own paths. Set VITE_API_URL before the production build. Use HTTPS and ensure the backend CORS configuration allows your frontend origin. Current backend CORS supports HTTPS vercel.app subdomains and localhost; other origins require configuration changes.

Local dependencies, build outputs, local environment files, and generated admin-access notes are excluded from Git.
