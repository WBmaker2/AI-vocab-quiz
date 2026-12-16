# Deployment Policy

> Current operating baseline: [`docs/OPERATIONS.md`](OPERATIONS.md).

## Canonical Deployment Target

This project uses **Firebase Hosting** (`talking-vocab-quiz`) as the default and primary deployment platform.

- Primary live URL: <https://talking-vocab-quiz.web.app/>
- Firebase project: `talking-vocab-quiz`
- Hosting site: `talking-vocab-quiz`

Deploy the frontend with:

```bash
npx firebase deploy --only hosting --project talking-vocab-quiz --non-interactive
```

The Firebase Hosting predeploy hook runs `npm run build:firebase`, which builds
the app with `VITE_FIREBASE_AUTH_DOMAIN=talking-vocab-quiz.web.app` so Google
sign-in uses the same hosting origin.

Vercel (`https://talking-vacab-quiz.vercel.app`) is kept only as a legacy/backup
path. Do not deploy new releases to Vercel unless the project owner explicitly
asks for it.

## Git Workflow

For normal project updates, use this order:

1. Make the code change
2. Add the user-visible update to `src/constants/app.js`
3. Add or update the dated note in `docs/changes/`
4. Run `npm test`, `npm run lint`, `npm run test:rules`, `npm run test:activities`, `npm run build`, `npm run test:smoke`, and `npm audit --omit=dev`
5. Commit the change to Git
6. Push to the remote repository
7. Deploy to Firebase Hosting (`https://talking-vocab-quiz.web.app/`)
8. If Firestore rules changed, deploy them separately with `npx firebase deploy --only firestore:rules --project talking-vocab-quiz --non-interactive`

## Mandatory Release Record

Every meaningful app improvement must be recorded before deployment:

- The small in-app `업데이트 내역` button reads `APP_UPDATES` from
  `src/constants/app.js`.
- The first entry is the visible current version and must include the actual
  improvement date.
- Cross-cutting releases also need a durable dated note in `docs/changes/`
  so a future project session can recover architecture, migration, and
  verification decisions.

Do not deploy a meaningful behavior change if these records are missing.

## Required CI Gates

- `unit-build-smoke`: production dependency audit, unit tests, one build,
  Chromium installation, and browser smoke.
- `static-checks`: ESLint with zero warnings.
- `game-smoke`: activity component smoke checks.
- `firestore-rules`: Firestore emulator rules tests in a separate required
  job.

## Firebase Hosting-First Rule

When implementing or refactoring:

- Keep the app compatible with Firebase Hosting static SPA deployment (`dist` + rewrite to `/index.html`)
- Do not add host-specific redirects, alternate static output folders, or Vercel-only deployment workarounds for new changes
- Verify the live release at `https://talking-vocab-quiz.web.app/` after deployment
- Update `docs/agent-memory.md` and `docs/OPERATIONS.md` if the deployment address or command changes

## Change in Policy

- 2026-12-16: The project owner explicitly designated `https://talking-vocab-quiz.web.app/` as the default deployment address. Firebase Hosting is now the primary target and Vercel is legacy/backup.
