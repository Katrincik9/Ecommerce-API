# Task 8: Implement catalogue pagination and admin settings

## Goal

Return server-sized product batches and allow only administrators to manage their size.

## Dependencies

[Task 7](Task_7.md).

## Files

- `src/services/ProductService.ts`
- `src/services/CatalogueSettingsService.ts`
- `src/controllers/ProductController.ts`
- `src/controllers/CatalogueSettingsController.ts`
- `src/middleware/requireAdmin.ts`
- `src/routes/routes.ts`
- `tests/products.test.ts`
- `tests/catalogueSettings.test.ts`

## Implementation steps

### 1. Implement the settings service

- Inject `CatalogueSettingsRepository` and provide read/update use cases.
- Recheck proposed batch sizes with the shared model predicate even after HTTP DTO validation. A script or another service may call this layer directly.
- Persist accepted changes through the repository and return the committed settings. Do not update an in-memory cache before a write succeeds.
- Read current settings for subsequent catalogue requests rather than retaining the startup value indefinitely.

### 2. Authorize from the current stored role

- Run authentication first. In `requireAdmin`, use the verified identity's user ID to load the current user from `UserRepository`.
- Continue only when that record exists and its role is `admin`. Return 403 for a current regular user; define a missing current user as an invalid identity and return 401.
- Never authorize from a role in the body, query or token. Role removal must take effect on the next settings request without waiting for token expiry.
- A repository failure remains a server error, not a fabricated 401/403. Keep authorization independent of the settings payload.

### 3. Register the admin settings endpoints

- In the single route file, register `GET /admin/catalogue-settings` and `PATCH /admin/catalogue-settings` with `authenticate`, then `requireAdmin`, then the controller.
- GET returns the settings response DTO. PATCH validates a body such as `{ "batchSize": 20 }`, calls the service and returns the committed DTO with 200.
- Authorize before processing the protected operation; invalid settings input must never cause a write.
- Do not expose settings mutation through the public catalogue endpoint.

### 4. Register the public catalogue endpoint

- Add `GET /products` without authentication middleware.
- Validate the query with the product DTO function and pass only its typed offset to `ProductService`.
- Reject malformed/repeated offsets and client `limit`/`batchSize` overrides as 400. Do not silently clamp or ignore them.
- Keep controllers responsible for HTTP translation only, not sorting or reading settings files.

### 5. Apply the server-owned page size

- Inject both `ProductRepository` and `CatalogueSettingsService` into `ProductService`.
- For each request, read the current validated batch size and ask the product repository for the stable-ordered slice at the requested offset.
- Use one settings value for that request. A concurrent settings change may affect the next request, but must not cause mixed page-size calculations within one response.
- Propagate missing/corrupt settings as a server failure rather than substituting an undocumented default.

### 6. Return the exact array contract

- Convert every selected product through its response conversion and send the resulting array with 200.
- Return `[]` after the end and a shorter array for the final partial batch.
- Do not add a pagination envelope, total count, cursor, returned limit or settings metadata. Error responses still use the standard error object.

### 7. Document the frontend continuation algorithm

1. Begin with offset zero and an empty displayed list.
2. Request `/products?offset=<current offset>`.
3. On success, append the returned products and increase offset by `products.length`.
4. Stop requesting after an empty array. A short nonempty batch alone is not the documented stopping condition.
5. On failure, leave the offset unchanged and show/retry the error; a failed request is not an empty successful page.

- Use the actual received count, not a hardcoded 10/20 or a newly fetched settings value.
- Avoid overlapping continuation requests with the same offset in the frontend so results are not appended twice.
- With unchanged catalogue contents, changing batch size between requests does not change how many products have already been consumed.

### 8. Explain storage and pagination limits

- File-based pagination usually reads, parses, validates and sorts the entire product collection before selecting a small response.
- This reduces response size, not necessarily filesystem I/O or server memory usage.
- Stable ordering is necessary but does not freeze catalogue contents. Insertions/deletions can shift offsets and cause skipped or repeated products during browsing.
- Do not claim snapshot consistency or introduce a cursor protocol beyond this task.

## Verification procedure

- Seed an isolated fixture with exactly 45 uniquely identified products in deliberately unsorted order.
- As admin, set 10 and request offset 0: assert an array of exactly 10 products in ID order. Set 20 and repeat: assert exactly 20.
- With batch size 10, request offset 40 and assert five products; request offset 45 and assert `[]`.
- Test continuation across a settings change: fetch 10 at offset 0, change to 20, fetch at offset 10, then offset 30. Assert the concatenated IDs contain all 45 products once.
- Cover 10/20 boundaries, 9/21/fractions/strings, invalid query overrides, and both settings routes with no token and a regular user's token.
- Demote the administrator in the temporary user fixture after issuing its token; the next settings request must fail with 403.
- Recreate the application over the same files and confirm the last committed settings still apply.

## Acceptance checks

- [ ] With at least 45 products, limits of 10 and 20 return exactly 10 and 20 records on the first request.
- [ ] Offset 40 with limit 10 returns five records; offset 45 returns an empty array.
- [ ] Batch sizes 9, 21, fractional values and strings are rejected; 10 and 20 are accepted.
- [ ] Changing batch size between requests preserves continuation when the frontend uses its actual received count and catalogue contents are unchanged.
- [ ] Unauthenticated settings requests return 401; non-admin requests return 403.
- [ ] Removing an admin role takes effect on the next settings request even with an unexpired JWT.
- [ ] Persisted settings survive an application restart.

Offset pagination can skip or repeat products if catalogue contents change during browsing; document this limitation.

Next: [Task 9: Implement cart operations](Task_9.md).
