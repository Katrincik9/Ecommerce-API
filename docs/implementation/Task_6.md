# Task 6: Implement password hashing and JWT operations

## Goal

Provide focused technical services for password security and stateless access tokens.

## Dependencies

[Task 1](Task_1.md) and [Task 2](Task_2.md).

## Files

- `src/services/PasswordHashService.ts`
- `src/services/TokenService.ts`
- `tests/auth.test.ts`

## Implementation steps

### 1. Implement asynchronous password hashing and verification

- Expose promise-based operations such as `hash(password)` and `verify(password, encodedHash)`. Use callback-based `node:crypto` `scrypt`, optionally wrapped with `node:util` `promisify`; do not use `scryptSync` in request handling.
- Generate a fresh 16-byte salt with `randomBytes` for every hash. Derive a 64-byte key with exactly `N = 131072`, `r = 8`, `p = 1` and `maxmem = 256 * 1024 * 1024` bytes.
- Encode all required verification information in the existing hash field:

```text
scrypt$131072$8$1$<32 hex characters for the salt>$<128 hex characters for the key>
```

- Treat the salt and parameters as non-secret metadata, but never persist the plaintext password. Do not trim or normalize the password before hashing.
- On verification, check the exact segment count, algorithm, supported parameter values, hexadecimal characters and encoded lengths before converting to buffers or deriving a key.
- Reject unsupported work factors instead of using arbitrary stored parameters: otherwise a corrupt record could request excessive CPU or memory.
- Derive the candidate key with the stored salt and supported options. Confirm equal buffer lengths before using `timingSafeEqual`; return `false` only for an ordinary password mismatch.
- Propagate malformed stored hashes as data errors and cryptographic failures as operational errors. Do not hide either behind `false`.
- Measure login latency and peak memory under concurrent requests on the deployment hardware before release. Asynchronous derivation avoids blocking the event loop but still consumes worker-pool and memory resources.

### 2. Configure token signing explicitly

- Construct `TokenService` from validated configuration rather than reading environment variables on every operation.
- Use HS256 and a protected high-entropy secret. Set a short positive lifetime in seconds, for example 600 seconds, and pass numeric seconds to the JWT library to avoid string-unit ambiguity.
- Do not accept the signing algorithm, lifetime, issuer, audience or secret from a login request.
- Fail startup for invalid configuration; a token-signing failure during a request is a server error, not invalid credentials.

### 3. Issue a minimal claims set

- Use the user's stable ID as the nonempty string `sub`. Include `exp`, issuer and audience; let the library add an issued-at claim if desired.
- Keep secrets, password hashes, passwords and cart data out of the payload. A signed JWT payload is readable, not encrypted.
- Avoid using a token role as the authority for admin access. The current stored user role is checked separately in Task 8.
- Return the signed token to the caller without saving a copy in storage.

### 4. Verify both cryptography and claims

- Call the library's verification operation with an explicit `algorithms: ["HS256"]` allowlist, expected issuer and expected audience.
- Require a valid expiration claim, not merely an optional expiration check when one happens to exist. Reject expired, wrongly signed, altered and wrong-issuer/audience tokens.
- Narrow the verified result: reject string payloads, missing/empty/non-string subjects and missing or incorrectly typed required claims.
- Do not use a decode-only operation as authentication, and do not infer verification settings from the untrusted token header.

### 5. Return a typed identity, not a decoded payload

- After successful verification, construct a small authenticated identity such as `{ userId: subject }`.
- Do not expose the library's string-or-object payload union to controllers and do not attach the entire token to the request.
- Treat role lookup as a separate current-data authorization decision so a demoted admin cannot retain settings access merely because a JWT is unexpired.

### 6. Preserve failure categories

- Translate known invalid/expired-token errors into the application's unauthenticated result.
- Let unexpected library errors, invalid service configuration, storage errors and hash-format errors propagate to the server-error boundary.
- Catch only errors the operation can actually classify. Never catch every exception and manufacture an authenticated identity or silently continue as anonymous.
- Keep passwords, encoded hashes, bearer tokens and signing secrets out of logs and public error messages.

### 7. Keep authentication stateless

- Do not add a token table, issued-token JSON file, refresh token or session record.
- Document that expiry bounds access-token lifetime and that logout is a client action, not server-side revocation.
- Reuse these services from login and optional provisioning; do not implement a second hashing format in the seed script.

## Verification procedure

Extend `tests/auth.test.ts` with focused service tests before wiring HTTP:

1. Hash and verify a password, verify a wrong password fails, and hash the same password again to prove salt/hash uniqueness.
2. Serialize and reload a user record, then verify its encoded hash still works.
3. Reject malformed segment counts, non-hex data, incorrect salt/key lengths and unsupported work factors. Simulate a derivation failure and assert rejection rather than a mismatch.
4. Issue and verify a token; assert the returned identity and required claims without relying on an exact token string.
5. Test expiration with a controlled clock, signature tampering, another signing secret, wrong issuer/audience, a disallowed algorithm and missing/invalid `sub` or `exp`.

Use the real hashing parameters for a small representative set; avoid generating many expensive hashes for unrelated HTTP cases.

## Acceptance checks

- [ ] Correct passwords verify and incorrect passwords fail.
- [ ] Hashing the same password twice produces different salts and encoded hashes, and both hashes verify.
- [ ] Encoded hashes still verify after a persistence round trip.
- [ ] Malformed hashes and unsupported parameters are rejected explicitly; hashing failures are not reported as password mismatches.
- [ ] Valid issued tokens verify.
- [ ] Expired, altered, incorrectly signed and wrong-issuer/audience tokens are rejected.
- [ ] Unexpected algorithms and invalid subject claims are rejected.
- [ ] Passwords and tokens are not logged.

Next: [Task 7: Implement login and authentication](Task_7.md).
