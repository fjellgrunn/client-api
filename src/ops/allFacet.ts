import {
  AllFacetOperationMethod,
  Item,
  LocKeyArray
} from "@fjell/types";
import { HttpApi } from "@fjell/http-api";

import { ClientApiOptions } from "../ClientApiOptions.js";
import LibLogger from "../logger.js";
import { Utilities } from "../Utilities.js";

const logger = LibLogger.get('client-api', 'ops', 'allFacet');

export const getAllFacetOperation = <
  V extends Item<S, L1, L2, L3, L4, L5>,
  S extends string,
  L1 extends string = never,
  L2 extends string = never,
  L3 extends string = never,
  L4 extends string = never,
  L5 extends string = never>(
    api: HttpApi,
    apiOptions: ClientApiOptions,
    utilities: Utilities<V, S, L1, L2, L3, L4, L5>

  ): AllFacetOperationMethod<L1, L2, L3, L4, L5> => {

  const allFacet = async (
    facet: string,
    params: Record<string, string | number | boolean | Date | Array<string | number | boolean | Date>> = {},
    locations: LocKeyArray<L1, L2, L3, L4, L5> | [] = []
  ): Promise<V[]> => {
    const requestOptions = Object.assign({}, apiOptions.getOptions, { isAuthenticated: apiOptions.writeAuthenticated, params });
    logger.default('allFacet', { facet, locations, requestOptions });
    utilities.verifyLocations(locations);

    const loc: LocKeyArray<L1, L2, L3, L4, L5> | [] = locations;

    const raw = await api.httpGet<V | V[]>(
      `${utilities.getPath(loc)}/${facet}`,
      requestOptions,
    );

    // Normalize single-object or array facet responses (servers may return either)
    let items: V[] = [];
    if (Array.isArray(raw)) {
      items = raw;
    } else if (raw != null && typeof raw === 'object') {
      items = [raw as V];
    } else if (raw == null) {
      items = [];
    } else {
      logger.warning('Unexpected allFacet response shape', {
        facet,
        resultType: typeof raw,
      });
      items = [];
    }

    return utilities.processArray(Promise.resolve(items));
  };

  return allFacet;
}
