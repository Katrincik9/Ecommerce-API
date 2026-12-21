# Task 11: Integrate, verify and document the API

## Goal

Verify the complete API and document its contract and limitations.

## Dependencies

[Task 8](Task_8.md) and [Task 9](Task_9.md). Valid pre-provisioned users are required; [Task 10](Task_10.md) remains optional.

## Files

- `src/app.ts`, `src/server.ts`
- `src/routes/routes.ts`
- Existing files under `tests`
- `README.md`, `.env.example`, `package.json`

## Implementation steps

### 1. Check the final composition root

- Confirm configuration is validated before production dependencies are created and before the server listens.
- Create exactly one production `FilesystemStorage` instance and pass it as `StorageAdapter` into all repositories.
- Construct services from repositories/technical services, controllers from use-case services and routes from controllers/middleware. No request handler should create a competing storage instance.
- Keep the app factory importable without listening. Give automated tests their own temporary data directory and signing configuration.

### 2. Check route and middleware order

- Declare every production endpoint in `src/routes/routes.ts`; use the endpoint checklist below to detect missing or extra routes.
- Register JSON parsing first, routes next, unmatched-route handling next and the centralized error handler last.
- For carts use authentication before controllers. For settings use authentication, current-role authorization and then controllers.
- Confirm rejected asynchronous operations reach centralized error handling and no handler tries to send twice.

### 3. Keep persisted data private

- Do not mount `src/data`, the configured production data directory or the project root through `express.static`.
- Check that guessed URLs for users, carts and settings files cannot retrieve file contents.
- Protect filesystem permissions so only the application/setup operator can access private data as required.
- Check errors and logs for raw request bodies, authorization headers, hashes, filesystem contents and configuration secrets.

### 4. Run the established validation commands

From the project root, run:

```powershell
npm run typecheck
npm run build
npm test
```

- Investigate each failure rather than disabling checks or treating a no-tests run as success.
- Ensure tests create their own temporary JSON fixtures and cannot read or overwrite development/production data.
- Run the built entry point with valid configuration as well as the TypeScript development entry point. This catches emitted-path, module-resolution and data-directory mistakes.
- Test invalid startup configuration explicitly. Missing secrets or malformed values must fail clearly before listening.

### 5. Exercise one complete HTTP workflow

1. Prepare 45 valid products, settings at 10, empty carts and two provisioned users with different roles in an isolated dataset.
2. Browse products publicly at offset zero and assert a bare array of 10 products.
3. Log in as the regular user and PUT a cart using product IDs from that response; GET it again and verify current catalogue values.
4. Attempt settings access as that user and assert 403. Without a token, the protected routes must return 401.
5. Log in as admin, PATCH settings to 20 and verify the returned settings.
6. Continue public browsing at offset 10, not 20, because ten products were already received. Advance by actual response length until `[]`.
7. Clear the regular user's cart and repeat clearing to confirm idempotence; also verify the other user's data remains isolated.

Assert actual response fields, record counts, IDs and error codes; status-only smoke checks are insufficient.

### 6. Verify persistence across a genuine restart

- Before restart, write a nonempty cart and a non-default batch size; otherwise default/empty values could hide a persistence bug.
- Stop the first application/server, then create a fresh dependency graph or process against the same temporary dataset.
- Log in again, GET the cart and settings, and assert the exact committed values. Browse products to prove the persisted batch size is actually used.
- Do not reseed or reset fixtures between the write and restart checks. Keep the data path stable across development and compiled execution.
- Stop test listeners and remove only the temporary files/directories owned by the test after assertions complete.

### 7. Write a usable README and examples

- Document prerequisites, install commands, environment loading, data-directory resolution, file shapes and initial-data provisioning.
- Provide each endpoint's method, path, authentication requirement, request example, successful response shape and expected status.
- Show login, a Bearer-protected cart replacement and a settings patch without including working credentials or real tokens.
- Describe the shared error envelope and representative 400/401/403/404/413/500 cases. Make the chosen cart success statuses and unavailable-product representation explicit.
- Document bare-array pagination: start at zero, append results, increment by actual count, stop on `[]` and leave the offset unchanged on error.
- Keep `.env.example` synchronized with configuration variable names and units. Do not include an operational signing secret.

Example request bodies to explain in the README:

```json
{ "items": [{ "productId": "product-001", "quantity": 2 }] }
```

```json
{ "batchSize": 20 }
```

The cart request contains no owner or price, and the settings request is admin-only. Public product requests must not send either `limit` or `batchSize`.

### 8. Document deployment prerequisites

- Require HTTPS for credentials and bearer tokens in transit. Explain where TLS terminates in the deployment.
- Supply secrets through the protected deployment configuration and restrict data-directory access. Keep runtime JSON on a persistent writable volume, not an ephemeral build directory.
- Run one API process with one shared adapter when relying on in-process file coordination. Do not imply clustered workers/replicas can safely share these files.
- If the frontend uses another origin, configure a deliberate CORS allowlist and the required authorization/content-type headers and methods. Same-origin deployments do not need an unnecessary permissive CORS policy.
- State that CORS is a browser policy, not a replacement for authentication or admin checks. Check preflight behavior if cross-origin access is enabled.
- Verify password-hashing latency/memory under expected concurrency. Atomic replacement is not a backup or a multi-file transaction.

### 9. State the intentional limitations

- Users are pre-provisioned: there is no registration, refresh-token flow or server-side session store.
- Expired tokens require re-login. Client logout deletes the local token but cannot invalidate copied tokens before expiration.
- Admin decisions use the latest stored role, not a stale token role.
- Offset pagination can skip or repeat products if catalogue contents change; JSON slicing does not avoid reading the collection.
- Complete cart replacements use last-successful-write semantics and do not merge concurrent edits.
- Product and cart updates are not one cross-file transaction; existing references to removed products are represented as unavailable.
- Keep these limits visible in the README rather than promising behavior the implementation does not supply.

## Evidence to record at handoff

- The type-check, build and test commands and their actual outcomes.
- The exercised boundary cases: batch sizes 10/20, invalid 9/21, partial/end pages, denied admin access and cross-user cart isolation.
- The restart procedure and the specific non-default values that persisted.
- Any unresolved failing check or deployment constraint. Do not mark completion while required outcomes remain unverified.

## Final endpoint checklist

| Method | Endpoint | Access |
|---|---|---|
| GET | `/products?offset=0` | Public |
| POST | `/auth/login` | Public |
| GET | `/cart` | Authenticated |
| PUT | `/cart` | Authenticated |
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
