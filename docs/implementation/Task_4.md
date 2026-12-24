# Task 4: Implement entity repositories

## Goal

Give services typed access to products, users, carts and settings without exposing JSON files or filesystem code.

## Dependencies

[Task 2](Task_2.md) and [Task 3](Task_3.md).

## Files

- `src/repositories/ProductRepository.ts`
- `src/repositories/UserRepository.ts`
- `src/repositories/CartRepository.ts`
- `src/repositories/ProductListSettingsRepository.ts`

## Implementation steps

### 1. Connect repositories to storage and models

- Give each repository a `StorageAdapter` constructor dependency and its fixed resource name. Do not create a filesystem adapter inside a repository.
- Require arrays for products, users and carts, and an object for settings. Convert the complete document with the existing model functions before using any record.
- Reject duplicate product/user IDs, duplicate usernames under the Task 2 matching policy and duplicate cart owners. Do not repair invalid data.
- Return converted models, not casts of parsed JSON. Use `undefined` for an absent entity; missing files, invalid records and storage failures remain errors.
- Use HTTP-independent `StorageError` for invalid persisted records and collection
  invariants; reserve `ApiError` for expected API/application errors.

**Why:** Services receive valid domain data and can distinguish an ordinary missing entity from broken persistence.

### 2. Add product and user lookups

- In `ProductRepository`, provide lookup by product ID and a batch read taking a non-negative safe-integer offset and positive safe-integer limit.
- Sort products by numeric immutable ID ascending before slicing, following the Task 2 ordering rule. Return a short final batch or `[]` beyond the end.
- In `UserRepository`, provide lookup by ID and username using the existing username-matching policy: trim surrounding whitespace and preserve case.

**Why:** Catalogue browsing, cart product checks, login and current-role checks need these reads.

### 3. Add owner-scoped cart operations

- In `CartRepository`, provide lookup, `addItem(userId, productId)`, `updateItemQuantity(userId, productId, direction)` and clearing by a trusted `userId`. Do not introduce a separate cart ID or full replacement operation.
- Validate the owner/product fields with `parseCartRecord` before queuing the write. Accept only `increase` or `decrease` as the quantity direction. Perform changes inside `storage.update(...)`, validating the latest supplied collection before returning plain persisted records.
- Adding creates an item with quantity 1 or increments its existing quantity by 1; create the owner's cart if absent.
- Quantity updates require an existing item, change quantity by one and remove the item when decreasing from 1. Throw `ApiError` with `NOT_FOUND` for an absent item or cart, or `VALIDATION_ERROR` if either operation would exceed `Number.MAX_SAFE_INTEGER`. Throw before committing; services propagate these client errors without translation. Use `StorageError` for persistence failures.
- Change only that user's cart and targeted item. Preserve every other user's records and concurrent queued increments.
- Return absence for an unstored cart. Clearing an absent cart may be a no-op.

**Why:** Cart changes must stay isolated to their owner and must not overwrite another user's concurrent changes.

### 4. Add settings reads and updates

- In `ProductListSettingsRepository`, read current settings and update only `batchSize` using the existing model rule.
- Use `storage.update(...)` to validate and change the latest settings document, then convert the committed result back to a model.
- Await persistence before returning success for settings or cart changes. Let failures propagate without returning an optimistic result.

**Why:** Saved settings must affect later requests, and successful mutations must mean the data was actually committed.

## Scope and limits

- Keep HTTP handling, token checks and use-case rules out of repositories.
- Do not add generic base repositories, caches, new validation layers or cross-file transactions.
- Reuse Task 2 model parsers for reads and writes and Task 3 storage coordination; do not duplicate them.

## Verification procedure

- Manually check sorted product batches, exact lookups and absent entities using temporary JSON data.
- Reject malformed records and duplicate IDs, trimmed usernames or owners. Usernames differing only by case remain distinct.
- Update carts for two users, including concurrent updates, and confirm neither user's data is lost.
- Recreate adapters/repositories over the same files and confirm cart/settings changes persist.
- Run `npm run typecheck` and `npm run build`.

## Acceptance checks

- [x] Invalid persisted records fail explicitly.
- [x] Product ordering is deterministic across requests.
- [x] Offset and limit select the expected records.
- [x] Updating one user's cart preserves other users' carts.
- [x] Settings and cart changes remain present after creating a new repository over the same files.

## Implementation

- Added all four repositories with constructor-injected storage and fixed resources.
- Product reads expose `findProductById` and `getPaginatedProducts`; user reads expose `findUserById`
  and `findUserByUsername`. Every read validates the complete collection and uniqueness.
- Both user lookups reuse a private `getUsers` method to read and validate the users collection.
- Product lookup and pagination reuse a private `getProducts` method to read and validate the products collection.
- Cart operations expose `findCartByUserId`, `addItem`, `updateItemQuantity` and `removeCart`.
  Item mutations validate their input and change the latest queued state; removal deletes the owner's
  stored cart. All mutations return `Promise<void>` and await the queued commit.
- Settings expose `getSettings` and `setBatchSize`; updates validate the latest
  document and convert the committed result back to a model.
- No HTTP wiring, service-level rules, dependencies or automated tests were added.

## Verification results

Originally verified on 2026-12-22 against compiled modules using isolated temporary JSON
files and a temporary manual verification script. All temporary files were
removed; local runtime data was not read or modified. The email-matching checks
below describe the original implementation, before the username requirement changed.
Whole-cart replacement checks below also describe the original implementation, superseded by item-level operations.

- `npm run typecheck` and `npm run build` passed.
- A reverse-ordered 45-product catalogue returned numerically sorted batches,
  a short final batch and empty out-of-range batches. Invalid offsets/limits
  (including unsafe integers, fractions and non-finite numbers) were rejected.
- Exact ID lookups, normalized email matching and absent entities behaved as
  specified. Reading an absent cart did not create one.
- Wrong document shapes, malformed records, duplicate product/user IDs,
  normalized email collisions and duplicate cart owners all failed explicitly,
  including invalid records after the requested entity.
- Invalid cart documents and replacements left saved data unchanged. Mutating
  supplied or returned items did not mutate saved data.
- Concurrent updates for two owners sharing an adapter preserved both carts;
  queued replacements for one owner retained the last committed replacement.
  Repeated clearing preserved the other owner's cart.
- Settings accepted 10 and 20, rejected invalid values and invalid existing
  documents, and read current saved values without caching.
- Cart and settings changes survived recreation of adapters and repositories.
- Simulated asynchronous commit failures rejected cart/settings mutations
  without optimistic success. Missing files and malformed JSON propagated.

Endpoint behavior remains unverified and out of scope until later tasks.

### Username requirement update — verified on 2026-12-22

- Replaced the email login key with required `username` and renamed the lookup to
  `findUserByUsername`. The shared `normalizeUsername` trims whitespace without
  changing case; matching and uniqueness use that same rule.
- `npm run typecheck` and `npm run build` passed.
- Manual checks against compiled modules and an isolated in-memory storage adapter
  passed: trimmed lookups, distinct case variants, absent users, ID/role reads,
  unchanged password hashes, fresh results, invalid/missing usernames, duplicate
  trimmed usernames, duplicate IDs and invalid records after the requested user.
- Storage read errors propagated unchanged; lookups performed no writes. No local
  runtime files were read, modified or migrated.
- HTTP login and DTO validation remain future work in Tasks 5 and 7.

### Item-level cart update — verified on 2026-12-23

- Replaced `saveCart` with separate `addItem` and `updateItemQuantity` methods.
  Add creates/increments by one; directional updates change by one and remove
  quantity-1 items on decrease. Mutations validate the latest queued collection.
- Absent items and safe-integer overflow fail before a write. These now use
  `ApiError` directly (`NOT_FOUND` and `VALIDATION_ERROR` respectively), without
  service-to-HTTP translation.
- `npm run typecheck` and `npm run build` passed.
- Isolated manual checks of compiled modules passed for first add, repeated add,
  both directions, removal at 1, missing items/carts, invalid inputs, preservation
  of other items/owners, idempotent clearing and fresh returned objects.
- Forty concurrent POST-style increments and forty concurrent PATCH-style
  increments all counted. Concurrent changes to different items/owners were
  preserved, and recreated storage/repository instances read exact saved values.
- Both increment paths rejected overflow without changing file bytes; a subsequent
  decrement/add succeeded. Corrupt/missing files, duplicate owners and malformed
  stored items failed explicitly. Simulated adapter commit failures propagated.
- Temporary data and the manual verification script were removed; runtime data
  was not accessed. Catalogue checks and feature HTTP behavior remain pending.

### Cart error simplification — verified on 2026-12-23

- Removed the separate cart error class. Repository client failures now use
  `ApiError`; persistence failures continue to use `StorageError`.
- `npm run typecheck` and `npm run build` passed.
- Isolated manual checks of compiled modules confirmed exact 404/400 codes and
  response bodies through direct error-handler invocation, unchanged file bytes
  after rejected mutations, queue recovery, normal mutations and owner isolation.
  Corrupt and missing files still raised `StorageError`.
- Temporary data was removed. Full cart HTTP integration remains pending Task 7.

Next: [Task 5: Define DTOs and request validation](Task_5.md).
