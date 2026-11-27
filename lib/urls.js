export function publicBaseUrl(req) {
  const configured = String(process.env.PUBLIC_APP_URL || '').replace(/\/$/, '');
  if (configured) return configured;
  const host = req?.headers?.['x-forwarded-host'] || req?.headers?.host;
  if (!host) return 'https://s-project-planner.vercel.app';
  const proto = req?.headers?.['x-forwarded-proto'] || (String(host).includes('localhost') ? 'http' : 'https');
  return `${proto}://${host}`;
}

export function projectOpenUrl(id, req) {
  return `${publicBaseUrl(req)}/?project=${encodeURIComponent(id)}`;
}

export function withOpenUrl(payload, id, req) {
  return {
    ...payload,
    id,
    url: projectOpenUrl(id, req),
    openUrl: projectOpenUrl(id, req),
    instruction:
      'Give the user this URL. Opening it loads the project into their browser. They can edit it locally and use Export JSON to download a copy.'
  };
}
