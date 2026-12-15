interface Shared {
  promise: Promise<unknown>;

  /** When a finished answer stops being handed out; unset while still on its way */
  until?: number;
}

const requests = new WeakMap<object, Map<string, Shared>>();

/**
 * Makes a request once for everyone who asks for the same thing: two cards
 * on a dashboard show the same pets, and would otherwise each read the same
 * history. Askers share a request while it is on its way and, for `keepMs`
 * after, its answer. A request that fails is not kept.
 * @param {object | undefined} owner - What the requests are made through (the connection); nothing is shared without one
 * @param {string} key - Names the request: the same key gets the same answer
 * @param {number} keepMs - How long a finished answer is shared for, in ms
 * @param {() => Promise<T>} request - Makes the request
 * @returns {Promise<T>} The answer
 */
export const sharedRequest = <T>(
  owner: object | undefined | null,
  key: string,
  keepMs: number,
  request: () => Promise<T>,
): Promise<T> => {
  if (!owner) return request();
  let made = requests.get(owner);
  if (!made) {
    made = new Map<string, Shared>();
    requests.set(owner, made);
  }
  const now = Date.now();
  // answers nobody can be handed any more are dropped as the map is used
  for (const [name, { until }] of made) {
    if (until !== undefined && until <= now) made.delete(name);
  }
  const shared = made.get(key);
  if (shared) return shared.promise as Promise<T>;

  const entry: Shared = { promise: request() };
  made.set(key, entry);
  const forget = () => {
    if (made.get(key) === entry) made.delete(key);
  };
  entry.promise.then(() => {
    if (keepMs > 0) entry.until = Date.now() + keepMs;
    else forget();
  }, forget);
  return entry.promise as Promise<T>;
};
