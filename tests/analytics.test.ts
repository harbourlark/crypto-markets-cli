import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  compareBaseAssetSpecs,
  countDecimalPlaces,
  parsePositiveDecimal,
  rankByMaxLeverage,
  roundPriceToTick,
  roundQuantityToStep,
  summariseExchangeCoverage,
} from '../src/analytics.js';
import {
  formatBaseComparison,
  formatExchangeCoverage,
} from '../src/format.js';
import { parseCliArgs } from '../src/cli.js';
import type { MarketSpec } from '../src/types.js';

const SAMPLE_MARKETS: MarketSpec[] = [
  {
    exchange: 'hyperliquid',
    marketType: 'perp',
    symbol: 'BTC-PERP',
    base: 'BTC',
    quote: 'USDC',
    status: 'active',
    tickSize: '0.1',
    stepSize: '0.00001',
    minSize: '0.00001',
    maxLeverage: 50,
  },
  {
    exchange: 'hyperliquid',
    marketType: 'perp',
    symbol: 'ETH-PERP',
    base: 'ETH',
    quote: 'USDC',
    status: 'active',
    tickSize: '0.01',
    stepSize: '0.0001',
    minSize: '0.0001',
    maxLeverage: 50,
  },
  {
    exchange: 'binance',
    marketType: 'spot',
    symbol: 'BTCUSDT',
    base: 'BTC',
    quote: 'USDT',
    status: 'TRADING',
    tickSize: '0.01',
    stepSize: '0.00001',
    minSize: '0.00001',
  },
  {
    exchange: 'okx',
    marketType: 'spot',
    symbol: 'BTC-USDT',
    base: 'BTC',
    quote: 'USDT',
    status: 'live',
    tickSize: '0.1',
    stepSize: '0.000001',
    minSize: '0.00001',
  },
  {
    exchange: 'kraken',
    marketType: 'spot',
    symbol: 'XBT/USD',
    base: 'BTC',
    quote: 'USD',
    status: 'online',
    tickSize: '0.1',
    stepSize: '0.00005',
    minSize: '0.0001',
  },
  {
    exchange: 'htx',
    marketType: 'spot',
    symbol: 'btcusdt',
    base: 'BTC',
    quote: 'USDT',
    status: 'offline',
    tickSize: '0.01',
    stepSize: '0.0001',
    minSize: '0.0001',
  },
];

describe('parsePositiveDecimal and countDecimalPlaces', () => {
  it('parses valid positive decimal strings and rejects invalid ones', () => {
    assert.equal(parsePositiveDecimal('0.0001'), 0.0001);
    assert.equal(parsePositiveDecimal('1e-5'), 0.00001);
    assert.equal(parsePositiveDecimal('-'), null);
    assert.equal(parsePositiveDecimal('0'), null);
    assert.equal(parsePositiveDecimal('-0.5'), null);
    assert.equal(parsePositiveDecimal('N/A'), null);
  });

  it('counts decimal precision including scientific notation and trailing zeros', () => {
    assert.equal(countDecimalPlaces('0.01'), 2);
    assert.equal(countDecimalPlaces('0.1000'), 1);
    assert.equal(countDecimalPlaces('1e-6'), 6);
    assert.equal(countDecimalPlaces('2.5e-4'), 5);
    assert.equal(countDecimalPlaces('10'), 0);
    assert.equal(countDecimalPlaces('-'), null);
  });
});

describe('roundPriceToTick and roundQuantityToStep', () => {
  it('rounds prices according to nearest, down, and up modes without float drift', () => {
    assert.equal(roundPriceToTick(95123.46, '0.1', 'nearest'), 95123.5);
    assert.equal(roundPriceToTick(95123.46, '0.1', 'down'), 95123.4);
    assert.equal(roundPriceToTick(95123.41, '0.1', 'up'), 95123.5);
    assert.equal(roundPriceToTick(100.3, '0.1', 'down'), 100.3);
    assert.equal(roundPriceToTick(0.0012345, '0.0001', 'down'), 0.0012);
    assert.equal(roundPriceToTick(-5, '0.1'), null);
    assert.equal(roundPriceToTick(100, '-'), null);
  });

  it('floors quantities to stepSize and checks minSize compliance', () => {
    assert.deepEqual(roundQuantityToStep(0.123456, '0.001', '0.01'), {
      rounded: 0.123,
      meetsMinSize: true,
    });
    assert.deepEqual(roundQuantityToStep(0.005, '0.001', '0.01'), {
      rounded: 0.005,
      meetsMinSize: false,
    });
    assert.deepEqual(roundQuantityToStep(1.25, '0.1', '-'), {
      rounded: 1.2,
      meetsMinSize: true,
    });
    assert.equal(roundQuantityToStep(0, '0.1'), null);
  });
});

describe('summariseExchangeCoverage', () => {
  it('summarises market counts, quotes, active statuses, leverage, and finest tick per exchange', () => {
    const summaries = summariseExchangeCoverage(SAMPLE_MARKETS);
    assert.equal(summaries.length, 5);
    assert.equal(summaries[0].exchange, 'hyperliquid');
    assert.equal(summaries[0].totalMarkets, 2);
    assert.equal(summaries[0].perpCount, 2);
    assert.equal(summaries[0].spotCount, 0);
    assert.equal(summaries[0].activeCount, 2);
    assert.equal(summaries[0].maxLeverage, 50);
    assert.equal(summaries[0].finestTickSize, '0.01');
    assert.deepEqual(summaries[0].uniqueQuotes, ['USDC']);

    const htx = summaries.find((s) => s.exchange === 'htx');
    assert.ok(htx);
    assert.equal(htx.activeCount, 0);
  });

  it('returns empty array for empty input', () => {
    assert.deepEqual(summariseExchangeCoverage([]), []);
  });
});

describe('compareBaseAssetSpecs and rankByMaxLeverage', () => {
  it('compares BTC specs across exchanges and computes venue highlights', () => {
    const cmp = compareBaseAssetSpecs(SAMPLE_MARKETS, 'btc');
    assert.equal(cmp.base, 'BTC');
    assert.equal(cmp.totalMatches, 5);
    assert.equal(cmp.perpVenues, 1);
    assert.equal(cmp.spotVenues, 4);
    assert.equal(cmp.finestTick?.value, 0.01);
    assert.equal(cmp.smallestStep?.exchange, 'okx');
    assert.equal(cmp.smallestStep?.value, 0.000001);
    assert.equal(cmp.lowestMinSize?.value, 0.00001);
    assert.equal(cmp.highestLeverage?.exchange, 'hyperliquid');
    assert.equal(cmp.highestLeverage?.maxLeverage, 50);
    assert.equal(cmp.markets[0].marketType, 'perp');
  });

  it('filters by quote asset when provided', () => {
    const cmp = compareBaseAssetSpecs(SAMPLE_MARKETS, 'BTC', 'usdt');
    assert.equal(cmp.quote, 'USDT');
    assert.equal(cmp.totalMatches, 3);
    assert.deepEqual(cmp.exchangesCovered, ['binance', 'htx', 'okx']);
    assert.equal(cmp.highestLeverage, null);
  });

  it('ranks perpetual markets by maxLeverage descending with optional limit', () => {
    const extra: MarketSpec[] = [
      ...SAMPLE_MARKETS,
      {
        exchange: 'bybit',
        marketType: 'perp',
        symbol: 'BTCUSDT',
        base: 'BTC',
        quote: 'USDT',
        status: 'Trading',
        tickSize: '0.1',
        stepSize: '0.001',
        minSize: '0.001',
        maxLeverage: 100,
      },
    ];
    const top2 = rankByMaxLeverage(extra, 2);
    assert.equal(top2.length, 2);
    assert.equal(top2[0].exchange, 'bybit');
    assert.equal(top2[0].maxLeverage, 100);
    assert.equal(top2[1].exchange, 'hyperliquid');
  });
});

describe('formatters and CLI arg parsing', () => {
  it('renders comparison and coverage tables cleanly', () => {
    const cmp = compareBaseAssetSpecs(SAMPLE_MARKETS, 'BTC');
    const renderedCmp = formatBaseComparison(cmp, []);
    assert.ok(renderedCmp.includes('Comparison for BTC: 5 market(s) across 5 exchange(s)'));
    assert.ok(renderedCmp.includes('50x (hyperliquid BTC-PERP)'));

    const coverage = summariseExchangeCoverage(SAMPLE_MARKETS);
    const renderedCov = formatExchangeCoverage(coverage, []);
    assert.ok(renderedCov.includes('EXCHANGE') && renderedCov.includes('FINEST TICK'));
    assert.match(renderedCov, /hyperliquid/);
  });

  it('parses compare, summary, and --stats CLI flags', () => {
    const parsed = parseCliArgs([
      'inspect',
      'BTC',
      '--exchanges=hyperliquid,okx',
      '--stats',
      '--json',
    ]);
    assert.deepEqual(parsed.positionals, ['inspect', 'BTC']);
    assert.deepEqual(parsed.exchanges, ['hyperliquid', 'okx']);
    assert.equal(parsed.stats, true);
    assert.equal(parsed.json, true);

    assert.throws(() => parseCliArgs(['compare', 'BTC', '--unknown']), /Unknown flag/);
  });
});
