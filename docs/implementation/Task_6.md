# Task 6: Implement password hashing and JWT operations

## Goal

Provide password hashing/verification and JWT signing/verification for login and protected routes.

## Dependencies

[Task 1](Task_1.md) and [Task 2](Task_2.md).

## Files

- `src/services/PasswordHashService.ts`
- `src/services/TokenService.ts`

## Implementation steps

### 1. Implement password hashing and verification

- In `PasswordHashService`, expose asynchronous `hash(password)` and `verify(password, encodedHash)` methods.
- Use Node.js built-in `crypto.createHash("sha256")` to hash passwords.
- Convert the resulting hash to a hexadecimal string using `.digest("hex")`.
- Store the resulting hash directly in the existing `passwordHash` field.
- Do not generate or store salts, and do not introduce additional hashing configuration.

The stored password hash has the following format:

```text
<64 hexadecimal characters>
```

**Hashing:**
- Accept the original password as a string.
- Generate its SHA-256 hash.
- Return the hexadecimal representation.

**Verification:**
- Hash the provided password using the same SHA-256 algorithm.
- Compare the generated hash with the stored hash.
- Return `true` if they match and `false` otherwise.
- Throw a plain `Error` if the stored hash has an invalid format.

**Additional requirements:**
- Never modify the original password or store its plaintext value.
- Keep the implementation simple, without custom error types, additional configuration, or dependencies.
- Keep the methods asynchronous for compatibility with the existing service interface.

**Why:** Provide a simple, consistent password hashing mechanism for the educational project without storing plaintext passwords.

### 2. Implement token issuance

- Construct `TokenService` with the JWT settings from `AppConfig` and read them directly. Validate configuration once at startup through `loadConfig`, not again inside the service.
- Use `jsonwebtoken` with HS256, a protected high-entropy secret and a short positive lifetime passed as numeric seconds.
- Sign the persisted user's ID as a nonempty `sub`, with an expiration claim. Return the token without storing it.
- Omit issuer and audience claims and configuration. Dedicate the signing secret exclusively to this API's access tokens; do not share it with other services or token types.
- Keep passwords, hashes, secrets and cart data out of claims. Do not use a token role as the authority for administrator access.

**Why:** A signed, expiring token lets later requests identify the logged-in user without server-side sessions.

### 3. Implement token verification

- Verify the signature with the JWT library using the configured signing secret and `algorithms: ["HS256"]`. Do not authenticate with decode alone.
- Require a valid expiration and nonempty string subject, narrowing the verified payload before use.
- Return only a typed identity such as `{ userId: subject }`, not the complete token payload.
- Return `undefined` for known invalid/expired tokens (including invalid required claims); later authentication middleware maps this to 401. Unexpected library failures remain server errors.

**Why:** Protected routes need a verified identity; Task 9 separately checks the user's current saved role.

## Scope and limits

- Do not add refresh tokens, token storage, sessions or server-side logout/revocation.
- Reuse these services in login and optional provisioning; do not add another hashing format.
- Never log passwords, hashes, tokens or secrets. Logout removes the client's copy; copied tokens remain valid until expiration.

## Verification procedure

Manually verify the services before wiring HTTP:

1. Hash and verify a password, verify a wrong password fails, and confirm hashing the same password again produces the same 64-character hexadecimal hash.
2. Serialize and reload a user record, then verify its encoded hash still works.
3. Reject empty hashes, non-hex data, incorrect lengths, whitespace and colon-separated encodings. Confirm operational failures propagate rather than becoming a mismatch; record failure paths that cannot safely be exercised.
4. Issue and verify a token; check the returned identity and required claims without relying on an exact token string.
5. Check expiration with a short-lived token, signature tampering, another signing secret, a disallowed algorithm and missing/invalid `sub` or `exp`. Confirm issued tokens omit `iss` and `aud`.

Run `npm run typecheck` and `npm run build`.

## Acceptance checks

- [x] Correct passwords verify and incorrect passwords fail.
- [x] Hashing the same password twice produces the same hash.
- [x] Encoded hashes still verify after a persistence round trip.
- [x] Hashes use a single 64-character hexadecimal string without salts.
- [x] Malformed hashes are rejected explicitly.
- [ ] Operational crypto failure propagation has been manually verified for the SHA-256 implementation.
- [x] Valid issued tokens verify.
- [x] Expired, altered and incorrectly signed tokens are rejected.
- [x] Issued tokens omit `iss` and `aud`; their signature, algorithm, expiration and subject are still verified.
- [x] Unexpected algorithms and invalid subject claims are rejected.
- [x] Passwords and tokens are not logged.

## Step 1 implementation and verification

Implemented and verified on 2026-12-23, superseding the previous scrypt implementation:

- Added asynchronous `hash` and `verify` using Node.js `createHash('sha256')`
  and hexadecimal output, without salts, dependencies or configuration.
- Verification accepts uppercase or lowercase hexadecimal. Invalid lengths,
  non-hex characters, whitespace and colon-separated encodings throw a plain
  `Error`. Crypto errors are not caught.
- `npm run typecheck` and `npm run build` passed.
- In-memory manual checks against the compiled service confirmed a known SHA-256
  result, deterministic hashes, correct/wrong passwords, uppercase hexadecimal,
  unchanged whitespace/Unicode passwords, empty passwords and a JSON round trip.
- Seven malformed encodings were rejected. Operational crypto failures and
  filesystem persistence were not exercised for this implementation.
- No runtime data was read or modified, and no automated test files were added.

## Steps 2 and 3 implementation and verification

Implemented and verified on 2026-12-23:

- Added `TokenService`, constructed from `jwtSecret` and `jwtAccessTtlSeconds`.
  Configuration validation belongs to `loadConfig`; the service keeps the passed
  configuration without copying its fields or repeating their validation.
  `sign(userId)` rejects blank subjects and issues HS256 tokens with only
  `sub`, `iat` and `exp`, using numeric seconds for the configured lifetime.
- `verify(token)` restricts the algorithm to HS256 and requires a finite numeric
  expiration and nonblank string subject. It returns only `{ userId }`, or
  `undefined` for known invalid credentials. `JsonWebTokenError` includes
  expired and not-yet-active token errors; unexpected failures propagate.
- Used the existing `jsonwebtoken` package without new dependencies, custom
  error types, issuer/audience configuration, logging or token persistence.
- `npm run typecheck` and `npm run build` passed.
- Isolated manual checks of compiled code verified the exact payload claim
  names, lifetime, returned identity and subject preservation.
- Verified actual short-lived token expiration, not-yet-active tokens,
  malformed tokens, changed payloads/signatures, another signing secret,
  disallowed algorithms and missing/invalid subjects or expirations.
- Checked invalid configuration and blank signing subjects. Process-local
  simulations confirmed known token errors return `undefined`, while unexpected
  verification and signing failures propagate unchanged.
- Temporary secrets and tokens remained in memory; no runtime data was used or
  modified. No automated test files were added.

The SHA-256 verifier rejects colon-separated encodings, including hashes from
the previous scrypt format. Existing scrypt hashes are not compatible.
HTTP integration belongs to [Task 7](Task_7.md), after the login components in Task 8. Unsalted SHA-256 is an educational-project
choice, not suitable for production password storage.

Next: [Task 8: Implement login and authentication](Task_8.md), then complete [Task 7: Create and wire all API routes](Task_7.md) after its feature dependencies.
