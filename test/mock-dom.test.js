// Mock-DOM tests for seerr-no-confirm-request.user.js. Card structure mirrors Seerr v3.5.2 TitleCard.
// Run: npm ci --ignore-scripts && npm test
const { JSDOM } = require('jsdom');
const fs = require('fs');
const path = require('path');
const assert = require('assert');

const SCRIPT = fs.readFileSync(process.argv[2] || 'seerr-no-confirm-request.user.js', 'utf8');

// Problems the mock server notices (e.g. a request nobody queued a reply for); the runner fails the test.
const harnessErrors = [];

// Seerr v3.5.2 isAuthenticated() middleware response when nobody is logged in.
const loggedOut403 = { status: 403, body: { status: 403, error: 'You do not have permission to access this endpoint' } };

const seerrPageData = '<script id="__NEXT_DATA__" type="application/json">' +
  JSON.stringify({ props: { currentSettings: {
    movie4kEnabled: false, series4kEnabled: false, partialRequestsEnabled: true,
  } } }) + '</script>';

function card(type, id) {
  return `
  <div data-testid="title-card"><div><div>
    <div class="top"><button class="watchlist">★</button></div>
    <div class="overlay">
      <a href="/${type}/${id}"><h1 data-testid="title-card-title">T-${type}-${id}</h1></a>
      <div class="bottom"><button class="req"><svg><path/></svg><span>Request</span></button></div>
    </div>
  </div></div></div>`;
}

const seasons = (n, { specials = true, unaired = 0 } = {}) => [
  ...(specials ? [{ seasonNumber: 0, episodeCount: 4 }] : []),
  ...Array.from({ length: n }, (_, i) => ({ seasonNumber: i + 1, episodeCount: 10 })),
  ...Array.from({ length: unaired }, (_, i) => ({ seasonNumber: n + i + 1, episodeCount: 0 })),
];

/**
 * opts.version: status version (or Error / {status} for failure)
 * opts.tv: map tmdbId → season list | {status}
 * opts.requests: queue of responses for POST /api/v1/request
 * opts.script: script source to run (default: the file under test)
 * opts.pausedNoticeShown: pretend the paused notice was already shown this browser session
 */
async function setup(opts = {}) {
  const { origin = 'http://localhost:5055', version = '3.5.2', tv = {}, requests = [], cookie = '', script = SCRIPT } = opts;
  const dom = new JSDOM(
    `<!doctype html><html><head>${opts.pageData ?? seerrPageData}</head><body><div id="__next">
      ${card('movie', 101)}${card('tv', 202)}${card('collection', 303)}${card('movie', 404)}${card('tv', 505)}
    </div></body></html>`,
    { url: origin + '/', runScripts: 'outside-only' }
  );
  const w = dom.window;
  if (cookie) w.document.cookie = cookie;
  if (opts.pausedNoticeShown) w.sessionStorage.setItem('seerr-no-confirm-request:paused-notice', '1');
  const calls = [];
  const queue = [...requests];
  const reply = (r) =>
    r instanceof Error
      ? Promise.reject(r)
      : new Promise((res) =>
          setTimeout(() => res({
            status: r.status, ok: r.status >= 200 && r.status < 300,
            json: async () => { if (r.body === undefined) throw new Error('no json'); return r.body; },
          }), 3));
  w.fetch = (url, o = {}) => {
    calls.push({ url, opts: o });
    if (url === '/api/v1/status')
      return reply(version instanceof Error ? version : typeof version === 'object' ? version : { status: 200, body: { version } });
    const m = /^\/api\/v1\/tv\/(\d+)$/.exec(url);
    if (m) {
      const s = tv[m[1]];
      if (!s) return reply({ status: 500, body: { message: 'boom' } });
      return reply(Array.isArray(s) ? { status: 200, body: { id: +m[1], seasons: s } } : s);
    }
    if (url === '/api/v1/request') {
      if (queue.length) return reply(queue.shift());
      harnessErrors.push('POST /api/v1/request sent, but the test queued no reply for it');
      return reply({ status: 599 });
    }
    return reply({ status: 404 });
  };
  const reactSeen = [];
  w.document.getElementById('__next').addEventListener('click', (e) => reactSeen.push(e.target));
  w.eval(script);
  await tick(); // let the version check resolve
  const posts = () => calls.filter((c) => c.url === '/api/v1/request');
  return { w, calls, posts, reactSeen };
}

function click(w, el, init = {}) {
  el.dispatchEvent(new w.MouseEvent('click', { bubbles: true, cancelable: true, button: 0, ...init }));
}
const btn = (w, type, id) => w.document.querySelector(`a[href="/${type}/${id}"] + div > button`);
const tick = (ms = 25) => new Promise((r) => setTimeout(r, ms));
const toasts = (w) => [...w.document.querySelectorAll('#seerr-no-confirm-request-toasts > div')].map((d) => d.textContent);
const css = (w) => (w.document.getElementById('seerr-no-confirm-request-style') || {}).textContent || '';
const ok = (status = 2) => ({ status: 201, body: { id: 9, status } });

const tests = {
  // ---- movies ----
  async 'movie: one click submits one correct request'() {
    const { w, calls, posts, reactSeen } = await setup({ requests: [ok()] });
    assert.strictEqual(calls[0].url, '/api/v1/status');
    assert.strictEqual(calls[0].opts.mode, 'same-origin');
    assert.strictEqual(calls[0].opts.credentials, 'same-origin');
    click(w, btn(w, 'movie', 101).querySelector('path'));
    await tick();
    assert.strictEqual(posts().length, 1);
    const c = posts()[0];
    assert.strictEqual(c.opts.method, 'POST');
    assert.strictEqual(c.opts.credentials, 'same-origin');
    assert.strictEqual(c.opts.mode, 'same-origin');
    assert.strictEqual(c.opts.redirect, 'error');
    assert.deepStrictEqual(JSON.parse(c.opts.body), { mediaType: 'movie', mediaId: 101, is4k: false });
    assert.ok(!('X-XSRF-TOKEN' in c.opts.headers));
    assert.strictEqual(reactSeen.length, 0, 'click leaked to React');
    assert.match(toasts(w)[0], /T-movie-101 requested and approved/);
    assert.match(css(w), /a\[href="\/movie\/101"\] \+ div > button::after\{content:"Requested"\}/);
  },
  async 'movie: pending approval reflected'() {
    const { w } = await setup({ requests: [ok(1)] });
    click(w, btn(w, 'movie', 101));
    await tick();
    assert.match(toasts(w)[0], /pending approval/);
    assert.match(css(w), /Pending approval/);
  },
  async 'movie: rapid clicks → one request; repeats collapse into one toast'() {
    const { w, posts } = await setup({ requests: [ok()] });
    for (let i = 0; i < 5; i++) click(w, btn(w, 'movie', 101));
    assert.match(css(w), /Requesting…/);
    await tick();
    for (let i = 0; i < 9; i++) click(w, btn(w, 'movie', 101));
    await tick();
    assert.strictEqual(posts().length, 1);
    const t = toasts(w);
    assert.strictEqual(t.length, 2);
    assert.match(t[1], /already requested\. \(×9\)$/);
  },
  async 'movie: 409 marks already requested'() {
    const { w } = await setup({ requests: [{ status: 409, body: { message: 'exists' } }] });
    click(w, btn(w, 'movie', 101));
    await tick();
    assert.match(toasts(w)[0], /already has a request/);
    assert.match(css(w), /Already requested/);
  },
  async 'movie: 401/403/500/network restore control and allow retry'() {
    const { w, posts } = await setup({
      requests: [
        { status: 401, body: { message: 'x' } },
        { status: 403, body: { message: 'Movie Quota exceeded.' } },
        { status: 500 },
        new TypeError('net'),
        ok(),
      ],
    });
    for (const re of [/session has expired/, /^Seerr refused T-movie-101: Movie Quota exceeded\.$/, /HTTP 500/,
      /Couldn't reach Seerr/, /approved/]) {
      click(w, btn(w, 'movie', 101));
      await tick();
      assert.match(toasts(w).at(-1), re);
    }
    assert.strictEqual(posts().length, 5);
    // Five different messages: at most four toasts stay, and the oldest one goes first.
    assert.strictEqual(toasts(w).length, 4);
    assert.ok(!toasts(w).some((t) => /session has expired/.test(t)));
  },
  async 'movie: logged out (Seerr answers 403 from its login check) → session toast, retry allowed'() {
    const { w, posts } = await setup({ requests: [loggedOut403, ok()] });
    click(w, btn(w, 'movie', 101));
    await tick();
    assert.match(toasts(w)[0], /session has expired or you were logged out/);
    assert.strictEqual(css(w), '');
    click(w, btn(w, 'movie', 101));
    await tick();
    assert.strictEqual(posts().length, 2);
    assert.match(toasts(w).at(-1), /requested and approved/);
  },
  async 'movie: other 403 refusals show Seerr\'s reason, not the session toast'() {
    const { w } = await setup({
      requests: [
        { status: 403, body: { status: 403, error: 'Blocked by proxy' } },
        { status: 403, body: { message: 'You do not have permission to request movies.' } },
        { status: 403 },
      ],
    });
    for (const re of [/^Seerr refused T-movie-101: Blocked by proxy$/,
      /^Seerr refused T-movie-101: You do not have permission to request movies\.$/,
      /^Seerr refused T-movie-101: not permitted$/]) {
      click(w, btn(w, 'movie', 101));
      await tick();
      assert.match(toasts(w).at(-1), re);
    }
  },
  async 'movie: 201 without a request body is not reported as success'() {
    for (const reply of [{ status: 201 }, { status: 201, body: {} }]) {
      const { w, posts } = await setup({ requests: [reply] });
      click(w, btn(w, 'movie', 101));
      await tick();
      assert.match(toasts(w)[0], /^Seerr accepted T-movie-101, but the response was unexpected\. Check Requests\.$/);
      assert.match(css(w), /Pending approval/);
      click(w, btn(w, 'movie', 101));
      await tick();
      assert.strictEqual(posts().length, 1);
      assert.match(toasts(w).at(-1), /already requested/);
    }
  },
  async 'movie: title falls back to the TMDB id; toasts dismiss on click'() {
    const { w } = await setup({ requests: [ok()] });
    w.document.querySelector('a[href="/movie/101"] h1').remove();
    click(w, btn(w, 'movie', 101));
    await tick();
    assert.match(toasts(w)[0], /^TMDB 101 requested and approved\.$/);
    click(w, w.document.querySelector('#seerr-no-confirm-request-toasts > div'));
    assert.strictEqual(toasts(w).length, 0);
  },
  async 'movie: 202 is not reported as success'() {
    const { w } = await setup({ requests: [{ status: 202, body: { message: 'odd' } }] });
    click(w, btn(w, 'movie', 101));
    await tick();
    assert.match(toasts(w)[0], /failed \(HTTP 202/);
    assert.strictEqual(css(w), '');
  },
  async 'CSRF cookie forwarded as header'() {
    const { w, posts } = await setup({ cookie: 'XSRF-TOKEN=abc%2F123', requests: [ok()] });
    click(w, btn(w, 'movie', 101));
    await tick();
    assert.strictEqual(posts()[0].opts.headers['X-XSRF-TOKEN'], 'abc/123');
  },

  async 'tv: require a matching numeric series ID before requesting all seasons'() {
    for (const id of [505, undefined, '202']) {
      const { w, posts, reactSeen } = await setup({
        tv: { 202: { status: 200, body: { id, seasons: seasons(1) } } }, requests: [ok()],
      });
      click(w, btn(w, 'tv', 202));
      await tick(60);
      assert.strictEqual(posts().length, 0);
      assert.strictEqual(reactSeen.length, 1);
      assert.strictEqual(css(w), '');
    }
  },
  async 'tv: lookup stays on the page origin and rejects redirects'() {
    const { w, calls } = await setup({ tv: { 202: seasons(6) } });
    click(w, btn(w, 'tv', 202));
    const { opts } = calls.find(({ url }) => url === '/api/v1/tv/202');
    assert.strictEqual(opts.mode, 'same-origin');
    assert.strictEqual(opts.credentials, 'same-origin');
    assert.strictEqual(opts.redirect, 'error');
    await tick(60);
  },
  async 'blocked cookie access sends nothing and permits retry'() {
    const { w, posts } = await setup({ requests: [ok()] });
    Object.defineProperty(w.document, 'cookie', {
      configurable: true,
      get() { throw new w.DOMException('private detail', 'SecurityError'); },
    });
    click(w, btn(w, 'movie', 101));
    await tick();
    assert.strictEqual(posts().length, 0);
    assert.strictEqual(css(w), '');
    assert.match(toasts(w)[0], /cookie access/i);
    assert.doesNotMatch(toasts(w)[0], /private detail/);
    delete w.document.cookie;
    click(w, btn(w, 'movie', 101));
    await tick();
    assert.strictEqual(posts().length, 1);
    assert.match(css(w), /Requested/);
  },

  // ---- series ----
  async 'tv: Shift+Click supersedes a pending lookup without posting or reopening the dialog'() {
    for (const lookup of [seasons(2), seasons(6), { status: 500 }, { status: 401 }]) {
      const { w, posts, reactSeen } = await setup({ tv: { 202: lookup }, requests: [ok()] });
      const b = btn(w, 'tv', 202);
      click(w, b);
      click(w, b, { shiftKey: true });
      await tick(60); // the mock deliberately resolves even after cancellation
      assert.strictEqual(posts().length, 0);
      assert.strictEqual(reactSeen.length, 1);
      assert.strictEqual(css(w), '');
      assert.deepStrictEqual(toasts(w), []);
    }
  },
  async 'tv: native choice during response parsing ignores late results and errors'() {
    for (const fail of [false, true]) {
      const { w, posts, reactSeen } = await setup({ requests: [ok()] });
      const fetch = w.fetch;
      let aborted;
      const b = btn(w, 'tv', 202);
      w.fetch = (url, opts) => url === '/api/v1/tv/202'
        ? Promise.resolve({ status: 200, ok: true, json: async () => {
            click(w, b, { shiftKey: true });
            aborted = opts.signal.aborted;
            if (fail) throw new Error('cancelled');
            return { id: 202, seasons: seasons(1) };
          } })
        : fetch(url, opts);
      click(w, b);
      await tick();
      assert.strictEqual(aborted, true);
      assert.strictEqual(posts().length, 0);
      assert.strictEqual(reactSeen.length, 1);
      assert.strictEqual(css(w), '');
      assert.deepStrictEqual(toasts(w), []);
    }
  },
  async 'tv: a late logged-out 403 cannot clear a newer lookup after Shift+Click'() {
    const { w, posts, reactSeen } = await setup({ tv: { 202: seasons(1) }, requests: [ok()] });
    const fetch = w.fetch;
    const b = btn(w, 'tv', 202);
    w.fetch = async () => ({
      status: 403, ok: false,
      json: async () => {
        w.fetch = fetch;
        click(w, b, { shiftKey: true });
        click(w, b);
        return loggedOut403.body;
      },
    });
    click(w, b);
    await tick(60);
    assert.strictEqual(reactSeen.length, 1);
    assert.strictEqual(posts().length, 1);
    assert.strictEqual(toasts(w).length, 1);
    assert.match(toasts(w)[0], /requested and approved/);
    assert.match(css(w), /Requested/);
  },
  async 'tv: a cancelled lookup cannot clear or submit a newer request'() {
    const tv = { 202: seasons(7) };
    const { w, posts, reactSeen } = await setup({ tv, requests: [ok()] });
    const b = btn(w, 'tv', 202);
    click(w, b);
    click(w, b, { shiftKey: true });
    tv[202] = seasons(1);
    click(w, b);
    await tick(60);
    assert.strictEqual(reactSeen.length, 1);
    assert.strictEqual(posts().length, 1);
    assert.match(css(w), /Requested/);
  },
  async 'tv: ≤5 aired seasons → one all-seasons request'() {
    const { w, calls, posts, reactSeen } = await setup({ tv: { 202: seasons(3, { unaired: 1 }) }, requests: [ok()] });
    click(w, btn(w, 'tv', 202));
    await tick(60);
    assert.strictEqual(posts().length, 1);
    assert.deepStrictEqual(JSON.parse(posts()[0].opts.body), { mediaType: 'tv', mediaId: 202, seasons: 'all', is4k: false });
    const lookup = calls.find((c) => c.url === '/api/v1/tv/202');
    assert.strictEqual(lookup.opts.credentials, 'same-origin');
    assert.strictEqual(reactSeen.length, 0);
    assert.match(toasts(w)[0], /T-tv-202 \(3 seasons\) requested and approved/);
    assert.match(css(w), /a\[href="\/tv\/202"\][^{]*::after\{content:"Requested"\}/);
  },
  async 'tv: exactly 5 seasons still one-click; specials not counted'() {
    const { w, posts } = await setup({ tv: { 202: seasons(5) }, requests: [ok()] });
    click(w, btn(w, 'tv', 202));
    await tick(60);
    assert.strictEqual(posts().length, 1);
  },
  async 'tv: >5 seasons → native dialog, no request'() {
    const { w, posts, reactSeen } = await setup({ tv: { 202: seasons(8) } });
    click(w, btn(w, 'tv', 202));
    await tick(60);
    assert.strictEqual(posts().length, 0);
    assert.strictEqual(reactSeen.length, 1, 'native re-click should reach React exactly once');
    assert.match(toasts(w)[0], /has 8 seasons; choose them in the dialog/);
    assert.strictEqual(css(w), '');
  },
  async 'tv: season lookup failure → native dialog'() {
    const { w, posts, reactSeen } = await setup({ tv: {} });
    click(w, btn(w, 'tv', 202));
    await tick(60);
    assert.strictEqual(posts().length, 0);
    assert.strictEqual(reactSeen.length, 1);
    assert.match(toasts(w)[0], /Couldn't check seasons/);
  },
  async 'tv: no aired seasons → native dialog'() {
    const { w, posts, reactSeen } = await setup({ tv: { 202: seasons(0, { unaired: 1 }) } });
    click(w, btn(w, 'tv', 202));
    await tick(60);
    assert.strictEqual(posts().length, 0);
    assert.strictEqual(reactSeen.length, 1);
  },
  async 'tv: logged out during season lookup → session toast, no dialog'() {
    for (const reply of [loggedOut403, { status: 401, body: { message: 'x' } }]) {
      const { w, posts, reactSeen } = await setup({ tv: { 202: reply } });
      click(w, btn(w, 'tv', 202));
      await tick(60);
      assert.strictEqual(posts().length, 0);
      assert.strictEqual(reactSeen.length, 0, 'native dialog opened although nobody is logged in');
      assert.match(toasts(w)[0], /session has expired or you were logged out/);
      assert.strictEqual(css(w), '');
    }
  },
  async 'tv: other 403 on season lookup → native dialog'() {
    const { w, posts, reactSeen } = await setup({ tv: { 202: { status: 403, body: { message: 'nope' } } } });
    click(w, btn(w, 'tv', 202));
    await tick(60);
    assert.strictEqual(posts().length, 0);
    assert.strictEqual(reactSeen.length, 1);
    assert.match(toasts(w)[0], /Couldn't check seasons/);
  },
  async 'tv: 202 from server → already requested/available'() {
    const { w } = await setup({ tv: { 202: seasons(2) }, requests: [{ status: 202, body: { message: 'No seasons available to request' } }] });
    click(w, btn(w, 'tv', 202));
    await tick(60);
    assert.match(toasts(w)[0], /all seasons are already requested or available/);
    assert.match(css(w), /Already requested/);
  },
  async 'tv: rapid clicks during season lookup → one lookup, one request'() {
    const { w, calls, posts } = await setup({ tv: { 202: seasons(2) }, requests: [ok()] });
    for (let i = 0; i < 5; i++) click(w, btn(w, 'tv', 202));
    await tick(60);
    assert.strictEqual(calls.filter((c) => c.url === '/api/v1/tv/202').length, 1);
    assert.strictEqual(posts().length, 1);
  },
  async 'tv: native fallback when button re-rendered during lookup'() {
    const { w, reactSeen } = await setup({ tv: { 202: seasons(9) } });
    const b = btn(w, 'tv', 202);
    click(w, b);
    b.replaceWith(b.cloneNode(true)); // simulate React re-mount
    await tick(60);
    assert.strictEqual(reactSeen.length, 1);
    assert.strictEqual(reactSeen[0].closest('button'), btn(w, 'tv', 202));
  },

  async 'tv: a fallback click that never fires leaves no pass-through mark'() {
    const { w, calls, reactSeen } = await setup({ tv: { 202: seasons(6) } });
    const b = btn(w, 'tv', 202);
    b.click = () => {}; // the synthetic re-click is lost (e.g. the button was briefly disabled)
    click(w, b);
    await tick(60);
    assert.strictEqual(reactSeen.length, 0);
    click(w, b); // the next plain click must be handled by the script again, not passed to the dialog
    await tick(60);
    assert.strictEqual(calls.filter((c) => c.url.startsWith('/api/v1/tv/')).length, 2);
    assert.strictEqual(reactSeen.length, 0);
  },

  async 'tv: malformed or repeated season rows keep the request native'() {
    // Each list would count as 3 or 4 seasons (under the one-click limit) if the row were accepted.
    for (const row of [{ seasonNumber: 4 }, { seasonNumber: 3, episodeCount: 1 }, { seasonNumber: -1, episodeCount: 2 },
      { seasonNumber: 4, episodeCount: -1 }, { seasonNumber: 1.5, episodeCount: 3 }, null]) {
      const { w, posts, reactSeen } = await setup({ tv: { 202: [...seasons(3), row] } });
      click(w, btn(w, 'tv', 202));
      await tick(60);
      assert.strictEqual(posts().length, 0, JSON.stringify(row));
      assert.strictEqual(reactSeen.length, 1, JSON.stringify(row));
      assert.match(toasts(w)[0], /Couldn't check seasons/, JSON.stringify(row));
    }
  },
  async 'tv: one-click series can be switched off in CONFIG'() {
    const script = SCRIPT.replace(/(tv: \{\s*enabled: )true/, '$1false');
    assert.notStrictEqual(script, SCRIPT, 'CONFIG.tv.enabled not found');
    const { w, calls, posts, reactSeen } = await setup({ script, tv: { 202: seasons(2) }, requests: [ok()] });
    click(w, btn(w, 'tv', 202));
    click(w, btn(w, 'movie', 101));
    await tick(60);
    assert.strictEqual(calls.filter((c) => c.url.startsWith('/api/v1/tv/')).length, 0);
    assert.strictEqual(reactSeen.length, 1);
    assert.strictEqual(posts().length, 1);
  },
  async 'tv: fallback never clicks a card reused for another title'() {
    const { w, posts, reactSeen } = await setup({ tv: { 202: seasons(6) } });
    const b = btn(w, 'tv', 202);
    click(w, b);
    b.parentElement.previousElementSibling.setAttribute('href', '/tv/909');
    await tick(60);
    assert.strictEqual(posts().length, 0);
    assert.strictEqual(reactSeen.length, 0);
    assert.match(toasts(w)[0], /Shift\+Click/);
  },

  // ---- passthrough ----
  async 'collection, watchlist, modifiers pass through untouched'() {
    const { w, posts, reactSeen } = await setup();
    click(w, btn(w, 'collection', 303));
    click(w, w.document.querySelector('button.watchlist'));
    click(w, btn(w, 'movie', 101), { shiftKey: true });
    click(w, btn(w, 'tv', 202), { shiftKey: true });
    click(w, btn(w, 'movie', 101), { ctrlKey: true });
    click(w, btn(w, 'movie', 101), { altKey: true });
    click(w, btn(w, 'movie', 101), { metaKey: true });
    click(w, btn(w, 'movie', 101), { button: 1 });
    await tick();
    assert.strictEqual(posts().length, 0);
    assert.strictEqual(reactSeen.length, 8);
  },
  async 'unknown structure falls back to native'() {
    const { w, posts, reactSeen } = await setup();
    const b = btn(w, 'movie', 404);
    b.parentElement.appendChild(w.document.createElement('button'));
    click(w, b);
    await tick();
    assert.strictEqual(posts().length, 0);
    assert.strictEqual(reactSeen.length, 1);
  },
  async 'out-of-range ids and a button outside the card layout pass through'() {
    const { w, posts, reactSeen } = await setup();
    const b = btn(w, 'movie', 404);
    for (const href of ['/movie/0', '/movie/99999999999999999999']) {
      b.parentElement.previousElementSibling.setAttribute('href', href);
      click(w, b);
    }
    // Button directly inside the card, with the link outside the card.
    w.document.getElementById('__next').insertAdjacentHTML('beforeend',
      '<a href="/movie/777"></a><div data-testid="title-card"><button id="loose">Request</button></div>');
    click(w, w.document.getElementById('loose'));
    await tick();
    assert.strictEqual(posts().length, 0);
    assert.strictEqual(reactSeen.length, 3);
  },
  async 'unknown wrapper and disabled request button pass through'() {
    const { w, posts, reactSeen } = await setup();
    const b = btn(w, 'movie', 101);
    const wrapper = w.document.createElement('section');
    b.parentElement.replaceWith(wrapper);
    wrapper.append(b);
    click(w, b);
    const disabled = btn(w, 'movie', 404);
    disabled.disabled = true;
    click(w, disabled);
    assert.strictEqual(posts().length, 0);
    assert.strictEqual(reactSeen.length, 2);
  },
  async 'works on any origin the manager matches (no hard-coded address)'() {
    const { w, posts, reactSeen } = await setup({ origin: 'https://requests.example.org', requests: [ok()] });
    click(w, btn(w, 'movie', 101));
    await tick();
    assert.strictEqual(posts().length, 1);
    assert.strictEqual(reactSeen.length, 0, 'click leaked to React');
  },

  async 'probe: reports allowlisted fields and handles unexpected response shapes'() {
    const marker = 'unexpected-field-value';
    const bodies = {
      '/api/v1/auth/me': null,
      '/api/v1/settings/radarr': { apiKey: marker },
      '/api/v1/settings/sonarr': [{ id: 3, name: 'TV', apiKey: marker,
        activeDirectory: { extraField: marker } }],
      '/api/v1/settings/main': { defaultQuotas: {
        movie: { quotaLimit: 4, quotaDays: 7, extraField: marker }, tv: null,
      } },
      '/api/v1/user?take=100&skip=0': { results: { extraField: marker } },
    };
    let output;
    const source = fs.readFileSync(path.join(__dirname, '..', 'tools', 'probe.js'), 'utf8');
    await require('node:vm').runInNewContext(source, {
      fetch: async (path) => ({ ok: true, json: async () => {
        if (!(path in bodies)) throw new Error(marker);
        return bodies[path];
      } }),
      location: { origin: 'https://example.org' },
      console: { log: (text) => { output = text; } },
    });
    assert.ok(!output.includes(marker));
    const report = JSON.parse(output);
    assert.deepStrictEqual(report.sonarr, [{ id: 3, name: 'TV' }]);
    assert.deepStrictEqual(report.defaultQuotas.movie, { quotaLimit: 4, quotaDays: 7 });
    assert.deepStrictEqual(report.radarr, { error: '(unknown)' });
    assert.deepStrictEqual(report.users, { error: '(unknown)' });
  },

  async 'local address metadata matches only port 5055 and excludes public lookalikes'() {
    const rules = [...SCRIPT.matchAll(/^\/\/ @include\s+\/(.+)\/$/gm)].map(([, re]) => new RegExp(re, 'i'));
    assert.strictEqual(rules.length, 3);
    const matches = (url) => rules.some((rule) => rule.test(new URL(url).href));
    for (const host of ['192.168.1.50', '10.1.2.3', '172.31.2.3', '127.0.0.1', '169.254.1.2', 'localhost',
      '[::1]', '[fd12::1]', '[fe80::1]', 'media', 'media.home.arpa', 'server.local', 'seerr.lan']) {
      assert.ok(matches('http://' + host + ':5055/discover'), host);
      assert.ok(matches('https://' + host + ':5055/'), 'https ' + host);
    }
    // Other local apps: same hosts on other ports, or on the default port.
    for (const host of ['192.168.1.50:8006', '10.1.2.3:8090', '172.31.2.3', 'localhost:8999', 'localhost:50551',
      '[::1]:5056', '[fd12::1]', '[fe80::1]:443', 'media', 'media.home.arpa:7878', 'server.local:8443']) {
      assert.ok(!matches('https://' + host + '/localhost:5055/'), host);
    }
    for (const host of ['example.com:5055', '192.168.1.50.example.com:5055', '172.32.0.1:5055',
      'home.arpa.example.net:5055', '8.8.8.8:5055', '[2001:db8::1]:5055']) {
      assert.ok(!matches('http://' + host + '/localhost:5055/'), host);
    }
  },
  async 'other local apps stay silent even on the usual Seerr port'() {
    for (const pageData of ['', '<script id="__NEXT_DATA__" type="application/json">{}</script>',
      '<script id="__NEXT_DATA__" type="application/json">{broken</script>']) {
      const { w, calls, reactSeen } = await setup({ pageData });
      click(w, btn(w, 'movie', 101));
      assert.strictEqual(calls.length, 0);
      assert.strictEqual(reactSeen.length, 1);
      assert.strictEqual(toasts(w).length, 0);
    }
  },

  // ---- version guard ----
  async 'guard: untested version → native + one notice per session'() {
    const { w, posts, reactSeen } = await setup({ version: '3.6.0' });
    click(w, btn(w, 'movie', 101));
    await tick();
    assert.strictEqual(posts().length, 0);
    assert.strictEqual(reactSeen.length, 1);
    assert.match(toasts(w)[0], /paused: Seerr 3\.6\.0 hasn't been tested/);
    assert.strictEqual(w.sessionStorage.getItem('seerr-no-confirm-request:paused-notice'), '1');
  },
  async 'guard: paused notice is not repeated in the same browser session'() {
    const { w, posts, reactSeen } = await setup({ version: '3.6.0', pausedNoticeShown: true });
    click(w, btn(w, 'movie', 101));
    await tick();
    assert.strictEqual(posts().length, 0);
    assert.strictEqual(reactSeen.length, 1);
    assert.strictEqual(toasts(w).length, 0);
  },
  async 'guard: status failure → native'() {
    const { w, posts, reactSeen } = await setup({ version: new TypeError('down') });
    click(w, btn(w, 'movie', 101));
    await tick();
    assert.strictEqual(posts().length, 0);
    assert.strictEqual(reactSeen.length, 1);
    assert.match(toasts(w)[0], /couldn't verify the Seerr version/);
  },
  async 'guard: clicks before the check answers stay native'() {
    const dom = new JSDOM(`<!doctype html><head>${seerrPageData}</head><body><div id="__next">${card('movie', 101)}</div></body>`,
      { url: 'http://localhost:5055/', runScripts: 'outside-only' });
    const w = dom.window;
    const seen = [];
    let posted = 0;
    w.fetch = (url) => { if (url === '/api/v1/request') posted++; return new Promise(() => {}); }; // never answers
    w.document.getElementById('__next').addEventListener('click', (e) => seen.push(e));
    w.eval(SCRIPT);
    click(w, btn(w, 'movie', 101));
    await tick();
    assert.strictEqual(posted, 0);
    assert.strictEqual(seen.length, 1);
  },
};

// A script error inside a promise would otherwise end the whole run; count it against the current test.
process.on('unhandledRejection', (e) => harnessErrors.push(`unhandled rejection: ${e && e.message}`));

(async () => {
  let failed = 0;
  for (const [name, fn] of Object.entries(tests)) {
    harnessErrors.length = 0;
    try {
      await fn();
      if (harnessErrors.length) throw new Error(harnessErrors.join('; '));
      console.log('PASS', name);
    }
    catch (e) { failed++; console.log('FAIL', name, '\n  ', e.message); }
  }
  console.log(failed ? `${failed} failed` : `all ${Object.keys(tests).length} passed`);
  process.exit(failed ? 1 : 0);
})();
