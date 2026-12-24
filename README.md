# Ecommerce API

Express 5 / TypeScript backend foundation. Requires **Node.js 24 or newer** and npm.
The project uses Node ESM (`NodeNext`); TypeScript source imports use `.js`
extensions so emitted imports also work directly in Node.

## Install and configure

Run commands from the `ecommerce-api` repository root:

```powershell
npm ci
Copy-Item .env.example .env
node --input-type=module -e "import { randomBytes } from 'node:crypto'; console.log(randomBytes(32).toString('hex'))"
```

Paste the generated value into `JWT_SECRET` in your private `.env`. Never commit
the secret or share command output. The example secret is deliberately invalid.
Use a secret manager or protected environment variables in production, not a
checked-in file. A string's entropy cannot be validated at runtime: always use
the random generator above rather than choosing a 64-character password.

`npm run dev` and `npm start` use Node's native `--env-file-if-exists=.env`.
Existing process environment variables take precedence; a missing `.env` is
allowed only when required values are supplied through the environment.
Importing the application or configuration module does not load a file, read
configuration, construct storage or start a listener.

| Variable | Requirement / default |
| --- | --- |
| `NODE_ENV` | `development` (default), `test` or `production` |
| `PORT` | Decimal integer 1-65535; default `3000` |
| `DATA_DIR` | Relative to the process working directory, default `src/data` in development/test; required absolute, stable, writable path in production |
| `JWT_SECRET` | Required: 32 cryptographically random bytes encoded as exactly 64 hexadecimal characters; no default |
| `JWT_ISSUER` | Required nonblank issuer; surrounding whitespace is trimmed |
| `JWT_AUDIENCE` | Required nonblank audience; surrounding whitespace is trimmed |
| `JWT_ACCESS_TTL_SECONDS` | Positive safe integer seconds; default `900` |

Numbers must be complete decimal integers, not fractions, exponent notation,
signed values or partial numbers such as `3000abc`. Configuration is parsed once
by the server and passed into application setup. Invalid configuration stops
startup with the variable name, never its value. JWT operations added later must
use the configured secret string consistently for HS256 signing/verification.

Production `DATA_DIR` must live outside disposable source/build output (for
example, a persistent volume). It is never inferred from `dist`. Configuration
validates the path, not filesystem contents or permissions. Storage checks files
when accessed; repositories validate their complete documents. Application
wiring remains deferred to the endpoint tasks.

## Commands

| Command | Purpose |
| --- | --- |
| `npm run dev` | Run `src/server.ts` through `tsx`, loading local environment values |
| `npm run typecheck` | Strictly check application TypeScript without emitting files |
| `npm run build` | Compile only production source to `dist` |
| `npm start` | Run the compiled `dist/server.js`, loading local environment values |

Build before starting production. Stop a local server with Ctrl+C. Commit
`package.json` and `package-lock.json` together when version control is initialized;
use `npm ci` for reproducible subsequent installations.

## Application and errors

`src/app.ts` exports `createApp(routes?)` with an optional router.
The error middleware logs directly through `console.error`. Only `src/server.ts`
opens a listening socket. Future route modules are mounted after JSON parsing,
before the unmatched-route handler and final four-argument error middleware.
No feature endpoints are implemented yet: unmatched requests return 404.

JSON request bodies are limited to **16 KiB**. Express 5 forwards rejected async
handlers to the error boundary; async middleware must return/await its work.
Errors have the shape:

```json
{ "error": { "code": "VALIDATION_ERROR", "message": "Malformed JSON request body" } }
```

Application error codes map to 400 (`VALIDATION_ERROR`), 401 (`UNAUTHORIZED`),
403 (`FORBIDDEN`), 404 (`NOT_FOUND`) and 413 (`PAYLOAD_TOO_LARGE`).
`PERSISTENCE_ERROR` and unexpected failures become a generic 500
`INTERNAL_ERROR` response. Expected public error messages must not contain
credentials or internal details. Server logs record a failure event, HTTP method
and application error code, not raw errors, bodies, URLs, headers or configuration.
Errors after response headers have been sent are delegated to Express.

Verification uses `npm run typecheck`, `npm run build` and manual checks described
in the implementation tasks. Use isolated temporary data for behavioral checks,
never real runtime files. Automated tests and their tooling are not maintained.

## JSON storage

`FilesystemStorage` accepts the configured absolute data-directory path and
implements `StorageAdapter.read(resource)` and `update(resource, transform)`.
Resources are limited to products, users, carts and catalogue settings. Parsed
JSON is returned as `unknown`; repositories and models handle domain validation.

Updates read the latest document inside a per-resource queue, await the transform
and serialize its replacement. A uniquely named, exclusively created temporary
file is written and closed before being renamed over the destination. Updates
resolve only after persistence succeeds. Failures reject without replacing the
original data, clean up their temporary file when possible and do not block
later updates. Cleanup failures are reported alongside the original error.

Use one shared adapter instance in one Node.js process. Separate instances,
external writers, cross-file transactions and full power-loss durability are
not supported. Missing, malformed or inaccessible files fail explicitly; storage
does not create initial data or repair it. The adapter is not yet wired into
application endpoints.

## Entity repositories

The four repositories accept an injected `StorageAdapter`; share one adapter
instance across them. They validate complete documents through model parsers
and reject duplicate product/user IDs, normalized user emails and cart owners.
Absent entities return `undefined`; invalid documents and storage failures reject.

- `ProductRepository`: `findProductById(id)` and `getPaginatedProducts(offset, limit)`. Batches are
  sorted by numeric ID; offset must be a non-negative safe integer and limit a
  positive safe integer.
- `UserRepository`: `findUserById(id)` and `findUserByEmail(email)`, using trimmed,
  lowercase email matching.
- `CartRepository`: `findCartByUserId(userId)`, `saveCart(userId, items)` and
  `removeCart(userId)`. Saving replaces the full cart with a validated copy of the items; removal deletes the owner's
  stored cart. Mutations resolve without a return value only after persistence.
- `CatalogueSettingsRepository`: `getSettings()` and `setBatchSize(batchSize)`.
  Updates validate the latest saved settings and return committed settings.

Cart and settings mutations use queued storage updates. They do not check
authentication, product existence or other service-level rules. Repositories
are not yet wired into application endpoints.

## Private data and later tasks

Never serve `src/data` as static content. Filesystem access belongs in
`src/storage`; entity operations belong in `src/repositories`. Use built-in
`node:fs/promises` / `node:path` for persistence and asynchronous `node:crypto`
`scrypt`, `randomBytes` and `timingSafeEqual` for password operations. No ORM,
schema-validation framework or external password-hashing package is needed.

Mutable JSON files are ignored, so a checkout alone is not a provisioned dataset:

- Task 2 implements product/user/cart models and catalogue settings, with explicit
  validation and fresh-copy model parsers reused for reads and writes. Invalid records raise
  `PERSISTENCE_ERROR`; they are not silently repaired.
- Prepare `products.json`, `carts.json` (initially `[]`) and
  `catalogue-settings.json` (for example `{ "batchSize": 10 }`) under `DATA_DIR`
  using the models and price convention defined in Task 2.
- Product IDs and cart product references are positive safe integers, ordered
  numerically. Prices retain the existing `price` field in major units (24.99
  means 24.99). User IDs are nonempty strings; carts are identified only by
  `userId`, with no separate cart ID.
- The exported `normalizeEmail` function trims and lowercases email addresses.
  `parseUserRecord` returns that normalized value; future login, provisioning and
  repository uniqueness checks must use the same rule. Password hashes are
  preserved byte-for-byte and user models must never be returned publicly.
- Task 6 supplies the password-hashing service. Task 10 provisions valid users;
  do not invent hashes or create a placeholder users file before exclusive
  provisioning. Existing local sample files are not validated by this task.
- Task 3 implements storage, which reports missing, corrupt or inaccessible
  files rather than generating empty files or replacing bad data.
- Task 4 implements typed repositories with complete-document validation,
  collection uniqueness and owner-scoped cart/settings persistence.

For custom local data paths, keep them outside the repository or add a matching
ignore rule. Keep local account inputs and all mutable runtime JSON untracked.

To reconstruct a minimal development dataset, create the following files under
your configured `DATA_DIR` manually (do not overwrite existing runtime data).
This uses a development image already present in the checkout; it does not add
public static-file serving.

`products.json`:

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

`carts.json`: `[]`

`catalogue-settings.json`: `{ "batchSize": 10 }`

Do not create a placeholder `users.json`; valid user provisioning remains
deferred. An existing local user file is left untouched and has not been
certified as valid. Storage must still report missing files explicitly.
