import type { HttpApi } from '@fjell/http-api';
import type { Item } from '@fjell/types';
import type { PathNamesArray } from './AItemAPI.js';
import type { ClientApiOptions } from './ClientApiOptions.js';
import { createCItemApi } from './CItemAPI.js';
import { routePath } from './routePath.js';

type Part = readonly [type: string, alias: string];
type Parts = readonly [Part, Part, ...Part[]];
type TypeAt<T extends Parts, I extends number> = T[I] extends Part ? T[I][0] : never;
type KeyTypes<T extends Parts> = { -readonly [I in keyof T]: T[I] extends Part ? T[I][0] : never };

/**
 * Define a contained item and its ancestors once, immediate parent first.
 * Reuse kta for the cache / provider coordinate. URL segments run root first.
 */
export function defineContainedRoute<const T extends Parts>(...parts: T) {
  type S = TypeAt<T, 0>;
  type L1 = TypeAt<T, 1>;
  type L2 = TypeAt<T, 2>;
  type L3 = TypeAt<T, 3>;
  type L4 = TypeAt<T, 4>;
  type L5 = TypeAt<T, 5>;
  type Entity = Item<S, L1, L2, L3, L4, L5>;
  const types = parts.map(([type]) => type);
  const aliases = parts.map(([, alias]) => alias).reverse();
  const parentTypes = types.slice(1);
  routePath(types[0], aliases, parentTypes);
  return {
    // Array.map does not preserve tuple positions in TypeScript.
    kta: [...types] as KeyTypes<T>,
    createClient<V extends Entity = Entity>(api: HttpApi, options?: Omit<ClientApiOptions, 'parentTypes'>) {
      return createCItemApi<V, S, L1, L2, L3, L4, L5>(api, types[0] as S,
        aliases as PathNamesArray<L1, L2, L3, L4, L5>, { ...options, parentTypes });
    }
  };
}
