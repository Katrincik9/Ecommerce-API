# Task 5: Define DTOs and request validation

## Goal

Define what the API accepts and returns. Keep request validation and public response conversion beside their DTO types.

## Dependencies

[Task 2](Task_2.md).

## Files

- `src/dtos/ProductDTO.ts`
- `src/dtos/AuthDTO.ts`
- `src/dtos/CartDTO.ts`
- `src/dtos/CatalogueSettingsDTO.ts`

## Implementation steps

### 1. Define DTO types and validation functions

- Keep request types, response types, handwritten validators and response conversions in the four DTO files above.
- Make validators accept `unknown`, check the shape before accessing fields and return a concrete DTO.
- Use the existing `AppError` for safe 400 validation errors. Do not coerce invalid values, include secrets in errors or return defaults for malformed input.
- Document handling of extra fields and copy only accepted fields into returned DTOs.

**Why:** TypeScript types alone do not validate incoming HTTP data.

### 2. Validate the product query

- Default `offset` to zero only when absent. Otherwise require one complete non-negative decimal integer string whose value is a safe integer.
- Reject empty, signed, fractional, exponent, trailing-character, repeated, array and object values. Do not use `parseInt` to validate.
- Reject any public `limit` or `batchSize` query parameter. Return only the validated offset.
- Confirm through manual HTTP requests in Task 8 that the configured query parser does not hide repeated offsets.

**Why:** Clients choose where browsing continues; saved administrator settings alone choose the batch size.

### 3. Validate login, cart and settings bodies

- Login: require a nonempty email string and a password string. Follow the Task 2 email policy; never trim or normalize the password.
- Cart: require `{ "items": [...] }`. Each item needs a nonempty product ID and a positive safe-integer numeric quantity. Reject duplicate IDs, owner/cart identity fields and price overrides; create fresh item objects.
- Accept `{ "items": [] }` as an empty replacement, but reject missing `items`.
- Settings: require `batchSize` and reuse the model predicate for numeric integers from 10 to 20 inclusive.

**Why:** Each endpoint receives only the data its operation supports, before any service can save it.

### 4. Build public responses explicitly

- Products: return an array containing only public product fields, without pagination metadata.
- Login: return the token and only deliberately public identity fields, never a private user model.
- Cart: use service-supplied product data and the unavailable-product representation defined in Task 9. Do not invent prices for missing products.
- Settings: return the public `batchSize` object. Copy allowed fields explicitly instead of spreading internal models.

**Why:** Public responses must stay predictable and must not leak private fields as models change.

## Scope and limits

- DTOs do not access storage, check product existence, verify passwords/tokens or authorize users.
- Keep persistence conversion in models and use-case checks in services.
- Do not add a schema dependency, mapper layer or separate validators directory.

## Verification procedure

Manually check DTO validation while implementing this task, then verify HTTP parsing and response shapes in Tasks 7 through 9:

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

Check actual response shapes and the absence of private fields, not just status codes.
Run `npm run typecheck` and `npm run build`.

## Acceptance checks

- [ ] Omitted offset becomes zero; an invalid offset does not.
- [ ] Validated request values have concrete types without unsafe assertions.
- [ ] Catalogue responses are product arrays without pagination metadata.
- [ ] User responses exclude password hashes.
- [ ] No DTO-to-model mapper or separate validators directory is introduced.

Next: [Task 6: Implement password and token services](Task_6.md).
