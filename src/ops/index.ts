/* eslint-disable indent */
import { Item } from "@fjell/types"
import { getAllOperation } from "./all.js"
import { getActionOperation } from "./action.js"
import { Utilities } from "../Utilities.js"
import { HttpApi } from "@fjell/http-api"
import { getAllActionOperation } from "./allAction.js"
import { getOneOperation } from "./one.js"
import { getCreateOperation } from "./create.js"
import { getUpdateOperation } from "./update.js"
import { getUpsertOperation } from "./upsert.js"
import { getGetOperation } from "./get.js"
import { getRemoveOperation } from "./remove.js"
import { getFindOperation } from "./find.js"
import { ClientApiOptions } from "../ClientApiOptions.js"
import { ClientApi } from "../ClientApi.js"
import { getFindOneOperation } from "./findOne.js"
import { getFacetOperation } from "./facet.js"
import { getAllFacetOperation } from "./allFacet.js"

export const getOperations =
  <
    V extends Item<S, L1, L2, L3, L4, L5>,
    S extends string,
    L1 extends string = never,
    L2 extends string = never,
    L3 extends string = never,
    L4 extends string = never,
    L5 extends string = never>(
      api: HttpApi,
      apiOptions: ClientApiOptions,
      utilities: Utilities<V, S, L1, L2, L3, L4, L5>,

    ): ClientApi<V, S, L1, L2, L3, L4, L5> => {
    return {
      action: getActionOperation<V, S, L1, L2, L3, L4, L5>(
        api,
        apiOptions,
        utilities,
      ),
      all: getAllOperation<V, S, L1, L2, L3, L4, L5>(
        api,
        apiOptions,
        utilities,
      ),
      allAction: getAllActionOperation<V, S, L1, L2, L3, L4, L5>(
        api,
        apiOptions,
        utilities,
      ),
      allFacet: getAllFacetOperation<V, S, L1, L2, L3, L4, L5>(
        api,
        apiOptions,
        utilities,
      ),
      create: getCreateOperation<V, S, L1, L2, L3, L4, L5>(
        api,
        apiOptions,
        utilities,
      ),
      facet: getFacetOperation<V, S, L1, L2, L3, L4, L5>(
        api,
        apiOptions,
        utilities,
      ),
      findOne: getFindOneOperation<V, S, L1, L2, L3, L4, L5>(
        api,
        apiOptions,
        utilities,
      ),
      find: getFindOperation<V, S, L1, L2, L3, L4, L5>(
        api,
        apiOptions,
        utilities,
      ),
      get: getGetOperation<V, S, L1, L2, L3, L4, L5>(
        api,
        apiOptions,
        utilities,
      ),
      one: getOneOperation<V, S, L1, L2, L3, L4, L5>(
        api,
        apiOptions,
        utilities,
      ),
      remove: getRemoveOperation<V, S, L1, L2, L3, L4, L5>(
        api,
        apiOptions,
        utilities,
      ),
      update: getUpdateOperation<V, S, L1, L2, L3, L4, L5>(
        api,
        apiOptions,
        utilities,
      ),
      upsert: getUpsertOperation<V, S, L1, L2, L3, L4, L5>(
        api,
        apiOptions,
        utilities,
      ),
    }
  }