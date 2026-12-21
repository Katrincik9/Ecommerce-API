# Task 4: Implement entity repositories

## Goal

Provide entity-specific operations through `StorageAdapter` and model conversion functions.

## Dependencies

[Task 2](Task_2.md) and [Task 3](Task_3.md).

## Files

- `src/repositories/ProductRepository.ts`
- `src/repositories/UserRepository.ts`
- `src/repositories/CartRepository.ts`
- `src/repositories/CatalogueSettingsRepository.ts`

## Implementation steps

### 1. Inject the storage contract

- Give each repository a constructor dependency typed as `StorageAdapter`. Do not instantiate or import `FilesystemStorage` inside repositories.
- Associate each repository with its known resource name. Services should call entity operations, not choose filenames.
- Keep repositories free of Express request/response types and HTTP status handling.

### 2. Validate complete loaded documents

- After a read, require arrays for products/users/carts and a settings object for catalogue settings.
- Convert every record with its corresponding function from `src/models`. Do not cast parsed JSON to a typed collection.
- Validate the complete collection before searching or slicing it; an invalid record outside the requested page is still corrupted persisted data.
- Return converted models rather than shared mutable storage objects.

### 3. Enforce uniqueness

- Track product, user and cart IDs while converting collections and reject duplicates.
- For users, also reject duplicate login keys according to the email policy selected in Task 2. Case variants must not bypass a case-insensitive policy.
- For carts, reject duplicate owners as well as duplicate cart IDs. One user must not have two competing persisted carts.
- Apply the same checks to the candidate collection before writes. Do not repair corruption by arbitrarily retaining one record.

### 4. Implement product reads

- Provide a method taking a validated offset and limit, plus a method for exact product-ID lookup.
- Sort the validated collection by the agreed immutable-ID comparator before selecting `slice(offset, offset + limit)`. Avoid mutating an externally shared array.
- Return the remaining items for a short final batch and `[]` when the offset is at or beyond the end.
- Defend repository arguments against invalid numeric ranges for non-HTTP callers. Do not accept client pagination policy here; the service supplies the settings-derived limit.
- Exact lookup supports cart validation and response enrichment without exposing persistence details to services.

### 5. Implement user reads

- Provide lookup by ID for identity/role checks and lookup by email for login.
- Use the same normalization/comparison rule as provisioning and model documentation. Never normalize passwords.
- Return an explicit absent result, such as `undefined`, when a valid collection contains no match. Hashes stay available internally for password verification, but are not response DTOs.

### 6. Implement owner-scoped cart operations

- Provide lookup by trusted user ID and replacement/clear operations scoped to that user ID.
- Generate a new cart ID server-side on the first write, for example with `randomUUID`; retain an existing cart's ID and owner on later writes.
- Replace only the matching cart's items and preserve every other user's cart. Copy entries rather than retaining a caller-owned mutable array.
- A read with no stored cart returns absence for the service to present as an empty view. Clearing an absent cart can remain a no-op; it must not affect other users.
- Do not accept an owner or cart ID from the replacement DTO.

### 7. Implement settings operations

- Read the settings object through its model conversion function.
- Update only the supported `batchSize` field, using the shared model rule before persistence.
- Return the committed settings rather than an optimistic result produced before the write completes. Do not cache settings indefinitely; changes must affect later product requests.

### 8. Mutate against the latest coordinated state

- Perform all read-dependent mutations inside `storage.update(...)`. Convert and validate the document supplied to that callback, not an earlier read.
- Apply the owner/settings change, recheck resulting invariants and convert models back to plain persisted records.
- Await the storage commit before returning success. If validation or writing fails, propagate the failure and leave the previous document intact.
- Do not imply transactionality across products and carts; the storage contract coordinates individual files only.

### 9. Separate absence from corruption

- Use one documented not-found result consistently for ordinary missing entities. Services decide how that result maps to a use case.
- Let invalid JSON, invalid records, duplicate data and I/O failures remain errors. Never catch all failures and return `undefined` or `[]`.
- Keep failure messages free of password hashes and raw user records.

## Verification procedure

- In focused feature tests, use shuffled product IDs and assert deterministic ordering, adjacent pages, a partial page and an offset beyond the end.
- Include malformed records and duplicate IDs/login keys/owners; verify they reject rather than producing partial results.
- Update one user's cart in a two-user fixture, then load both carts to confirm ownership isolation.
- Construct a fresh adapter/repository over the same temporary directory and assert cart/settings changes remain. Also test concurrent updates so a stale pre-read cannot overwrite another user's changes.

## Acceptance checks

- [ ] Invalid persisted records fail explicitly.
- [ ] Product ordering is deterministic across requests.
- [ ] Offset and limit select the expected records.
- [ ] Updating one user's cart preserves other users' carts.
- [ ] Settings and cart changes remain present after creating a new repository over the same files.

Cover repository behavior through focused feature tests using temporary JSON data.

Next: [Task 5: Define DTOs and request validation](Task_5.md).
