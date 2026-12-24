# Task 9: Implement authenticated cart operations

## Goal

Let authenticated users read, replace and clear only their own carts, with changes saved across restarts.

## Dependencies

[Task 7](Task_7.md).

## Files

- `src/services/CartService.ts`
- `src/controllers/CartController.ts`
- `src/routes/routes.ts`

## Implementation steps

### 1. Connect the protected routes to the caller

- Register `GET /cart`, `PUT /cart` and `DELETE /cart` with authentication before `CartController`.
- Extract the typed authenticated `userId` and pass it separately from item input into `CartService`.
- Use DTO validation for PUT and reject submitted owner/cart identity fields. There is no separate cart ID.
- Document one success contract in `CartDTO` and the README: 200 with a cart view is sufficient for all three operations.

**Why:** Every cart operation belongs to the verified caller, never an owner supplied by the request.

### 2. Read the cart with current product information

- Inject `CartRepository` and `ProductRepository` into `CartService`. Return an empty `items` array for an unstored cart without creating a record on GET.
- Build the view from saved product IDs/quantities and current catalogue fields, using the Task 2 price representation.
- Keep removed products visible with their ID, quantity and an explicit unavailable indication such as `available: false`. Document the exact DTO shape; omit unavailable product data or use a nullable product field.
- Missing/corrupt data files remain errors. Do not treat repository failures as empty carts or unavailable products.

**Why:** Users see their saved choices and current trusted product data, including products they can no longer buy.

### 3. Validate and save a complete replacement

- Treat `{ "items": [...] }` as the full desired cart: omitted items are removed and `[]` empties it. Missing `items` is invalid.
- Recheck positive safe-integer quantities and unique product IDs in the service, including for non-HTTP callers.
- Confirm every product exists before saving anything. Reject the entire replacement if any reference is absent, including a previously saved unavailable product.
- Document the validation error code, for example 400 `INVALID_CART_PRODUCT`. Storage failures remain server errors.
- Save through the owner-scoped repository and await commit. Create the cart on its first PUT; persist only product IDs and quantities per item, not submitted product data.

**Why:** One invalid item must not partially change the cart, and clients cannot control prices or another user's data.

### 4. Clear the cart and explain replacement behavior

- Implement DELETE through the owner-scoped repository. Repeated clearing, including an absent cart, returns the same empty result.
- Preserve all other users' carts and return success only after any required save completes.
- In the README, explain that PUT replaces the whole list and the last successfully committed replacement wins; concurrent edits are not merged.

**Why:** Clearing is safe to repeat, and clients know to submit their entire intended cart.

## Scope and limits

- Do not add item-level endpoints, totals, checkout, inventory checks or client-controlled owner/price fields.
- Reuse Task 4 repository updates and Task 5 DTOs; do not add another persistence or validation layer.
- Product lookup and cart saving are not a cross-file transaction. Removed products are handled by the unavailable view.

## Verification procedure

1. Use two users and temporary product/cart files. Assert each user's initial cart view is empty and GET does not create stored records.
2. PUT a complete list, then replace it with changed quantities and omitted items. GET must match the new complete state.
3. Clear twice and confirm an empty result both times.
4. Submit zero/negative/fractional/string quantities, duplicate IDs and a mixed valid/absent product list; assert failure and byte-for-byte unchanged persisted cart data.
5. Attempt owner/price overrides and verify the other user's cart and catalogue prices are unchanged.
6. Remove a referenced product from the fixture, GET the existing cart and assert its explicit unavailable representation. A new PUT with that reference must fail.
7. Recreate the application over the same data and confirm both ownership isolation and persistence. Concurrent writes for different owners must preserve both carts.
8. Perform the checks above manually, then run `npm run typecheck` and `npm run build`.

## Acceptance checks

- [ ] A new user's cart view is empty.
- [ ] Adding, changing quantities, removing entries and clearing the cart work.
- [ ] Invalid quantities, duplicate entries and nonexistent replacement products fail without partially saving the cart.
- [ ] Users cannot read or modify another user's cart.
- [ ] Client-supplied prices cannot override catalogue prices.
- [ ] Cart changes survive a restart and preserve other users' data.

Next: [Task 10: Optional user provisioning](Task_10.md).
