// The parts of the Workers runtime used here that the DOM types do not have.
declare module "cloudflare:workers" {
  export abstract class DurableObject<Env = unknown> {
    constructor(ctx: DurableObjectState, env: Env);
    protected ctx: DurableObjectState;
    protected env: Env;
  }
}

interface DurableObjectState {
  waitUntil(promise: Promise<unknown>): void;
  storage: {
    /** Synchronous storage of SQLite-backed objects. */
    kv: {
      get<T>(key: string): T | undefined;
      put(key: string, value: unknown): void;
      delete(key: string): boolean;
      list<T>(options?: { prefix?: string }): Iterable<[string, T]>;
    };
  };
}
