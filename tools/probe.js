// Seerr No-Confirm Request — read-only environment probe.
// Paste into the Firefox console on your Seerr address while logged in as an admin.
// Only GET requests. Prints no API keys, cookies or tokens.
(async () => {
  const unknown = '(unknown)';
  const get = async (path) => {
    try {
      const response = await fetch(path, { credentials: 'same-origin', mode: 'same-origin' });
      if (!response.ok) return { error: response.status };
      const body = await response.json();
      return body && typeof body === 'object' ? body : {};
    } catch {
      return {};
    }
  };
  // Only copy fields explicitly selected below. Nested objects and raw error payloads
  // can contain deployment credentials when a server returns an unexpected schema.
  const field = (value, type) => typeof value === type ? value : undefined;
  const error = (body) => ({ error: field(body.error, 'number') ?? unknown });
  const quota = (value) => ({
    quotaLimit: field(value?.quotaLimit, 'number'),
    quotaDays: field(value?.quotaDays, 'number'),
  });
  const server = (s) => ({
    id: field(s?.id, 'number'), name: field(s?.name, 'string'),
    is4k: field(s?.is4k, 'boolean'), isDefault: field(s?.isDefault, 'boolean'),
    profile: field(s?.activeProfileName, 'string'), folder: field(s?.activeDirectory, 'string'),
  });
  const P = { ADMIN: 2, MANAGE_REQUESTS: 16, REQUEST: 32, AUTO_APPROVE: 128, AUTO_APPROVE_MOVIE: 256,
    AUTO_APPROVE_TV: 512, REQUEST_ADVANCED: 8192, REQUEST_MOVIE: 262144, REQUEST_TV: 524288 };
  const perms = (v) => Object.keys(P).filter((k) => (field(v, 'number') & P[k]) === P[k]);
  const [status, me, net, main, radarr, sonarr, rules, users] = await Promise.all([
    get('/api/v1/status'), get('/api/v1/auth/me'), get('/api/v1/settings/network'),
    get('/api/v1/settings/main'), get('/api/v1/settings/radarr'), get('/api/v1/settings/sonarr'),
    get('/api/v1/overrideRule'), get('/api/v1/user?take=100&skip=0'),
  ]);
  const report = {
    version: field(status.version, 'string'),
    origin: location.origin,
    me: { id: field(me.id, 'number'), perms: perms(me.permissions) },
    csrfProtection: field(net.csrfProtection, 'boolean') ?? field(net.error, 'number') ?? unknown,
    defaultQuotas: main.defaultQuotas
      ? { movie: quota(main.defaultQuotas.movie), tv: quota(main.defaultQuotas.tv) }
      : field(main.error, 'number'),
    partialRequestsEnabled: field(main.partialRequestsEnabled, 'boolean'),
    enableSpecialEpisodes: field(main.enableSpecialEpisodes, 'boolean'),
    radarr: Array.isArray(radarr) ? radarr.map(server) : error(radarr),
    sonarr: Array.isArray(sonarr)
      ? sonarr.map((s) => ({ ...server(s), animeProfile: field(s?.activeAnimeProfileName, 'string'),
          animeFolder: field(s?.activeAnimeDirectory, 'string'), seasonFolders: field(s?.enableSeasonFolders, 'boolean'),
          monitorNewItems: field(s?.monitorNewItems, 'string') }))
      : error(sonarr),
    overrideRules: Array.isArray(rules)
      ? { movie: rules.filter((r) => r?.radarrServiceId != null).length,
          tv: rules.filter((r) => r?.sonarrServiceId != null).length }
      : error(rules),
    users: Array.isArray(users.results)
      ? users.results.map((u) => ({ id: field(u?.id, 'number'), perms: perms(u?.permissions),
          movieQuota: field(u?.movieQuotaLimit, 'number') ?? 'default',
          tvQuota: field(u?.tvQuotaLimit, 'number') ?? 'default' }))
      : error(users),
  };
  console.log(JSON.stringify(report, null, 2));
})();
