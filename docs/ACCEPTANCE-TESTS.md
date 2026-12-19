# Acceptance tests (operator-run)

Run these against a live Seerr after install or after widening `testedVersion`. The [0.3.0 checklist](LOOP-001-live-test-checklist.md) records the steps used for the November 24 operator run.

| # | Test | Expected result |
|---|---|---|
| 1 | Click Request on an unrequested movie | One request in Requests, routed to the default Radarr |
| 2 | Click 5× fast | Exactly one request. Clicks during submission are ignored. Repeated clicks after completion share a notice with a count |
| 3 | Hover the same card again | Button reads *Requested*; clicking sends nothing |
| 4 | Movie already requested by another user | No duplicate; *Already requested* |
| 5 | Available movie or series | No Request button, as natively |
| 6 | Series with ≤5 aired seasons | One request covering all aired seasons, sent to the default Sonarr |
| 7 | Series with >5 aired seasons | Native season dialog opens; nothing sent |
| 8 | Shift + Click on a movie, then a series | Native dialogs |
| 9 | Collection card | Native collection dialog |
| 10 | Log out in another tab, then click a movie and a series | "Session expired or logged out" for both; no dialog opens; nothing claimed |
| 11 | Non-auto-approve user | *Pending approval*; request waits for approval |
| 12 | Discover, search, and genre pages after client-side navigation | Works on all of them |
| 13 | Reload after requesting | Seerr's native status badge shows |
| 14 | Radarr / Sonarr | Title added with the configured profiles (Radarr's trickle-down sizing intact) |
| 15 | Set `testedVersion` to a non-matching value, then reload | "Paused" notice; native two-step behaviour |
| 16 | Script disabled, then reload | Native two-step behaviour returns |
| 17 | Without Custom @match, open local Seerr on port 5055 and a different local service on another host on port 5055 | One-click works in Seerr. The other service receives no script status call, toast or click interception |
| 18 | Use Shift + Click while a series lookup is still pending | One native dialog opens. No automatic request follows when the lookup completes |
| 19 | Open Seerr on another port without a custom rule, then add its exact Custom @match and reload | Native behavior before adding the rule and one-click afterward |

## 0.3.4 results

On 2026-12-19, the released userscript ran in a disposable Firefox 153.9.0 ESR profile with Violentmonkey 2.50.0 against Seerr 3.5.2. The operator signed in. The two passes authorized one movie and one single-season series. Other signed-in submissions were blocked in the test browser. The table distinguishes live observations from fixtures and untested paths.

| Tests | Result | Evidence and limits |
|---|---|---|
| 1 | Passed | An absent movie with no prior request returned HTTP 201. Seerr showed one approved request linked to its default non-4K Radarr service. The movie later became available. |
| 2, 3 | Passed | Five rapid clicks on the live card produced one POST. The browser guard saw no duplicate attempt. The card showed *Requested*. Two more clicks produced a single ×2 notice and the request count stayed at one. |
| 4 | Deferred | No second-user duplicate was attempted. Test 2 covers same-user repeats only. |
| 5 | Passed | An available movie had no Request button. |
| 6 | Passed | A 1985 series had one six-episode season, no library entry and no requests. A single click sent one all-seasons POST and received HTTP 201. Seerr confirmed approval for season 1, a link to the default non-4K Sonarr service and download activity. |
| 7, 8 | Passed | A seven-season series opened one native dialog. Shift + Click opened the native movie and series dialogs. The dialogs were cancelled. The series had zero requests afterward. |
| 9 | Partial | The collection page opened the native movie selector and cancelled without submission. Its Request Collection control was outside a poster card. No collection poster was found. |
| 10 | Partial | Seerr redirected the original tab to login on focus. On a second pass, a queued click on a real series card after logout returned 403 before redirection. A synthetic movie card on the signed-out page received 403 on submission. Both showed the session notice, cleared the busy state and opened no dialog. A separate signed-out series fixture received 401. The real movie card did not remain clickable through logout. |
| 11 | Not applicable here | All accounts on this instance auto-approve. Pending approval remains covered by the mock suite. |
| 12 | Partial | After client-side navigation, plain clicks on Discover, a genre page and search each reached the submission handler. A browser guard blocked the extra POSTs and the script offered a retry. Only search was used for real submissions. |
| 13 | Passed | Reloading replaced the script label with Seerr's native badge. |
| 14 | Partial | Both service IDs, assigned quality profiles and root folders matched Seerr's defaults. Sonarr showed files for all six episodes. Radarr showed the movie downloaded at its upgrade cutoff and within the configured size range. Each title had one tag. No cross-quality fallback or comparison against a prior sizing configuration was performed. |
| 15 | Passed | A temporary version mismatch produced one pause notice and a native dialog. Reloading did not repeat the notice. The original source was restored and verified in the editor. |
| 16 | Passed | With the script disabled, the script’s status fetch disappeared and clicking Request opened the native dialog. Re-enabling restored the status fetch. |
| 17 | Partial | Seerr matched on port 5055 without a custom rule. A local non-Seerr fixture on 5055 received no API calls, showed no notice and retained native clicks. |
| 18 | Passed | Shift + Click while the real lookup was busy aborted it, cleared the busy state and opened one dialog. No media submission was attempted. |
| 19 | Deferred | The operator deferred testing the alternate address. |

All 44 mock tests also passed. No userscript change was required.
