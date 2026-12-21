# Task 2: Define models and persisted data

## Goal

Define domain types and the functions that check and convert persisted data.

## Dependencies

[Task 1](Task_1.md).

## Files

- `src/models/Product.ts`
- `src/models/User.ts`
- `src/models/Cart.ts`
- `src/models/CatalogueSettings.ts`
- `src/data/products.json`
- `src/data/users.json`
- `src/data/carts.json`
- `src/data/catalogue-settings.json`

## Implementation steps

### 1. Define products and their ordering

- Define the fields needed to identify and display a product: an immutable nonempty string ID, a name, any agreed display description and a price.
- Choose one documented price representation. Integer minor units are a simple option: `priceMinor: 1299` means 12.99 in the catalogue's documented currency. Check non-negative safe integers and do not mix major and minor units between storage and responses.
- Use the same price convention when cart views are built later. Avoid adding checkout, tax or payment behavior to this catalogue/cart API.
- Define a deterministic ID comparator, such as ordinal string comparison. Do not rely on JSON array insertion order or a locale-dependent display-name sort. Document that string IDs sort lexically, not numerically.

### 2. Define users without session state

- Define `id`, `email`, `passwordHash` and `role`. Restrict role to the literal values `user` and `admin`; invalid roles must not become regular users by default.
- Require nonempty identity/login fields and a stored hash string. The strict scrypt encoding verifier is implemented in [Task 6](Task_6.md); never interpret malformed hash data as an ordinary incorrect password.
- Store neither plaintext passwords nor access tokens. A user model is private application data and must never be serialized directly into an HTTP response.
- Select an email policy to use consistently in repositories, login and provisioning; for example, trim surrounding whitespace and compare a lowercase login key. Never apply email normalization to passwords.

### 3. Define carts with inline entries

- Define cart `id`, owner `userId` and `items`. Each item contains only a `productId` and a positive safe-integer `quantity`.
- Keep the item type and conversion logic beside the cart model rather than introducing a separate cart-item file.
- Reject invalid entry shapes, missing product references, duplicate product IDs within one cart and invalid quantities. Product existence is checked by services because it requires the product repository.
- Do not persist product prices, client-calculated totals or embedded copies of products. Current product data is resolved when a response is built.

### 4. Define catalogue settings and the shared range rule

- Represent settings as a single object containing `batchSize`.
- Export a reusable predicate/guard that accepts `unknown` and succeeds only for integer numbers from 10 through 20 inclusive. Numeric strings are not settings values.
- Use this same rule in persistence conversion, DTO validation and the settings service so neither file edits nor non-HTTP callers bypass it.
- Keep this model independent of Express and filesystem APIs.

### 5. Write explicit persistence conversions

- Beside each model, export functions such as `productFromPersistence(value: unknown)` and `productToPersistence(product: Product)`.
- Narrow input in order: non-null object, not an array where an object is expected, required keys, primitive field types, then field-specific constraints. Do not turn `unknown` into a model with a type assertion.
- Build a fresh result containing only the recognized persisted fields. Explicit construction prevents accidental persistence of runtime-only values or credentials added by callers.
- Throw a clear persisted-data error when conversion fails. Repositories/storage provide resource context; HTTP mapping later returns a generic server error rather than exposing the record.
- Keep these conversions free of DTO imports. They handle durable data, not request parsing or public response formatting.

### 6. Set collection-level invariants

- Store products, users and carts as JSON arrays; store settings as a JSON object. A structurally valid JSON document can still be invalid application data.
- Document that [Task 4](Task_4.md) must validate every collection member and reject duplicate entity IDs, duplicate normalized user login keys and more than one cart per user.
- Do not silently drop bad rows, keep the first duplicate or replace a corrupt collection with an empty array.
- Preserve these invariants both when loading and before persisting repository changes.

### 7. Prepare initial private data

- Create valid sample products, `[]` for carts and settings such as `{ "batchSize": 10 }` under the configured data directory.
- Use at least 45 products in the pagination test fixture introduced later. The initial development catalogue may be smaller.
- Supply real encoded hashes using the password service once available, or defer user-file creation to [Task 10](Task_10.md). If provisioning uses exclusive file creation, do not first create a placeholder users file.
- Never invent a hash that is described as a working credential. Keep local account inputs and mutable runtime data out of version control; document how to reconstruct the dataset.

## Verification procedure

- Exercise valid model-to-persistence-to-model round trips and compare the meaningful fields.
- Include nulls, wrong primitive types, missing required fields, invalid roles and invalid cart quantities in the focused repository/feature tests.
- Check settings at 10 and 20, and reject 9, 21, fractional numbers and strings. Confirm a stored password hash is preserved byte-for-byte without ever persisting a plaintext password.

## Acceptance checks

- [ ] Invalid persisted fields are rejected, not trusted through type assertions.
- [ ] Password hashes survive persistence conversion but plaintext passwords are never persisted.
- [ ] Cart quantities must be positive integers.
- [ ] Batch sizes 10 and 20 pass; 9, 21, fractional values and strings fail.
- [ ] Valid records survive a persistence round trip.

Exercise these cases in the focused repository and feature tests introduced in later tasks.

Next: [Task 3: Implement storage](Task_3.md).
