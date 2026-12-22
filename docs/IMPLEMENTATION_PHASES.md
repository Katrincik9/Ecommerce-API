# Implementation Phases

## Current Progress

**Completed:** Task 0 — Project structure; Task 1 — API foundation; Task 2 — Models and persisted data; Task 3 — Storage adapter; Task 4 — Entity repositories.

**Next:** Task 5 — DTOs and request validation.

See [Project Overview](PROJECT_OVERVIEW.md) for requirements, [Architecture](ARCHITECTURE.md) for technical design, and individual task files for implementation details.

## Task Checklist

| Task | Dependencies | Status |
|---|---|---|
| [0. Project structure](implementation/Task_0.md) | — | ✅ Done |
| [1. API foundation](implementation/Task_1.md) | 0 | ✅ Done |
| [2. Models and persisted data](implementation/Task_2.md) | 1 | ✅ Done |
| [3. Storage adapter](implementation/Task_3.md) | 1 | ✅ Done |
| [4. Entity repositories](implementation/Task_4.md) | 2, 3 | ✅ Done |
| [5. DTOs and request validation](implementation/Task_5.md) | 2 | Not started |
| [6. Password and token services](implementation/Task_6.md) | 1, 2 | Not started |
| [7. Login and authentication](implementation/Task_7.md) | 4, 5, 6 | Not started |
| [8. Catalogue and admin settings](implementation/Task_8.md) | 7 | Not started |
| [9. Personal carts](implementation/Task_9.md) | 7 | Not started |
| [10. User provisioning script](implementation/Task_10.md) | 4, 6 | Optional |
| [11. Integration and handoff](implementation/Task_11.md) | 8, 9; valid users | Not started |

Tasks may be implemented independently when their dependencies are satisfied. Task 10 is optional if valid users are provisioned another way.

## Verification

A task is **Done** only when its required implementation and verification are complete. Existing code alone does not prove successful verification. Use typecheck, production builds and manual behavioral checks; automated tests are not required.

**Task 1 — Verified on 2026-12-21:**

- [x] TypeScript typecheck
- [x] Production build
- [x] Development and production startup, HTTP checks and listener cleanup
- [x] Invalid configuration handling for both startup commands

Detailed evidence is recorded in [Task 1](implementation/Task_1.md#verification-results).

**Task 3 — Verified on 2026-12-21:**

- [x] TypeScript typecheck
- [x] Production build

Detailed evidence is recorded in [Task 3](implementation/Task_3.md#verification-results).

**Task 4 — Verified on 2026-12-22:**

- [x] TypeScript typecheck
- [x] Production build
- [x] Isolated manual repository checks, including validation, concurrent cart updates and persistence after adapter recreation

Detailed evidence is recorded in [Task 4](implementation/Task_4.md#verification-results).

Update task statuses only after checking actual repository behavior. Record unresolved problems in the relevant task document.

Do not implement unrelated functionality or move to future tasks merely because their requirements are documented.