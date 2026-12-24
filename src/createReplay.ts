/** A single logical JSON create. Values are frozen before the first attempt. */
export interface CreateReplayRequest {
  readonly requestId: string;
  readonly actor: string;
  readonly operation: 'create';
  readonly path: string;
  readonly body: string;
  readonly isAuthenticated: boolean;
}

/**
 * Supply only for endpoints that atomically bind the ID to the authenticated
 * actor, operation, full parent path and exact body. An identical replay must
 * return the original result. A conflicting use must be rejected.
 */
export interface CreateReplayTransport {
  currentActor(): string;
  requestId(): string;
  /** Send the ID with the request, authenticate independently and return parsed JSON. */
  post(request: CreateReplayRequest): Promise<unknown>;
}

export interface UnknownCreateOutcome extends Error {
  readonly outcome: 'unknown';
  readonly requestId?: string;
}

export function isCreateOutcomeUnknown(error: unknown): error is UnknownCreateOutcome {
  return error instanceof Error && 'outcome' in error && error.outcome === 'unknown';
}

export function prepareCreate(
  transport: CreateReplayTransport,
  path: string,
  item: object,
  isAuthenticated: boolean
): CreateReplayRequest {
  const body = JSON.stringify(item);
  const requestId = transport.requestId();
  const actor = transport.currentActor();
  if (typeof actor !== 'string' || !actor.trim() || typeof requestId !== 'string' || !requestId.trim()) {
    throw new Error('Create replay requires an actor and a request ID');
  }
  if (typeof body !== 'string') throw new Error('Create replay requires a JSON payload');
  return Object.freeze({ requestId, actor, operation: 'create', path, body, isAuthenticated });
}

export function markUnknown(error: unknown, requestId?: string): UnknownCreateOutcome {
  // Preserve typed HTTP errors when possible, including the status and cause.
  const message = error && typeof error === 'object' && 'message' in error && typeof error.message === 'string'
    ? error.message : 'Create outcome unknown';
  const target = error instanceof Error && Object.isExtensible(error) && !('outcome' in error) && !('requestId' in error)
    ? error : new Error(message, { cause: error });
  return Object.assign(target, { outcome: 'unknown' as const, ...(requestId && { requestId }) });
}
