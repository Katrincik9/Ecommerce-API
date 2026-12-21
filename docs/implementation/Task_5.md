# Task 5: Define DTOs and request validation

## Goal

Keep HTTP types, handwritten input-validation functions and response conversions together.

## Dependencies

[Task 2](Task_2.md).

## Files

- `src/dtos/ProductDTO.ts`
- `src/dtos/AuthDTO.ts`
- `src/dtos/CartDTO.ts`
- `src/dtos/CatalogueSettingsDTO.ts`

## Implementation steps

### 1. Define the public HTTP types

- Keep request types, response types, validators and response-conversion functions together in the corresponding DTO file.
- Define concrete contracts for login credentials/token responses, the product array, cart replacement/cart views and settings reads/updates.
- Reuse model field types where appropriate without exposing entire private models. A request type describes accepted input; it does not prove a request is valid.
- Use handwritten TypeScript guards and functions; no schema library, mapper directory or separate validators directory is required.

### 2. Validate from `unknown`

- Have each input function accept `unknown`, check it and return a concrete request DTO. Narrow non-null objects and reject arrays where objects are required before accessing fields.
- Throw the standard application validation error with a safe field-oriented message when checks fail. Do not include passwords, tokens or the full request body.
- Never coerce unrelated types, silently discard malformed entries or return an empty success-shaped value.
- Document handling of extra keys. In particular, reject pagination overrides, cart owner/identity fields and price fields rather than allowing them to influence behavior.

### 3. Parse the catalogue offset completely

- If `offset` is absent, return zero. If it is present, require exactly one scalar query string containing a complete non-negative decimal integer.
- Reject arrays, nested objects, empty strings, signs, fractional/exponent forms and trailing characters. Check the string format before numeric conversion, then use `Number.isSafeInteger` on the result.
- Do not use `parseInt` as validation: it would accept prefixes such as `10abc`. Do not use a truthy fallback that treats invalid input as an omitted offset.
- Ensure the query parser exposes repeated keys as a non-scalar value, or check raw query multiplicity if the configured parser discards duplicates. Test `offset=1&offset=2` through HTTP, not just a hand-built object.

### 4. Reject client-controlled batch sizes

- Reject the presence of `limit` or `batchSize` on the public product query, including empty values and array/object forms.
- Return only the validated offset. The service obtains the batch size from persisted settings, never from a client fallback.
- Keep admin settings-body validation separate from public query validation.

### 5. Validate login credentials without changing secrets

- Require an object containing a nonempty email/login string and password string.
- Apply only the documented email-matching normalization. Do not trim, lowercase or otherwise modify the password; whitespace can be part of a valid password.
- Treat missing/wrongly typed fields as 400 validation errors. Well-formed credentials that do not authenticate become 401 in the auth service, not in this validator.

### 6. Validate complete cart replacement input

- Require `{ "items": [...] }`, including an array even when the intended cart is empty.
- Validate each entry as an object with a nonempty product-ID string and a positive safe-integer numeric quantity. Reject zero, negatives, fractions, numeric strings and unsafe integers.
- Track product IDs and reject duplicates rather than guessing whether quantities should be merged.
- Reject owner/cart identity and price overrides. Build fresh validated entries so unrecognized data cannot leak into persistence.
- Treat `[]` as a valid complete replacement that empties the cart; absence of `items` is not equivalent to an empty cart.

### 7. Validate the settings patch

- Require an object containing `batchSize` and apply the shared settings-model predicate.
- Accept numeric 10 through 20 inclusive; reject strings, nulls, fractions and values outside the range.
- Return a small typed update DTO. Keep the service-level recheck because DTOs protect HTTP boundaries only.

### 8. Build responses explicitly

- Convert products into the documented public fields and return a bare product array, not `{ items, total, limit }`.
- Convert login results to a token response and only any intentionally public identity fields. Never spread a private user model into it.
- Build cart views from owner-scoped cart items plus service-supplied current product information. Include a documented unavailable indication for removed products; do not invent a zero price for them.
- Convert settings to the public `batchSize` object. Copy only allowlisted fields so future model additions cannot accidentally become public.

### 9. Leave use-case checks in their owning layer

- DTO functions must not read files, query repositories, verify tokens or fetch roles.
- Product existence belongs to `CartService`; trusted ownership comes from authentication; current-role enforcement belongs to admin middleware/service composition.
- Model persistence conversion remains in `src/models`. Do not introduce DTO-to-model mapping as a second domain-construction layer.

## Verification procedure

Exercise the validators through the HTTP tests in Tasks 7 through 9:

| Input | Expected result |
|---|---|
| No product offset | Offset zero |
| `offset=0` or `offset=40` | Valid typed offset |
| `offset=`, `offset=-1`, `offset=1.5`, `offset=10abc` | 400 |
| Repeated/object offset or an unsafe integer | 400 |
| Public `limit` or `batchSize` query | 400 |
| Missing login field or non-string password | 400 |
| `{ "items": [] }` | Valid empty replacement |
| Duplicate products or invalid quantities | 400, no write |
| Settings 10/20 versus 9/21/`"10"` | Accept boundaries; reject invalid values |

Assert actual response shapes and the absence of private fields, not just status codes.

## Acceptance checks

- [ ] Omitted offset becomes zero; an invalid offset does not.
- [ ] Validated request values have concrete types without unsafe assertions.
- [ ] Catalogue responses are product arrays without pagination metadata.
- [ ] User responses exclude password hashes.
- [ ] No DTO-to-model mapper or separate validators directory is introduced.

Test these behaviors through the HTTP tests in Tasks 7 through 9.

Next: [Task 6: Implement password and token services](Task_6.md).
