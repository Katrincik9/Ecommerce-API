# Architecture

## Overview

The backend uses a **layered architecture** with Node.js, Express 5 and TypeScript.

It exposes a JSON REST API and stores application data in JSON files without a database or ORM.

The architecture separates HTTP handling, business logic, domain models and persistence.

This document describes the target architecture. Currently, the application foundation, domain models with persisted-data parsers, JSON storage adapter and entity repositories are implemented. Repositories receive storage through constructor injection; application endpoints are not yet wired. See [Implementation Phases](IMPLEMENTATION_PHASES.md) for progress and [Project Overview](PROJECT_OVERVIEW.md) for requirements.

## Project Structure

| Directory | Responsibility |
|---|---|
| `src/config/` | Reads and validates application configuration. |
| `src/routes/` | Defines API endpoints and middleware order. |
| `src/controllers/` | Handles HTTP requests and responses. |
| `src/dtos/` | Defines and validates request data and formats responses. |
| `src/services/` | Implements application operations and business rules. |
| `src/models/` | Defines domain entities and validates persisted data. |
| `src/repositories/` | Provides entity-specific data access. |
| `src/storage/` | Handles JSON file reading and writing. |
| `src/middleware/` | Handles authentication, authorization and HTTP errors. |
| `src/errors/` | Defines application errors. |
| `src/data/` | Stores development JSON data. |

No separate mapper, validator or storage-record directories are required.

## Application Flow

```text
HTTP Request
    ↓
Routes / Middleware
    ↓
Controllers ←→ DTOs
    ↓
Services
    ↓
Repositories ←→ Models
    ↓
Storage
    ↓
JSON Files
```

**Responsibilities:**

- **Routes** determine which controller handles a request.
- **Controllers** process HTTP input, call services and return responses.
- **DTOs** validate request data and convert results into public responses.
- **Services** execute business operations and enforce rules.
- **Repositories** retrieve and modify domain data through storage.
- **Models** represent entities and validate data loaded from persistence.
- **Storage** performs filesystem operations without business logic.

Services may also use focused technical services for password hashing and JWT operations.

Dependencies should follow this direction. Lower layers should not depend on HTTP components.

## Application Initialization

Two entry points have distinct responsibilities:

- `app.ts` creates and configures the Express application without starting a server.
- `server.ts` loads configuration, assembles dependencies and starts the HTTP listener.

Dependencies are constructed once and injected where needed.

Middleware order:

1. JSON request parsing.
2. Routes and route-specific middleware.
3. Unmatched-route handling.
4. Centralized error handling.

## Main Operations

### Product Catalogue

The product controller validates the requested offset. The service reads the current catalogue settings and retrieves products through the repository.

Products are ordered by stable ID and returned using the saved batch size.

### Authentication

The authentication service verifies user credentials and generates JWT access tokens.

- Passwords are hashed using Node.js `scrypt` with random salts.
- JWT signing and verification use `jsonwebtoken`.
- Protected routes validate Bearer tokens.
- Administrator permissions are checked against the user's current stored role.

Tokens are not persisted, and server-side token revocation is not supported.

### Personal Cart

Cart operations use the authenticated user's ID.

- The service validates complete cart replacements and referenced products.
- The repository updates only the relevant user's cart.
- Stored cart items contain product IDs and quantities.
- Product information is resolved from the catalogue when reading carts.
- Missing saved carts return an empty view; unavailable products are identified explicitly.
- Concurrent replacements use the last successfully committed replacement.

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

- Validate parsed JSON before using it.
- Enforce entity and collection integrity.
- Keep business-specific data operations separate from filesystem logic.

Storage supports one API process using a shared adapter. Multi-process coordination and cross-file transactions are not supported.

See [Task 2](implementation/Task_2.md), [Task 3](implementation/Task_3.md) and [Task 4](implementation/Task_4.md) for detailed persistence requirements.

## Technical Decisions

| Area | Decision |
|---|---|
| Runtime | Node.js 24+ |
| Framework | Express 5 |
| Language | TypeScript with strict checking |
| Modules | ESM with NodeNext |
| API style | REST with JSON |
| Architecture | Layered |
| Persistence | JSON files |
| Authentication | JWT |
| Password hashing | Node.js `scrypt` |
| Validation | Handwritten validation in DTOs and models |
| Verification | Typecheck, production build and manual behavioral checks |

Additional constraints:

- Configuration is validated at startup.
- Secrets and runtime data remain private.
- Errors use a consistent response format without exposing internal details.
- Production requires HTTPS and persistent writable storage.
- CORS is configured only when required by the frontend deployment.
- No additional architectural layers or frameworks are introduced without a concrete requirement.

## Related Documentation

- [Project Overview](PROJECT_OVERVIEW.md) — Functional requirements.
- [Implementation Phases](IMPLEMENTATION_PHASES.md) — Development progress.
- [Implementation Tasks](implementation/) — Detailed implementation requirements.
- [README](../README.md) — Installation, configuration and execution.
