# Work Log

## 2026-11-23

- Repository bootstrapped from the verified 0.2.0 source bundle. RAIDEN Edict 2.1.0 installed with the updater (plan: up to date). CI workflow added.
- Pushed main (af3db92), CI passed, tagged v0.2.0 and published GitHub release v0.2.0 with seerr-quick-request.user.js attached.
- Renamed the GitHub repository to seerr-no-confirm-request; local workspace E:\SQR becomes E:\SNCR. Userscript metadata left as released (LOOP-004).
- Renamed the userscript and cut v0.2.1 (see DECISIONS.md).
- Renamed the internal ids and cut v0.2.2 (0.2.1 left published as is).
- Bumped jsdom to 31.0.1 (test-only) and added the LOOP-001 live acceptance checklist under docs/.
- Deleted the v0.2.0 and v0.2.1 releases (tags kept) and removed the legacy asset from v0.2.2; closed LOOP-004.
- Removed the hard-coded origin, reorganised the README, moved the acceptance table to docs/ACCEPTANCE-TESTS.md; published v0.3.0.
- Fixed the v0.3.0 release notes, where an unquoted `@match` had mentioned an unrelated GitHub user; README copy-paste install now uses the raw GitHub link and the old script name was removed from it.
- Closed LOOP-002 (no branch protection). Open at end of day: LOOP-001 (live tests, operator) and LOOP-003 (Seerr past 3.5.x, upstream).

## 2026-11-24

- Operator ran the LOOP-001 live acceptance checklist and reported the tool works as expected; closed LOOP-001. Open: LOOP-003 (Seerr past 3.5.x, upstream).
- Full repository audit: no secrets, credentials or vulnerabilities found (history, files, code, CI, dependencies, GitHub settings). Low findings fixed: LAN address removed from the CHANGELOG, `permissions: contents: read` added to CI. Deleted the v0.2.2 release at the operator's request because its asset carried the private LAN address (tag kept, so the address remains in git history).

## 2026-12-03

- Workspace moved from Windows to construct-linux. CHANGELOG 0.3.0 entry now notes the later v0.2.2 release deletion (v0.3.0 is the only published release).

## 2026-12-16

- Operator reported the script appearing on almost every homelab page. Cause: 0.3.2 matched every port on local addresses. 0.3.3 requires port 5055 (README explains Custom @match for other ports, proxies and domains); address test rewritten.
