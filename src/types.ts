export const ALL_EXCHANGES = [
  'hyperliquid',
  'binance',
  'bybit',
  'okx',
  'bitget',
  'kucoin',
  'gateio',
  'coinbase',
  'kraken',
  'htx',
] as const;

export type ExchangeId = (typeof ALL_EXCHANGES)[number];

export interface MarketSpec {
  exchange: ExchangeId;
  marketType: 'spot' | 'perp';
  symbol: string;
  base: string;
  quote: string;
  status: string;
  tickSize: string;
  stepSize: string;
  minSize: string;
  maxLeverage?: number;
}

export interface ExchangeError {
  exchange: ExchangeId;
  message: string;
}

export interface FetchMarketsResult {
  markets: MarketSpec[];
  errors: ExchangeError[];
  fetchedAt: string;
}

export interface FetchMarketsOptions {
  exchanges?: ExchangeId[];
  timeoutMs?: number;
}
