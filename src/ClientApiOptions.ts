import { Item } from "@fjell/types";
import { ClientApi } from "./ClientApi.js";
import { DeleteMethodOptions, GetMethodOptions, PostMethodOptions, PutMethodOptions } from "@fjell/http-api";
import { CreateReplayTransport } from "./createReplay.js";
import { RetryConfig } from "./http/HttpWrapper.js";

export interface ClientApiOptions {
  /** Strict ordered parent chain, immediate parent first. Prefer defineContainedRoute. */
  parentTypes?: readonly string[];
  readAuthenticated?: boolean;
  allAuthenticated?: boolean;
  writeAuthenticated?: boolean;
  parentApi?: ClientApi<
    Item<string, string | never, string | never, string | never, string | never, string | never>,
    string,
    string | never,
    string | never,
    string | never,
    string | never,
    string | never
  >;
  getOptions?: Partial<GetMethodOptions>;
  postOptions?: Partial<PostMethodOptions>;
  putOptions?: Partial<PutMethodOptions>;
  deleteOptions?: Partial<DeleteMethodOptions>;

  /** Shared retry defaults. A create is never replayed without createReplay. */
  retryConfig?: RetryConfig;
  /** Override the defaults for reads supporting retries (get, find). */
  readRetryConfig?: RetryConfig;
  /** Override the defaults for update, remove and explicitly replayable creates. */
  writeRetryConfig?: RetryConfig;
  /** Replace the standard POST with a transport backed by server-side deduplication. */
  createReplay?: CreateReplayTransport;

  /** Whether to enable comprehensive error handling and logging (default: true) */
  enableErrorHandling?: boolean;

  /** Custom error handler for additional error processing */
  errorHandler?: (error: any, context?: Record<string, any>) => void;
}
