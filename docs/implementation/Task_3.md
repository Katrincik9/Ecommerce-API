# Task 3: Implement the storage contract and filesystem adapter

## Goal

Provide generic JSON persistence without embedding domain rules in storage.

## Dependencies

[Task 1](Task_1.md).

## Files

- `src/storage/StorageAdapter.ts`
- `src/storage/FilesystemStorage.ts`
- `tests/storage.test.ts`

## Implementation steps

### 1. Define the storage interface around required operations

- Define a finite resource-name type for products, users, carts and catalogue settings. Map those names to known JSON filenames inside the adapter.
- Expose a read operation and an update operation whose callback receives the latest parsed document and returns its replacement.
- Define whether update returns the committed document or a separate callback result, then use that contract consistently in repositories. Resolve successfully only after persistence succeeds.
- Do not expose a separate public read-then-write pair as the mutation API: callers could otherwise race between those operations.

### 2. Keep parsed JSON untrusted

- Return loaded JSON as `unknown` and pass `unknown` into update callbacks. JSON parsing establishes syntax, not the shape or validity of a product/user/cart.
- Let repositories use model conversion functions to validate documents. Storage should know nothing about email uniqueness, prices, roles or allowed batch sizes.
- Reject values that cannot be serialized as the expected JSON document rather than writing invalid output. Serialization failures must reject the update.

### 3. Resolve resource paths safely

- Construct the adapter with the validated absolute data-directory path from configuration.
- Resolve only filenames from the fixed resource mapping; do not build paths from URL segments, query strings or request bodies.
- Read UTF-8 text with `node:fs/promises`, parse it as JSON and preserve filesystem/parse failures with non-sensitive operation context.
- Keep provisioning separate: reading a missing file must not create it or silently substitute a default.

### 4. Coordinate the entire update operation

- Maintain a per-resource queue or equivalent in-process lock within the shared adapter instance.
- Acquire coordination before reading. Inside it, read the latest document, await validation/transformation, serialize, write and replace the file; release coordination only after completion or failure.
- Updates to the same file must wait for one another. Different resources can have independent queues.
- Ensure a rejected update does not poison the queue: the next caller must still run. Preserve the original caller's rejection rather than swallowing it.
- Create one adapter during application composition and share it with every repository. Two independent adapter instances do not automatically share their locks.

### 5. Commit through a same-directory temporary file

- Generate a unique temporary filename beside the destination and create it exclusively to avoid colliding with another writer.
- Serialize before replacing anything, write the complete UTF-8 JSON to the temporary file, close it, then use a supported rename/replace operation.
- Never delete the destination first. If replacement is not supported or fails on the deployment filesystem, report failure instead of leaving a gap or using an unsafe delete-and-rewrite fallback.
- In failure cleanup, remove only the temporary file created by this update. Do not delete unrelated files. Preserve the original failure and report a cleanup failure explicitly without hiding its cause.
- This protects against partial destination writes; it is not a multi-file transaction or a guarantee against every power-loss scenario.

### 6. Preserve error distinctions

- Distinguish missing resources, malformed JSON, update-callback rejection, serialization failure and filesystem write/replace failures.
- A failed callback or pre-replacement write must leave the existing destination unchanged. Never commit a partially transformed document.
- Let these failures reach the application error boundary; corrupted server data is not an empty catalogue, anonymous user or missing cart.
- Avoid logging raw file contents because user records include password hashes.

### 7. State the operating boundary

- Document that the queue coordinates only one Node.js application process and one shared adapter instance.
- Do not deploy clustered workers, multiple API replicas or a simultaneous external file writer against the same data using this mechanism alone.
- A future multi-process deployment needs cross-process coordination or another adapter, not merely more repository instances. Cross-file transactions are outside this adapter's contract.

## Verification procedure

Use temporary directories and remove only each test's own fixture directory after completion.

1. Read and update a valid JSON fixture, then read the file again to confirm the committed value.
2. Run several concurrent same-resource updates that each depend on the previous value. Assert every change survives, not just that all promises resolve.
3. Make an update callback reject, assert the file is unchanged, then perform a successful update to prove the queue recovers.
4. Exercise missing and malformed files. Simulate a write or replace failure with a focused filesystem mock and assert it remains a failure with no destination corruption.
5. Check that temporary files created by failed operations are cleaned up when removal is possible.

## Acceptance checks

- [ ] Valid JSON can be read and updated.
- [ ] Malformed or missing files produce explicit failures.
- [ ] Concurrent updates within one process do not overwrite each other's changes.
- [ ] A failed update callback leaves the original data unchanged.
- [ ] Tests use temporary directories, not the application's real data.

Next: [Task 4: Implement repositories](Task_4.md).
