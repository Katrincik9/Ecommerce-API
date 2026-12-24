# Task 10: Implement authenticated cart operations

## Goal

Implement services and controllers that let authenticated users read their carts, add one product unit, increase/decrease an item's quantity by one and clear only their own carts, with persisted changes. [Task 7](Task_7.md) creates and wires their routes.

## Dependencies

[Task 8](Task_8.md).

## Files

- `src/services/CartService.ts`
- `src/controllers/CartController.ts`

## Implementation steps

### 1. Implement cart controllers using the authenticated caller

- Prepare handlers for `GET /cart`, `POST /cart/items`, `PATCH /cart/items/:productId` and `DELETE /cart`. Task 7 registers them with authentication before `CartController`.
- Extract the typed authenticated `userId` and pass it separately from item input into `CartService`.
- Use `validateAddCartItemBody` for POST, and `validateCartItemParams` plus `validateUpdateCartItemQuantityBody` for PATCH. Ignore submitted owner/cart identity fields, quantities, prices and other extra fields; never pass them to the service. There is no separate cart ID.
- Use the Task 5 cart view contract and document 200 with that view for all four
  operations: `{ "items": [...] }`, with only `productId`, `quantity` and `product` per item.

**Why:** Every cart operation belongs to the verified caller, never an owner supplied by the request.

### 2. Read the cart with current product information

- Inject `CartRepository` and `ProductRepository` into `CartService`. Return an empty `items` array for an unstored cart without creating a record on GET.
- Build the view from saved product IDs/quantities and current catalogue fields, using the Task 2 price representation.
- Keep removed products visible with their ID, quantity and `product: null`, as
  defined in Task 5. Available items contain the public product object; do not add
  a separate availability flag. Pass resolved items to `toCartResponse`.
- Missing/corrupt data files remain errors. Do not treat repository failures as empty carts or unavailable products.

**Why:** Users see their saved choices and current trusted product data, including products they can no longer buy.

### 3. Add a product unit or change an existing item's quantity

- POST validates `{ "productId": 1 }` and ignores extra fields. Validate the positive safe-integer ID, confirm the catalogue product exists, then call `addItem`. A new item starts at 1; an existing item's quantity increases by 1. Create the owner's stored cart on the first add.
- PATCH takes the product ID from the path and validates `{ "direction": "increase" }` or `{ "direction": "decrease" }` in the body, ignoring extra fields. It changes quantity by exactly 1, never sets an absolute quantity.
- Recheck IDs and direction in the service for non-HTTP callers. An item absent from the caller's cart returns 404 `NOT_FOUND`, even if the product is absent from the catalogue.
- Before increasing, confirm the catalogue product exists. Decreasing a saved unavailable product is allowed. Decreasing quantity 1 removes the item.
- Call `updateItemQuantity`; do not read a cart and save a modified snapshot. Repository mutations operate on the latest queued state, so concurrent increments are not lost.
- Propagate repository `ApiError` without translation: missing items return 404 `NOT_FOUND`, and quantity overflow returns 400 `VALIDATION_ERROR`. Missing catalogue products on add/increase also return 400 `VALIDATION_ERROR`. Storage failures use `StorageError` and propagate as server errors.
- Await the owner-scoped repository commit before returning the resolved cart view. Persist only product IDs and quantities, not submitted product data.

**Why:** Each request has a clear operation, clients cannot control prices or another user's data, and concurrent one-unit changes do not overwrite each other.

### 4. Clear the cart and explain mutation behavior

- Implement DELETE through the owner-scoped repository. Repeated clearing, including an absent cart, returns the same empty result.
- Preserve all other users' carts and return success only after any required save completes.
- In the README, explain the add-one and directional PATCH bodies, removal when decreasing from 1, and queued mutation behavior. Whole-cart replacement is not supported.

**Why:** Clearing is safe to repeat, and clients know to submit their entire intended cart.

## Scope and limits

- Do not add whole-cart replacement, absolute-quantity updates, totals, checkout, inventory checks or client-controlled owner/price fields.
- Reuse Task 4 repository updates and Task 5 DTOs; do not add another persistence or validation layer.
- Do not create routes or assemble production dependencies; Task 7 owns that work.
- Product lookup and cart saving are not a cross-file transaction. Removed products are handled by the unavailable view.

## Verification procedure

Perform these checks through direct service/controller invocations with isolated data in this task. GET/POST/PATCH/DELETE below describe the corresponding controller operations; repeat the checks through HTTP in Task 7. Record component verification separately from pending HTTP verification.

1. Use two users and temporary product/cart files. Assert each user's initial cart view is empty and GET does not create stored records.
2. POST a product twice, then PATCH increase/decrease. Assert exact one-unit changes, one item per product, and preservation of other items. Decrease from 1 and confirm removal.
3. PATCH an absent item (including an unstored cart) and expect 404 without a write. Clear twice and confirm an empty result both times.
4. Submit invalid numeric IDs, malformed path IDs, invalid/missing directions and whole-cart array bodies; assert 400 and byte-for-byte unchanged persisted cart data. A quantity without the required product ID or direction still fails; extra quantities alongside valid required fields are ignored. Reject overflowing increments via both POST and PATCH.
5. Attempt owner/price overrides and verify the other user's cart and catalogue prices are unchanged. Add/increase a nonexistent catalogue product and expect 400 without a write.
6. Remove a referenced product from the fixture, GET the existing cart and assert its explicit unavailable representation. Add/increase must fail; decreasing until removal must succeed.
7. Recreate the storage/repository/service instances over the same data and confirm ownership isolation and persistence. Concurrent increments for the same item must all count; concurrent changes to different items/owners must preserve each other.
8. Perform the checks above manually, then run `npm run typecheck` and `npm run build`.

## Acceptance checks

- [ ] A new user's cart view is empty.
- [ ] Adding, changing quantities, removing entries and clearing the cart work.
- [ ] Invalid input, overflowing increments and nonexistent catalogue references on add/increase fail without saving; PATCH of an absent item returns 404.
- [ ] Users cannot read or modify another user's cart.
- [ ] Client-supplied prices cannot override catalogue prices.
- [ ] Cart changes survive recreation of the storage/repository/service instances and preserve other users' data; HTTP restart verification remains for Task 11.

Next: [Task 7: Create and wire all API routes](Task_7.md).
