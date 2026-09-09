# Connectify

Internal collaboration (Slack-like): workspaces, channels, messages, session auth.

**Design docs:** [docs/README.md](docs/README.md). **HTML viewer:** [docs/index.html](docs/index.html) (serve `docs/` with `python3 -m http.server 8000`). **API contract:** [docs/api-contract.md](docs/api-contract.md). **SPA:** [docs/frontend.md](docs/frontend.md).

Quick local run: [docs/local-run.md](docs/local-run.md) (`./scripts/setup-local.sh`). Details: [docs/deployment.md](docs/deployment.md). Env names: [docs/env.md](docs/env.md) (`VITE_API_URL`, `VITE_BACKEND_URL`).

## Screenshots

Captured from the running SPA (`http://localhost:3000`) and the docs HTML viewer. Same gallery: [docs/README.md](docs/README.md#screenshots).

**Login** — `/login` email/password sign-in. Social buttons are disabled placeholders.

![Login](docs/screenshots/login.png)

**Signup** — `/signup` display name, email, and password.

![Signup](docs/screenshots/signup.png)

**Verify email** — after signup, 6-digit code step (`AuthPage` verify form).

![Verify email](docs/screenshots/verify-email.png)

**Workspace gate** — first-run create-workspace screen when the signed-in user has no orgs.

![Workspace gate](docs/screenshots/workspace-gate.png)

**App shell** — sidebar, `#general` transcript, composer, and members pane.

![App shell with #general](docs/screenshots/shell-general.png)

**Create channel** — dialog from the Channels `+` control.

![Create channel dialog](docs/screenshots/create-channel.png)

**Members pane** — workspace members on the right of the shell.

![Members pane](docs/screenshots/members.png)

**Direct message** — 1:1 conversation in the same three-pane shell.

![Direct message](docs/screenshots/dm.png)

**Group conversation** — ad-hoc group (Launch crew) in the shell.

![Group conversation](docs/screenshots/group.png)

**Docs viewer** — `docs/index.html` on Architecture.

![Docs architecture](docs/screenshots/docs-architecture.png)

**Docs ERD** — same viewer on the entity-relationship diagram.

![Docs ERD](docs/screenshots/docs-erd.png)
