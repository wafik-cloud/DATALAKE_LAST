import { describe, expect, it, vi, afterEach } from 'vitest';
import { authenticatePortal, permissionsFromPortal } from './sihFish';
import { requireAdmin } from './requireAdmin';

afterEach(() => vi.unstubAllGlobals());
describe('SIH-FISH', () => {
  it('ignores local sessions and checks revocation on every call', async () => {
    const fetchPortal = vi.fn().mockResolvedValueOnce(Response.json({
      id: '1', login: 'alice', droits: { planning: 'v' },
    })).mockResolvedValueOnce(new Response(null, { status: 403 }));
    vi.stubGlobal('fetch', fetchPortal);
    const req = { headers: { cookie: 'pds_session=test', 'x-user': 'admin' } };
    const res = { locals: {}, sendStatus: vi.fn() };
    const next = vi.fn();
    const run = () => authenticatePortal(req as any, res as any, next);
    await run();
    expect(res.sendStatus).toHaveBeenCalledWith(401);
    req.headers.cookie += '; sihfish_session=' + 'a'.repeat(43);
    await run();
    expect(req.headers['x-user']).toBe('alice');
    await run();
    expect(next).toHaveBeenCalledTimes(1);
    expect(res.sendStatus).toHaveBeenCalledWith(403);
  });
  it.each([
    ['planning','v','GET','pelagic/schedule',true],
    ['planning','v','PUT','pelagic/schedule',false],
    ['planning','vm','POST','pelagic/schedules',false],
    ['planning','va','POST','pelagic/schedules',true],
    ['planning','vm','DELETE','pelagic/schedules/1',false],
    ['planning','vs','DELETE','pelagic/schedules/1',true],
    ['planning','vams','POST','pelagic/schedules/1/run',false],
    ['files','v','GET','storage/objects/download/',false],
    ['files','v','GET','storage/objects/content',false],
    ['files','v','DELETE','storage/objects',false],
    ['sync','va','POST','pelagic/sync',true],
    ['sync','v','POST','pelagic/sync',false],
    ['pelagic','vm','PUT','pelagic/settings',true],
    ['minio','vm','PUT','pelagic/settings',false],
  ] as const)('%s %s %s %s', (screen, rights, method, route, allowed) => {
    const [group, ...parts] = route.split('/');
    const req = { method, baseUrl: '/api/admin/' + group, path: '/' + parts.join('/') };
    const user = { portal: true, permissions: permissionsFromPortal({ [screen]: rights }) };
    const next = vi.fn();
    requireAdmin(req as any, { locals: { user }, status: () => ({ json: vi.fn() }) } as any, next);
    expect(next.mock.calls.length).toBe(Number(allowed));
  });
});
