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
- Client-provided `limit` or `batchSize` overrides are rejected.
- Returns fewer products for the final batch and `[]` when no products remain.
- Uses the current saved batch size for each request.

Clients advance the offset by the number of products received and stop when an empty array is returned. Failed requests must not advance the offset.

Changes to the batch size must not interrupt continuation through an unchanged catalogue. Concurrent catalogue modifications are not guaranteed to preserve pagination consistency.

Details: [Task 8](implementation/Task_8.md).

### 2. Authentication

**Endpoint:** `POST /auth/login`

- Authenticates pre-registered users using email and password.
- Returns a JWT access token for valid credentials.
- Invalid input returns `400`.
- Invalid credentials return `401` without revealing whether the user exists.
- Protected endpoints require a valid, unexpired Bearer token.
- Passwords, hashes, tokens and signing secrets must not be exposed.

Logout is handled by the client removing its token and private state. Tokens remain valid until expiration; server-side revocation and refresh tokens are not supported.

Details: [Task 6](implementation/Task_6.md) and [Task 7](implementation/Task_7.md).

### 3. Personal Cart

| Endpoint | Responsibility |
|---|---|
| `GET /cart` | Retrieve the authenticated user's cart |
| `PUT /cart` | Replace the entire cart |
| `DELETE /cart` | Clear the cart |

**Rules:**

- Each user can access and modify only their own cart.
- A missing cart returns an empty items array without creating a stored cart.
- PUT accepts `{ "items": [...] }` and replaces all existing items.
- Each item requires a valid product ID and positive safe-integer quantity.
- Duplicate or nonexistent product IDs are rejected.
- Invalid replacements leave the existing cart unchanged.
- Product prices and descriptions come from the catalogue, never the client.
- Previously saved products that become unavailable remain visible with an unavailable indication and must be removed before a valid replacement.
- DELETE is idempotent.
- Successful modifications persist across restarts.
- Concurrent replacements use the last successfully committed replacement; items are not merged.

Details: [Task 9](implementation/Task_9.md).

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

Details: [Task 8](implementation/Task_8.md).

## Technical Constraints

- Node.js, Express 5 and TypeScript.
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
| 413 | Request body too large |
| 500 | Internal or persistence failure |

Internal details, file paths, secrets and stack traces must not be included in public error responses.

## Out of Scope

The backend does not include:

- Account registration or user management endpoints.
- Checkout, payments or tax calculations.
- Product creation, modification or deletion endpoints.
- Refresh tokens, server-side sessions or token revocation.
- Frontend implementation.

## Pending Decisions

The following details are defined in their respective implementation tasks:

| Decision | Task |
|---|---|
| Product fields, prices, ID handling and email matching | [Task 2](implementation/Task_2.md) |
| Public request and response DTOs | [Task 5](implementation/Task_5.md) |
| Cart response format, unavailable products and error codes | [Task 9](implementation/Task_9.md) |
| Optional automated user provisioning | [Task 10](implementation/Task_10.md) |

These decisions should be finalized in their owning tasks before implementation.