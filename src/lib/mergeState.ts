/**
 * Three-way merge for workspace sync between devices.
 *
 * base   = the cloud copy this device last synced
 * local  = this device's current state
 * remote = the cloud copy now (changed by another device)
 *
 * A field that only one side changed takes that side's value. Lists of items with an `id`
 * are merged item by item (adds, edits and deletes from both sides are kept). When both
 * sides changed the same value, this device's value wins.
 */

type Json = unknown;

const same = (a: Json, b: Json) => JSON.stringify(a) === JSON.stringify(b);

const isPlainObject = (v: Json): v is Record<string, Json> =>
  typeof v === "object" && v !== null && !Array.isArray(v);

const hasId = (v: Json): v is { id: string } =>
  isPlainObject(v) && (typeof v.id === "string" || typeof v.id === "number");

const isIdList = (v: Json): v is { id: string }[] => Array.isArray(v) && v.every(hasId);

function mergeIdLists(
  base: { id: string }[],
  local: { id: string }[],
  remote: { id: string }[]
): { id: string }[] {
  const byId = (list: { id: string }[]) => new Map(list.map((x) => [String(x.id), x]));
  const b = byId(base);
  const l = byId(local);
  const r = byId(remote);

  const out: { id: string }[] = [];
  const seen = new Set<string>();
  // Keep this device's order, then add items that only the other device has
  for (const id of [...l.keys(), ...r.keys()]) {
    if (seen.has(id)) continue;
    seen.add(id);
    const inB = b.get(id);
    const inL = l.get(id);
    const inR = r.get(id);
    if (inL && inR) {
      out.push(mergeValue(inB, inL, inR) as { id: string });
    } else if (inL && !inR) {
      // Missing in remote: deleted there (keep only if this device edited it), or new here
      if (!inB || !same(inB, inL)) out.push(inL);
    } else if (inR && !inL) {
      // Missing locally: deleted here (keep only if the other device edited it), or new there
      if (!inB || !same(inB, inR)) out.push(inR);
    }
  }
  return out;
}

export function mergeValue(base: Json, local: Json, remote: Json): Json {
  if (same(local, remote)) return local;
  if (same(local, base)) return remote;
  if (same(remote, base)) return local;

  if (isPlainObject(local) && isPlainObject(remote)) {
    const b = isPlainObject(base) ? base : {};
    const out: Record<string, Json> = {};
    const keys = new Set([...Object.keys(local), ...Object.keys(remote)]);
    for (const k of keys) {
      const inL = k in local;
      const inR = k in remote;
      if (inL && inR) out[k] = mergeValue(b[k], local[k], remote[k]);
      else if (inL) {
        if (!(k in b) || !same(b[k], local[k])) out[k] = local[k];
      } else if (!(k in b) || !same(b[k], remote[k])) out[k] = remote[k];
    }
    return out;
  }

  if (isIdList(local) && isIdList(remote)) {
    return mergeIdLists(isIdList(base) ? base : [], local, remote);
  }

  // Both sides changed the same plain value: this device wins
  return local;
}

export function mergeWorkspaceState<T>(base: T | null, local: T, remote: T): T {
  return mergeValue(base ?? {}, local, remote) as T;
}
