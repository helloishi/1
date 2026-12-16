// Remembers a pure function's last call: the same arguments, compared by identity, return the same result object.
// Data hooks that many components call use it, so they all share one result instead of each building its own.

export function memoLast<A extends readonly unknown[], R>(
  compute: (...args: A) => R,
): (...args: A) => R {
  let last: { args: A; result: R } | undefined;
  return (...args) => {
    if (last !== undefined && sameArgs(last.args, args)) return last.result;
    const result = compute(...args);
    last = { args, result };
    return result;
  };
}

function sameArgs(a: readonly unknown[], b: readonly unknown[]): boolean {
  return a.length === b.length && a.every((arg, i) => Object.is(arg, b[i]));
}
