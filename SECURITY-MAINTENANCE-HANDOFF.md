# Proof – Security maintenance handoff

## 2026-11-27 — Node and Chrome security updates

GitHub Pages deployed commit `96ebddf` from `main`. The commit adds `.nvmrc` with Node `24.22.3` and configures the Pages workflow to read it. The published site returned HTTP 200. [Pages run #21](https://github.com/jxrxn/proof/actions/runs/46019108794) · [Live site](https://jxrxn.github.io/proof/)

### Verification

- On Apple Silicon, `npm ci`, all 16 unit tests, and the production build passed on Node `24.22.3`. The local nvm default is now `24.22.3`, verified in a new login shell.
- The full E2E suite passed with Chrome for Testing `158.0.8127.88` via `CHROME` and again with the updated system Chrome `158.0.8127.89` via the default executable path. Both runs covered Create, Verify, and the UI copy assertions.
- On `verify/node-24.22.3`, GitHub resolved `.nvmrc` to `24.22.3` and passed `npm ci`, the unit tests, and the production build. The branch run appears red because its deploy job failed after the build passed. [Verification run #20](https://github.com/jxrxn/proof/actions/runs/46019034276)
- On `main`, GitHub confirmed Node `24.22.3` in the setup log. The build, Pages deployment, and separate CodeQL run passed. [Pages run #21](https://github.com/jxrxn/proof/actions/runs/46019108794)

### Maintenance notes

- The lockfile still resolves `puppeteer-core` to `25.16.0` and `@puppeteer/browsers` to `3.2.6`. E2E launches the executable specified by `CHROME` or, by default on this Mac, `/Applications/Google Chrome.app/Contents/MacOS/Google Chrome`. Dependency Watch tracks these versions and the actual Chrome executable.
- Local `main` still contains the unpublished folder-support commit `754bb77` and a working-copy copy of the two Node changes. The GitHub push came from a separate clone based on `origin/main`. Check the local and remote histories before the next push.

---

**2026-11-10**

## Status

Security maintenance completed. GitHub reports zero open Dependabot and CodeQL alerts.

## Changes

- Enabled GitHub security scanning, including Dependabot, CodeQL and secret scanning.
- Merged dependency security updates.
- Upgraded `puppeteer-core` from 24 to 25.16.0, eliminating the vulnerable transitive `extract-zip` dependency.
- Added `@types/node` for TypeScript compatibility.
- Updated outdated E2E assertions to match the current UI without removing privacy, accessibility or security checks.
- Clarified that File + .ots verification is recommended for large files.
- Removed obsolete `legacy/proof.html`, which loaded JavaScript from external sources, and its README reference.

## Verification

- `npm ci` – passed
- `npm audit` – 0 vulnerabilities
- `npm ls extract-zip` – empty
- `npm run build` – passed
- `npm run test:unit` – 16/16 passed
- `npm run e2e` – all checks passed
- GitHub Dependabot and CodeQL – 0 open alerts, confirmed after push

## Important notes

- Puppeteer 25 requires Node.js 22.12 or newer. Node 24.22.2 was used successfully.
- The E2E failures were caused by outdated assertions against changed interface copy, not observed failures in timestamp creation or verification.
- The lockfile was regenerated, updating additional transitive dependencies.
- The removed legacy page should not be restored without reviewing its external script dependencies.

## Follow-up

- Continue monitoring GitHub security alerts.

## Relevant commits

- `fdf3813` – Update Puppeteer security dependencies and E2E tests
- `0478292` – Remove obsolete legacy Proof page
