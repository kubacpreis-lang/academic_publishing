# Comment-enabled NPI prototype

This worktree belongs to the local branch `archive/comments-enabled`. It restores
the complete comment-enabled application from the saved pre-lock components,
API, routing configuration and tests, alongside the current article, figures,
video, About/Papers pages and navigation.

The locked publishing version remains in `C:\Dev\Publishing_prototype` on
`design/shadcn-refresh`. This worktree is independent of its source files,
dependencies, build output and local database. The prepared GitHub Pages
workflow and static-only files are excluded from this archive.

## Run

From this directory:

```powershell
npm ci
npm run build
npm run start -- --hostname 127.0.0.1 --port 3001
```

Open http://localhost:3001. The archive's Playwright configuration uses that same
port. For development, use `npm run dev -- --port 3001`.

Public comments, Researcher paragraph comments and replies are enabled through
`/api/comments`. Comments persist in this worktree's own `data/comments.db`.
An SQLite backup of the original two-record demonstration thread was restored
without modifying the locked version's database. Keep database files private;
they are ignored by Git.

## Checks

```powershell
npm run typecheck
npm test
npm run build
npx playwright test
```

The tested Next.js 16.4.6 and minimatch security patches are retained instead of
restoring the older vulnerable dependency versions. Original form behavior,
threading, comment counts and viewport-following margin discussions are restored.

## Git status

This version is preserved on `archive/comments-enabled`, separately from the
locked publishing version. Pushing this branch stores its source on GitHub;
this worktree contains no publishing workflow and is not the public deployment.
Use `git status` to inspect local changes and `git log -1` to see the saved
revision. The private SQLite database remains local and is excluded from Git.
