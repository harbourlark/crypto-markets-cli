import {
  compareBaseAssetSpecs,
  inspectBase,
  resetExchangeClients,
  roundPriceToTick,
  roundQuantityToStep,
  searchMarkets,
  summariseExchangeCoverage,
} from './index.js';

async function main(): Promise<void> {
  const inspectRes = await inspectBase('BTC', {
    exchanges: ['hyperliquid', 'okx', 'kraken'],
    timeoutMs: 10_000,
  });

  if (inspectRes.markets.length === 0) {
    throw new Error(
      `Expected live BTC market specs, received 0 (errors: ${JSON.stringify(inspectRes.errors)})`,
    );
  }

  const hl = inspectRes.markets.find((m) => m.exchange === 'hyperliquid');
  if (!hl || !hl.stepSize || hl.maxLeverage === undefined) {
    throw new Error('Expected live Hyperliquid BTC perp market spec with maxLeverage');
  }

  const comparison = compareBaseAssetSpecs(inspectRes.markets, 'BTC');
  if (comparison.totalMatches === 0 || !comparison.highestLeverage) {
    throw new Error('Expected non-empty BTC comparison with highestLeverage');
  }

  const roundedQty = roundQuantityToStep(0.1234567, hl.stepSize, hl.minSize);
  if (!roundedQty || !roundedQty.meetsMinSize) {
    throw new Error('Expected valid rounded Hyperliquid BTC quantity');
  }

  const okxBtc = inspectRes.markets.find((m) => m.exchange === 'okx');
  const roundedOkxPrice = okxBtc
    ? roundPriceToTick(95123.4567, okxBtc.tickSize, 'down')
    : null;
  if (okxBtc && roundedOkxPrice === null) {
    throw new Error('Expected valid rounded OKX BTC price');
  }

  const coverage = summariseExchangeCoverage(inspectRes.markets);
  if (coverage.length === 0) {
    throw new Error('Expected non-empty exchange coverage summary');
  }

  const searchRes = await searchMarkets('ETH', {
    exchanges: ['hyperliquid', 'okx'],
    limit: 10,
    timeoutMs: 10_000,
  });

  if (searchRes.markets.length === 0) {
    throw new Error('Expected live ETH search results, received 0');
  }

  let validationCaught = false;
  try {
    await inspectBase('BTC', {
      exchanges: ['not-an-exchange' as never],
    });
  } catch (err) {
    validationCaught = err instanceof RangeError;
  }
  if (!validationCaught) {
    throw new Error('Expected RangeError for unknown exchange');
  }

  resetExchangeClients();

  console.log(
    JSON.stringify(
      {
        status: 'PASS',
        inspectMarkets: inspectRes.markets.map((m) => ({
          exchange: m.exchange,
          symbol: m.symbol,
          tickSize: m.tickSize,
          stepSize: m.stepSize,
          maxLeverage: m.maxLeverage,
        })),
        comparison: {
          exchangesCovered: comparison.exchangesCovered,
          finestTick: comparison.finestTick,
          smallestStep: comparison.smallestStep,
          highestLeverage: comparison.highestLeverage,
        },
        roundedHlQty: roundedQty,
        roundedOkxPrice,
        coverageCount: coverage.length,
        searchCount: searchRes.markets.length,
        errors: [...inspectRes.errors, ...searchRes.errors],
      },
      null,
      2,
    ),
  );
}

main().catch((err) => {
  console.error('SMOKE FAIL:', err instanceof Error ? err.message : String(err));
  process.exit(1);
});
