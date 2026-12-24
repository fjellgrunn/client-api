type Parent = { readonly kt: string; readonly lk: string | number };
type Key = { readonly kt: string; readonly pk: string | number; readonly loc?: readonly Parent[] };

function segment(id: string | number): string {
  if ((typeof id !== 'string' && !Number.isFinite(id)) || id === '' || id === '.' || id === '..') {
    throw new Error('Invalid item or parent identifier');
  }
  return encodeURIComponent(id);
}

export function routePath(itemType: string, aliases: string[], parentTypes: readonly string[]) {
  const names = [...aliases];
  const types = [...parentTypes];
  if (types.length + 1 !== names.length || types.length > 5 ||
    [itemType, ...types].some(type => typeof type !== 'string' || !type.trim()) ||
    names.some(name => typeof name !== 'string' || !/^[\w~-][\w.~-]*$/.test(name))) {
    throw new Error('Invalid route aliases or parent types');
  }
  const verify = (locations: readonly Parent[]) => {
    if (!Array.isArray(locations) || locations.length !== types.length ||
      types.some((type, i) => locations[i]?.kt !== type)) {
      throw new Error('Parent locations must be complete and in immediate-parent-first order');
    }
    return true;
  };
  const path = (key: Key | Parent[]) => {
    const locations = Array.isArray(key) ? key : key.loc ?? [];
    verify(locations);
    const parts = [...locations].reverse().flatMap((parent, index) => [names[index], segment(parent.lk)]);
    parts.push(names[types.length]);
    if (!Array.isArray(key)) {
      if (key.kt !== itemType) throw new Error('Unexpected item key type');
      parts.push(segment(key.pk));
    }
    return '/' + parts.join('/');
  };
  return { verify, path };
}

// URL segments arrive as strings. Only match the exact decimal spelling of
// a safe integer. Do not parse, trim or change the authoritative key.
function sameId(left: unknown, right: unknown): boolean {
  return left === right ||
    (Number.isSafeInteger(left) && String(left) === right) ||
    (Number.isSafeInteger(right) && String(right) === left);
}

export function checkWriteRoute(
  item: Key | undefined, target: Key | undefined, locations?: readonly Parent[]
) {
  if (item && target && (item.kt !== target.kt || !sameId(item.pk, target.pk))) {
    throw new Error('Conflicting item key for write');
  }
  const parents = target?.loc ?? locations ?? item?.loc;
  for (const path of [item?.loc, target?.loc, locations]) {
    if (parents && path && (parents.length !== path.length ||
      parents.some((p, i) => p.kt !== path[i]?.kt || !sameId(p.lk, path[i]?.lk)))) {
      throw new Error('Conflicting parent locations for write');
    }
  }
}
