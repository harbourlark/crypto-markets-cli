import { ALL_EXCHANGES, type ExchangeId } from './types.js';

const VALID_EXCHANGES = new Set<string>(ALL_EXCHANGES);
const ASSET_RE = /^[A-Z0-9._-]{1,20}$/;

export const DEFAULT_TIMEOUT_MS = 12_000;
export const MIN_TIMEOUT_MS = 500;
export const MAX_TIMEOUT_MS = 60_000;
export const DEFAULT_SEARCH_LIMIT = 50;
export const MAX_LIMIT = 500;

export function isExchangeId(value: string): value is ExchangeId {
  return VALID_EXCHANGES.has(value);
}

export function normaliseExchanges(
  exchanges?: readonly ExchangeId[],
): ExchangeId[] {
  if (!exchanges || exchanges.length === 0) {
    return [...ALL_EXCHANGES];
  }
  const seen = new Set<ExchangeId>();
  const out: ExchangeId[] = [];
  for (const raw of exchanges) {
    const id = String(raw).trim().toLowerCase();
    if (!isExchangeId(id)) {
      throw new RangeError(
        `Unknown exchange "${raw}". Supported exchanges: ${ALL_EXCHANGES.join(', ')}`,
      );
    }
    if (!seen.has(id)) {
      seen.add(id);
      out.push(id);
    }
  }
  return out;
}

export function parseExchangesList(raw: string): ExchangeId[] {
  const parts = raw
    .split(',')
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
  if (parts.length === 0) {
    throw new RangeError(
      `Empty exchange list. Supported exchanges: ${ALL_EXCHANGES.join(', ')}`,
    );
  }
  const out: ExchangeId[] = [];
  const seen = new Set<ExchangeId>();
  for (const part of parts) {
    if (!isExchangeId(part)) {
      throw new RangeError(
        `Unknown exchange "${part}". Supported exchanges: ${ALL_EXCHANGES.join(', ')}`,
      );
    }
    if (!seen.has(part)) {
      seen.add(part);
      out.push(part);
    }
  }
  return out;
}

export function assertAssetCode(raw: string, label: string): string {
  const cleaned = raw.trim().toUpperCase();
  if (!ASSET_RE.test(cleaned)) {
    throw new RangeError(
      `Invalid ${label} "${raw}". Expected 1-20 alphanumeric characters.`,
    );
  }
  return cleaned;
}

export function assertSearchQuery(raw: string): string {
  const cleaned = raw.trim().toUpperCase();
  if (cleaned.length === 0 || cleaned.length > 40) {
    throw new RangeError('Search query must be between 1 and 40 characters.');
  }
  return cleaned;
}

export function assertTimeoutMs(timeoutMs?: number): number {
  if (timeoutMs === undefined) return DEFAULT_TIMEOUT_MS;
  if (
    !Number.isInteger(timeoutMs) ||
    timeoutMs < MIN_TIMEOUT_MS ||
    timeoutMs > MAX_TIMEOUT_MS
  ) {
    throw new RangeError(
      `timeoutMs must be an integer between ${MIN_TIMEOUT_MS} and ${MAX_TIMEOUT_MS}.`,
    );
  }
  return timeoutMs;
}

export function assertLimit(limit?: number, fallback = DEFAULT_SEARCH_LIMIT): number {
  if (limit === undefined) return fallback;
  if (!Number.isInteger(limit) || limit < 1 || limit > MAX_LIMIT) {
    throw new RangeError(`limit must be an integer between 1 and ${MAX_LIMIT}.`);
  }
  return limit;
}
