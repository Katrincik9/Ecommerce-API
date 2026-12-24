# Task 2: Define models and persisted data

## Goal

Define domain types and the functions that check and convert persisted data.

## Dependencies

[Task 1](Task_1.md).

## Files

- `src/models/Product.ts`
- `src/models/User.ts`
- `src/models/Cart.ts`
- `src/models/ProductListSettings.ts`
- `src/data/products.json`
- `src/data/users.json`
- `src/data/carts.json`
- `src/data/catalogue-settings.json`

## Implementation steps

### 1. Define products and their ordering

- Base the product model on the existing [products.json](../../src/data/products.json) structure: `id`, `title`, `price`, `description`, `category`, `image` and nested `rating` containing `rate` and `count`. Preserve these field names and structure.
- Require an immutable positive safe-integer `id`; use the same numeric type for cart `productId` references. Require string values for `title`, `description`, `category` and `image`; `image` stores the existing relative image path.
- Keep `price` as a finite non-negative number in major currency units, matching the existing data: `price: 24.99` means 24.99, not 2,499 minor units. Preserve this convention in storage, product responses and later cart views; do not rename it to `priceMinor` or convert its units. Avoid adding checkout, tax or payment behavior.
- Validate `rating.rate` as a finite non-negative number and `rating.count` as a non-negative safe integer.
- Order products by numeric `id` ascending. Do not rely on JSON array insertion order, lexical string comparison or a locale-dependent title sort.

### 2. Define users without session state

- Define a nonempty string `id`, `username`, `passwordHash` and `role`. Email is not required. Restrict role to the literal values `user` and `admin`; invalid roles must not become regular users by default.
- Preserve the existing `name: { firstname, lastname }` structure. Both components
  must be nonblank strings; trim and copy them in the parser. Task 5 uses them to
  produce public `fullname` without adding another persisted field.
- Require nonempty identity/login fields and a stored hash string. The strict scrypt encoding verifier is implemented in [Task 6](Task_6.md); never interpret malformed hash data as an ordinary incorrect password.
- Store neither plaintext passwords nor access tokens. A user model is private application data and must never be serialized directly into an HTTP response.
- Normalize usernames by trimming surrounding whitespace with the exported `normalizeUsername` function. Preserve case: `Alice` and `alice` are distinct usernames. Persistence conversions store the trimmed username; repositories, login and provisioning must use the same function for matching and uniqueness. Never normalize passwords or password hashes.

### 3. Define carts with inline entries

- Define carts with a nonempty string owner `userId` and `items`, without a separate cart `id`. The `userId` uniquely identifies the user's cart. Each item contains only a numeric `productId` and a positive safe-integer `quantity`.
- Keep the item type and conversion logic beside the cart model rather than introducing a separate cart-item file.
- Reject invalid entry shapes, missing product references, duplicate product IDs within one cart and invalid quantities. Product existence is checked by services because it requires the product repository.
- Do not persist product prices, client-calculated totals or embedded copies of products. Current product data is resolved when a response is built.

### 4. Define catalogue settings and the shared range rule

- Represent settings as a single object containing `batchSize`.
- Export a reusable predicate/guard that accepts `unknown` and succeeds only for integer numbers from 10 through 20 inclusive. Numeric strings are not settings values.
- Use this same rule in persistence conversion, DTO validation and the settings service so neither file edits nor non-HTTP callers bypass it.
- Keep this model independent of Express and filesystem APIs.

### 5. Write explicit model parsers

- Beside the models, export `parseProductRecord(value: unknown)`, `parseUserRecord(value: unknown)`, `parseCartRecord(value: unknown)` and `parseProductListSettings(value: unknown)`.
- Each parser validates fields and returns a model containing only recognized fields; `parseUserRecord` also trims the username without changing case.
- Use the same parsers when reading stored records and preparing cart/settings writes. Models and persisted records have the same shape, so separate outgoing conversion wrappers are not needed.
- Narrow input in order: non-null object, not an array where an object is expected, required keys, primitive field types, then field-specific constraints. Do not turn `unknown` into a model with a type assertion.
- Build a fresh result containing only the recognized persisted fields. Explicit construction prevents accidental persistence of runtime-only values or credentials added by callers.
- Throw a clear persisted-data error when parsing fails. Repositories/storage provide resource context; HTTP mapping later returns a generic server error rather than exposing the record.
- Keep these parsers free of DTO imports. They handle durable data, not request parsing or public response formatting.

### 6. Set collection-level invariants

- Store products, users and carts as JSON arrays; store settings as a JSON object. A structurally valid JSON document can still be invalid application data.
- Document that [Task 4](Task_4.md) must validate every collection member and reject duplicate product and user IDs, duplicate normalized user login keys and duplicate cart `userId` values (more than one cart per user).
- Do not silently drop bad rows, keep the first duplicate or replace a corrupt collection with an empty array.
- Preserve these invariants both when loading and before persisting repository changes.

### 7. Prepare initial private data

- Create valid sample products, `[]` for carts and settings such as `{ "batchSize": 10 }` under the configured data directory.
- Use at least 45 products in the isolated pagination verification dataset introduced later. The initial development catalogue may be smaller.
- Prepare valid user records with real encoded hashes using the password service once available.
- Never invent a hash that is described as a working credential. Keep local account inputs and mutable runtime data out of version control; document how to reconstruct the dataset.

## Verification procedure

- Exercise valid model-to-persistence-to-model round trips and compare the meaningful fields.
- Manually check nulls, wrong primitive types, missing required fields, invalid roles and invalid cart quantities using isolated data.
- Check settings at 10 and 20, and reject 9, 21, fractional numbers and strings. Confirm a stored password hash is preserved byte-for-byte without ever persisting a plaintext password.

## Acceptance checks

- [x] Invalid persisted fields are rejected, not trusted through type assertions.
- [x] Password hashes survive persistence conversion but plaintext passwords are never persisted.
- [x] Cart quantities must be positive safe integers.
- [x] Batch sizes 10 and 20 pass; 9, 21, fractional values and strings fail.
- [x] Valid records survive a persistence round trip.

## Implementation and verification

- Implemented all four models with `parseProductRecord`, `parseUserRecord`, `parseCartRecord` and `parseProductListSettings`. Parsers validate values and copy only recognized fields, including nested product ratings and cart items. Separate outgoing conversion wrappers were removed; cart/settings writes reuse the parsers, preserving validation and field filtering.
- Invalid records throw `StorageError` with code `PERSISTENCE_ERROR` and no HTTP status, without including raw record data.
- Strict typecheck and production build passed.
- User provisioning and strict hash encoding checks remain deferred to Tasks 10 and 6. No local user file was created, modified or certified as valid.
- Collection uniqueness is implemented in the Task 4 repositories. Product-existence checks remain service work in Task 10.
- See the [README data setup](../../README.md#private-data-and-later-tasks) to reconstruct ignored development JSON files.
- The username requirement update replaces `email` with required `username`.
  `normalizeUsername` trims without changing case, and password hashes remain
  unchanged. Typecheck, build and isolated manual model/repository checks passed;
  see [Task 4 verification](Task_4.md#username-requirement-update--verified-on-2026-12-22).
  Existing local user files were not migrated or certified as valid.

Next: [Task 3: Implement storage](Task_3.md).
