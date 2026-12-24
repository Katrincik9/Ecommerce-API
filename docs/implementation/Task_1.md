# Task 1: Initialize the API project

## Goal

Prepare an Express 5 and TypeScript backend following the agreed structure.

## Dependencies

[Task 0: Create the project folder structure](Task_0.md).

### Runtime dependencies

- `express` (version 5): REST routing, JSON request parsing and middleware.
- `jsonwebtoken`: JWT signing and verification in services, with authentication and authorization middleware.
- Use Node.js built-in `node:crypto` for asynchronous `scrypt` password hashing, `randomBytes` salt generation and `timingSafeEqual` verification in services. No external password-hashing package is required.
- Use Node.js built-in `node:fs/promises` and `node:path` modules for JSON-file persistence. No database driver or ORM is required.

### Development dependencies

- `typescript`, `tsx`: strict compilation and running TypeScript during development.
- `@types/node`, `@types/express` (version 5), `@types/jsonwebtoken`: Node.js and library type definitions.

REST and MVC are design choices, not additional package dependencies. Models handle persisted-data validation and conversion; DTOs handle request validation and response conversion, so no separate mapper or validation framework is required.

## Files and folders

- `src/app.ts`: creates the Express application without starting a listener.
- `src/server.ts`: connects dependencies and starts the server.
- `src/config/config.ts`: reads and validates deployment configuration.
- `src/errors/ApiError.ts`: defines expected application errors and stable codes.
- `src/middleware/errorHandler.ts`: formats HTTP errors without exposing internal details.
- `package.json`, `tsconfig.json`, `.env.example`, `.gitignore`, `README.md`.
- Folders: `config`, `errors`, `models`, `dtos`, `controllers`, `routes`, `middleware`, `services`, `repositories`, `storage` and `data` under `src`; `docs` at the project root.

## Implementation steps

### 1. Initialize the package and compiler

- Run `npm init -y` from the project root. Declare the supported Node.js runtime in the package and README so local development and deployment use compatible built-in APIs.
- Enable TypeScript `strict` checking. Include application files in type-checking; make the production build emit the server and its imports to a documented output directory.
- Choose one module convention and align the package `type`, TypeScript module resolution and imports with it. For Node ESM, use Node-compatible resolution and runtime-compatible import extensions.
- Keep `app.ts` responsible for creating/configuring an application. Only `server.ts` may open the listening socket. Importing the application must not start a background server.

### 2. Install only the required packages

Run these commands from the project root:

```powershell
npm install express@5 jsonwebtoken
npm install --save-dev typescript tsx @types/node @types/express@5 @types/jsonwebtoken
```

- Commit the dependency manifest and lockfile when version control is initialized; the lockfile makes subsequent installations reproducible.
- Use `node:crypto` for passwords and `node:fs/promises` plus `node:path` for storage. Do not add an ORM, database driver, schema validator or password-hashing package.
- Keep filesystem access behind `src/storage` and entity operations in `src/repositories`; installing Express does not change those layer boundaries.

### 3. Define executable development commands

- Provide `dev` to run the TypeScript entry point with `tsx`, optionally in watch mode; provide `build` to compile production code and `start` to run the emitted server with Node.
- Provide `typecheck` with `tsc --noEmit`.
- Ensure `start` points to the actual compiler output, rather than assuming an output path.

### 4. Parse and validate configuration once at startup

- Define a typed configuration object in `src/config/config.ts`. Read values from the environment, validate them, then pass the object into application setup rather than reading environment variables throughout the code.
- Use consistent documented variable names, for example `PORT`, `DATA_DIR`, `JWT_SECRET` and `JWT_ACCESS_TTL_SECONDS`.
- Validate `PORT` as an integer from 1 through 65535 and the lifetime as a positive safe integer in seconds. Reject malformed values instead of using partial numeric parsing.
- Require a protected, high-entropy signing secret suitable for HS256, dedicated exclusively to this API's access tokens. Fail with the variable name, never its secret value, when validation fails. Do not supply a usable default secret.
- Resolve `DATA_DIR` to an absolute path using a documented base. The development default can point to `src/data`; production must use a stable writable location that does not change when source is compiled.
- Explain how environment values are loaded. If using a local environment file, use a mechanism supported by the selected Node.js runtime; an `.env.example` alone does not load variables.

### 5. Assemble the Express application

- Export an application factory from `src/app.ts`. Do not construct production storage or start a listener at module import time.
- Register `express.json()` before routes. Set an explicit request-size limit appropriate for the small JSON payloads and document it.
- Mount the route module when it is implemented, then handle unmatched paths and finally register the four-argument Express error handler.
- Let Express 5 forward rejected asynchronous route handlers to that handler. Ensure asynchronous middleware also returns/awaits its work so failures are not detached.

### 6. Define a consistent error contract

- Give `ApiError` a stable application code, a public message and an HTTP status. Keep domain/storage errors distinct from ordinary not-found results.
- Keep server failures out of `ApiError`: use HTTP-independent `StorageError` for
  persistence failures and construct generic internal-error responses in middleware.
- Use a consistent body, for example `{ "error": { "code": "VALIDATION_ERROR", "message": "Invalid request" } }`, across the API.
- Map invalid DTO input to 400, missing/invalid authentication to 401, denied access to 403 and missing requested entities to 404 through `ApiError`. Do not add parser-specific checks; JSON parser errors use the generic 500 fallback.
- Map corrupted persistence and unexpected operational failures to a generic 500 response. Do not return stack traces, filesystem paths, raw library errors or credentials to clients.
- Log unexpected errors server-side with enough non-sensitive context to diagnose the operation. Do not log request bodies, passwords or authorization headers. If headers were already sent, delegate to Express rather than sending a second response.

### 7. Document configuration and protect runtime data

- Ignore dependencies, emitted output, local environment files and mutable JSON data. Keep `.env.example` tracked with variable names and clearly non-working secret placeholders.
- Document installation, environment setup, expected data files and each package command in the README.
- Explain that later tasks supply initial product/settings/cart files and valid users. Ignoring runtime JSON means another developer needs provisioning instructions, not just a checkout.
- Do not make the server silently generate empty files when configuration or data is missing; startup/storage errors must remain visible.

## Verification procedure

1. Run `npm run typecheck` and `npm run build`.
2. With valid configuration, run the documented development and built-server commands separately; stop each listener after checking startup.
3. Remove a required variable or use an invalid port and confirm startup fails clearly without printing secrets.
4. Manually import/create the application and confirm no socket is opened. Send malformed JSON to a JSON-handling endpoint and confirm the generic 500 body.

## Acceptance checks

- [x] The project type-checks and builds.
- [x] The server starts with valid configuration and fails clearly with invalid configuration.
- [x] Importing `app.ts` does not start a server.
- [x] Malformed JSON produces the generic 500 response rather than an unhandled exception.
- [x] No mappers, validators or storage-records directories are introduced.

## Verification results

Verified on 2026-12-21 with Node.js 24.19.0:

The parser-specific error mapping was subsequently removed by decision on 2026-12-23. The historical malformed-JSON 400 results below do not describe the current handler.

Verification after removal: `npm run typecheck` and `npm run build` passed. Six isolated HTTP checks confirmed expected `ApiError` responses, unknown-route 404, generic 500 responses for unexpected errors and malformed/oversized JSON, and successful valid JSON handling. No runtime data was accessed, and the temporary listener was closed.

- `npm run typecheck` and `npm run build` passed.
- `npm run dev` and `npm start` were run separately with temporary configuration. Both served the expected JSON 404 response and returned the standard 400 response for malformed JSON over HTTP.
- Both commands rejected an invalid `PORT` and a missing `JWT_SECRET`, exited with code 1 and identified the invalid variable without printing its value or the generated temporary secret.
- Temporary server processes were stopped and both temporary ports were confirmed to have no listener.
- Required directories, tracked package/lock/compiler/environment-example files and ignore rules were checked. No application source changes were needed.

This verifies the API foundation only. Feature endpoints, filesystem persistence and working user provisioning remain later-task responsibilities.

Startup error handling was subsequently simplified to one try/catch: configuration and synchronous startup failures now log `Server startup failed.` and exit with code 1, without identifying the invalid variable. Asynchronous listener failures retain their separate error handler.

### JWT configuration simplification — verified on 2026-12-22

- Removed issuer and audience configuration fields, their environment-example
  entries and the unused text-validation helper. The signing secret and access
  lifetime remain configured and validated.
- `npm run typecheck` and `npm run build` passed.
- Isolated manual checks of compiled `loadConfig` confirmed configuration loads
  without issuer/audience, returns only the supported fields, preserves defaults
  and production overrides, and still rejects invalid secrets, lifetimes, ports
  and production data-directory paths without exposing the secret.
- JWT issuance/verification and HTTP integration remain pending in later tasks.

Next: [Task 2: Define models and persisted data](Task_2.md).
