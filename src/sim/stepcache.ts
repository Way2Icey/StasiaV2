// Answers that cannot change much within one step of the clock, kept only while that step runs. Outside a
// step (the UI, an action the player takes) nothing is kept, so what is shown is always fresh.
let memo: Map<string, unknown> | null = null;

/** Run a step with its own cache, cleared when it ends. */
export function withStepCache<T>(fn: () => T): T {
  const outer = memo;
  memo = new Map();
  try { return fn(); } finally { memo = outer; }
}

/** The value for `key`, worked out once per step (every time, outside a step). */
export function perStep<T>(key: string, fn: () => T): T {
  if (!memo) return fn();
  if (memo.has(key)) return memo.get(key) as T;
  const v = fn();
  memo.set(key, v);
  return v;
}
