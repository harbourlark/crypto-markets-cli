# crypto-markets-cli

[![npm version](https://img.shields.io/npm/v/crypto-markets-cli.svg)](https://www.npmjs.com/package/crypto-markets-cli)

Zero-config TypeScript CLI and library to inspect and compare live spot and perpetual market specifications (tick size, lot size, minimum order size, max leverage, and trading status) across **Hyperliquid** and 9 major crypto exchanges.

Built on the typed [Siebly](https://siebly.io) Node.js/TypeScript exchange SDKs ([siebly.com](https://siebly.com) | [docs.siebly.com](https://docs.siebly.com/) | [Hyperliquid SDK docs](https://docs.siebly.com/hyperliquid/)). No API keys, no hardcoded exchange URLs, and no manual REST wrappers.

## Features

- Inspect, search, and compare tick sizes, lot sizes, minimum order sizes, and leverage limits across 10 exchanges from one command or function call.
- Zero-network `crypto-markets-cli/analytics` subpath for cross-exchange market spec comparisons, exchange coverage summaries, leverage ranking, and tick/step order-sizing helpers (`roundPriceToTick`, `roundQuantityToStep`).
- Zero-config public mainnet reads out of the box (no API keys required).
- Lazy per-exchange SDK client reuse, per-exchange timeouts, and `AbortSignal` support.
- Strict input validation and machine-readable `--json` output for scripts, bots, and CI checks.

## Supported Exchanges and SDKs

All 10 active Siebly TypeScript SDKs are wired in directly:

| Exchange | Market Type | npm Package | GitHub Repository |
| --- | --- | --- | --- |
| Hyperliquid | Perpetuals | `@siebly/hyperliquid-api` | https://github.com/sieblyio/hyperliquid-api |
| Binance | Spot | `binance` | https://github.com/sieblyio/binance |
| Bybit | Spot | `bybit-api` | https://github.com/sieblyio/bybit-api |
| OKX | Spot | `okx-api` | https://github.com/sieblyio/okx-api |
| Bitget | Spot | `bitget-api` | https://github.com/sieblyio/bitget-api |
| KuCoin | Spot | `kucoin-api` | https://github.com/sieblyio/kucoin-api |
| Gate.io | Spot | `gateio-api` | https://github.com/sieblyio/gateio-api |
| Coinbase | Spot | `coinbase-api` | https://github.com/sieblyio/coinbase-api |
| Kraken | Spot | `@siebly/kraken-api` | https://github.com/sieblyio/kraken-api |
| HTX | Spot | `@siebly/htx-api` | https://github.com/sieblyio/htx-api |

## Quick Start

Requires Node.js 20+.

```bash
# Run directly with npx
npx crypto-markets-cli compare BTC --exchanges hyperliquid,okx,kraken

# Or install as a library / CLI dependency
npm install crypto-markets-cli
```

Or clone and build from source:

```bash
git clone https://github.com/harbourlark/crypto-markets-cli.git
cd crypto-markets-cli
npm install
npm run build
```

### CLI Usage

```bash
# Inspect BTC market specs across all 10 exchanges
crypto-markets inspect BTC

# Compare tick size, step size, min size, and max leverage across venues
crypto-markets compare BTC --exchanges hyperliquid,binance,okx,kraken

# Summarise spot/perp market coverage per exchange
crypto-markets summary --exchanges hyperliquid,okx,kraken

# Include comparison stats on inspect output (table or JSON)
crypto-markets inspect ETH --quote USDC --stats --json

# List Hyperliquid perpetual markets
crypto-markets list hyperliquid --limit 15

# Search across exchanges with a custom timeout (ms)
crypto-markets search SOL --exchanges hyperliquid,binance,coinbase --timeout 8000
```

CLI flags accept both `--flag value` and `--flag=value` forms. Invalid commands or flag values exit with code `2`.

## Library Usage

```ts
import { inspectBase, searchMarkets } from 'crypto-markets-cli';
import {
  compareBaseAssetSpecs,
  roundPriceToTick,
  roundQuantityToStep,
} from 'crypto-markets-cli/analytics';

const controller = new AbortController();

const btc = await inspectBase('BTC', {
  exchanges: ['hyperliquid', 'binance', 'okx', 'kraken'],
  timeoutMs: 10_000,
  signal: controller.signal,
});

const comparison = compareBaseAssetSpecs(btc.markets, 'BTC');
console.log('Finest tick:', comparison.finestTick);
console.log('Highest leverage:', comparison.highestLeverage);

const hl = btc.markets.find((m) => m.exchange === 'hyperliquid');
if (hl) {
  console.log('Snapped price:', roundPriceToTick(95123.46, hl.tickSize, 'down'));
  console.log('Snapped qty:', roundQuantityToStep(0.123456, hl.stepSize, hl.minSize));
}

const sol = await searchMarkets('SOL', {
  exchanges: ['hyperliquid', 'coinbase'],
  limit: 10,
});
console.log(sol.markets.length, 'markets found');
```

## Verification

Run the deterministic unit tests and zero-key mainnet smoke check:

```bash
npm run typecheck
npm run build
npm test
npm run smoke
```

## Security Note

This tool only calls public exchange metadata endpoints and does not use API keys. If you extend it with authenticated Siebly SDK calls, always use strict IP whitelists and grant API keys only the minimum permissions required. See [SECURITY.md](./SECURITY.md).

## Resources

- Siebly SDKs: https://siebly.io and https://siebly.com
- Documentation: https://docs.siebly.com/
- Hyperliquid TypeScript SDK guide: https://docs.siebly.com/hyperliquid/

## License

MIT
