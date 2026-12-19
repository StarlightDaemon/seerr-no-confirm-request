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
