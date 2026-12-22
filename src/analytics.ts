import type { ExchangeId, MarketSpec } from './types.js';

export type TickRoundingMode = 'nearest' | 'down' | 'up';

export interface RoundedQuantityResult {
  rounded: number;
  meetsMinSize: boolean;
}

export interface ExchangeCoverageSummary {
  exchange: ExchangeId;
  totalMarkets: number;
  spotCount: number;
  perpCount: number;
  activeCount: number;
  uniqueQuotes: string[];
  maxLeverage: number | null;
  finestTickSize: string | null;
}

export interface VenueSpecHighlight {
  exchange: ExchangeId;
  symbol: string;
  marketType: 'spot' | 'perp';
  raw: string;
  value: number;
}

export interface VenueLeverageHighlight {
  exchange: ExchangeId;
  symbol: string;
  marketType: 'spot' | 'perp';
  maxLeverage: number;
}

export interface BaseAssetComparison {
  base: string;
  quote?: string;
  totalMatches: number;
  exchangesCovered: ExchangeId[];
  spotVenues: number;
  perpVenues: number;
  finestTick: VenueSpecHighlight | null;
  smallestStep: VenueSpecHighlight | null;
  lowestMinSize: VenueSpecHighlight | null;
  highestLeverage: VenueLeverageHighlight | null;
  markets: MarketSpec[];
}

const ACTIVE_STATUSES = new Set([
  'active',
  'trading',
  'online',
  'live',
  'tradable',
  'open',
]);

export function parsePositiveDecimal(value: string): number | null {
  const trimmed = value.trim();
  if (!trimmed || trimmed === '-' || trimmed.toUpperCase() === 'N/A') {
    return null;
  }
  const parsed = Number(trimmed);
  if (!Number.isFinite(parsed) || parsed <= 0) {
    return null;
  }
  return parsed;
}

export function countDecimalPlaces(value: string): number | null {
  if (parsePositiveDecimal(value) === null) {
    return null;
  }
  const lower = value.trim().toLowerCase();
  const [mantissa, expPart] = lower.split('e');
  const [, fracRaw = ''] = mantissa.split('.');
  const fracTrimmed = fracRaw.replace(/0+$/, '');
  const exp = expPart !== undefined ? Number.parseInt(expPart, 10) : 0;
  if (!Number.isFinite(exp)) {
    return null;
  }
  return Math.max(0, fracTrimmed.length - exp);
}

export function roundPriceToTick(
  price: number,
  tickSize: string,
  mode: TickRoundingMode = 'nearest',
): number | null {
  if (!Number.isFinite(price) || price <= 0) {
    return null;
  }
  const tick = parsePositiveDecimal(tickSize);
  if (tick === null) {
    return null;
  }
  const decimals = countDecimalPlaces(tickSize) ?? 0;
  const ratio = price / tick;
  let steps: number;
  if (mode === 'down') {
    steps = Math.floor(ratio + 1e-12);
  } else if (mode === 'up') {
    steps = Math.ceil(ratio - 1e-12);
  } else {
    steps = Math.round(ratio);
  }
  const raw = steps * tick;
  return Number(raw.toFixed(Math.min(decimals, 12)));
}

export function roundQuantityToStep(
  quantity: number,
  stepSize: string,
  minSize?: string,
): RoundedQuantityResult | null {
  if (!Number.isFinite(quantity) || quantity <= 0) {
    return null;
  }
  const step = parsePositiveDecimal(stepSize);
  if (step === null) {
    return null;
  }
  const decimals = countDecimalPlaces(stepSize) ?? 0;
  const steps = Math.floor(quantity / step + 1e-12);
  const rounded = Number((steps * step).toFixed(Math.min(decimals, 12)));
  const minVal = minSize !== undefined ? parsePositiveDecimal(minSize) : null;
  const meetsMinSize =
    minVal === null ? rounded > 0 : rounded + 1e-12 >= minVal;
  return { rounded, meetsMinSize };
}

function isStatusActive(status: string): boolean {
  return ACTIVE_STATUSES.has(status.trim().toLowerCase());
}

export function summariseExchangeCoverage(
  markets: readonly MarketSpec[],
): ExchangeCoverageSummary[] {
  const byExchange = new Map<ExchangeId, MarketSpec[]>();
  for (const m of markets) {
    const list = byExchange.get(m.exchange);
    if (list) {
      list.push(m);
    } else {
      byExchange.set(m.exchange, [m]);
    }
  }

  const summaries: ExchangeCoverageSummary[] = [];
  for (const [exchange, list] of byExchange.entries()) {
    let spotCount = 0;
    let perpCount = 0;
    let activeCount = 0;
    let maxLeverage: number | null = null;
    let finestTickVal = Number.POSITIVE_INFINITY;
    let finestTickSize: string | null = null;
    const quotes = new Set<string>();

    for (const m of list) {
      if (m.marketType === 'perp') {
        perpCount += 1;
      } else {
        spotCount += 1;
      }
      if (isStatusActive(m.status)) {
        activeCount += 1;
      }
      if (m.quote) {
        quotes.add(m.quote.toUpperCase());
      }
      if (
        m.maxLeverage !== undefined &&
        Number.isFinite(m.maxLeverage) &&
        (maxLeverage === null || m.maxLeverage > maxLeverage)
      ) {
        maxLeverage = m.maxLeverage;
      }
      const tick = parsePositiveDecimal(m.tickSize);
      if (tick !== null && tick < finestTickVal) {
        finestTickVal = tick;
        finestTickSize = m.tickSize;
      }
    }

    summaries.push({
      exchange,
      totalMarkets: list.length,
      spotCount,
      perpCount,
      activeCount,
      uniqueQuotes: [...quotes].sort(),
      maxLeverage,
      finestTickSize,
    });
  }

  summaries.sort(
    (a, b) =>
      b.totalMarkets - a.totalMarkets || a.exchange.localeCompare(b.exchange),
  );
  return summaries;
}

export function compareBaseAssetSpecs(
  markets: readonly MarketSpec[],
  base: string,
  quote?: string,
): BaseAssetComparison {
  const targetBase = base.trim().toUpperCase();
  const targetQuote = quote?.trim().toUpperCase();

  const matched = markets
    .filter((m) => {
      if (m.base.toUpperCase() !== targetBase) return false;
      if (targetQuote && m.quote.toUpperCase() !== targetQuote) return false;
      return true;
    })
    .sort((a, b) => {
      if (a.marketType !== b.marketType) {
        return a.marketType === 'perp' ? -1 : 1;
      }
      return (
        a.exchange.localeCompare(b.exchange) ||
        a.symbol.localeCompare(b.symbol)
      );
    });

  const exchangeSet = new Set<ExchangeId>();
  let spotVenues = 0;
  let perpVenues = 0;
  let finestTick: VenueSpecHighlight | null = null;
  let smallestStep: VenueSpecHighlight | null = null;
  let lowestMinSize: VenueSpecHighlight | null = null;
  let highestLeverage: VenueLeverageHighlight | null = null;

  for (const m of matched) {
    exchangeSet.add(m.exchange);
    if (m.marketType === 'perp') {
      perpVenues += 1;
    } else {
      spotVenues += 1;
    }

    const tick = parsePositiveDecimal(m.tickSize);
    if (tick !== null && (finestTick === null || tick < finestTick.value)) {
      finestTick = {
        exchange: m.exchange,
        symbol: m.symbol,
        marketType: m.marketType,
        raw: m.tickSize,
        value: tick,
      };
    }

    const step = parsePositiveDecimal(m.stepSize);
    if (step !== null && (smallestStep === null || step < smallestStep.value)) {
      smallestStep = {
        exchange: m.exchange,
        symbol: m.symbol,
        marketType: m.marketType,
        raw: m.stepSize,
        value: step,
      };
    }

    const min = parsePositiveDecimal(m.minSize);
    if (min !== null && (lowestMinSize === null || min < lowestMinSize.value)) {
      lowestMinSize = {
        exchange: m.exchange,
        symbol: m.symbol,
        marketType: m.marketType,
        raw: m.minSize,
        value: min,
      };
    }

    if (
      m.maxLeverage !== undefined &&
      Number.isFinite(m.maxLeverage) &&
      (highestLeverage === null || m.maxLeverage > highestLeverage.maxLeverage)
    ) {
      highestLeverage = {
        exchange: m.exchange,
        symbol: m.symbol,
        marketType: m.marketType,
        maxLeverage: m.maxLeverage,
      };
    }
  }

  return {
    base: targetBase,
    ...(targetQuote ? { quote: targetQuote } : {}),
    totalMatches: matched.length,
    exchangesCovered: [...exchangeSet].sort(),
    spotVenues,
    perpVenues,
    finestTick,
    smallestStep,
    lowestMinSize,
    highestLeverage,
    markets: matched,
  };
}

export function rankByMaxLeverage(
  markets: readonly MarketSpec[],
  limit?: number,
): MarketSpec[] {
  const ranked = markets
    .filter(
      (m) =>
        m.maxLeverage !== undefined &&
        Number.isFinite(m.maxLeverage) &&
        m.maxLeverage > 0,
    )
    .sort((a, b) => {
      const diff = (b.maxLeverage ?? 0) - (a.maxLeverage ?? 0);
      if (diff !== 0) return diff;
      return (
        a.exchange.localeCompare(b.exchange) ||
        a.symbol.localeCompare(b.symbol)
      );
    });

  if (limit !== undefined && limit >= 0) {
    return ranked.slice(0, limit);
  }
  return ranked;
}
