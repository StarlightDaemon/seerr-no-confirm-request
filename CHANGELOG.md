# Changelog

## 0.3.4 — 2026-12-19

- Check that season data belongs to the selected series and reject redirected lookups. Unverified results open Seerr's dialog.
- Shift+Click while counting seasons cancels the pending lookup for that title. Requests already sent are unaffected.
- Restore the button and explain how to retry if the browser blocks cookie access.
- Show a session-expired notice for Seerr's logged-out 403 response. Other refusals display Seerr's reason.
- Clear the native click marker even when the fallback click does not reach the script.
- Expand regression coverage and check both lockfile versions in CI.
- Verify release tags against main and publish the tested userscript through GitHub Actions.

## 0.3.3 — 2026-12-16

- Match local addresses only on Seerr's default port 5055. Since 0.3.2 the script loaded on almost every homelab page (any port on any local address), even though it did nothing there. If your Seerr uses another port, a reverse proxy or a domain, add it under the script's **Settings → Custom @match**.

## 0.3.2 — 2026-12-03

- Automatically recognize local Seerr on any port. Other local pages receive no API requests unless they contain the expected Seerr settings.
- Use the public project URL as the userscript namespace. When migrating, keep one enabled copy and verify its Custom @match for your Seerr address.

## 0.3.1 — 2026-12-03

- Invalid season data opens the native dialog. If a card changes during lookup, the dialog opens only for the originally selected title.
- Requests carrying the CSRF header stay on the same origin and reject redirects. The admin diagnostic prints only selected fields.
- The standalone userscript includes its MIT notice. Development setup and acceptance records have been updated.

## 0.3.0 — 2026-11-23

- **No hard-coded server address.** The script no longer has an origin setting or the author's address in `@match`. It ships with Seerr's default `http://localhost:5055/*` as a placeholder, and you set your own server under the script's **Settings > Custom @match** in your userscript manager. That override survives updates. **After updating from 0.2.x you must set Custom @match once**, or the script will not run on your server.
- Install by copy-paste is documented for browsers or add-ons that intercept `.user.js` links, and the README is reorganised.
- Release housekeeping: the v0.2.0 and v0.2.1 GitHub releases were deleted (git tags kept) and the legacy `seerr-quick-request.user.js` asset was removed from v0.2.2. Installs from 0.2.0 or earlier no longer update; delete them and reinstall from the new URL. The v0.2.2 release itself was deleted later, on 2026-11-24 (git tag kept), so v0.3.0 was then the only published release. Dev dependency `jsdom` bumped to 31.

## 0.2.2 — 2026-11-23

- Finished the rename: the toast container id, style id and sessionStorage key now use the new name (`seerr-no-confirm-request-*`). No behaviour change; the one visible effect is that the once-per-session paused notice can show once more after updating.
- As in 0.2.1, this release also carries a copy named `seerr-quick-request.user.js` for installs that still use the old update URL.

## 0.2.1 — 2026-11-23

- Renamed the project to Seerr No-Confirm Request: new `@name`, repository (StarlightDaemon/seerr-no-confirm-request), script file name (`seerr-no-confirm-request.user.js`) and update URLs. `@namespace` is unchanged. No behaviour change. Reason: the old name scored lowest in a conflict review against existing tooling (0/10), and its acronym, SQR, 1/10.
- Releases also carry a copy named `seerr-quick-request.user.js` so installs of 0.2.0 and earlier, whose update URL uses the old file name, receive this update.

## 0.2.0 — 2026-11-23

- One-click series: all aired seasons (specials and unaired seasons excluded) when there are 5 or fewer (`CONFIG.tv.maxSeasons`). Larger series, series with no aired seasons, or a failed season lookup open the native season dialog.
- Version guard: one `GET /api/v1/status` per page load; outside `CONFIG.testedVersion` (3.5.x), or if the check fails, the script stands down and shows one notice per session.
- Series 202 ("no seasons available") is shown as already requested or available.
- Probe reports Sonarr defaults, TV quotas, TV permissions and TV override-rule counts.
- Update metadata: `@updateURL`/`@downloadURL` point at the latest GitHub release asset; `@homepageURL`/`@supportURL` added.
- Mock tests: 21 cases covering movies, series, guard and passthrough.

## 0.1.1 — 2026-11-23

- Fix: repeat clicks on an already-requested card stacked one toast per click. Identical toasts now collapse into one with a repeat count (×N), and at most 4 toasts show at once.
- Live check on 0.1.0 (operator, user 1/admin), which led to this fix: one-click request approved; repeat clicks sent no further requests; TV still opens the native season dialog.

## 0.1.0 — 2026-11-23

- First prototype (Approach B: direct same-origin `POST /api/v1/request`).
- One-click movie requests from poster cards; Shift/Ctrl/Alt/Meta-click and non-movie cards fall through to native Seerr.
- In-flight and post-request guards; CSS-only card state; toasts for 201/409/401/403/other.
- CSRF header forwarding when Seerr's CSRF protection is on.
- Targets Seerr v3.5.2 (the author's homelab address was hard-coded in this release).
- Verified only against a mock DOM (jsdom); live acceptance testing pending.
