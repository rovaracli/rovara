/**
 * The id a "Needs you" task row is hidden by (Batch 1204AD). Code names an inbox row `<session>.<kind>.<time in ms>`, where the session is the id Code gives the task's
 * session (`ses_` and the first 20 hex digits of the SHA-256 of `task-session\n<task id>`, the same sum Cloud's server uses to place a row). A row is hidden for one
 * moment of waiting: the time is when it started waiting, so a task that waits again for something new is a new key and shows again ("hidden until something new happens").
 * The sum is done here, in the page, so the shared list can drop a hidden row at once, with no round trip; tests/web/inbox-hide-1204ad.test.ts checks it against node's own.
 */
const K = new Uint32Array([
 0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5, 0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
 0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da, 0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
 0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85, 0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
 0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3, 0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
]);
const rotr = (value: number, bits: number): number => (value >>> bits) | (value << (32 - bits));
/** SHA-256 of a string (UTF-8) as lowercase hex, synchronously. */
export function sha256Hex(text: string): string {
 const bytes = new TextEncoder().encode(text), padded = new Uint8Array(((bytes.length + 9 + 63) >> 6) << 6);
 padded.set(bytes);padded[bytes.length] = 0x80;
 const view = new DataView(padded.buffer);
 view.setUint32(padded.length - 8, Math.floor((bytes.length * 8) / 0x100000000));view.setUint32(padded.length - 4, (bytes.length * 8) >>> 0);
 const state = new Uint32Array([0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19]), w = new Uint32Array(64);
 for (let block = 0; block < padded.length; block += 64) {
  for (let t = 0; t < 16; t++) w[t] = view.getUint32(block + t * 4);
  for (let t = 16; t < 64; t++) { const a = w[t - 15]!, b = w[t - 2]!;w[t] = (w[t - 16]! + (rotr(a, 7) ^ rotr(a, 18) ^ (a >>> 3)) + w[t - 7]! + (rotr(b, 17) ^ rotr(b, 19) ^ (b >>> 10))) >>> 0; }
  let [a, b, c, d, e, f, g, h] = state as unknown as [number, number, number, number, number, number, number, number];
  for (let t = 0; t < 64; t++) {
   const one = (h + (rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25)) + ((e & f) ^ (~e & g)) + K[t]! + w[t]!) >>> 0, two = ((rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22)) + ((a & b) ^ (a & c) ^ (b & c))) >>> 0;
   h = g;g = f;f = e;e = (d + one) >>> 0;d = c;c = b;b = a;a = (one + two) >>> 0;
  }
  [a, b, c, d, e, f, g, h].forEach((value, index) => { state[index] = (state[index]! + value) >>> 0; });
 }
 return [...state].map(word => word.toString(16).padStart(8, "0")).join("");
}
/** Code's session id for a task: `ses_` and the first 20 hex digits of the SHA-256 of `task-session\n<task id>` (cloud-server `codeSessionIdOf`). */
export const codeSessionIdOf = (taskId: string): string => `ses_${sha256Hex(`task-session\n${taskId}`).slice(0, 20)}`;
/** The id a task row is hidden by: its Code session, "needs_you", and when it started waiting (ms). */
export function hideKeyOf(row: { task: { taskId: string }; waitingSince: string }): string {
 const time = Date.parse(row.waitingSince);
 return `${codeSessionIdOf(row.task.taskId)}.needs_you.${String(Number.isFinite(time) ? Math.max(0, Math.trunc(time)) : 0)}`;
}
