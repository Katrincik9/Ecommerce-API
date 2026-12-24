# Ecommerce API

A JSON REST API backend for an e-commerce storefront, built with **Node.js 24+**, **Express 5**, and **strict TypeScript**. It follows **MVC + layered architecture** and persists data in JSON files without a database or ORM.

The planned API supports product browsing, username/password login, personal carts, and administrator-controlled catalogue batch size. **Login is available; product, cart and settings feature handlers remain pending.** See [Implementation Phases](docs/IMPLEMENTATION_PHASES.md) for the current status.

## Requirements

- Node.js 24 or newer and npm.
- A writable data directory containing valid application JSON files.
- A private JWT signing secret.

## Install and configure

Run these commands from the `ecommerce-api` repository root in PowerShell:

```powershell
npm ci
Copy-Item .env.example .env
node --input-type=module -e "import { randomBytes } from 'node:crypto'; console.log(randomBytes(32).toString('hex'))"
```

Paste the generated hexadecimal value into `JWT_SECRET` in your private `.env` file. The value in `.env.example` is intentionally invalid. Never commit or disclose secrets. In production, supply secrets through protected environment variables or a secret manager.

| Variable | Requirement / default |
|---|---|
| `NODE_ENV` | `development` (default), `test`, or `production` |
| `PORT` | Integer from 1 to 65535; default `3000` |
| `DATA_DIR` | Default `src/data` in development/test (relative to working directory); in production, a required absolute path to persistent writable storage |
| `JWT_SECRET` | Required: exactly 64 hexadecimal characters generated from 32 random bytes; no default |
| `JWT_ACCESS_TTL_SECONDS` | Positive safe integer in seconds; default `900` |

`npm run dev` and `npm start` use Node's `--env-file-if-exists=.env`. Existing process environment variables take precedence. A `.env` file is optional if all required settings are provided through the environment. Invalid configuration stops startup; secret values are not included in error messages.

Use a stable `DATA_DIR` outside disposable build/source output in production. The application does not automatically create or repair missing or corrupt JSON files.

## Commands

| Command | Purpose |
|---|---|
| `npm run dev` | Run the development server from `src/server.ts` using `tsx` |
| `npm run typecheck` | Type-check without emitting files |
| `npm run build` | Compile production source into `dist/` |
| `npm start` | Run `dist/server.js` after building |

Stop the local server with **Ctrl+C**. Keep `package.json` and `package-lock.json` together in version control; use `npm ci` for reproducible installs.

## Current implementation

- **Tasks 0–5:** Project foundation, models, JSON storage, repositories, and DTOs are complete.
- **Task 6:** SHA-256 password hashing and JWT token services are implemented; some verification remains outstanding.
- **Task 8:** Login, Bearer authentication, dependency injection and logout documentation are complete, with component and authentication HTTP checks passing.
- **Tasks 9–10:** Catalogue/settings and cart feature components have not started.
- **Task 7, partial wiring:** All eight method/path pairs are mounted in production. Login uses its controller; cart/settings routes use authentication before temporary pass-through callbacks. Remaining feature controllers and administrator-role enforcement await Tasks 9–10.

`src/app.ts` constructs an import-safe Express application. `src/createDependencies.ts` constructs the available dependencies with one shared storage adapter and token service. `src/server.ts` validates configuration, calls this factory once, assembles the routes and application, and starts the HTTP listener. Unmatched requests return `404`.

`src/routes/routes.ts` exports `createRoutes(authController, authenticate)` with these route declarations:

| Method | Path | Current behavior | Target access |
|---|---|---|---|
| POST | `/auth/login` | Login controller connected | Public |
| GET | `/products` | 404 placeholder | Public |
| GET | `/cart` | Authentication only; feature pending | Authenticated user |
| POST | `/cart/items` | Authentication only; feature pending | Authenticated user |
| PATCH | `/cart/items/:productId` | Authentication only; feature pending | Authenticated user |
| DELETE | `/cart` | Authentication only; feature pending | Authenticated user |
| GET | `/admin/catalogue-settings` | Authentication only; role check and feature pending | Administrator |
| PATCH | `/admin/catalogue-settings` | Authentication only; role check and feature pending | Administrator |

`POST /auth/login` validates username/password credentials and returns the token and public user fields. All six cart/settings routes return 401 with a Bearer challenge for missing or invalid authentication; valid tokens reach placeholders and return the shared 404 response. Settings routes do not yet enforce administrator roles or expose settings data. Tasks 9–10 provide the remaining controllers and authorization middleware; their wiring and full feature HTTP checks remain pending. DTO validation belongs in controllers, not the router.

### Planned cart operations

- `POST /cart/items` validates `{ "productId": 1 }`: add a new item with quantity 1 or increment its existing quantity by 1. Extra fields are ignored.
- `PATCH /cart/items/1` validates `{ "direction": "increase" }` or `{ "direction": "decrease" }`: change quantity by one. Extra fields are ignored. Decreasing quantity 1 removes the item; an absent cart item returns 404.
- `DELETE /cart` clears the cart and is idempotent. `GET /cart` returns `{ "items": [...] }` with current product data or `product: null` for unavailable products.
- Add/increase requires a current catalogue product; decrease can remove unavailable products. Invalid input and quantity overflow return 400 without saving.
- Whole-cart replacement and client-supplied quantities are not supported. Queued item changes preserve concurrent increments and other users' carts.

The cart repository methods and request DTOs are implemented, and route authentication is wired; cart service/controller behavior and successful HTTP operations remain pending.

Passwords use **unsalted SHA-256 solely for this educational project**. It is not suitable for production password storage. JWT access tokens use HS256, include subject and expiry information, and are not persisted by the server. The login service verifies username/password credentials and issues tokens; its controller validates input and returns only public response fields. Authentication middleware verifies Bearer tokens and stores only the verified user ID in typed `response.locals.auth`. The same configured token service issues login tokens and verifies them on protected routes.

Logout is handled by the client removing its token and private UI state. There is no server-side logout endpoint or token revocation: copied tokens remain valid until expiration. After expiration, users must log in again; refresh tokens are not supported.

JSON request bodies have a **16 KiB** limit. API errors use a consistent JSON structure:

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Invalid request"
  }
}
```

The error handler returns the status, code and message of `ApiError` instances. All other errors, including JSON parser errors, receive a generic 500 response.

For full API contracts, security rules, and error responses, see [Project Overview](docs/PROJECT_OVERVIEW.md).

## Development data

The backend uses private JSON files for products, users, carts, and catalogue settings. Filesystem operations are handled by the storage adapter; missing or invalid data causes errors rather than automatic repair.

For a **new, empty development data directory**, manually create these files under your configured `DATA_DIR`. Do not overwrite existing data.

**`products.json`**

```json
[
  {
    "id": 1,
    "title": "Everyday Cotton T-Shirt",
    "price": 24.99,
    "description": "A lightweight cotton T-shirt.",
    "category": "men's clothing",
    "image": "images/cotton-t-shirt.svg",
    "rating": { "rate": 4.2, "count": 185 }
  }
]
```

**`carts.json`**

```json
[]
```

**`catalogue-settings.json`**

```json
{ "batchSize": 10 }
```

Do **not** create a placeholder `users.json`. User provisioning is deferred; valid user records must follow the model requirements and contain compatible password hashes. Previous `scrypt` password hashes are not compatible with the project's SHA-256 implementation.

Keep runtime data and credentials out of version control and public HTTP access. The API supports one process using a shared storage adapter; coordinated multi-process writes and cross-file transactions are not supported.

## Documentation

- [Project Overview](docs/PROJECT_OVERVIEW.md) — Functional requirements and API contracts.
- [Architecture](docs/ARCHITECTURE.md) — MVC + layered architecture and component responsibilities.
- [Implementation Phases](docs/IMPLEMENTATION_PHASES.md) — Task statuses and verification evidence.
- [Implementation Tasks](docs/implementation/) — Detailed requirements and checks for each task.

Verification uses `npm run typecheck`, `npm run build`, and isolated manual checks. No automated test suite is maintained for this project.
