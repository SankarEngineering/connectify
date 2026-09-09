# Release hygiene

Work for the org-collaboration MVP happens on branch `mvp/org-collaboration`, not on `main`.

## When to commit

Commit a snapshot only when both of these succeed:

```bash
./gradlew bootJar
```

```bash
cd frontend/connectify
bun run build
```

That is a **usable version**: auth, workspaces, public channels, SPA shell, a JAR under `build/libs/`, and frontend `dist` at `frontend/connectify/apps/web/dist`. Do not commit a broken build.

Build artifacts stay untracked (Gradle `build/`, Vite `dist/`). Do not force-add them.

## Tags

For each usable milestone, create an **annotated** SemVer tag `vMAJOR.MINOR.PATCH` (for example `v1.1.0`). Do not tag failed builds.

```bash
git tag -a v1.1.0 -m "Short description of what is usable"
```

Keep tags local until someone explicitly asks to push.

## Secrets

Never commit `.env`, `src/main/resources/application-dev.yml`, credentials, or private keys. `.env.example` and profile YAML that only reference `${ENV_VARS}` are fine.
