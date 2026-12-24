# Backend working instructions

## Before making changes

- Read `docs/PROJECT_OVERVIEW.md` for project requirements and expected behavior.
- Read `docs/ARCHITECTURE.md` for structure and component responsibilities.
- Read `docs/IMPLEMENTATION_PHASES.md` to understand progress and the current task.
- Read the relevant task in `docs/implementation/` and inspect only the necessary code.
- Treat code and manual verification as evidence of implemented behavior; documentation defines agreed requirements.
- Before coding, briefly explain the approach. Request approval only if the user has not already explicitly instructed you to proceed. Answer questions without modifying files unless requested.

## Questions and decision-making

- Distinguish between questions, requests for recommendations, and explicit instructions to make changes.
- Answer the user's actual question directly. Do not treat exploratory questions as permission to modify files or choose an implementation.
- When asked whether something is possible, explain its feasibility and relevant limitations without automatically recommending a different approach.
- Present alternatives and trade-offs objectively when relevant. Recommend an approach when asked, but distinguish recommendations from project requirements.
- The developer makes technical and architectural decisions. When explicitly instructed to implement a change, follow the specified approach rather than substituting a preferred alternative solely on grounds of convention, simplicity, efficiency, or security.
- Briefly explain significant risks or conflicts with agreed requirements without repeatedly arguing against the decision. If an explicit instruction changes an earlier requirement, treat it as the updated decision and keep affected documentation consistent.
- Do not silently substitute another solution, add unrequested improvements, or ask for approval again when the instruction to proceed is explicit. Higher-priority safety restrictions still apply.
- Keep responses proportional to the question; simple questions deserve concise answers.

## Keep the implementation simple

- Build **only what the approved task requires**. Do not add future features, speculative edge cases, or infrastructure for possible reuse. Handle failures necessary for the requested behavior.
- When an approach is not specified, prefer the simplest correct, secure, readable solution, not necessarily the fewest lines.
- Avoid unnecessary abstractions, helpers, interfaces, classes, wrappers, configuration options, and dependencies.
- Extract or generalize code only when it solves a real problem in the current task. A little clear duplication is acceptable.
- Keep functions small and focused, names meaningful, and data flow easy to follow.
- Do not refactor, reformat, rename, or modify unrelated code. Preserve existing behavior and uncommitted changes.
- Follow existing conventions unless they conflict with approved requirements. Discuss important deviations first.
- Stop when the agreed behavior works and has been sufficiently verified.

## Backend conventions

- Use Node.js 24+, Express 5, strict TypeScript, and the project's existing ESM/`NodeNext` setup. Use `.js` extensions in relative imports and `import type` for type-only imports.
- Reuse existing packages and Node.js built-ins. Ask before adding dependencies.
- Keep boundaries clear:
  - **Routes:** endpoints and middleware order.
  - **Controllers:** HTTP requests and responses.
  - **DTOs:** request validation and public response data.
  - **Services:** application operations and business rules.
  - **Models:** domain data and persisted-data validation/conversion.
  - **Repositories:** entity-specific data access.
  - **Storage:** JSON file reading and writing.
- Keep responsibilities separate across layers, components, classes, and methods. Do not combine unrelated responsibilities merely to reduce duplication.
- Reuse a method only when its intended responsibility matches the new use. Keep context-specific logic separate; for example, DTO request validation must not call model validation methods, or vice versa, simply because the checks look similar.
- Keep `app.ts` import-safe and responsible for constructing the Express app; only `server.ts` starts the listener.
- Do not introduce additional architectural layers, including mapper, validator, storage-record, ORM, or database layers, unless explicitly approved or required by updated project requirements.
- Treat external input and JSON files as untrusted. Avoid `any`, unsafe casts, and unnecessary type assertions.

## Security and errors

- Validate configuration at startup; never invent default secrets or include secrets in errors or logs.
- Keep credentials, tokens, local `.env` files, and mutable runtime data out of version control and public HTTP access.
- Validate input at boundaries. Use the existing `ApiError` and `{ "error": { "code": "...", "message": "..." } }` response format.
- Return appropriate HTTP errors without exposing stack traces, filesystem paths, credentials, or raw internal errors.
- Keep filesystem access in storage, and do not silently create or repair missing/corrupt data.
- Follow the relevant task document for API contracts, security mechanisms, and persistence guarantees unless the developer explicitly approves a change. Briefly flag significant risks or conflicts rather than silently overriding that choice.

## Verification

- Run the smallest relevant checks. For backend changes use `npm run typecheck`; use `npm run build` when source, imports, or startup may affect the production build.
- Verify new behavior and important failures manually, using isolated temporary data rather than real runtime files. Do not add automated tests or testing dependencies.
- Documentation-only changes need document/link review, not application builds.
- Report what was checked, what failed, and what remains unverified. Never claim checks were run when they were not.

## Documentation and communication

- Keep `README.md` accurate for setup and current behavior; update only task documents affected by the change.
- Keep planned, implemented, and verified work distinct. Do not copy detailed task instructions into this file.
- Explain changes briefly: what changed, why, and how it was verified. Avoid long summaries and unrelated recommendations.
