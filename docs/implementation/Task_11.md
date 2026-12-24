# Task 11: Integrate, verify and document the API

## Goal

Check that the completed features work together, survive a restart and are documented for setup and use. Do not add new features.

## Dependencies

[Task 7](Task_7.md). Valid pre-provisioned users are required.

## Files

- `src/app.ts`, `src/server.ts`
- `src/routes/routes.ts`
- `README.md`, `.env.example`, `package.json`

## Implementation steps

### 1. Check application wiring and private data

- Validate configuration before creating production dependencies or listening. Share one `FilesystemStorage` across all repositories.
- Keep app construction import-safe and listening in `server.ts`. Manual checks use temporary data and isolated signing configuration.
- Check middleware order: JSON parsing, routes, unmatched-route handling, error handling. Cart routes authenticate first; settings routes authenticate and check the current saved role before controllers.
- Confirm asynchronous failures reach the shared error handler. Do not serve private data directories, and check that errors/logs do not expose credentials, hashes, tokens or internal files.

**Why:** The individual features must use the same dependencies, access rules and error boundary when assembled.

### 2. Verify one complete API workflow

- Use an isolated dataset with 45 products, batch size 10, empty carts and regular/admin users.
- Browse publicly and confirm an array of 10 products. Log in as the regular user, add a cart product, increment it with another POST, then increase/decrease it with PATCH and read it back with current catalogue data.
- Confirm protected routes return 401 without a token and settings return 403 for a regular user. Verify one user cannot affect the other's cart.
- As admin, save batch size 20. Continue browsing at offset 10, advancing by actual response length until `[]`; verify all 45 IDs appear once.
- Clear the cart twice and confirm an empty result. Check actual response fields and error codes, not only statuses.

**Why:** A single end-to-end flow proves that authentication, products, settings and carts work together.

### 3. Run checks and prove restart persistence

- Run `npm run typecheck` and `npm run build`. Investigate failures; do not disable checks.
- Check both development and compiled startup with valid configuration. Invalid or missing required configuration must fail before listening.
- Save a nonempty cart and a non-default batch size, stop the app and start a fresh instance against the same isolated data without reseeding.
- Log in again and verify the exact saved cart/settings and the product batch size. Stop temporary listeners and remove only verification-owned data afterward.
- Measure password-hashing latency and memory under expected deployment concurrency before release.

**Why:** Passing typecheck and build is not enough if production startup fails or committed data disappears on restart.

### 4. Document setup, API use and operating limits

- Update the README with prerequisites, commands, environment loading, data-directory/file setup and user provisioning. Keep `.env.example` variable names and units accurate without a working secret.
- Document each endpoint below: access, request body/query, success shape/status and the shared 400/401/403/404/413/500 error envelope.
- Include safe login, Bearer cart add-item/quantity-change and admin settings examples. Explain pagination by received count, one-unit mutations, removal when decreasing from 1 and the unavailable-product representation.
- State token expiry/client logout behavior, current-role authorization, queued cart mutations and pagination limits when products change.
- Require HTTPS, protected secrets, restricted file access and a persistent writable data directory. Support one process/shared adapter only; file replacement is not a backup or cross-file transaction.
- Only if the frontend requires another origin, configure and verify a deliberate CORS allowlist and preflight behavior. CORS does not replace authentication.

**Why:** Operators and API consumers need instructions that describe the verified behavior, not planned or unsupported features.

## Scope and limits

- Verify integration manually with isolated data; do not add automated suites, rebuild completed features or add infrastructure.
- Route creation and production dependency assembly are completed in Task 7; this task verifies their integration rather than introducing routes.
- No registration, refresh tokens, token revocation, sessions, extra endpoints or frontend work.
- Leave presentation slides unchanged. Record unresolved failures rather than marking incomplete work as verified.

## Evidence to record at handoff

- The typecheck/build commands, manual verification steps and their actual outcomes.
- The exercised boundary cases: batch sizes 10/20, invalid 9/21, partial/end pages, denied admin access and cross-user cart isolation.
- The restart procedure and the specific non-default values that persisted.
- Any unresolved failing check or deployment constraint. Do not mark completion while required outcomes remain unverified.

## Final endpoint checklist

| Method | Endpoint | Access |
|---|---|---|
| GET | `/products?offset=0` | Public |
| POST | `/auth/login` | Public |
| GET | `/cart` | Authenticated |
| POST | `/cart/items` | Authenticated |
| PATCH | `/cart/items/:productId` | Authenticated |
| DELETE | `/cart` | Authenticated |
| GET | `/admin/catalogue-settings` | Admin |
| PATCH | `/admin/catalogue-settings` | Admin |

## Completion checks

- [ ] All commands pass and changes persist across restarts.
- [ ] Requests cannot bypass admin permissions or cart ownership.
- [ ] Responses and logs do not expose credentials or signing secrets.
- [ ] No issued JWTs, sessions or refresh tokens are stored.
- [ ] DTO validation lives alongside DTO types; persistence conversion lives alongside models.
- [ ] There are no separate mappers, validators, storage-records or cart-item files.
- [ ] The presentation slides remain unchanged.
