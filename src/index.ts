export type { CItemApi } from "./CItemAPI.js";
export type { PItemApi } from "./PItemAPI.js";
export type { ClientApi } from "./ClientApi.js";
export type { ClientApiOptions } from "./ClientApiOptions.js";

export { defineContainedRoute } from './containedRoute.js';
export { createCItemApi } from "./CItemAPI.js";
export { createPItemApi } from "./PItemAPI.js";

// Registry components
export * from './Instance.js';
export * from './InstanceFactory.js';
export * from './Registry.js';

export type { CreateReplayRequest, CreateReplayTransport, UnknownCreateOutcome } from './createReplay.js';
export { isCreateOutcomeUnknown } from './createReplay.js';

// Error handling
export * from './errors/index.js';
export * from './ops/errorHandling.js';

// Re-export FjellHttpError from http-api for convenience
export { FjellHttpError, isFjellHttpError, extractErrorInfo, type ErrorInfo } from '@fjell/http-api';

// HTTP wrapper
export * from './http/HttpWrapper.js';
