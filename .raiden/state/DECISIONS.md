# Decisions

## 2026-11-23 - Direct same-origin POST to /api/v1/request (Approach B)

Chosen over auto-confirming the native dialog. AdvancedRequester loads defaults and override rules asynchronously with no observable readiness signal, so auto-confirm could submit stale overrides. Server-side resolution avoids that.

## 2026-11-23 - Card state via per-title CSS rules

Card state is shown with per-title CSS rules rather than React internals.

## 2026-11-23 - Series one-click limited to 5 aired seasons or fewer

Above that, on a lookup failure, or with no aired seasons, the native dialog opens.

## 2026-11-23 - Version guard

The script stands down outside Seerr 3.5.x.

## 2026-11-23 - Auto-update channel

Auto-update uses the latest-release asset.

## 2026-11-23 - Public repository, MIT license

The repository is public on GitHub under the MIT license (`LICENSE`). Since 0.3.1 the userscript also carries the notice.

## 2026-11-23 - Scope

Scope is limited to the one-click request feature (operator direction).

## 2026-11-23 - Rename to Seerr No-Confirm Request

The project is renamed Seerr No-Confirm Request (operator direction). GitHub repository is now StarlightDaemon/seerr-no-confirm-request (GitHub redirects the old URLs), the workspace is E:\SNCR and the checkout is E:\SNCR\development\seerr-no-confirm-request-source. The userscript's own name, namespace, file name and update URLs still use the old name in v0.2.0; changing them affects Violentmonkey update continuity and is held for a separate decision (see OPEN_LOOPS). Since 2026-12-03 the workspace is `/home/construct-dev/development/Seerr-No-Confirm-Request` on construct-linux. The namespace was changed later, in 0.3.2 (see 2026-12-03).

## 2026-11-23 - Userscript renamed in 0.2.1

New @name, file name and update URLs. @namespace is unchanged (until 0.3.2; see 2026-12-03). Releases keep a second asset named seerr-quick-request.user.js (identical bytes) because 0.2.0 installs ask for that name. Internal DOM ids and the sessionStorage key still used seerr-quick-request in 0.2.1; 0.2.2 renamed them to seerr-no-confirm-request (the tests assert the new ids).

## 2026-11-23 - Legacy asset and old releases retired

Operator direction: delete the v0.2.0 and v0.2.1 GitHub releases and remove the legacy `seerr-quick-request.user.js` asset from v0.2.2. Git tags v0.2.0 to v0.2.2 are kept. Consequence: an install from 0.2.0 or earlier stops receiving updates (its update URL now returns 404) and must be reinstalled from the new URL. Releases from now on attach only `seerr-no-confirm-request.user.js`.

## 2026-11-23 - No hard-coded origin (0.3.0)

Removed `CONFIG.origin` and the origin check. `@match` ships as the placeholder `http://localhost:5055/*` (Seerr's default port) and users set their own address with the userscript manager's Custom @match override, which survives updates (edits to the script do not). A broad `@match` was rejected: it would run on every site and call `/api/v1/status` on each. The `/api/v1/status` version guard remains the check that the page really is a supported Seerr. Old Git history still contains the author's private LAN address; history was not rewritten.

## 2026-11-23 - No branch protection on main

Operator decision (closes LOOP-002): leave `main` unprotected. Sole collaborator, no forks, no outside write access. Revisit if collaborators are added.

## 2026-11-23 - Naming rationale

The name Seerr Quick Request scored lowest in a conflict review against existing tooling (0/10), and its acronym, SQR, 1/10. Seerr No-Confirm Request is the current top choice. It also says what the script does: it removes the confirmation dialog.

## 2026-12-03 - Recognize local Seerr on any port

Supersedes the 0.3.0 localhost placeholder. Use local URL patterns and inspect the opened document for Seerr public settings before checking its API version. Custom domains can opt in with a manager override. No network discovery or per-install IP belongs in the public script.

## 2026-12-03 - Userscript namespace set to the project URL (0.3.2)

`@namespace` changed from `skynet.homelab` to `https://github.com/StarlightDaemon/seerr-no-confirm-request`, the public project URL (PR #3, released as v0.3.2). Userscript managers identify a script by its name and namespace, so an existing install may show up as a second copy rather than updating in place. The CHANGELOG tells users to keep one enabled copy and check its Custom @match. Supersedes "@namespace unchanged/kept" in the 0.2.1 entries and LOOP-004.

## 2026-12-16 - Limit default local matching to port 5055

Narrows the 2026-12-03 rule. Matching every port on every local address made the script load, and show as active in Violentmonkey, on nearly every homelab page, although it exited at once on non-Seerr pages. The default rules now keep the same local host patterns but require port 5055, Seerr's default. Installs on another port, behind a reverse proxy or on a domain add their address with Custom @match. The in-page check for Seerr settings stays as a second guard.
