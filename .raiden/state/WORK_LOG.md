# Work Log

## 2026-11-23

- Repository bootstrapped from the verified 0.2.0 source bundle. RAIDEN Edict installed with the updater (version: `.raiden/instance/metadata.json`) (plan: up to date). CI workflow added.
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

- Workspace moved from Windows to construct-linux. CHANGELOG 0.3.0 entry now notes the later v0.2.2 release deletion (v0.3.0 was then the only published release).
- Repository audit and maintenance (Codex, delegated read-only reviews): all ten findings addressed in PR #2 (merged at 3cc5f89). Hardened one-click requests and diagnostics, pinned CI actions, 25 mock tests. Released v0.3.1.
- Local matching and namespace (Codex): PR #3 (merged at a464dd5). Local Seerr is recognized on any port, other local pages get no API calls unless they carry Seerr's page settings, and `@namespace` is the public project URL (DECISIONS 2026-12-03). 27 mock tests. Released v0.3.2.
- Operator confirmed v0.3.2 working on local Seerr in Firefox with Violentmonkey; recorded in README and CURRENT_STATE (PR #4, merged at 7dc8509).

## 2026-12-09

- Full repository audit (Claude, read-only; report in the workspace at `docs/AUDIT-2026-12-09-full-review.md`). Main finding: Seerr 3.5 answers logged-out API calls with a 403 from its login check, so the script showed "not permitted" instead of "session expired". The original fix and regression tests were prepared on `claude/authfix`.
- Records pass (branch `claude/records`): stale release wording, missing namespace decision, work log entries, README and checklist wording.

## 2026-12-16

- Operator reported the script appearing on almost every homelab page. Cause: 0.3.2 matched every port on local addresses. 0.3.3 requires port 5055 (README explains Custom @match for other ports, proxies and domains); address test rewritten.

## 2026-12-19

- Integrated the authentication, native click cleanup and documentation branches with the series lookup and cookie fixes in the local 0.3.4 candidate. Kept the default port 5055 rules from 0.3.3.
- A regression test caught a late 403 clearing a newer lookup after Shift+Click. Rechecking cancellation after reading the error body fixed it. All 44 mock tests passed locally on Node 24. No publication or live testing.
- PR #5 passed its initial GitHub CI run. Added the operator-approved tag release job and dated the 0.3.4 changelog for release. The publication job runs separately from the read-only tests.
- Released v0.3.4 from 0841d9b through PR #5. Main and tag CI passed. The raw script and both release download URLs matched the tagged file.
- Checked v0.3.4 on Seerr 3.5.2 using Firefox ESR and Violentmonkey. One approved movie request, duplicate suppression, native dialogs, cancellation and reload behavior were verified. A signed-out series lookup returned 401. Updated the response documentation and recorded partial coverage in docs/ACCEPTANCE-TESTS.md. All 44 mock tests passed.
- Follow-up Firefox pass on 0.3.4 verified a single-season request, default Radarr and Sonarr routing, script disablement, version mismatch and logged-out 403 handling. The earlier movie became available. A collection detail page and a synthetic signed-out movie card provided partial coverage. The operator deferred alternate-address testing and has no approval-queue account. See docs/ACCEPTANCE-TESTS.md for individual limits.
- Verified the actual quality profiles and root folders in Radarr and Sonarr against the defaults selected by Seerr. Sonarr showed all six episode files. The Seerr availability indicator was still processing at the first downstream check. No configuration changes were made.
