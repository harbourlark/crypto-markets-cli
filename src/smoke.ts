import {
  inspectBase,
  searchMarkets,
  resetExchangeClients,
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
