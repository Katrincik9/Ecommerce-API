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
- Sort products by the immutable-ID comparator from Task 2 before slicing. Return a short final batch or `[]` beyond the end.
- In `UserRepository`, provide lookup by ID and email using the existing email-matching policy.

**Why:** Catalogue browsing, cart product checks, login and current-role checks need these reads.

### 3. Add owner-scoped cart operations

- In `CartRepository`, provide lookup, full replacement and clearing by a trusted `userId`. Do not introduce a separate cart ID.
- Perform changes inside `storage.update(...)`, validating the latest supplied collection and the replacement before returning plain persisted records.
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
- Reuse Task 2 model conversions and Task 3 storage coordination; do not duplicate them.

## Verification procedure

- Manually check sorted product batches, exact lookups and absent entities using temporary JSON data.
- Reject malformed records and duplicate IDs, emails or owners.
- Update carts for two users, including concurrent updates, and confirm neither user's data is lost.
- Recreate adapters/repositories over the same files and confirm cart/settings changes persist.
- Run `npm run typecheck` and `npm run build`.

## Acceptance checks

- [ ] Invalid persisted records fail explicitly.
- [ ] Product ordering is deterministic across requests.
- [ ] Offset and limit select the expected records.
- [ ] Updating one user's cart preserves other users' carts.
- [ ] Settings and cart changes remain present after creating a new repository over the same files.

Next: [Task 5: Define DTOs and request validation](Task_5.md).
