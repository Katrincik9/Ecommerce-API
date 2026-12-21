# Task 8: Implement catalogue pagination and admin settings

## Goal

Expose public product browsing and administrator-only settings that control how many products each request returns.

## Dependencies

[Task 7](Task_7.md).

## Files

- `src/services/ProductService.ts`
- `src/services/CatalogueSettingsService.ts`
- `src/controllers/ProductController.ts`
- `src/controllers/CatalogueSettingsController.ts`
- `src/middleware/requireAdmin.ts`
- `src/routes/routes.ts`

## Implementation steps

### 1. Implement settings reads and updates

- In `CatalogueSettingsService`, inject `CatalogueSettingsRepository` and provide read/update operations.
- Recheck updates with the shared model predicate: `batchSize` must be a numeric integer from 10 to 20 inclusive, even for non-HTTP callers.
- Return settings only after the repository commits. Read saved settings when requested; do not cache the startup value or substitute defaults for broken data.

**Why:** There is one saved batch-size rule, and failed saves must never look successful.

### 2. Protect and expose administrator settings

- In `requireAdmin`, load the current user using the authenticated user ID. Allow only a current `admin`; return 403 for a regular user and 401 for a missing user.
- Do not trust roles from tokens or client input. Repository failures remain server errors.
- Register `GET /admin/catalogue-settings` and `PATCH /admin/catalogue-settings` with `authenticate`, then `requireAdmin`, then the controller.
- GET returns the settings DTO. PATCH validates `{ "batchSize": 20 }`, calls the service and returns the committed settings DTO with 200.

**Why:** Only current administrators can read or change settings, and demotion takes effect on the next request.

### 3. Expose public product batches

- Register public `GET /products`. In `ProductController`, validate the query with the DTO and pass only the offset to `ProductService`.
- Reject invalid/repeated offsets and client `limit`/`batchSize` parameters with 400.
- Inject `ProductRepository` and `CatalogueSettingsService` into `ProductService`. Read one current batch-size value per request and fetch the corresponding ID-ordered slice.
- Return public product DTOs as a bare array with 200: a shorter final batch or `[]` beyond the end, without pagination metadata.

**Why:** Visitors can browse products while the server, not the client, controls the response batch size.

### 4. Document how clients continue browsing

- In the README, start at offset zero, append each successful array and advance by its actual length.
- Stop after `[]`; keep the offset unchanged on error. Do not advance by a hardcoded batch size or issue overlapping continuation requests for the same offset.
- Explain that changing batch size preserves continuation for an unchanged catalogue, but product insertions/deletions can shift offsets.

**Why:** Clients can keep browsing correctly even when an administrator changes the batch size between requests.

## Scope and limits

- Do not add product mutation endpoints, cursors, totals, caches or frontend implementation.
- Reuse repository sorting and DTO validation rather than duplicating them in controllers.
- JSON pagination reduces response size, not necessarily file reads or memory usage. It does not provide a catalogue snapshot.

## Verification procedure

- Seed an isolated fixture with exactly 45 uniquely identified products in deliberately unsorted order.
- As admin, set 10 and request offset 0: assert an array of exactly 10 products in ID order. Set 20 and repeat: assert exactly 20.
- With batch size 10, request offset 40 and assert five products; request offset 45 and assert `[]`.
- Manually check continuation across a settings change: fetch 10 at offset 0, change to 20, fetch at offset 10, then offset 30. Confirm the concatenated IDs contain all 45 products once.
- Cover 10/20 boundaries, 9/21/fractions/strings, invalid query overrides, and both settings routes with no token and a regular user's token.
- Demote the administrator in the temporary user fixture after issuing its token; the next settings request must fail with 403.
- Remove that user and confirm 401. Simulate a settings-save failure and confirm it is not reported as success.
- Recreate the application over the same files and confirm the last committed settings still apply.
- Run `npm run typecheck` and `npm run build`.

## Acceptance checks

- [ ] With the 45-product fixture, saved batch sizes 10 and 20 return exactly 10 and 20 records on the first request.
- [ ] Offset 40 with saved batch size 10 returns five records; offset 45 returns an empty array.
- [ ] Batch sizes 9, 21, fractional values and strings are rejected; 10 and 20 are accepted.
- [ ] Changing batch size between requests preserves continuation when the frontend uses its actual received count and catalogue contents are unchanged.
- [ ] Unauthenticated settings requests return 401; non-admin requests return 403.
- [ ] Removing an admin role takes effect on the next settings request even with an unexpired JWT.
- [ ] Persisted settings survive an application restart.

Next: [Task 9: Implement cart operations](Task_9.md).
