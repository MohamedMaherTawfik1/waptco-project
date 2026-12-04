/* eslint-disable @typescript-eslint/no-unsafe-assignment, @typescript-eslint/no-unsafe-member-access, @typescript-eslint/no-unsafe-call */
const mockStore = new Map<string, string>();
let mockAvailable = true;
const mockClient = {
  isReady: true, isOpen: true, on: jest.fn(), connect: jest.fn(async () => undefined), destroy: jest.fn(),
  get: jest.fn(async (key: string) => { if (!mockAvailable) throw new Error('offline'); return mockStore.get(key) ?? null; }),
  set: jest.fn(async (key: string, value: string, options: { NX?: boolean }) => { if (!mockAvailable) throw new Error('offline'); if (options.NX && mockStore.has(key)) return null; mockStore.set(key, value); return 'OK'; }),
  eval: jest.fn(async (script: string, opts: { keys: string[]; arguments: string[] }) => {
    if (!mockAvailable) throw new Error('offline');
    const [a, b, c] = opts.keys, args = opts.arguments;
    if (script.includes("'INCR'")) {
      const n = Number(mockStore.get(a) ?? 0) + 1; mockStore.set(a, String(n));
      if (b) opts.keys.slice(1).forEach((key) => mockStore.delete(key));
      return n;
    }
    if (script.includes("'SET'")) {
      if ((mockStore.get(a) ?? '') === args[0] && mockStore.get(c) === args[2]) mockStore.set(b, args[1]);
      return 1;
    }
    if (mockStore.get(a) === args[0]) mockStore.delete(a);
    return 1;
  }),
};
jest.mock('redis', () => ({ createClient: () => mockClient }));
import { PublicCacheService } from './public-cache.service';

beforeEach(() => { process.env.REDIS_URL = 'redis://localhost'; mockStore.clear(); mockAvailable = true; });
afterEach(() => { delete process.env.REDIS_URL; });
it('caches, invalidates, coalesces requests and never caches errors', async () => {
  const cache = new PublicCacheService();
  const load = jest.fn(async () => ({ value: 1 }));
  await Promise.all([cache.get('home', load), cache.get('home', load)]);
  await cache.get('home', load);
  expect(load).toHaveBeenCalledTimes(1);
  const aboutLoad = jest.fn(async () => ({ value: 'about' }));
  await cache.get('about', aboutLoad);
  await cache.get('about', aboutLoad);
  expect(aboutLoad).toHaveBeenCalledTimes(1);
  const solutionsLoad = jest.fn(async () => ({ value: 'solutions' }));
  mockStore.set('waptco:public:solutions-v2', '{"validationFields":"old"}');
  await cache.get('solutions-v3', solutionsLoad);
  await cache.get('solutions-v3', solutionsLoad);
  expect(solutionsLoad).toHaveBeenCalledTimes(1);
  const industriesLoad = jest.fn(async () => ({ value: 'industries' }));
  await cache.get('industries', industriesLoad);
  await cache.get('industries', industriesLoad);
  expect(industriesLoad).toHaveBeenCalledTimes(1);
  const partnersLoad = jest.fn(async () => ({ value: 'partners' }));
  await cache.get('partners', partnersLoad); await cache.get('partners', partnersLoad);
  expect(partnersLoad).toHaveBeenCalledTimes(1);
  const resourcesLoad = jest.fn(async () => ({ value: 'resources' }));
  await cache.get('resources', resourcesLoad); await cache.get('resources', resourcesLoad);
  expect(resourcesLoad).toHaveBeenCalledTimes(1);
  const contactLoad = jest.fn(async () => ({ value: 'contact' }));
  await cache.get('contact', contactLoad); await cache.get('contact', contactLoad);
  expect(contactLoad).toHaveBeenCalledTimes(1);
  expect(mockStore.get('waptco:public:solutions-v3')).not.toContain('validationFields');
  await cache.invalidate();
  await cache.get('home', load);
  await cache.get('about', aboutLoad);
  expect(aboutLoad).toHaveBeenCalledTimes(2);
  await cache.get('solutions-v3', solutionsLoad);
  expect(solutionsLoad).toHaveBeenCalledTimes(2);
  await cache.get('industries', industriesLoad);
  expect(industriesLoad).toHaveBeenCalledTimes(2);
  await cache.get('partners', partnersLoad);
  expect(partnersLoad).toHaveBeenCalledTimes(2);
  await cache.get('resources', resourcesLoad);
  expect(resourcesLoad).toHaveBeenCalledTimes(2);
  await cache.get('contact', contactLoad);
  expect(contactLoad).toHaveBeenCalledTimes(2);
  expect(load).toHaveBeenCalledTimes(2);
  await expect(cache.get('footer', async () => { throw new Error('failed'); })).rejects.toThrow('failed');
  expect(mockStore.has('waptco:public:footer')).toBe(false);
});
it('does not repopulate stale data after an invalidation', async () => {
  const cache = new PublicCacheService();
  let finish!: (value: string) => void;
  const pending = cache.get('home', () => new Promise<string>((resolve) => { finish = resolve; }));
  while (!finish) await new Promise((resolve) => setImmediate(resolve));
  await cache.invalidate(); finish('old'); await pending;
  expect(mockStore.has('waptco:public:home')).toBe(false);
  expect(await cache.get('home', async () => 'new')).toBe('new');
});
it('fails open to the database and signals rate fallback when Redis fails', async () => {
  const cache = new PublicCacheService(); mockAvailable = false;
  expect(await cache.get('home', async () => 'database')).toBe('database');
  expect(await cache.rate('127.0.0.1')).toBeUndefined();
});
it('enforces the configured distributed limit', async () => {
  process.env.PUBLIC_RATE_LIMIT = '2';
  const cache = new PublicCacheService();
  expect(await cache.rate('192.0.2.1')).toBe(true);
  expect(await cache.rate('192.0.2.1')).toBe(true);
  expect(await cache.rate('192.0.2.1')).toBe(false);
  delete process.env.PUBLIC_RATE_LIMIT;
});
