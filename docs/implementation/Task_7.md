# Task 7: Create and wire all API routes

## Goal

Create the project's complete API router, connect the existing controllers and middleware, and mount it in the application. Complete wiring and HTTP verification after the feature components in Tasks 8-10 are available.

## Dependencies

[Task 8](Task_8.md), [Task 9](Task_9.md) and [Task 10](Task_10.md).

## Files

- `src/routes/routes.ts`
- `src/app.ts`, `src/server.ts`
- `README.md`

## Implementation steps

### 1. Create the complete router

- Use an Express router in `src/routes/routes.ts`. Initially retain only the method/path declarations with temporary pass-through callbacks, as requested. Once Tasks 8–10 are available, receive and connect the required controllers and middleware through dependency injection.
- Register every method/path below exactly once. Keep public routes accessible without a token.

| Method | Path | Handler responsibility | Middleware before controller |
|---|---|---|---|
| POST | `/auth/login` | `AuthController`: log in | None |
| GET | `/products` | `ProductController`: list a product batch | None |
| GET | `/cart` | `CartController`: read the caller's cart | `authenticate` |
| PUT | `/cart` | `CartController`: replace the caller's cart | `authenticate` |
| DELETE | `/cart` | `CartController`: clear the caller's cart | `authenticate` |
| GET | `/admin/catalogue-settings` | `CatalogueSettingsController`: read settings | `authenticate`, then `requireAdmin` |
| PATCH | `/admin/catalogue-settings` | `CatalogueSettingsController`: update settings | `authenticate`, then `requireAdmin` |

- Keep DTO validation and HTTP responses in controllers, business rules in services, and persistence in repositories/storage. Do not duplicate those responsibilities in the router.
- Ensure controller handlers retain their required instance context and asynchronous failures reach the centralized error handler.

**Why:** One task owns every endpoint declaration and its middleware order.

### 2. Assemble dependencies and mount the router

- Validate configuration before constructing production dependencies or listening.
- Assemble repositories with one shared `FilesystemStorage`. Construct services, controllers and middleware once, not per request.
- Use the same configured `TokenService` instance for login and Bearer verification.
- Pass the completed router to the existing `createApp(routes)` entry point. Keep app construction import-safe; only `server.ts` starts a listener.
- Preserve middleware order: JSON parsing, router, unmatched-route handling, centralized error handling.
- Do not expose private data files or add static-file serving.

**Why:** The declared routes must be reachable through the real application with consistent dependencies and access rules.

### 3. Verify HTTP wiring and update documentation

- Run the deferred HTTP checks from Tasks 8, 9 and 10 using isolated temporary data, including their specified response shapes, validation boundaries and persistence failures.
- Exercise all seven method/path pairs through the assembled application. Verify public access, 401 for missing/invalid authentication, 403 for a regular user on both admin routes, and successful authorized requests.
- Confirm authentication runs before cart controllers and that authentication and current-role authorization run before settings controllers.
- Check malformed JSON, unknown paths and rejected asynchronous handlers use the shared error envelope without exposing internal details.
- Update the README to distinguish the now-available endpoints from previously planned behavior and list their methods, paths and access requirements.
- Run `npm run typecheck` and `npm run build`. Stop temporary listeners and remove only verification-owned data.

**Why:** Component checks do not prove that the correct handlers and access controls are connected to real HTTP requests.

## Scope and limits

- This task owns route creation and application composition; Tasks 8-10 own feature behavior.
- Do not add registration, logout, refresh-token, user-management, product-mutation or other extra endpoints.
- Do not add dependencies, automated tests, new architectural layers or production debug routes.
- Leave the complete cross-feature workflow, restart verification and final handoff to Task 11.

## Acceptance checks

- [ ] All seven method/path pairs are registered and reachable through the application.
- [ ] Public routes do not require authentication.
- [ ] Every cart route authenticates before invoking its controller.
- [ ] Both settings routes authenticate and check the current saved administrator role before invoking their controllers.
- [ ] The HTTP checks deferred from Tasks 8-10 pass with isolated data.
- [ ] Unknown paths and handler failures reach the existing centralized error boundary.
- [ ] Importing the application opens no listener; production startup mounts the complete router.
- [ ] Typecheck and production build pass; the README reflects the available routes.

## Step 1 implementation

- `src/routes/routes.ts` exports `createRoutes()` with all seven method/path pairs and temporary inline callbacks that only call `next()`.
- At the developer's request, controller/middleware dependencies, handler contracts and binding calls have been removed. The table above describes the eventual wiring, not currently implemented access control.
- When mounted through `createApp(routes)`, the skeleton falls through to the existing shared 404 response. No feature behavior or successful placeholder responses are provided.
- Connecting controllers and access middleware, production dependency assembly, router mounting and real feature HTTP verification remain pending Tasks 8–10 and the remaining Task 7 work.

Earlier injected-handler HTTP checks apply to the superseded version, not this skeleton. Full-task acceptance checks remain pending.

### Skeleton verification — 2026-12-23

- `npm run typecheck` and `npm run build` passed.
- Manual inspection of the compiled router's registrations confirmed exactly the original seven method/path pairs.
- Eight manual HTTP checks confirmed all seven routes and an unknown path return the shared 404 envelope when mounted through `createApp(createRoutes())`.
- The first HTTP attempt used lowercase `patch`, which Node's HTTP parser rejected with 400. Repeating the checks with uppercase HTTP methods passed; no application change was needed.
- Both temporary listeners were closed. No runtime data or verification files were created or modified.

Next: [Task 11: Integrate, verify and document](Task_11.md).
