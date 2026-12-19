# Seerr No-Confirm Request

[![CI](https://github.com/StarlightDaemon/seerr-no-confirm-request/actions/workflows/ci.yml/badge.svg)](https://github.com/StarlightDaemon/seerr-no-confirm-request/actions/workflows/ci.yml)
[![Latest release](https://img.shields.io/github/v/release/StarlightDaemon/seerr-no-confirm-request)](https://github.com/StarlightDaemon/seerr-no-confirm-request/releases/latest)
[![License: MIT](https://img.shields.io/github/license/StarlightDaemon/seerr-no-confirm-request)](LICENSE)

A userscript for [Seerr](https://github.com/seerr-team/seerr). Click a poster's **Request** button once and the request goes in, with no confirmation dialog.

- **Movies** are submitted with Seerr's defaults.
- **Series** request all aired seasons when there are 5 or fewer. Bigger shows open the native season dialog.
- **Shift + Click** always opens Seerr's native dialog.
- **Collections** keep their native workflow.
- Seerr still enforces permissions, quotas, approvals and duplicate checks, exactly as for a native request.

**Contents:** [Requirements](#requirements) · [Install](#install) · [Set your Seerr address](#set-your-seerr-address) · [Updates](#updates) · [How it works](#how-it-works) · [Configuration](#configuration) · [Known limitations](#known-limitations) · [Rollback](#rollback) · [Development](#development)

## Requirements

| Item | Value |
|---|---|
| Seerr | 3.5.x, automatically on local addresses using port 5055 or on other addresses with a Custom @match (verified against upstream v3.5.2 source; versions outside 3.5.x make the script stand down) |
| Browser | Firefox |
| Userscript manager | [Violentmonkey](https://violentmonkey.github.io/) (the one this is tested with) |
| Permissions | `@grant none`; the page makes no requests outside Seerr (the manager itself checks GitHub for updates) |
| Status | On 2026-12-03 the operator confirmed v0.3.2 working on local Seerr in Firefox with Violentmonkey. See [Acceptance tests](docs/ACCEPTANCE-TESTS.md) |

## Install

**Option A: one-click install (gets updates).** Open the link below. Your userscript manager should offer to install it; confirm.

<https://github.com/StarlightDaemon/seerr-no-confirm-request/releases/latest/download/seerr-no-confirm-request.user.js>

**Option B: copy and paste.** Use this if your browser or an add-on (an ad blocker with a userscript feature, for example) treats `.user.js` links as installs and you would rather read the code first.

1. Open the raw script, which your browser shows as plain text: <https://raw.githubusercontent.com/StarlightDaemon/seerr-no-confirm-request/main/seerr-no-confirm-request.user.js>
2. Select all (Ctrl+A) and copy (Ctrl+C).
3. In your userscript manager, create a new script, replace its contents with what you copied, and save.

A pasted copy only updates when you paste a newer one. Delete it before switching to Option A.

## Set your Seerr address

The script runs on local addresses on Seerr's default port, **5055**, over HTTP or HTTPS: private, loopback and link-local IP addresses, single-label hostnames, and names ending in `.local`, `.localhost`, `.lan`, or `.home.arpa`. For example `http://192.168.1.50:5055/` or `http://seerr.lan:5055/`. Other services on your network, on other ports, don't load it. On a matching address it still checks the page for Seerr's settings before making a same-origin version check.

**If your Seerr uses a different port, a reverse proxy, or a domain name**, tell your userscript manager the address you actually use: open **Violentmonkey → Dashboard → Edit → Settings → Custom @match**, enter the URL pattern alone (for example `http://192.168.1.50:8080/*` or `https://seerr.example.com/*`), and save. Use the exact scheme, host and port you type in the browser. This setting survives updates; don't edit the rules in the script itself, because an update would overwrite them. Reload the Seerr tab after installing or changing a rule.

Version history of the default rules: 0.3.0 and 0.3.1 matched only `http://localhost:5055/*`; 0.3.2 matched local addresses on any port, so it loaded on most homelab pages; 0.3.3 limits that to port 5055.

## Updates

**Migrating from 0.3.1 or earlier.** Version 0.3.2 uses the public repository URL as its namespace. Violentmonkey uses the name and namespace together to identify a script. Before installing the new version manually, note your Custom @match and disable the older copy. After installation or an automatic update, check the Dashboard for duplicate entries, enable only the new version, and verify its Custom @match before reloading Seerr.

For Option A installs, the manager checks the latest GitHub release and updates when `@version` increases. To check now, use **Check for updates** in the dashboard. To pin a version, turn off updates for the script in its settings.

## How it works

- **Version guard.** On a page with Seerr's settings in its Next.js page data, the script makes one `GET /api/v1/status` call. If the version doesn't match `CONFIG.testedVersion` (3.5.x) or can't be read, the script stands down and every click behaves natively. It shows one notice per browser session. This is also what keeps it harmless on a page that isn't Seerr.
- **Interception.** A capture-phase click listener runs before React. It acts only when the click is on the single button that follows a `/movie/{id}` or `/tv/{id}` link inside `[data-testid="title-card"]`. Everything else is left to Seerr: collections, the watchlist and hide buttons, modifier keys, and any unexpected structure.
- **Movies.** It sends `POST /api/v1/request` with `{mediaType:"movie", mediaId, is4k:false}`.
- **Series.** It sends a same-origin `GET /api/v1/tv/{id}`, rejects redirects, checks that the returned ID matches the card, and counts aired seasons, leaving out specials and empty seasons. This matches the rule the server uses for `"all"`.
  - **Up to `CONFIG.tv.maxSeasons` (5):** it sends `POST /api/v1/request` with `{mediaType:"tv", mediaId, seasons:"all", is4k:false}`. The server skips seasons that are already requested or available.
  - **More than 5, none aired yet, or the lookup fails:** the script re-clicks the button so Seerr's native season dialog opens. If the lookup shows you're logged out, you get the session toast instead.
  - **Shift + Click during lookup** cancels the lookup for that title and opens the native dialog. It cannot cancel a request already sent.
- **Server-side handling.** Requests go out same-origin with your existing login session. Seerr applies the default Radarr or Sonarr, its profile, folder and tags, and any override rules, the same as a native request.
- **CSRF.** If CSRF protection is on, the script copies the `XSRF-TOKEN` cookie into the `X-XSRF-TOKEN` header. If the browser blocks reading cookies, no request is sent. Restore cookie access and retry, or use Shift + Click.
- **Card state.** Per-title CSS rules show *Requesting… / Requested / Pending approval / Already requested*. After a reload, Seerr's own status badge takes over.
- **Toasts.** Identical toasts merge into one with a repeat count, and no more than 4 show at once.

### Responses

| HTTP | Result |
|---|---|
| 201 | Success toast (series show their season count). The card shows *Requested* or *Pending approval*. |
| 202 (series) | Every season is already requested or available. The card shows *Already requested*. |
| 409 | The card shows *Already requested*. |
| 401, or 403 from Seerr's login check | "Session expired or logged out" toast. The button is restored. (Seerr 3.5 answers a logged-out request with a 403 whose `error` reads "You do not have permission to access this endpoint".) |
| other 403 | Seerr's reason is shown (quota, permission or blocklist). The button is restored. |
| other or network error | Error toast. The button is restored, and you can click to retry or Shift + Click for native. |

The script never reports success unless it gets a 201 with a request body back.

## Configuration

Behaviour settings are in the `CONFIG` block at the top of the script: `testedVersion`, `tv.enabled`, `tv.maxSeasons`, `debug`, `toastMs` and `errorToastMs`. Edits to the script are overwritten by an update, so re-apply your changes afterwards, or turn off updates for the script. The Seerr address is **not** set here; see [Set your Seerr address](#set-your-seerr-address).

Set `CONFIG.debug = true` to log decisions and HTTP status codes to the browser console. Cookies, headers and tokens are never logged.

## Known limitations

- Only poster cards are covered. The Request button on a movie or series detail page is unchanged and still uses the native dialog.
- The card's *Requested* label lasts until a full page reload. If you cancel a request elsewhere in the same session, reload to see the Request button again.
- A series click makes one extra lookup to count seasons.
- Seasons that air later are picked up or not according to Sonarr's **Monitor New Seasons** setting, as with native requests.
- The script's toasts are its own (bottom-right), not Seerr's.
- The selectors depend on the v3.5.2 `TitleCard` structure. If an upgrade changes it, the script stops intercepting and Seerr behaves natively. It does not fail toward wrong requests.
- Seerr upgrades outside 3.5.x pause the script until `testedVersion` is widened after re-verification.

## Rollback

In your userscript manager, disable or delete **Seerr No-Confirm Request**, then reload Seerr. Requests that were already submitted remain, and are handled by Seerr and Radarr or Sonarr as usual.

## Development

- **Tests:** Use a Node.js version supported by the `engines.node` entry in `package.json` (Node 24.15+ in the 24.x line works). Run `npm ci --ignore-scripts && npm test` for the mock-DOM and diagnostic tests. CI runs on pull requests and pushes to `main`.
- **Acceptance tests:** [docs/ACCEPTANCE-TESTS.md](docs/ACCEPTANCE-TESTS.md) lists the manual checks to run against a live Seerr. [docs/LOOP-001-live-test-checklist.md](docs/LOOP-001-live-test-checklist.md) records the 0.3.0 acceptance procedure and can be reused for regression checks.
- **Probe:** `tools/probe.js` is a read-only console snippet. Paste it into the browser console on your Seerr while logged in as an admin. It reports version, CSRF setting, quotas, Radarr and Sonarr defaults, override-rule counts and user permissions, and prints no API keys.
- **Upgrading for a new Seerr version.** After a Seerr upgrade outside 3.5.x the script pauses itself. To re-enable it:
  1. Diff these files against v3.5.2: `src/components/TitleCard/index.tsx`, `server/routes/request.ts`, `server/entity/MediaRequest.ts` and `server/models/Tv.ts`.
  2. Run the mock tests.
  3. Widen `testedVersion` and bump the script version.
  4. Run acceptance tests 1, 6, 7 and 8.
- **Releases:** After approval, push a `vX.Y.Z` tag at the current tip of `main` with a dated changelog entry. GitHub Actions reruns the tests, checks the tag and publishes the top changelog entry with only `seerr-no-confirm-request.user.js` attached. CI checks that the script, `package.json`, both root version fields in `package-lock.json` and the top `CHANGELOG.md` entry agree.

See [CHANGELOG.md](CHANGELOG.md) for release notes. Licensed under the [MIT License](LICENSE).
