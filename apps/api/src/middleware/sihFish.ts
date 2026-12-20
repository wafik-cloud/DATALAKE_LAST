import type { RequestHandler } from 'express';

export function permissionsFromPortal(d: Record<string, string>) {
  const view = (key: string) => typeof d[key] === 'string' && d[key].includes('v');
  const permissions = ['dashboard', 'planning', 'sync', 'jobs', 'files', 'minio', 'pelagic', 'maintenance'].filter(view);
  if (view('files') && view('download')) permissions.push('files.download');
  for (const [screen, action, permission] of [
    ['files', 's', 'files.delete'], ['sync', 'a', 'imports.run'],
    ['planning', 'a', 'planning.create'], ['planning', 'm', 'planning.manage'],
    ['planning', 's', 'planning.delete'], ['minio', 'm', 'minio.manage'],
    ['pelagic', 'm', 'pelagic.manage'],
  ]) {
    if (view(screen) && d[screen].includes(action)) permissions.push(permission);
  }
  return permissions;
}

// Same HTTPS origin behind Caddy. No local fallback or cached authorization.
export const authenticatePortal: RequestHandler = async (req, res, next) => {
  const cookie = req.headers.cookie?.split(';').map(s => s.trim()).find(s => /^sihfish_session=[\w-]{43}$/.test(s));
  if (!cookie) { res.sendStatus(401); return; }
  try {
    const response = await fetch('http://portail:8080/api/datalake', {
      headers: { cookie }, signal: AbortSignal.timeout(4000), redirect: 'error',
    });
    if (!response.ok) {
      res.sendStatus([401, 403].includes(response.status) ? response.status : 503);
      return;
    }
    const { id, login, name, email, droits } = await response.json() as {
      id: string; login: string; name: string; email: string; droits: Record<string, string>;
    };
    const permissions = permissionsFromPortal(droits);
    if (!permissions.length || !id || !login) { res.sendStatus(403); return; }
    res.locals.user = { id: 'sih:' + id, login, name, email, active: true, isAdmin: false,
      mustChangePassword: false, permissions, portal: true };
    req.headers['x-user'] = login;
  } catch {
    res.sendStatus(503);
    return;
  }
  next();
};
