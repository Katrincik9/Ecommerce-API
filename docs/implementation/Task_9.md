# Task 9: Implement authenticated cart operations

## Goal

Allow users to view and freely update their own carts through three endpoints.

## Dependencies

[Task 7](Task_7.md).

## Files

- `src/services/CartService.ts`
- `src/controllers/CartController.ts`
- `src/routes/routes.ts`
- `tests/cart.test.ts`

## Implementation steps

### 1. Register the three protected routes

- Add `GET /cart`, `PUT /cart` and `DELETE /cart` to `src/routes/routes.ts`, each with authentication before the controller.
- GET returns the caller's cart view; PUT accepts the complete replacement DTO; DELETE clears the caller's cart.
- Use a consistent documented success contract, such as 200 with a cart view for all three operations. If choosing 204 for DELETE instead, document and test the absence of a response body.
- Do not add owner-ID URL variants or extra item-level mutation endpoints.

### 2. Resolve ownership from the verified identity

- Extract the authenticated `userId` using the typed request identity established in Task 7.
- Pass that trusted ID separately from validated item input into every cart service/repository operation.
- Reject submitted owner/cart identity fields; never allow them to override the authenticated owner.
- Keep cart IDs server-generated and preserve the existing identity on replacement.

### 3. Present an absent cart as an empty view

- If no cart exists for the user, return the documented response with an empty `items` array.
- Do not write during GET simply to create a cart, and do not invent a persistent cart ID for an unpersisted view. Omit it or use a documented nullable representation if the response exposes IDs.
- Create the persisted cart on its first PUT, including an explicit empty replacement. Clearing an absent cart may remain a no-op with the same empty public result.
- Do not confuse an absent cart with a missing/corrupt carts file; the latter remains an error.

### 4. Implement full replacement semantics

- Treat `{ "items": [...] }` as the entire desired item list, not a patch to existing quantities.
- A new entry adds a product, a changed quantity replaces the previous quantity, and an omitted product is removed.
- Accept `{ "items": [] }` to empty the cart. Do not infer clearing from a missing or invalid body.
- Document this behavior so the frontend submits its complete intended cart rather than only the last edited item.

### 5. Validate the entire candidate before committing

- First validate request shape in the DTO; then recheck positive safe-integer quantities and unique product IDs in `CartService` for non-HTTP callers.
- Resolve every submitted product ID through `ProductRepository` and reject the entire replacement if any product is absent.
- Do not save incrementally while checking entries. A bad item near the end must not leave the earlier valid entries partially committed.
- Use the application's consistent validation/not-found error policy, for example a 400 `INVALID_CART_PRODUCT` for an invalid replacement reference. Document and assert the chosen code.
- A product-storage failure is not a nonexistent product and must remain a server error.

### 6. Implement idempotent clearing

- Have DELETE clear only the authenticated user's entries through the cart repository.
- Preserve other users' carts and, when retaining a stored empty cart, its existing ID and owner.
- Repeating DELETE must leave the same empty state. There is no need to require the client to know the current cart ID or contents.

### 7. Build the view from trusted product data

- Persist only `productId` and `quantity` for each item.
- During reads and successful writes, resolve the current product fields needed by the response, then pass that information to the DTO conversion.
- Never trust a submitted price, name or total. Follow the price representation selected in Task 2 if the view includes prices.
- If totals are included, compute them from current trusted values and guard numeric bounds. Totals are optional presentation data, not a new checkout feature.

### 8. Represent products removed from the catalogue

- For an already persisted reference that no longer resolves, keep its product ID and quantity visible and include an explicit unavailable indication, for example `available: false`.
- Omit unavailable price/display data or use a documented nullable product field. Do not fabricate a zero-priced available product or silently remove the item on GET.
- Reject any PUT containing an absent product, even if it was previously stored; the caller must remove unavailable entries before submitting a valid full replacement.
- Distinguish valid catalogue absence from a repository read failure, which must not turn every cart item into an unavailable product.

### 9. Persist with coordinated last-successful-write behavior

- Send the complete validated candidate to the owner-scoped repository mutation, which must transform the latest carts collection inside storage coordination.
- Await commit before sending success and preserve all other users' current records.
- Two successful replacements for the same owner do not merge: the one committed last wins. Explain this to clients editing a cart from multiple tabs/devices.
- Individual file coordination does not make product lookup plus cart writing a cross-file transaction. Products can later disappear, which is why the unavailable view is necessary.

## Verification procedure

1. Use two users and temporary product/cart files. Assert each user's initial cart view is empty and GET does not create stored records.
2. PUT a complete list, then replace it with changed quantities and omitted items. GET must match the new complete state.
3. Clear twice and confirm an empty result both times.
4. Submit zero/negative/fractional/string quantities, duplicate IDs and a mixed valid/absent product list; assert failure and byte-for-byte unchanged persisted cart data.
5. Attempt owner/price overrides and verify the other user's cart and catalogue prices are unchanged.
6. Remove a referenced product from the fixture, GET the existing cart and assert its explicit unavailable representation. A new PUT with that reference must fail.
7. Recreate the application over the same data and confirm both ownership isolation and persistence. Concurrent writes for different owners must preserve both carts.

## Acceptance checks

- [ ] A new user's cart view is empty.
- [ ] Adding, changing quantities, removing entries and clearing the cart work.
- [ ] Invalid quantities, duplicate entries and nonexistent replacement products fail without partially saving the cart.
- [ ] Users cannot read or modify another user's cart.
- [ ] Client-supplied prices cannot override catalogue prices.
- [ ] Cart changes survive a restart and preserve other users' data.

Next: [Task 10: Optional user provisioning](Task_10.md).
