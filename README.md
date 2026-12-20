# crypto-markets-cli

Zero-config TypeScript CLI and library to inspect live spot and perpetual market specifications across Hyperliquid and 9 major crypto exchanges: tick size, lot/step size, minimum order size, maximum leverage, quote currency, and trading status.

No API keys are required because every lookup uses public market-metadata endpoints.

## Supported exchanges

| Exchange | Market type | SDK dependency |
| --- | --- | --- |
| Hyperliquid | Perpetual | `@siebly/hyperliquid-api` |
| Binance | Spot | `binance` |
| Bybit | Spot | `bybit-api` |
| OKX | Spot | `okx-api` |
| Bitget | Spot | `bitget-api` |
| KuCoin | Spot | `kucoin-api` |
| Gate.io | Spot | `gateio-api` |
| Coinbase | Spot | `coinbase-api` |
| Kraken | Spot | `@siebly/kraken-api` |
| HTX | Spot | `@siebly/htx-api` |

## Install from npm

Run it straight away with `npx`:

```bash
npx crypto-markets-cli --help
```

Or install it globally to get the `crypto-markets` command:

```bash
npm install -g crypto-markets-cli
crypto-markets --help
```

Use it as a library in your own project:

```bash
npm install crypto-markets-cli
```

## Install and build

```bash
npm install
npm run build
```

## CLI usage

Compare one base asset side by side across all 10 exchanges:

```bash
node dist/cli.js inspect BTC
```

Example output:

```text
EXCHANGE     TYPE  SYMBOL    QUOTE  TICK SIZE   STEP SIZE   MIN SIZE    MAX LEV  STATUS
-----------  ----  --------  -----  ----------  ----------  ----------  -------  --------
hyperliquid  perp  BTC       USDC   sigfigs(5)  0.00001     0.00001     40x      active
binance      spot  BTCUSDC   USDC   0.01000000  0.00001000  0.00001000  -        trading
bybit        spot  BTCUSDC   USDC   0.1         0.000001    0.000001    -        trading
okx          spot  BTC-USDC  USDC   0.1         0.00000001  0.00001     -        live
bitget       spot  BTCUSDC   USDC   0.01        0.000001    0           -        online
kucoin       spot  BTC-USDC  USDC   0.1         0.00000001  0.00001     -        active
gateio       spot  BTC_USDC  USDC   0.01        0.000001    0.000001    -        tradable
coinbase     spot  BTC-USDC  USDC   0.01        0.00000001  0.00000001  -        online
kraken       spot  XBT/USDC  USDC   0.01        0.00000001  0.00006     10x      online
htx          spot  btcusdc   USDC   0.01        0.000001    -           -        online
```

List markets on a single exchange:

```bash
node dist/cli.js list hyperliquid --limit 15
node dist/cli.js list okx --quote USDT --limit 20
```

Search symbols across selected exchanges, or emit JSON for scripts and CI checks:

```bash
node dist/cli.js search SOL --exchanges hyperliquid,binance,okx,coinbase --limit 10
node dist/cli.js inspect ETH --quote USDC --json
```

## Library usage

```ts
import { inspectBase, fetchMarkets, searchMarkets } from 'crypto-markets-cli';

const btc = await inspectBase('BTC');
console.log(btc.markets);

const hlOnly = await fetchMarkets({ exchanges: ['hyperliquid'] });
console.log(hlOnly.markets.length);

const solMatches = await searchMarkets('SOL', {
  exchanges: ['hyperliquid', 'binance', 'coinbase'],
  limit: 10,
});
console.log(solMatches.markets);
```

## Underlying SDKs

Powered by the MIT-licensed TypeScript exchange SDKs from [Siebly](https://siebly.io) ([docs](https://docs.siebly.com/)).

## Licence

MIT
