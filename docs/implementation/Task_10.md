# Task 10: Optional user-provisioning script

## Goal

If needed, create the initial regular and administrator users with hashed passwords. Skip this task when valid users are already provisioned.

## Dependencies

[Task 4](Task_4.md) and [Task 6](Task_6.md).

## Optional files

- `scripts/seedUsers.ts`
- A package script to run it.

## Implementation steps

### 1. Add an explicit setup command and protected inputs

- Only if needed, add `scripts/seedUsers.ts` and a package command such as `seed:users`. Never invoke it from normal API startup.
- Choose and document one protected credential-input channel, such as a no-echo prompt or deployment secret injection.
- Validate required inputs without printing them or inventing defaults. Keep passwords out of source, command-line arguments and committed files.

**Why:** Initial accounts need a deliberate setup operation, not a public registration endpoint or automatic startup side effect.

### 2. Build valid users with the existing password service

- Prepare at least one `user` and one `admin` with generated unique IDs and explicitly assigned roles.
- Follow the existing email policy and reject duplicate IDs or matching emails.
- Hash each password through `PasswordHashService`; store only its supported encoding in `passwordHash`.
- Validate records with the existing user model conversion and collection rules. Prepare the complete serialized dataset before creating a file; abort if validation or hashing fails.

**Why:** Provisioned users must follow the same model, email and password rules as login.

### 3. Create the users file once and document the procedure

- Run while the API is stopped and use the configured data directory.
- Create `users.json` exclusively with `wx`. Refuse any existing file, including an empty placeholder; do not merge or overwrite accounts.
- If writing fails, report failure and clean up only the file created by this invocation when safe. Never remove a pre-existing file or hide cleanup failures.
- Print only a non-sensitive success summary. Document the command, input channel, data location, refusal-to-overwrite behavior and cleanup of temporary setup secrets in the README.
- Explain that independently provisioned valid users work without this script.

**Why:** Setup must not silently erase existing accounts, and operators need a repeatable, safe procedure.

## Scope and limits

- This is optional first-time setup, not user management, migration or password reset.
- Do not add dependencies, default credentials, a second hashing format or API endpoints for provisioning.
- Filesystem creation is a setup-only exception to ordinary storage updates, which deliberately do not create missing files.

## Verification procedure

- Provision into a fresh temporary directory and validate the generated records through `UserRepository`.
- Start the app against that directory, log in with the temporary credentials, and confirm only the administrator can change settings.
- Invoke provisioning again and assert explicit failure with the existing file unchanged.
- Manually check duplicate input and a write failure using isolated data; neither may produce a success exit or erase existing data.
- Confirm normal API startup never invokes the script and also works with independently prepared valid user records.
- Run `npm run typecheck` and `npm run build`; ensure the script is included in type-checking if it is added.

## Acceptance checks

- [ ] Generated users can log in and admin access is assigned correctly.
- [ ] JSON contains hashes, not plaintext passwords.
- [ ] Re-running the script does not silently erase or replace existing users.
- [ ] The API works without this script when valid user data already exists.

Next: [Task 11: Integrate, verify and document](Task_11.md).
