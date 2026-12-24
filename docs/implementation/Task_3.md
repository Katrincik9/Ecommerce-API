# Task 3: Implement JSON file storage

## Goal

Build a storage adapter that reads JSON files and safely saves updates. Repositories will use it in Task 4, so they do not need filesystem code.

## Dependencies

[Task 1](Task_1.md).

## Files

- `src/storage/StorageAdapter.ts`
- `src/storage/FilesystemStorage.ts`
- `src/errors/StorageError.ts`

## Implementation steps

### 1. Define the storage contract

- In `StorageAdapter.ts`, define resource names for products, users, carts and catalogue settings.
- Expose `read(resource): Promise<unknown>` and `update(resource, transform): Promise<unknown>`.
- The transform receives the latest parsed JSON as `unknown` and returns its replacement, directly or through a promise. Update returns the replacement only after it is saved.
- Keep model validation in repositories. Storage handles JSON, not product fields, user roles or cart rules.

**Why:** Repositories get a small persistence API without trusting parsed data or managing files themselves.

### 2. Implement file reads

- In `FilesystemStorage.ts`, accept the validated absolute data-directory path from configuration.
- Map resource names to `products.json`, `users.json`, `carts.json` and `catalogue-settings.json`. Do not accept arbitrary filenames or request-provided paths.
- Use `node:fs/promises` to read UTF-8 text, parse it and return it as `unknown`.
- Report missing-file, filesystem and JSON parse errors as `StorageError`, preserving
  the original cause. Do not create missing files, repair data or return defaults.

**Why:** Only known data files can be accessed, and broken server data remains an explicit failure.

### 3. Save updates without losing existing data

- Keep a promise queue per resource. Inside the queue, read the latest document, await the transform and serialize its replacement. Do not expose a separate write method.
- Reject serialization failures or output that is not a JSON document before writing.
- Report serialization and filesystem update failures as `StorageError`, preserving
  their causes. Propagate transform errors unchanged so application errors remain distinct.
- Create a uniquely named temporary file beside the destination using exclusive creation, write the complete JSON and close it. Rename it over the destination; never delete the destination first.
- If an operation fails, reject the caller's update and remove only its temporary file, if created. If cleanup also fails, report both failures without hiding the original cause.
- Keep the queue usable after rejection. A failed transform, serialization, write or rename must leave the destination unchanged.

**Why:** Queuing prevents overlapping updates from overwriting each other. Temporary-file replacement prevents partially written destination files.

### 4. Manually verify the storage behavior

- Use temporary directories, never real application data. Remove only the verification-owned directory afterward.
- Read a valid fixture, update it and read it again through a fresh adapter to confirm persistence.
- Run concurrent same-resource updates that depend on the previous value; verify every change survives.
- Reject a transform, confirm the file is unchanged, then run a successful update to prove the queue recovers.
- Check missing files, malformed JSON and serialization failure. Where safely reproducible with isolated data, check write and rename failures; verify rejection, an unchanged destination and temporary-file cleanup when removal succeeds. Record any failure paths that were not exercised.

**Why:** These checks verify persistence, concurrent updates and failure safety before repositories depend on storage.

## Scope and limits

- Support one Node.js process using one shared adapter instance. When repositories are wired, pass them that instance; separate instances do not share queues.
- Do not add domain validation, caching, automatic file creation, retries, cross-process locks or cross-file transactions. Multiple processes and simultaneous external writers are unsupported.
- Let failures reach the existing application error boundary. Never log raw file contents or expose internal paths and errors in HTTP responses.
- Temporary-file replacement is not a guarantee against every power-loss scenario.

## Verification procedure

Run `npm run typecheck`, `npm run build` and the manual checks above.

## Acceptance checks

- [x] Valid JSON can be read and updated.
- [x] Malformed or missing files produce explicit failures.
- [x] Concurrent updates within one process do not overwrite each other's changes.
- [x] Failed updates leave the original data unchanged, clean up temporary files when possible and do not block later updates.

## Verification results

Verified on 2026-12-21:

- `npm run typecheck` — passed.
- `npm run build` — passed.

Storage simplification verified on 2026-12-22:

- `npm run typecheck` and `npm run build` — passed.
- Isolated temporary-data checks — persistence through a fresh adapter, concurrent updates, failed transform and serialization preserving data, queue recovery, rename failure cleanup, and temporary-file creation failure passed.
- Write, close and cleanup failures were not exercised in this verification.

Repositories and application wiring remain outside this task.

### Error separation — verified on 2026-12-22

- `npm run typecheck` and `npm run build` passed.
- Isolated manual checks against compiled modules confirmed `StorageError` for
  missing/malformed files, invalid model records, invalid collections and duplicate
  records, and serialization, temporary-file creation and rename failures.
- Original causes were retained; update callback errors propagated unchanged.
  Failed serialization preserved the destination, rename failure cleaned up its
  temporary file, and subsequent concurrent updates persisted through a fresh adapter.
- Temporary HTTP routes confirmed expected application errors and malformed JSON
  remain 400, unmatched routes remain 404, and storage/unexpected failures return
  only generic `INTERNAL_ERROR` 500 responses. Logs distinguished persistence from
  unexpected failures without exposing raw errors.
- Temporary data and the HTTP listener were removed. Runtime data was untouched.
  Write, close and cleanup-failure paths were not exercised.

Next: [Task 4: Implement repositories](Task_4.md).
