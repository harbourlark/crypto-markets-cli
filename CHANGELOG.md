# Changelog

## 0.2.0 - 2026-12-22

- Added pure zero-network `crypto-markets-cli/analytics` subpath (`parsePositiveDecimal`, `countDecimalPlaces`, `roundPriceToTick`, `roundQuantityToStep`, `summariseExchangeCoverage`, `compareBaseAssetSpecs`, `rankByMaxLeverage`), also re-exported from the package root.
- Added `compare <BASE>` and `summary` CLI subcommands plus `--stats` support on `inspect`, with `formatBaseComparison` and `formatExchangeCoverage` formatters.
- Added deterministic `node:test` unit test suite (`tests/analytics.test.ts`) wired into `npm test`, `prepublishOnly`, and Node 20/22 CI.
- Extended `npm run smoke` to verify live analytics comparisons and tick/step rounding on mainnet responses.

## 0.1.1 - 2026-12-21

- Added lazy per-exchange Siebly SDK client cache (`src/clients.ts`) with `resetExchangeClients()`.
- Added strict input validation (`src/validation.ts`) for asset codes, search queries, exchange lists, limits, and timeouts.
- Added `AbortSignal` cancellation support to `fetchMarkets`, `inspectBase`, and `searchMarkets`.
- Hardened the CLI with `--flag=value` syntax, `--timeout`, `-v` / `--version`, `realpathSync` entrypoint guard, and exit code `2` on invalid flags or arguments.
- Added a zero-key live mainnet smoke test (`npm run smoke`).
- Added `SECURITY.md`, `CONTRIBUTING.md`, and expanded documentation covering all 10 active Siebly SDKs.

## 0.1.0 - 2026-12-20

- Initial release supporting live spot and perpetual market specification inspection across Hyperliquid, Binance, Bybit, OKX, Bitget, KuCoin, Gate.io, Coinbase, Kraken, and HTX.
