# Implementation Phases

## Current Progress

**Completed:** Tasks 0–5.

**In progress:**

- Task 6 — Remaining verification.
- Task 7 — Authentication wired; remaining features and HTTP verification pending.
- Task 8 — Logout documentation pending.

**Next:** Finish Tasks 6 and 8, implement Tasks 9–10, then complete Task 7 and proceed to Task 11.

See [Project Overview](PROJECT_OVERVIEW.md) for requirements, [Architecture](ARCHITECTURE.md) for technical design, and individual task files for implementation details.

## Task Checklist

| Task | Dependencies | Status |
|---|---|---|
| [0. Project structure](implementation/Task_0.md) | — | ✅ Done |
| [1. API foundation](implementation/Task_1.md) | 0 | ✅ Done |
| [2. Models and persisted data](implementation/Task_2.md) | 1 | ✅ Done |
| [3. Storage adapter](implementation/Task_3.md) | 1 | ✅ Done |
| [4. Entity repositories](implementation/Task_4.md) | 2, 3 | ✅ Done |
| [5. DTOs and request validation](implementation/Task_5.md) | 2 | ✅ Done |
| [6. Password and token services](implementation/Task_6.md) | 1, 2 | In progress |
| [7. Create and wire all API routes](implementation/Task_7.md) | 8, 9, 10 | In progress |
| [8. Login and authentication](implementation/Task_8.md) | 4, 5, 6 | In progress |
| [9. Catalogue and admin settings](implementation/Task_9.md) | 8 | Not started |
| [10. Personal carts](implementation/Task_10.md) | 8 | Not started |
| [11. Integration and handoff](implementation/Task_11.md) | 7; valid users | Not started |

Tasks may be implemented independently when their dependencies are satisfied.

Tasks 8–10 cover feature components. Task 7 owns route wiring and HTTP verification after those components are available; dependencies determine execution order, not task numbers. Task 11 covers end-to-end verification, restart persistence and handoff.

## Verification

- Mark a task **Done** only after its required implementation and verification are complete.
- Use typecheck, production builds and manual behavioral checks; automated tests are not required.
- Keep detailed implementation notes, verification evidence and unresolved issues in the relevant task document.
- Update statuses only after checking actual repository behavior.

Do not implement unrelated functionality or move to future tasks merely because their requirements are documented.
