// Type declarations for the shared IndexedDB layer in ./feedback-db.js.
// The runtime value lives on the global object (set by the classic script so the
// service worker can load the same file via importScripts).

export type FeedbackStatus = "pending" | "syncing" | "failed";

export interface FeedbackRecord {
  /** Unique record identifier (primary key in IndexedDB). */
  id: string;
  /** Unique idempotency key sent to the server to help prevent duplicates. */
  idempotencyKey: string;
  type: string;
  message: string;
  email: string;
  /** Submission timestamp (epoch ms). */
  at: number;
  status: FeedbackStatus;
  retryCount: number;
  /** Last time a send was attempted (epoch ms), or null. */
  lastAttemptAt: number | null;
  /** Earliest epoch ms at which the record may be retried. */
  nextAttemptAt: number;
  /** Last error information ("network", "http-503", ...), or null. */
  lastError: string | null;
  /** When the record was claimed for sending (epoch ms), or null. */
  claimedAt: number | null;
}

export interface FeedbackDB {
  DB_NAME: string;
  DB_VERSION: number;
  STORE: string;
  open(): Promise<IDBDatabase>;
  getAll(): Promise<FeedbackRecord[]>;
  get(id: string): Promise<FeedbackRecord | undefined>;
  put(record: FeedbackRecord): Promise<void>;
  delete(id: string): Promise<void>;
  /**
   * Atomically claim a record for sending.
   * Returns the claimed record with status="syncing" on success,
   * or null if record not found or status didn't match expectedStatus.
   */
  claimRecord(
    id: string,
    expectedStatus: FeedbackStatus,
  ): Promise<FeedbackRecord | null>;
  clear(): Promise<void>;
}

declare global {
  // Provided at runtime by ./feedback-db.js (classic script).
  var HealthMathsFeedbackDB: FeedbackDB;
}

export {};