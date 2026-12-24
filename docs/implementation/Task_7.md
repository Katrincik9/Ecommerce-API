# Task 7: Create and wire all API routes

## Goal

Create the project's complete API router, connect the existing controllers and middleware, and mount it in the application. Complete wiring and HTTP verification after the feature components in Tasks 8-10 are available.

## Dependencies

[Task 8](Task_8.md), [Task 9](Task_9.md) and [Task 10](Task_10.md).

## Files

- `src/routes/routes.ts`
- `src/app.ts`, `src/server.ts`
- `src/createDependencies.ts`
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
| POST | `/cart/items` | `CartController`: add one unit of a product | `authenticate` |
| PATCH | `/cart/items/:productId` | `CartController`: increase/decrease an item by one | `authenticate` |
| DELETE | `/cart` | `CartController`: clear the caller's cart | `authenticate` |
| GET | `/admin/catalogue-settings` | `ProductListSettingsController`: read settings | `authenticate`, then `requireAdmin` |
| PATCH | `/admin/catalogue-settings` | `ProductListSettingsController`: update settings | `authenticate`, then `requireAdmin` |

- Keep DTO validation and HTTP responses in controllers, business rules in services, and persistence in repositories/storage. Do not duplicate those responsibilities in the router.
- Ensure controller handlers retain their required instance context and asynchronous failures reach the centralized error handler.

**Why:** One task owns every endpoint declaration and its middleware order.

### 2. Assemble dependencies and mount the router

- Validate configuration before constructing production dependencies or listening.
- Use `createDependencies(config)` to assemble repositories with one shared `FilesystemStorage` and construct services, controllers and middleware. Call it once from `server.ts`, not per request; keep route/application composition and listener startup in `server.ts`.
- Use the same configured `TokenService` instance for login and Bearer verification.
- Pass the completed router to the existing `createApp(routes)` entry point. Keep app construction import-safe; only `server.ts` starts a listener.
- Preserve middleware order: JSON parsing, router, unmatched-route handling, centralized error handling.
- Do not expose private data files or add static-file serving.

**Why:** The declared routes must be reachable through the real application with consistent dependencies and access rules.

### 3. Verify HTTP wiring and update documentation

- Run the deferred HTTP checks from Tasks 8, 9 and 10 using isolated temporary data, including their specified response shapes, validation boundaries and persistence failures.
- Exercise all eight method/path pairs through the assembled application. Verify public access, 401 for missing/invalid authentication, 403 for a regular user on both admin routes, and successful authorized requests. Confirm the removed `PUT /cart` returns 404.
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

- [ ] All eight method/path pairs are registered and reachable through the application.
- [ ] Public routes do not require authentication.
- [ ] Every cart route authenticates before invoking its controller.
- [ ] Both settings routes authenticate and check the current saved administrator role before invoking their controllers.
- [ ] The HTTP checks deferred from Tasks 8-10 pass with isolated data.
- [ ] Unknown paths and handler failures reach the existing centralized error boundary.
- [ ] Importing the application opens no listener; production startup mounts the complete router.
- [ ] Typecheck and production build pass; the README reflects the available routes.

## Step 1 implementation

- `src/routes/routes.ts` exports `createRoutes(authController, authenticate)` with all eight method/path pairs. The developer approved wiring the available authentication components ahead of Tasks 9–10.
- Public `POST /auth/login` invokes the injected controller. All four cart routes and both settings routes invoke authentication before their remaining pass-through callbacks.
- Public `GET /products` remains a pass-through placeholder. Authenticated cart/settings requests also fall through to the shared 404 response; no successful feature responses are fabricated.
- Settings routes have no administrator-role enforcement yet. `requireAdmin` and the product/cart/settings controllers remain pending Tasks 9–10.
- `server.ts` validates configuration and calls `createDependencies(config)` once to construct the shared storage adapter, token service and available repository/service/controller dependencies. It then assembles the routes and mounts them through `createApp(routes)` before listening. `app.ts` remains import-safe and unchanged.

Earlier injected-handler and skeleton checks describe historical versions. Current authentication wiring is verified below; full-task acceptance checks remain pending.

### Skeleton verification — 2026-12-23

These checks describe the original seven-route skeleton, before item-level cart declarations were introduced.

- `npm run typecheck` and `npm run build` passed.
- Manual inspection of the compiled router's registrations confirmed exactly the original seven method/path pairs.
- Eight manual HTTP checks confirmed all seven routes and an unknown path return the shared 404 envelope when mounted through `createApp(createRoutes())`.
- The first HTTP attempt used lowercase `patch`, which Node's HTTP parser rejected with 400. Repeating the checks with uppercase HTTP methods passed; no application change was needed.
- Both temporary listeners were closed. No runtime data or verification files were created or modified.

### Item-level route skeleton update — verified on 2026-12-23

- Replaced `PUT /cart` with `POST /cart/items` and
  `PATCH /cart/items/:productId`, retaining pass-through callbacks.
- `npm run typecheck` and `npm run build` passed.
- Compiled-router inspection confirmed exactly the eight current method/path
  pairs. Ten manual HTTP checks (all eight routes, removed PUT and an unknown
  path) returned the exact shared 404 envelope when mounted in `createApp`.
- The isolated listener was closed and temporary verification files were removed.
  These are skeleton checks, not proof of authentication or cart feature behavior.

### Partial authentication wiring — verified on 2026-12-24

- `npm run typecheck` and `npm run build` passed.
- Compiled-router inspection confirmed exactly eight method/path registrations, with authentication preceding each of the six protected placeholders.
- Sixty-four manual HTTP checks passed through the compiled production entry point using isolated temporary users and a real generated password hash.
- Public login returned the exact token/public-user response, using the persisted identity and role. Username trimming, case sensitivity, unchanged passwords, identical credential errors and DTO validation were checked.
- Missing, malformed, invalid, expired and altered credentials returned the exact 401 response and Bearer challenge on every cart/settings route. Tokens issued by login reached all six placeholders, including with a mixed-case Bearer scheme.
- Regular-user and administrator tokens both reached 404 placeholders on settings routes. This is not administrator-role verification; 403 behavior and settings access remain pending Task 9.
- Public products, unknown/private paths and removed `PUT /cart` returned 404. Query-string tokens were ignored.
- Malformed stored hashes, corrupt/missing users storage and JSON-parser failures returned generic 500 responses. Stored users were unchanged by login; logs exposed no credentials, hashes, tokens, secrets, paths or raw errors.
- The first HTTP attempt incorrectly expected 400 for a JSON `null` body. The existing strict JSON parser rejects it before DTO validation, and centralized handling returns 500 as documented. Repeating the checks with the correct parser-error expectation passed; parser behavior was not changed.
- Importing the application opened no listener. Invalid startup configuration failed before listening.
- Verification-owned production processes/listeners were stopped and temporary user data removed after both attempts.

### Dependency factory extraction — verified on 2026-12-24

- Moved the existing constructors into `src/createDependencies.ts`, returning the authentication controller and middleware. Both use the same token service.
- `server.ts` still validates configuration first, assembles the routes and application, and owns listener startup and its existing error handling.
- `npm run typecheck` and `npm run build` passed.
- Seventeen focused HTTP checks passed through the compiled production entry point with isolated temporary users: exact login response, configured token identity, credential/validation errors, authentication on all six protected placeholders, public products and unknown paths.
- Importing the dependency factory and application opened no listener. Invalid startup configuration still failed before listening. Login left stored users unchanged, and logs contained no sensitive data.
- The verification-owned listener/process was stopped and temporary user data removed.

Remaining work: wire the controllers and `requireAdmin` from Tasks 9–10, then complete successful feature responses, current-role authorization and persistence HTTP checks. The application is only partially wired, not a completed Task 7.

Next: [Task 11: Integrate, verify and document](Task_11.md).
