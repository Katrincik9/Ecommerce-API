# Task 10: Optional user-provisioning script

## Goal

Optionally automate preparation of pre-registered users with correctly hashed passwords.

## Dependencies

[Task 4](Task_4.md) and [Task 6](Task_6.md).

## Optional files

- `scripts/seedUsers.ts`
- A package script to run it.

## Implementation steps

### 1. Decide whether provisioning is needed

- Inspect the setup procedure, not users' private data in logs. If a valid users file has already been provisioned, skip this optional task.
- The API must consume valid pre-provisioned users without requiring the script to exist.
- If implementing it, add `scripts/seedUsers.ts` and an explicitly invoked package command such as `seed:users`. Keep it out of `dev`, `start` and normal application imports.

### 2. Receive credentials through a protected setup channel

- Choose and document a local protected input mechanism, such as a no-echo interactive prompt or a deployment secret-injection mechanism.
- Do not put initial passwords in source, package scripts, command-line arguments, committed environment files or example request logs. Command-line values can appear in history and process listings.
- If using environment variables from a protected setup system, document that environment access must also be restricted and clear temporary setup inputs afterward.
- Validate required inputs without printing their values. Do not substitute example/default passwords when an input is missing.

### 3. Reuse the password service

- Construct `PasswordHashService` and await hashing for every supplied password.
- Store only the resulting supported scrypt encoding in each user's `passwordHash`.
- Do not reproduce the scrypt parameters, invent another encoding or use a synchronous shortcut in the script.
- If any hash operation fails, abort before writing the users file. Report failure without exposing the password or generated hash.

### 4. Prepare regular and administrator users

- Generate unique server-controlled IDs and assign roles explicitly: at least one `user` and one `admin`.
- Apply the same email normalization/matching policy used by login and `UserRepository`.
- Reject duplicate normalized emails or IDs in the proposed dataset before persistence.
- Role selection belongs to this trusted setup operation; do not expose it through a public API endpoint.

### 5. Validate the generated records

- Pass each record through user model conversion and convert it to its persisted representation.
- Validate the array-level invariants expected by `UserRepository`; individual valid records can still form an invalid duplicate collection.
- Optionally verify generated hashes against their in-memory inputs before committing, without logging either value.
- Serialize the complete validated dataset before opening the destination for writing.

### 6. Refuse existing files without a check-then-write race

- Refuse to overwrite any existing users file, including an empty placeholder. Tell the operator that existing data requires a deliberate separately managed provisioning/migration procedure.
- Use exclusive creation (`wx` or equivalent), not only an existence check followed by a normal write: another process could create the file between those operations.
- Coordinate first-time provisioning while the API is stopped. This is setup, not an ordinary repository replacement or merge.
- If this script creates a file and writing fails, clean up only that newly created file when safe and report failure. Never delete or replace a file that existed before this invocation.
- Exit with failure on duplicate/existing-file/write errors. A partial write is not a successful provisioning run.

### 7. Document invocation and handoff

- Document the package command, configured data-directory resolution, required setup input names/channel and the refusal-to-overwrite behavior.
- Explain the ordering: provision users before starting the API, and do not create a placeholder users file first if this script uses exclusive creation.
- Print only a non-sensitive success summary, such as the number of users created. Do not print passwords, hashes or tokens.
- Explain how operators obtain their own securely supplied initial credentials and confirm login without committing them to the README.

## Verification procedure

- Provision into a fresh temporary directory and validate the generated records through `UserRepository`.
- Start a test app against that directory, log in with the supplied test inputs, and confirm only the administrator can change settings.
- Invoke provisioning again and assert explicit failure with the existing file unchanged.
- Test duplicate input and a write failure; neither may produce a success exit or erase existing data.
- Confirm normal API startup never invokes the script and also works with independently prepared valid user records.

## Acceptance checks

- [ ] Generated users can log in and admin access is assigned correctly.
- [ ] JSON contains hashes, not plaintext passwords.
- [ ] Re-running the script does not silently erase or replace existing users.
- [ ] The API works without this script when valid user data already exists.

Next: [Task 11: Integrate, verify and document](Task_11.md).
