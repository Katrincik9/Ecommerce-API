# Task 4: Implement entity repositories

## Goal

Give services typed access to products, users, carts and settings without exposing JSON files or filesystem code.

## Dependencies

[Task 2](Task_2.md) and [Task 3](Task_3.md).

## Files

- `src/repositories/ProductRepository.ts`
- `src/repositories/UserRepository.ts`
- `src/repositories/CartRepository.ts`
- `src/repositories/CatalogueSettingsRepository.ts`

## Implementation steps

### 1. Connect repositories to storage and models

- Give each repository a `StorageAdapter` constructor dependency and its fixed resource name. Do not create a filesystem adapter inside a repository.
- Require arrays for products, users and carts, and an object for settings. Convert the complete document with the existing model functions before using any record.
- Reject duplicate product/user IDs, duplicate emails under the Task 2 matching policy and duplicate cart owners. Do not repair invalid data.
- Return converted models, not casts of parsed JSON. Use `undefined` for an absent entity; missing files, invalid records and storage failures remain errors.

**Why:** Services receive valid domain data and can distinguish an ordinary missing entity from broken persistence.

### 2. Add product and user lookups

- In `ProductRepository`, provide lookup by product ID and a batch read taking a non-negative safe-integer offset and positive safe-integer limit.
- Sort products by numeric immutable ID ascending before slicing, following the Task 2 ordering rule. Return a short final batch or `[]` beyond the end.
- In `UserRepository`, provide lookup by ID and email using the existing email-matching policy.

**Why:** Catalogue browsing, cart product checks, login and current-role checks need these reads.

### 3. Add owner-scoped cart operations

- In `CartRepository`, provide lookup, full replacement and clearing by a trusted `userId`. Do not introduce a separate cart ID.
- Validate and copy replacement items with `parseCartRecord` before queuing the write. Perform changes inside `storage.update(...)`, validating the latest supplied collection before returning plain persisted records.
- Copy replacement items and change only that user's cart. Preserve every other user's records.
- Return absence for an unstored cart. Clearing an absent cart may be a no-op.

**Why:** Cart changes must stay isolated to their owner and must not overwrite another user's concurrent changes.

### 4. Add settings reads and updates

- In `CatalogueSettingsRepository`, read current settings and update only `batchSize` using the existing model rule.
- Use `storage.update(...)` to validate and change the latest settings document, then convert the committed result back to a model.
- Await persistence before returning success for settings or cart changes. Let failures propagate without returning an optimistic result.

**Why:** Saved settings must affect later requests, and successful mutations must mean the data was actually committed.

## Scope and limits

- Keep HTTP handling, token checks and use-case rules out of repositories.
- Do not add generic base repositories, caches, new validation layers or cross-file transactions.
- Reuse Task 2 model parsers for reads and writes and Task 3 storage coordination; do not duplicate them.

## Verification procedure

- Manually check sorted product batches, exact lookups and absent entities using temporary JSON data.
- Reject malformed records and duplicate IDs, emails or owners.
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
  and `findUserByEmail`. Every read validates the complete collection and uniqueness.
- Cart operations expose `findCartByUserId`, `saveCart(userId, items)` and `removeCart`.
  Saving validates and copies replacement items before queuing the write, while removal deletes the owner's
  stored cart. Both mutations return `Promise<void>` and await the queued commit.
- Settings expose `getSettings` and `setBatchSize`; updates validate the latest
  document and convert the committed result back to a model.
- No HTTP wiring, service-level rules, dependencies or automated tests were added.

## Verification results

Verified on 2026-12-22 against compiled modules using isolated temporary JSON
files and a temporary manual verification script. All temporary files were
removed; local runtime data was not read or modified.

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

Next: [Task 5: Define DTOs and request validation](Task_5.md).
