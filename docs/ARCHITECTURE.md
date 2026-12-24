# Architecture

## Overview

The backend combines **MVC (Model–View–Controller)** with a **layered architecture**, using Node.js, Express 5 and TypeScript.

It exposes a JSON REST API and stores application data in JSON files without a database or ORM.

MVC describes how HTTP requests are handled and responses are presented. Layered architecture separates HTTP handling, application operations, domain models and persistence. The two approaches work together; they do not require separate implementations of the same logic.

This document describes the target architecture. Currently, the application foundation, domain models with persisted-data parsers, JSON storage adapter, entity repositories and DTO validation/response conversion are implemented. Repositories receive storage through constructor injection. Login and Bearer authentication are wired into the production application; product/cart/settings feature handlers and administrator-role enforcement remain pending. See [Implementation Phases](IMPLEMENTATION_PHASES.md) for progress and [Project Overview](PROJECT_OVERVIEW.md) for requirements.

## MVC and Layered Architecture

### MVC responsibilities

- **Model:** Represents the application's data and behavior. Domain entities are defined in `src/models/`, business operations are coordinated by services, and repositories handle access to stored entities. The MVC concept of *Model* is broader than the `src/models/` directory alone.
- **View:** Represents the information returned to clients. Because this is a JSON API, response DTOs define public response data and controllers send it as JSON; no server-rendered pages or separate `views/` directory are required.
- **Controller:** Receives HTTP input, uses request DTO validation, calls the appropriate service and returns an HTTP response.

### Layer responsibilities

- **HTTP / presentation layer:** Routes, middleware, controllers and DTOs.
- **Application layer:** Services that coordinate operations and enforce business rules.
- **Domain layer:** Models that represent entities and validate their persisted form.
- **Persistence layer:** Repositories for entity-specific data access and storage for JSON file operations.

MVC describes the API interaction roles, while layers organize implementation responsibilities and dependencies. Each component keeps its own purpose; shared-looking logic should not be reused across unrelated responsibilities.

## Project Structure

| Directory | Responsibility |
|---|---|
| `src/config/` | Reads and validates application configuration. |
| `src/routes/` | Defines API endpoints and middleware order. |
| `src/controllers/` | Handles HTTP requests and responses. |
| `src/dtos/` | Validates request data and formats public JSON responses. |
| `src/services/` | Implements application operations and business rules. |
| `src/models/` | Defines domain entities and validates/converts persisted data. |
| `src/repositories/` | Provides entity-specific data access and collection integrity checks. |
| `src/storage/` | Handles JSON file reading and writing. |
| `src/middleware/` | Handles authentication, authorization and HTTP errors. |
| `src/errors/` | Defines separate application and storage errors. |
| `src/data/` | Stores development JSON data. |

No separate mapper, validator or storage-record directories are required.

## Application Flow

```text
HTTP Request
    ↓
Routes / Middleware
    ↓
Controller ──→ Request DTO validation
    ↓
Service (application operations and business rules)
    ↓
Repository ──→ Domain Models (persisted-data validation)
    ↓
Storage
    ↓
JSON Files

Response: Repository → Service → Controller → Response DTO → JSON Response
```

**Responsibilities:**

- **Routes** determine which controller handles a request and arrange middleware.
- **Controllers** process HTTP input, use DTOs, call services and return responses.
- **DTOs** validate incoming request data and format public response data; they do not use model validation methods.
- **Services** execute business operations and enforce rules.
- **Repositories** retrieve and modify domain data through storage and check collection integrity.
- **Models** represent entities and validate/convert persisted entity data; they do not use DTO validation methods.
- **Storage** performs filesystem operations without domain or business logic.

Services may also use focused technical services for password hashing and JWT operations.

Dependencies should follow these responsibilities. Domain and persistence components must not depend on HTTP handlers; repositories may use the shared `ApiError` for expected client errors. Similar validation or conversion logic does not justify combining distinct responsibilities.

## Application Initialization

Application construction and startup have distinct responsibilities:

- `app.ts` creates and configures the Express application without starting a server.
- `createDependencies.ts` constructs the shared storage, repositories, services, controllers and middleware from the supplied configuration. It does not construct routes, create the Express application or start a listener.
- `server.ts` loads and validates configuration, calls `createDependencies(config)` once, assembles the routes and application, and starts the HTTP listener.

Dependencies are constructed once and injected where needed.

Middleware order:

1. JSON request parsing.
2. Routes and route-specific middleware.
3. Unmatched-route handling.
4. Centralized error handling.

## Main Operations

### Product Catalogue

The product controller uses request DTO validation for the requested offset. The service reads the current catalogue settings and retrieves products through the repository.

Products are ordered by stable ID and returned using the saved batch size.

### Authentication

The authentication service verifies user credentials and generates JWT access tokens.

- Passwords are hashed using Node.js SHA-256 without salts, as specified for this educational project in Task 6; this is not suitable for production password storage.
- JWT signing and verification use `jsonwebtoken`.
- Protected routes validate Bearer tokens.
- Administrator permissions are checked against the user's current stored role.

Tokens are not persisted, and server-side token revocation is not supported.

### Personal Cart

Cart operations use the authenticated user's ID.

- The service validates add-one and directional quantity-change requests, checking catalogue existence before adding or increasing.
- The repository exposes separate `addItem` and `updateItemQuantity` operations and updates only the relevant user's cart. Adding increments an existing item; decreasing quantity 1 removes it.
- Stored cart items contain product IDs and quantities.
- Product information is resolved from the catalogue when reading carts.
- If no cart exists for a user in the valid carts collection, the API returns an empty cart view. Missing or corrupt storage files remain errors.
- Item mutations run against the latest collection inside `storage.update`, so concurrent increments are preserved.
- Cart repository mutations throw `ApiError` from inside the queue: `NOT_FOUND` for missing items and `VALIDATION_ERROR` for quantity overflow. Services propagate these client errors without translation; storage failures use `StorageError` and remain server errors.

### Administrator Settings

Administrator requests require authentication and authorization.

The settings service validates changes and persists them through the repository. Subsequent product requests use the updated settings.

## Data Persistence

The application uses private JSON files for products, users, carts and catalogue settings.

**Storage responsibilities:**

- Read and write JSON using Node.js filesystem APIs.
- Use fixed resource filenames, never client-provided filesystem paths.
- Coordinate updates to prevent conflicting writes within one process.
- Write changes to a temporary file before replacing the destination.
- Report filesystem failures without silently creating or repairing data.

**Repositories and models:**

- Models validate and convert persisted entity data.
- Repositories check collection integrity and perform entity-specific data operations.
- Storage handles JSON reading and writing without domain-specific validation.

Storage supports one API process using a shared adapter. Multi-process coordination and cross-file transactions are not supported.

## Technical Decisions

| Area | Decision |
|---|---|
| Runtime | Node.js 24+ |
| Framework | Express 5 |
| Language | TypeScript with strict checking |
| Modules | ESM with NodeNext |
| API style | REST with JSON |
| Architecture | MVC + Layered architecture |
| Persistence | JSON files |
| Authentication | JWT |
| Password hashing | Node.js SHA-256 (unsalted; educational project) |
| Validation | Handwritten validation in DTOs and models, with separate responsibilities |
| Verification | Typecheck, production build and manual behavioral checks |

Additional constraints:

- Configuration is validated at startup.
- Secrets and runtime data remain private.
- Errors use a consistent response format without exposing internal details.
- `ApiError` represents expected API/application errors; HTTP-independent `StorageError` represents persistence failures. Middleware distinguishes API, storage and unknown errors. Storage and unknown failures share one server-side logging call with distinct error codes and both return a generic 500.
- Production requires HTTPS and persistent writable storage.
- CORS is configured only when required by the frontend deployment.
- No additional architectural layers or frameworks are introduced without an approved requirement.