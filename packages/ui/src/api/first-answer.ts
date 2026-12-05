/**
 * Several asks for the same thing, answered by whichever answers first. A later ask is added beside an earlier one that has had no answer for a long time, never in place of it, so the earlier one
 * can still finish the read. It fails only when every ask failed (with the first failure).
 */
export type FirstAnswer<T> = { readonly promise: Promise<T>; add(attempt: Promise<T>): void };
export function firstAnswer<T>(first: Promise<T>): FirstAnswer<T> {
 let open = 0, done = false, failed = false, failure: unknown;
 let resolve!: (value: T) => void, reject!: (error: unknown) => void;
 const promise = new Promise<T>((yes, no) => { resolve = yes;reject = no; });
 const add = (attempt: Promise<T>) => {
  open++;
  attempt.then(value => { open--;if (!done) { done = true;resolve(value); } }, (error: unknown) => { open--;if (!failed) { failed = true;failure = error; }if (open === 0 && !done) { done = true;reject(failure); } });
 };
 add(first);
 return { promise, add };
}
