# Project Overview

## Purpose

Build a REST API for an e-commerce storefront where visitors browse products, authenticated users manage personal carts, and administrators configure the catalogue batch size.

This document defines the expected functionality. See [Architecture](ARCHITECTURE.md) for technical design and [Implementation Phases](IMPLEMENTATION_PHASES.md) for development progress.

## Users and Permissions

| User | Permissions |
|---|---|
| Visitor | Browse products and log in |
| Authenticated user | Browse products and manage their own cart |
| Administrator | All user permissions plus manage catalogue settings |

Users are created beforehand. Public registration and user management are not supported.

## Functional Requirements

### 1. Product Catalogue

**Endpoint:** `GET /products`

- Returns a JSON array of products without pagination metadata.
- Supports an optional `offset` parameter, defaulting to `0`.
- Offset must be a single non-negative safe integer.
- Products are consistently ordered by immutable ID.
- The batch size is controlled by administrator settings (10–20 products).
- Query parameters other than `offset`, including `limit` and `batchSize`, are ignored; they cannot override the saved batch size.
- Returns fewer products for the final batch and `[]` when no products remain.
- Uses the current saved batch size for each request.

Clients advance the offset by the number of products received and stop when an empty array is returned. Failed requests must not advance the offset.

Changes to the batch size must not interrupt continuation through an unchanged catalogue. Concurrent catalogue modifications are not guaranteed to preserve pagination consistency.

Details: [Task 9](implementation/Task_9.md).

### 2. Authentication

**Endpoint:** `POST /auth/login`

- Authenticates pre-registered users using username and password; email is not required.
- Usernames are trimmed and matched case-sensitively. Passwords are preserved exactly.
- Returns a JWT access token for valid credentials.
- Invalid input returns `400`.
- Invalid credentials return `401` without revealing whether the user exists.
- Protected endpoints require a valid, unexpired Bearer token.
- Passwords, hashes, tokens and signing secrets must not be exposed.

Logout is handled by the client removing its token and private state. Tokens remain valid until expiration; server-side revocation and refresh tokens are not supported.

Details: [Task 6](implementation/Task_6.md) and [Task 8](implementation/Task_8.md).

### 3. Personal Cart

| Endpoint | Responsibility |
|---|---|
| `GET /cart` | Retrieve the authenticated user's cart |
| `POST /cart/items` | Add one unit of a product |
| `PATCH /cart/items/:productId` | Increase or decrease an existing item's quantity by one |
| `DELETE /cart` | Clear the cart |

**Rules:**

- Each user can access and modify only their own cart.
- If a user has no cart in the existing valid carts collection, return an empty items array without creating a stored cart. Missing or corrupt storage files remain errors.
- POST validates `{ "productId": 1 }` and ignores extra fields. It creates an item with quantity 1 or increases the existing quantity by 1. It creates the user's stored cart if needed.
- PATCH validates `{ "direction": "increase" }` or `{ "direction": "decrease" }` and ignores extra fields. It changes the identified item's quantity by exactly 1; decreasing quantity 1 removes the item.
- PATCH for an item not in the caller's cart returns 404 `NOT_FOUND` without saving anything.
- Product IDs and stored quantities are positive safe integers; an increment beyond the safe-integer limit returns 400 `VALIDATION_ERROR`.
- Adding or increasing requires an existing catalogue product; decreasing/removing a previously saved unavailable product is allowed. A nonexistent catalogue reference on add/increase returns 400 `VALIDATION_ERROR`.
- Submitted quantities, item arrays, owner fields and prices are ignored; required product IDs and directions must still be valid. Whole-cart replacement (`PUT /cart`) is not supported.
- Invalid operations leave the existing cart unchanged.
- Product prices and descriptions come from the catalogue, never the client.
- Previously saved products that become unavailable remain visible with `product: null` and can be decreased until removed.
- DELETE is idempotent.
- Successful modifications persist across restarts.
- Item changes apply to the latest saved cart inside the storage queue. Concurrent increments are preserved, not overwritten by stale cart snapshots. Clear and item operations commit in queue order.

Details: [Task 10](implementation/Task_10.md).

### 4. Administrator Settings

| Endpoint | Responsibility |
|---|---|
| `GET /admin/catalogue-settings` | Retrieve catalogue settings |
| `PATCH /admin/catalogue-settings` | Update catalogue settings |

**Rules:**

- Only administrators can access these endpoints.
- The `batchSize` setting accepts integers from 10 to 20 inclusive.
- Missing or invalid authentication returns `401`; insufficient permissions return `403`.
- Authorization uses the user's current saved role, not an outdated role in the token.
- A deleted or missing user is rejected.
- Settings persist across restarts and immediately affect subsequent product requests.
- Failed persistence must never be reported as a successful update.

Details: [Task 9](implementation/Task_9.md).

## Technical Constraints

- Node.js 24+, Express 5 and strict TypeScript.
- REST API with JSON requests and responses.
- JSON files for persistent storage; no database or ORM.
- Single API process using a persistent writable data directory.
- HTTPS required for deployment with credentials and tokens.
- JSON request-body limit: 16 KiB.
- Invalid or missing server data must produce an explicit error, not be silently recreated.
- Successful changes must be persisted without modifying unrelated user data.
- Multi-process writes and cross-file transactions are outside the supported guarantees.

### Error Responses

All errors follow the same format:

```json
{
  "error": {
    "code": "ERROR_CODE",
    "message": "Error description"
  }
}
```

| HTTP status | Meaning |
|---|---|
| 400 | Invalid input |
| 401 | Missing or invalid authentication |
| 403 | Insufficient permissions |
| 404 | Resource or endpoint not found |
| 413 | Explicit `PAYLOAD_TOO_LARGE` application error |
| 500 | Internal or persistence failure |

Internal details, file paths, secrets and stack traces must not be included in public error responses.

The centralized handler returns the status, code and message of `ApiError` instances. All other errors, including malformed or oversized JSON parser errors, receive a generic 500 response; parser-specific status mapping is not performed.

## Out of Scope

The backend does not include:

- Account registration or user management endpoints.
- Checkout, payments or tax calculations.
- Product creation, modification or deletion endpoints.
- Refresh tokens, server-side sessions or token revocation.
- Frontend implementation.
