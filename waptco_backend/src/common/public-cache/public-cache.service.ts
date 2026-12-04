import { Injectable, OnModuleDestroy } from '@nestjs/common';
import { createClient } from 'redis';
import { randomUUID, createHash } from 'node:crypto';

@Injectable()
export class PublicCacheService implements OnModuleDestroy {
  private client: ReturnType<typeof createClient> | undefined;
  private readonly flights = new Map<string, Promise<unknown>>();
  private readonly ttl = Math.max(1, Number(process.env.PUBLIC_CACHE_TTL_SECONDS) || 300);
  readonly limit = Math.max(1, Number(process.env.PUBLIC_RATE_LIMIT) || 120);
  readonly window = Math.max(1, Number(process.env.PUBLIC_RATE_WINDOW_SECONDS) || 60);
  constructor() {
    if (!process.env.REDIS_URL) return;
    this.client = createClient({ url: process.env.REDIS_URL, disableOfflineQueue: true, socket: { connectTimeout: 1000, reconnectStrategy: (n) => Math.min(1000 * (n + 1), 10000) } });
    this.client.on('error', () => undefined);
    void this.client.connect().catch(() => undefined);
  }
  async onModuleDestroy() { if (this.client?.isOpen) this.client.destroy(); }
  private async run<T>(fn: (client: ReturnType<typeof createClient>) => Promise<T>): Promise<T | undefined> {
    if (!this.client?.isReady) return undefined;
    try { return await Promise.race([fn(this.client), new Promise<undefined>((resolve) => setTimeout(() => resolve(undefined), 500))]); } catch { return undefined; }
  }
  async rate(ip: string): Promise<boolean | undefined> {
    const key = 'waptco:public:rate:' + createHash('sha256').update(ip).digest('hex');
    const count = await this.run((c) => c.eval("local n=redis.call('INCR',KEYS[1]); if n==1 then redis.call('EXPIRE',KEYS[1],ARGV[1]) end; return n", { keys: [key], arguments: [String(this.window)] }));
    return typeof count === 'number' ? count <= this.limit : undefined;
  }
  async invalidate() {
    await this.run((c) => c.eval("redis.call('INCR',KEYS[1]); return redis.call('DEL',KEYS[2],KEYS[3],KEYS[4],KEYS[5],KEYS[6],KEYS[7],KEYS[8],KEYS[9],KEYS[10],KEYS[11],KEYS[12])", { keys: ['waptco:public:version', 'waptco:public:home', 'waptco:public:header', 'waptco:public:footer', 'waptco:public:about', 'waptco:public:solutions', 'waptco:public:solutions-v2', 'waptco:public:solutions-v3', 'waptco:public:industries', 'waptco:public:partners', 'waptco:public:resources', 'waptco:public:contact'], arguments: [] }));
  }
  async get<T>(key: string, load: () => Promise<T>): Promise<T> {
    const existing = this.flights.get(key);
    if (existing) return existing as Promise<T>;
    const promise = this.read(key, load);
    this.flights.set(key, promise);
    try { return await promise; } finally { this.flights.delete(key); }
  }
  private async read<T>(name: string, load: () => Promise<T>): Promise<T> {
    const key = 'waptco:public:' + name;
    const cached = await this.run((c) => c.get(key));
    if (typeof cached === 'string') { try { return JSON.parse(cached) as T; } catch { /* reload */ } }
    const version = await this.run((c) => c.get('waptco:public:version'));
    if (version === undefined) return load();
    const token = randomUUID();
    const lock = key + ':lock';
    const locked = await this.run((c) => c.set(lock, token, { NX: true, PX: 5000 }));
    if (locked !== 'OK') {
      for (let i = 0; i < 5; i++) {
        await new Promise((resolve) => setTimeout(resolve, 40));
        const retry = await this.run((c) => c.get(key));
        if (typeof retry === 'string') { try { return JSON.parse(retry) as T; } catch { break; } }
      }
      return load();
    }
    try {
      const value = await load();
      await this.run((c) => c.eval("if (redis.call('GET',KEYS[1]) or '')==ARGV[1] and redis.call('GET',KEYS[3])==ARGV[3] then return redis.call('SET',KEYS[2],ARGV[2],'EX',ARGV[4]) end return false", { keys: ['waptco:public:version', key, lock], arguments: [version ?? '', JSON.stringify(value), token, String(this.ttl)] }));
      return value;
    } finally {
      await this.run((c) => c.eval("if redis.call('GET',KEYS[1])==ARGV[1] then return redis.call('DEL',KEYS[1]) end return 0", { keys: [lock], arguments: [token] }));
    }
  }
}
