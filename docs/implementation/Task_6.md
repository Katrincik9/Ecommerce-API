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

- In `PasswordHashService`, expose asynchronous `hash(password)` and `verify(password, encodedHash)` operations using Node.js `scrypt`.
- Generate a random 16-byte salt per hash. Derive a 64-byte key with `N = 131072`, `r = 8`, `p = 1` and `maxmem = 256 * 1024 * 1024` bytes.
- Store the salt, parameters and key in the existing `passwordHash` field using this format:

```text
scrypt$131072$8$1$<32 hex characters for the salt>$<128 hex characters for the key>
```

- Before verification, check the segment count, algorithm, exact supported parameters, hex characters and salt/key lengths. Reject malformed hashes rather than using arbitrary stored work factors.
- Derive the candidate key and compare equal-length buffers with `timingSafeEqual`. Return `false` only for a password mismatch; malformed hashes and operational failures remain errors.
- Never modify the password or persist its plaintext value. Do not use synchronous hashing in request handling.

**Why:** Login and optional provisioning need one consistent password format without storing passwords.

### 2. Implement token issuance

- Construct `TokenService` from validated signing secret, lifetime, issuer and audience configuration. Reject invalid configuration at startup.
- Use `jsonwebtoken` with HS256, a protected high-entropy secret and a short positive lifetime passed as numeric seconds.
- Sign the persisted user's ID as a nonempty `sub`, with expiration, issuer and audience claims. Return the token without storing it.
- Keep passwords, hashes, secrets and cart data out of claims. Do not use a token role as the authority for administrator access.

**Why:** A signed, expiring token lets later requests identify the logged-in user without server-side sessions.

### 3. Implement token verification

- Verify with the JWT library using `algorithms: ["HS256"]`, the configured issuer and audience. Do not authenticate with decode alone.
- Require a valid expiration and nonempty string subject, narrowing the verified payload before use.
- Return only a typed identity such as `{ userId: subject }`, not the complete token payload.
- Classify known invalid/expired tokens as unauthenticated. Unexpected library failures remain server errors.

**Why:** Protected routes need a verified identity; Task 8 separately checks the user's current saved role.

## Scope and limits

- Do not add refresh tokens, token storage, sessions or server-side logout/revocation.
- Reuse these services in login and optional provisioning; do not add another hashing format.
- Never log passwords, hashes, tokens or secrets. Logout removes the client's copy; copied tokens remain valid until expiration.

## Verification procedure

Manually verify the services before wiring HTTP:

1. Hash and verify a password, verify a wrong password fails, and hash the same password again to prove salt/hash uniqueness.
2. Serialize and reload a user record, then verify its encoded hash still works.
3. Reject malformed segment counts, non-hex data, incorrect salt/key lengths and unsupported work factors. Confirm operational failures propagate rather than becoming a mismatch; record failure paths that cannot safely be exercised.
4. Issue and verify a token; check the returned identity and required claims without relying on an exact token string.
5. Check expiration with a short-lived token, signature tampering, another signing secret, wrong issuer/audience, a disallowed algorithm and missing/invalid `sub` or `exp`.

Use the real hashing parameters for a small representative set; avoid generating many expensive hashes for unrelated HTTP cases.
Run `npm run typecheck` and `npm run build`. Measure hashing latency and memory under expected deployment concurrency before release (Task 11).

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
