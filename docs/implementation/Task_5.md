# Task 5: Define DTOs and request validation

## Goal

Define what the API accepts and returns. Keep request validation and public response conversion beside their DTO types.

## Dependencies

[Task 2](Task_2.md).

## Files

- `src/dtos/ProductDTO.ts`
- `src/dtos/AuthDTO.ts`
- `src/dtos/CartDTO.ts`
- `src/dtos/ProductListSettingsDTO.ts`
- `src/models/User.ts` (validate the existing nested `name` fields needed for the public full name)

## Implementation steps

The steps below explain the implementation approach; snippets are not complete file implementations. Implementation and verification results are recorded below. Keep the existing ESM convention: `.js` extensions in relative imports and `import type` for type-only imports.

### 1. Define DTO types and validation functions

**What we will do**

- Keep request types, response types, handwritten validators and response conversions in the four DTO files above.
- Make validators accept `unknown`, check the shape before accessing fields and return a concrete DTO.
- Use the existing `ApiError` for safe 400 validation errors. Do not coerce invalid values, include secrets in errors or return defaults for malformed input.
- Document handling of extra fields and copy only accepted fields into returned DTOs.

**How we will implement it**

1. Define small request interfaces for the accepted inputs: product offset, login credentials, cart item addition, directional quantity change and settings update.
2. Define separate response interfaces where needed. A request describes what clients may submit; a response describes what the API may disclose.
3. Write plain validation functions beside those interfaces. Narrow values in order: non-null object, not an array, required properties, primitive types, then field-specific rules.
4. Return new objects containing accepted fields only. Do not cast an incoming body to a DTO or spread it into a result.
5. Ignore extra request fields and return only the validated fields each DTO supports. Product queries validate only `offset` and ignore every other query parameter, including `limit` and `batchSize`. Never forward unknown fields to a service. Combine checks that report the same validation error.

For example, the login request has no role, user ID or password hash:

```ts
export interface LoginRequestDTO {
  username: string;
  password: string;
}

export function validateLoginBody(value: unknown): LoginRequestDTO {
  // Validate the object and its fields before returning a fresh DTO.
}
```

The function body above is intentionally omitted; Step 3 explains its checks. For an invalid request, use the existing error code rather than introducing a new error mechanism:

```ts
throw new ApiError('VALIDATION_ERROR', 'A valid login body is required.');
```

The centralized error handler, not the DTO, turns that error into:

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "A valid login body is required."
  }
}
```

**What we will achieve**

Controllers will receive validated, concretely typed values instead of trusting arbitrary HTTP input. Invalid requests will fail with a consistent 400 error before business operations run.

**Why:** TypeScript types alone do not validate incoming HTTP data.

### 2. Validate the product query

**What we will do**

- Default `offset` to zero only when absent. Otherwise require one complete non-negative decimal integer string whose value is a safe integer.
- Reject empty, signed, fractional, exponent, trailing-character, repeated, array and object values. Do not use `parseInt` to validate.
- Ignore all query parameters other than `offset`, including `limit` and `batchSize`. Return only the validated offset.
- Confirm through manual HTTP requests in Task 7 that the configured query parser does not hide repeated offsets.

**How we will implement it**

1. Validate the query object without inspecting query parameters other than `offset`.
2. If `offset` is absent, return `{ offset: 0 }`.
3. If present, require a string consisting entirely of decimal digits. An array from repeated parameters must fail the string check.
4. Convert to a number only after the string check, then require `Number.isSafeInteger`.
5. Return `{ offset }`; do not calculate the batch size or read settings here.

The core offset check, after narrowing the query object, can look like:

```ts
if (!('offset' in query)) {
  return { offset: 0 };
}

const rawOffset = query.offset;
if (
  typeof rawOffset !== 'string' || /[^0-9]/.test(rawOffset) || rawOffset === '' ||
  !Number.isSafeInteger(Number(rawOffset))
) {
  throw new ApiError('VALIDATION_ERROR', 'Offset must be a non-negative safe integer.');
}

return { offset: Number(rawOffset) };
```

Checking the whole string matters: `parseInt('10abc', 10)` returns `10`, but this request must be rejected. The digit check also rejects whitespace, signs, decimal points and exponent notation.

Examples:

| Query | Validated result |
|---|---|
| No query parameters | `{ offset: 0 }` |
| `?offset=40` | `{ offset: 40 }` |
| `?offset=1e2` | 400, not offset 100 |
| `?offset=10&offset=20` | 400; verify the parser preserves repetition |
| `?offset=0&limit=10` | `{ offset: 0 }`; `limit` is ignored |
| `?batchSize=20` | `{ offset: 0 }`; `batchSize` is ignored |

**What we will achieve**

The product service will receive one trustworthy numeric offset. It will still obtain the current saved batch size separately in [Task 9](Task_9.md).

**Why:** Clients choose where browsing continues; saved administrator settings alone choose the batch size.

### 3. Validate login, cart and settings bodies

**What we will do**

- Login: require a nonempty username string and a password string; email is not required or used as a login identifier. Follow the Task 2 username policy; never trim or normalize the password.
- Cart POST: require `{ "productId": 1 }` with a positive safe-integer numeric ID, matching Task 2. Submitted quantity is ignored.
- Cart PATCH: require `{ "direction": "increase" }` or `{ "direction": "decrease" }`; validate the path product ID separately as a positive safe integer encoded as decimal digits.
- Reject malformed required fields and array bodies. Ignore owner/cart identity fields, price overrides and all other extra fields; return fresh DTO objects containing only validated fields.
- Settings: extract only `batchSize` and validate numeric integers from 10 to 20 inclusive directly in the DTO; ignore extra fields.

**How we will implement login validation**

1. Require a body object with `username` and `password`. An email-only body does not satisfy the required username field.
2. Require a string username that remains nonempty after trimming with `trim()` directly in the DTO. Do not call model validation methods. Preserve case; do not lowercase usernames or apply email-format validation.
3. Require a string password and preserve its exact contents. Do not add password-creation rules to a login validator.
4. Return only the trimmed username and unchanged password. Account lookup and password verification belong to the authentication service in [Task 8](Task_8.md).

For example, `" Alice "` becomes `"Alice"`, not `"alice"`; a password with surrounding spaces keeps those spaces. `Alice` and `alice` identify different accounts. Never include the submitted password or the full request body in errors or logs.

The login body contains only the two credential fields:

```json
{
  "username": "Alice",
  "password": "<password>"
}
```

**How we will implement cart validation**

1. `validateAddCartItemBody` requires an object containing numeric `productId`, a positive safe integer. Strings such as `"1"` are invalid in the POST body.
2. `validateCartItemParams` requires a params object containing `productId`, a nonempty string of decimal digits whose numeric value is a positive safe integer. Combine these checks in one guard.
3. `validateUpdateCartItemQuantityBody` requires an object containing `direction`, exactly `increase` or `decrease`.
4. Ignore submitted quantity, owner/cart identity, price and other unexpected fields. They must not appear in returned DTOs.
5. Return a fresh `{ productId }` or `{ direction }` DTO. Do not query storage or check catalogue existence.

Valid POST body:

```json
{
  "productId": 1
}
```

A body such as `{ "productId": 1, "quantity": 2 }` returns only `{ productId: 1 }`; the operation still adds exactly one unit. Valid PATCH body: `{ "direction": "decrease" }`. A well-formed ID passes structural DTO validation; product/cart existence checks belong to the service in [Task 10](Task_10.md).

**How we will implement settings validation**

Extract `batchSize` into a local variable, then validate it directly in the DTO. Ignore all other fields and return only the validated setting:

```ts
const batchSize =
  typeof value === 'object' && value !== null && 'batchSize' in value
    ? value.batchSize
    : undefined;

if (
  typeof batchSize !== 'number' ||
  !Number.isInteger(batchSize) ||
  batchSize < 10 || batchSize > 20
) {
  throw new ApiError('VALIDATION_ERROR', 'Batch size must be an integer from 10 to 20.');
}

return { batchSize };
```

Do not call model validation methods or the persisted-data parser to validate HTTP input. Request validation belongs to the DTO; malformed requests need a 400 validation error rather than a persistence error.

**What we will achieve**

Each service will receive exactly the input its operation supports. DTO validation will not perform writes; later HTTP integration will ensure invalid input cannot reach a save operation. Services will still enforce business rules for non-HTTP callers.

**Why:** Each endpoint receives only the data its operation supports, before any service can save it.

### 4. Build public responses explicitly

**What we will do**

- Products: return an array containing only public product fields, without pagination metadata.
- Login: return `{ token, user: { id, username, fullname, role } }`, never a private user model.
- Cart: use service-supplied product data; each item contains only `productId`, `quantity` and `product`. Use `product: null` for an unavailable product, without a separate availability flag. Do not invent prices for missing products.
- Settings: return the public `batchSize` object. Copy allowed fields explicitly instead of spreading internal models.

**How we will implement product responses**

Define `ProductResponseDTO` with the Task 2 fields: `id`, `title`, `price`, `description`, `category`, `image` and nested `rating`. Preserve numeric IDs and prices in their existing major currency units.

A conversion function can explicitly copy those fields:

```ts
export function toProductResponse(product: Product): ProductResponseDTO {
  return {
    id: product.id,
    title: product.title,
    price: product.price,
    description: product.description,
    category: product.category,
    image: product.image,
    rating: {
      rate: product.rating.rate,
      count: product.rating.count,
    },
  };
}
```

Use type-only imports for `Product`. The later controller can convert a service result with `products.map(toProductResponse)` and return that array directly, not `{ products, total, offset }`.

**How we will implement login responses**

The agreed login response is:

```ts
export interface LoginResponseDTO {
  token: string;
  user: {
    id: string;
    username: string;
    fullname: string;
    role: User['role'];
  };
}
```

`toLoginResponse(token, user)` copies these fields explicitly. `fullname` joins the user's validated `name.firstname` and `name.lastname` with one space. Preserve the existing nested `name` representation in storage rather than adding a persisted `fullname` field. Both name components must be nonblank strings and are trimmed by the model parser.

Never return the entire user object, use `{ ...user }`, or include `password` or `passwordHash`.

**How we will implement cart responses**

The cart service will resolve saved IDs against the current catalogue. The DTO will only format that supplied result; it will not query repositories.

The agreed cart response uses one item shape:

```ts
export interface CartItemResponseDTO {
  productId: number;
  quantity: number;
  product: ProductResponseDTO | null;
}

export interface CartResponseDTO {
  items: CartItemResponseDTO[];
}
```

`toCartResponse(items)` copies service-supplied items and converts each non-null product through `toProductResponse`. An unavailable item retains its ID and quantity with `product: null`; no `available` field is returned. Missing/corrupt storage is an error, not an unavailable-product result. Task 10 will supply the resolved items and use this contract for cart operations.

**How we will implement settings responses**

Return a fresh `{ batchSize: settings.batchSize }` object. The DTO only formats the service result; the service remains responsible for ensuring an update was committed before reporting success.

**What we will achieve**

Clients will receive stable, deliberately selected fields. New internal model fields will not automatically become public, and cart responses will distinguish unavailable products from real products with valid prices.

**Why:** Public responses must stay predictable and must not leak private fields as models change.

## Scope and limits

- DTOs do not access storage, check product existence, verify passwords/tokens or authorize users.
- Keep persistence conversion in models and use-case checks in services.
- Do not add a schema dependency, mapper layer or separate validators directory.

## Verification procedure

Manually check DTO validation while implementing this task, then verify HTTP parsing and response shapes in Task 7 after the feature components in Tasks 8 through 10 are available:

1. Use a temporary local script to call the exported validators directly with valid and invalid `unknown` inputs. For failures, check that the thrown `ApiError` has code `VALIDATION_ERROR` and status 400; do not check only that something threw.
2. Compare returned DTO values and keys. Confirm username trimming preserves case and passwords are unchanged, cart results are fresh DTO objects, and extra fields follow the documented policy.
3. Call response conversions with synthetic model/service data. Check exact public keys, nested product fields and the absence of private fields; do not print real credentials or tokens.
4. Keep HTTP-dependent checks for the tasks that introduce the routes. Direct calls cannot prove how Express parses repeated query parameters, that errors reach the HTTP handler correctly, or that invalid requests leave persisted data unchanged.
5. Remove temporary verification files after use. Do not add automated tests, dependencies or production debug endpoints for this task.

| Input | Expected result |
|---|---|
| No product offset | Offset zero |
| `offset=0` or `offset=40` | Valid typed offset |
| `offset=`, `offset=-1`, `offset=1.5`, `offset=10abc` | 400 |
| Repeated/object offset or an unsafe integer | 400 |
| Public `limit` or `batchSize` query | Ignored; default offset zero when absent |
| Missing login field or non-string password | 400 |
| Email-only login body without a username | 400 |
| Username with surrounding spaces; password with spaces | Trim username without changing case; preserve password exactly |
| POST `{ "productId": 1 }` | Valid add-one request |
| POST with valid `productId` plus `quantity` or `items` | Return only `{ productId }`; missing `productId` still fails |
| PATCH `{ "direction": "increase" }` or `"decrease"` | Valid one-unit quantity change |
| Missing/invalid direction | 400 |
| Valid direction plus absolute quantity or extra fields | Return only `{ direction }` |
| Path product ID `"1"` versus `"1e2"`, `"0"` or unsafe integer | Accept decimal positive safe ID; reject invalid IDs |
| String, zero, negative, fractional or unsafe product ID | 400 |
| Valid cart fields plus owner/cart identity fields or item price overrides | Ignore extras; return only the validated cart fields |
| Settings 10/20 versus 9/21/`"10"` | Accept boundaries; reject invalid values |
| Settings `{ "batchSize": 15, "extra": true }` | Return only `{ batchSize: 15 }` |

Check actual response shapes and the absence of private fields, not just status codes.
Run `npm run typecheck` and `npm run build`.

## Acceptance checks

- [x] Omitted offset becomes zero; an invalid offset does not.
- [x] Validated request values have concrete types without unsafe assertions.
- [x] Extra-field handling and exact public response shapes are documented.
- [x] Login uses username and password, not email; username trimming preserves case and passwords are unchanged.
- [x] Cart IDs are positive safe integers, PATCH direction is explicit, and quantity/identity/price extras are ignored rather than forwarded.
- [x] Catalogue response conversion produces product arrays without pagination metadata; HTTP wiring remains Task 7.
- [x] User responses exclude password hashes.
- [x] No DTO-to-model mapper or separate validators directory is introduced.

## Implementation and verification results

Implemented and verified on 2026-12-22:

The cart replacement checks below describe the original contract, now superseded by add-one and directional quantity changes.

- Added the four DTO modules with request/response types, `unknown`-input validators
  and explicit response conversion functions. Unexpected request fields were initially rejected;
  DTOs now ignore all extra fields, including product-query `limit`/`batchSize` parameters.
- Initially reused `normalizeUsername`, `isValidBatchSize` and product response conversion.
  Login trimming and settings numeric, integer and range checks now run directly in their DTOs.
  Added required `name.firstname` and `name.lastname` validation/copying to the user
  model so login responses can produce `fullname` from the existing stored shape.
- `npm run typecheck` and `npm run build` passed.
- Manual checks against compiled modules passed for 104 invalid-request cases,
  including malformed objects, unsafe offsets, overrides, invalid credentials
  shapes, cart duplicates/quantities/IDs and settings values outside the range.
- Valid checks covered offset and settings boundaries, empty cart replacement,
  case-preserving username trimming, unchanged passwords (including empty strings),
  exact response fields, null unavailable products and fresh nested copies.
- Synthetic user-model/repository checks covered name validation, unchanged hashes,
  username matching, ID/role reads and duplicate detection.
- Behavioral checks used only synthetic in-memory data. One structural inspection
  of the local user file identified the existing name keys without printing personal
  values; local data was not modified or certified as valid.
- No dependencies, automated tests, routes or services were added. HTTP parsing,
  centralized error responses and unchanged persistence after invalid HTTP requests
  remain verification work for Task 7 after component implementation in Tasks 8 through 10.

### Item-level cart DTO update — verified on 2026-12-23

- Replaced the whole-cart request type/validator with add-item and directional
  quantity-change DTOs, plus separate path product-ID validation. Response DTOs
  remain unchanged.
- `npm run typecheck` and `npm run build` passed.
- Manual compiled-module checks accepted valid IDs, safe-integer boundaries,
  both directions and fresh DTO copies. All 60 invalid-input cases returned
  `ApiError` with code `VALIDATION_ERROR` and status 400, including quantity,
  owner/price overrides, old item arrays, malformed IDs and invalid directions.
- No dependencies or automated tests were added. Temporary verification files
  were removed; actual cart request validation and error delivery through
  controllers remain pending Tasks 10 and 7.

### DTO validation simplification — verified on 2026-12-24

- Login, cart, settings and product-query DTOs ignore extra fields and return
  only validated fields. Product queries initially retained rejection of `limit`
  and `batchSize`; the follow-up below supersedes that behavior.
- Combined guards that report the same validation error. Login trimming and
  settings validation run directly in their DTOs without model helper calls.
- `npm run typecheck` and `npm run build` passed. In-memory compiled-module
  checks passed for 17 valid cases and 102 invalid cases, covering extra-field
  stripping, required fields, username/password handling, integer boundaries,
  decimal path/query syntax and rejected product batch-size overrides.
- No dependencies, automated tests or temporary files were added. HTTP
  integration and persistence checks remain deferred to the feature tasks.

### Offset-only query validation

- Product queries validate only `offset` and ignore all other parameters,
  including `limit` and `batchSize`. Omitted offsets still default to zero;
  malformed or unsafe offsets still produce 400 `VALIDATION_ERROR`.

Next: [Task 6: Implement password and token services](Task_6.md).
