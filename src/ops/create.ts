import {
  CreateMethod,
  CreateOptions,
  Item,
  LocKeyArray
} from "@fjell/types";
import { HttpApi } from "@fjell/http-api";

import { checkWriteRoute } from '../routePath.js';
import { ClientApiOptions } from "../ClientApiOptions.js";
import { markUnknown, prepareCreate } from "../createReplay.js";
import LibLogger from "../logger.js";
import { Utilities } from "../Utilities.js";
import { calculateRetryDelay, enhanceError, getHttpStatus, shouldRetryError } from "./errorHandling.js";

const logger = LibLogger.get('client-api', 'ops', 'create');

// Only called with a server-backed replay contract. A conflict must stay
// terminal even if an error message happens to contain "timeout".
function canReplay(error: unknown): boolean {
  if (!error || typeof error !== 'object') return false;
  const status = getHttpStatus(error);
  const retryable = shouldRetryError(error);
  if (status && status >= 400 && status < 500) return status === 408 || status === 429;
  if (retryable) return true;
  // Fetch wraps a dropped socket in TypeError("fetch failed").
  const cause = 'cause' in error ? error.cause : void 0;
  const code = 'code' in error ? error.code
    : cause && typeof cause === 'object' && 'code' in cause ? cause.code : void 0;
  return code === 'UND_ERR_SOCKET' || code === 'ECONNRESET' || code === 'ETIMEDOUT';
}

export const getCreateOperation = <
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

  ): CreateMethod<V, S, L1, L2, L3, L4, L5> => {

  const create = async (
    item: Partial<Item<S, L1, L2, L3, L4, L5>>,
    options?: CreateOptions<S, L1, L2, L3, L4, L5>
  ): Promise<V> => {
    const requestedKey = options?.key ?? item.key;
    const strictRoute = !!(apiOptions.parentTypes || apiOptions.createReplay || requestedKey?.loc);
    const locations: LocKeyArray<L1, L2, L3, L4, L5> | [] = options?.locations ??
      (strictRoute ? requestedKey?.loc ?? item.key?.loc : void 0) ?? [];
    checkWriteRoute(item.key, options?.key, strictRoute ? locations : options?.locations);
    if (apiOptions.parentTypes) {
      if (options?.key?.loc) utilities.getPath(options.key);
      if (item.key?.loc) utilities.getPath(item.key);
    }
    const requestOptions = Object.assign({}, apiOptions.postOptions, { isAuthenticated: apiOptions.writeAuthenticated });
    utilities.verifyLocations(locations);
    
    // A key is part of the JSON item. Spreading its members into the body
    // would change user fields and cause servers to allocate a different ID.
    const itemToCreate = options?.key ? { ...item, key: options.key } : item;

    const loc: LocKeyArray<L1, L2, L3, L4, L5> | [] = locations;
    const operationContext = {
      operation: 'create',
      path: utilities.getPath(loc),
      itemType: typeof item,
      hasLocations: locations.length > 0
    };

    const transport = apiOptions.createReplay;
    // Capture the identity too. Callers can mutate location arrays while a response is pending.
    const parents = strictRoute ? locations.map(({ kt, lk }) => ({ kt, lk })) : void 0;
    const expected = requestedKey && { kt: requestedKey.kt, pk: requestedKey.pk };
    const request = transport && prepareCreate(transport, operationContext.path, itemToCreate,
      requestOptions.isAuthenticated ?? true);
    const retryConfig = {
      maxRetries: 3,
      initialDelayMs: 1000,
      maxDelayMs: 30000,
      backoffMultiplier: 2,
      ...apiOptions.retryConfig,
      ...apiOptions.writeRetryConfig
    };
    const retries = request && Number.isSafeInteger(retryConfig.maxRetries) ? retryConfig.maxRetries : 0;
    let lastError: unknown;
    let attempts = 0;
    let received = false;
    let unknown = false;

    // Never fall back to a plain POST if a replay transport fails.
    do {
      if (attempts > 0 && transport && request) {
        try {
          if (transport.currentActor() !== request.actor) break;
        } catch {
          // Losing the session must not hide the original ambiguous write.
          break;
        }
      }
      attempts++;
      try {
        const raw = transport && request
          ? await transport.post(request) as V
          : await api.httpPost<V>(operationContext.path, itemToCreate, requestOptions);
        received = true;
        const result = await utilities.processOne(Promise.resolve(raw));
        utilities.validatePK(result);
        const id = result?.key?.pk;
        if (!Number.isFinite(id) && !(typeof id === 'string' && id.length)) {
          throw new Error('Create response lacks a record identifier');
        }
        checkWriteRoute(result.key, expected, parents);
        if (parents?.length && !result.key.loc) throw new Error('Create response lacks parent locations');
        return result;
      } catch (error) {
        lastError = error;
        // A later authentication or validation failure does not establish that
        // an earlier request was never committed.
        const status = getHttpStatus(error);
        unknown ||= received || !status || status < 400 || status >= 500 || status === 408;
        // A response that fails local parsing or validation cannot be fixed by reposting.
        if (received || attempts > retries || !canReplay(error)) break;
        const delay = calculateRetryDelay(attempts - 1, retryConfig);
        logger.warning('Retrying idempotent create', { attempts, delay });
        await new Promise(resolve => setTimeout(resolve, delay));
      }
    } while (attempts <= retries);

    const status = getHttpStatus(lastError);
    const context = {
      ...operationContext,
      ...(unknown && { outcome: 'unknown' }),
      ...(request && { requestId: request.requestId })
    };
    const enhanced = enhanceError(lastError, context);
    const finalError = unknown ? markUnknown(enhanced, request?.requestId) : enhanced;
    try {
      apiOptions.errorHandler?.(finalError, context);
    } catch {
      logger.error('Custom error handler failed');
    }
    logger.error('Create operation failed', { attempts, status, unknown });
    throw finalError;
  };

  return create;
}
