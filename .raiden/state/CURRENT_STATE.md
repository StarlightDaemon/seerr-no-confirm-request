# Current State

## What This Repo Is

Seerr No-Confirm Request (formerly Seerr Quick Request): a Violentmonkey userscript (`seerr-no-confirm-request.user.js`) that adds one-click movie and series requests to Seerr. Scope is limited to that one feature.

## Status

- Published version: v0.3.0, released on 2026-11-23. See CHANGELOG.md for development changes.
- Target: Seerr 3.5.x on any address. No origin is hard-coded: `@match` is the placeholder `http://localhost:5055/*` and each user sets their server under Custom match in their userscript manager.
- Release channel: GitHub releases (repository StarlightDaemon/seerr-no-confirm-request). `@updateURL` and `@downloadURL` point at the `latest` release asset `seerr-no-confirm-request.user.js`. The only published release is v0.3.0 (the v0.2.0, v0.2.1 and v0.2.2 releases were deleted; their git tags remain). Releases attach only `seerr-no-confirm-request.user.js`.
- Tests: run the mock suite with `npm test`. CI also checks syntax and version consistency.
- Live acceptance: movie one-click verified by the operator on 0.1.0 (admin account), including no duplicate on repeat clicks and the native TV dialog preserved. On 2026-11-24 the operator ran the LOOP-001 live checklist and reported the tool works as expected (per-test results not itemised), as recorded in LOOP-001. See LOOP-003 for the upstream compatibility trigger.