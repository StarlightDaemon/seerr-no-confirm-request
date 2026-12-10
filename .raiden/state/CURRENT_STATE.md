# Current State

## What This Repo Is

Seerr No-Confirm Request (formerly Seerr Quick Request): a Violentmonkey userscript (`seerr-no-confirm-request.user.js`) that adds one-click movie and series requests to Seerr. Scope is limited to that one feature.

## Status

- See CHANGELOG.md for version history and GitHub Releases for the published version.
- Target: Seerr 3.5.x. Local addresses match on any port. Other domains can use Custom @match. The script checks for Seerr page settings before querying the same-origin API.
- Release channel: GitHub releases (repository StarlightDaemon/seerr-no-confirm-request). `@updateURL` and `@downloadURL` point at the `latest` release asset `seerr-no-confirm-request.user.js`. Releases attach only `seerr-no-confirm-request.user.js`.
- Tests: run the mock suite with `npm test`. CI also checks syntax and version consistency.
- Live acceptance: on 2026-12-03 the operator confirmed v0.3.2 was installed, running, and working on local Seerr in Firefox with Violentmonkey. Individual scenarios were not reported. Earlier coverage: movie one-click verified by the operator on 0.1.0 (admin account), including no duplicate on repeat clicks and the native TV dialog preserved. On 2026-11-24 the operator ran the LOOP-001 live checklist and reported the tool works as expected (per-test results not itemised), as recorded in LOOP-001. See LOOP-003 for the upstream compatibility trigger.
- Pending (2026-12-09): branch `claude/authfix` prepares 0.3.3 (logged-out 403 handling, 36 mock tests). Awaiting PR, CI and operator approval to merge, since the merge changes the userscript.
