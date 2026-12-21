# Task 0: Create the project folder structure

## Goal

Prepare the project root and all required folders without creating files or implementing functionality.

## Dependencies

None.

## Implementation steps

### 1. Establish the project root

- Use `ecommerce-api` as the root for source code, tests, package configuration and documentation. Run later package commands from this directory, not its parent.
- If the directory already exists, reuse it. Do not delete or recreate existing work merely to reproduce the structure.
- Do not initialize a package or add source files yet; this task establishes locations only.

### 2. Create the application and test folders

Create any missing directories shown below. Leave new application directories empty until the task that owns their implementation.

```text
ecommerce-api/
├── src/
│   ├── config/
│   ├── errors/
│   ├── models/
│   ├── dtos/
│   ├── controllers/
│   ├── routes/
│   ├── middleware/
│   ├── services/
│   ├── repositories/
│   ├── storage/
│   └── data/
├── docs/
└── tests/
```

Each directory has a specific responsibility:

| Directory | Responsibility |
|---|---|
| `src/config` | Read and validate startup configuration. |
| `src/errors` | Define application errors shared across layers. |
| `src/models` | Define domain data and persisted-data conversions. |
| `src/dtos` | Define HTTP inputs, input validation and public response conversion. |
| `src/controllers` | Translate HTTP requests into service calls and send responses. |
| `src/routes` | Declare all endpoint paths and middleware order. |
| `src/middleware` | Handle authentication, authorization and HTTP errors. |
| `src/services` | Enforce use-case rules and provide password/token operations. |
| `src/repositories` | Load and update entity collections through the storage interface. |
| `src/storage` | Read JSON and coordinate safe filesystem updates. |
| `src/data` | Hold private runtime JSON files; never serve this directory publicly. |
| `tests` | Hold automated tests and their temporary-data setup. |
| `docs` | Hold implementation guides, research and presentation materials. |

Keep all directory names lowercase. Later TypeScript file names can use the PascalCase names specified in their tasks; directory casing must still match exactly on case-sensitive systems.

### 3. Preserve the existing documentation

- If documentation is outside the root, move the existing `docs` directory into it without losing its contents.
- If documentation is already in place, leave it there; do not create a nested `docs/docs` directory or replace existing files.
- Preserve the `implementation`, `research` and `presentation` subdirectories and their relative links.

### 4. Reserve the optional script location

- Create an empty root-level `scripts` directory only if you intend to implement [Task 10](Task_10.md).
- Keep provisioning scripts outside `src` because they are explicitly invoked setup tools, not normal API startup behavior.
- Do not add a seed script or credentials during this task.

Do not initialize the package, install dependencies, create files or run verification commands in this task. Package initialization and configuration belong to Task 1.

## Completion criteria

- [ ] Required directories exist, and existing project contents are preserved.
- [ ] Documentation is under the project root.
- [ ] No package, application or credential files were introduced by this task.

Next: [Task 1: Initialize the API project](Task_1.md).
