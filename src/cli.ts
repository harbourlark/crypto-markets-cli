#!/usr/bin/env node
import { realpathSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { ALL_EXCHANGES, type ExchangeId } from './types.js';
import { fetchMarkets, inspectBase, searchMarkets } from './exchanges.js';
import {
  compareBaseAssetSpecs,
  summariseExchangeCoverage,
} from './analytics.js';
import {
  formatBaseComparison,
  formatExchangeCoverage,
  formatMarketsTable,
} from './format.js';
import {
  assertAssetCode,
  assertLimit,
  assertTimeoutMs,
  parseExchangesList,
} from './validation.js';

class CliUsageError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'CliUsageError';
  }
}

function getPackageVersion(): string {
  try {
    const pkgPath = new URL('../package.json', import.meta.url);
    const parsed = JSON.parse(readFileSync(pkgPath, 'utf8')) as {
      version?: string;
    };
    return parsed.version ?? '0.0.0';
  } catch {
    return '0.0.0';
  }
}

function printHelp(): void {
  console.log(`crypto-markets - Inspect live market specs across 10 crypto exchanges

Usage:
  crypto-markets inspect <BASE> [--quote USDT] [--exchanges a,b] [--stats] [--timeout 12000] [--json]
  crypto-markets compare <BASE> [--quote USDT] [--exchanges a,b] [--timeout 12000] [--json]
  crypto-markets summary [--exchanges a,b] [--timeout 12000] [--json]
  crypto-markets list <EXCHANGE> [--quote USDT] [--limit 25] [--timeout 12000] [--json]
  crypto-markets search <QUERY> [--exchanges a,b] [--limit 40] [--timeout 12000] [--json]
  crypto-markets --version | --help

Exchanges:
  ${ALL_EXCHANGES.join(', ')}

Examples:
  crypto-markets inspect BTC
  crypto-markets compare BTC --exchanges hyperliquid,okx,kraken
  crypto-markets summary --exchanges hyperliquid,binance,okx,kraken
  crypto-markets inspect ETH --quote USDC --stats --json
  crypto-markets list hyperliquid --limit 15
  crypto-markets search SOL --exchanges hyperliquid,binance,okx,coinbase
`);
}

export interface ParsedCliArgs {
  positionals: string[];
  json: boolean;
  stats: boolean;
  help: boolean;
  version: boolean;
  quote?: string;
  exchanges?: ExchangeId[];
  limit?: number;
  timeoutMs?: number;
}

function parseIntFlag(raw: string, flag: string): number {
  if (!/^-?\d+$/.test(raw.trim())) {
    throw new CliUsageError(`Invalid integer for ${flag}: "${raw}"`);
  }
  return Number.parseInt(raw, 10);
}

export function parseCliArgs(argv: readonly string[]): ParsedCliArgs {
  const positionals: string[] = [];
  let json = false;
  let stats = false;
  let help = false;
  let version = false;
  let quote: string | undefined;
  let exchanges: ExchangeId[] | undefined;
  let limit: number | undefined;
  let timeoutMs: number | undefined;

  for (let i = 0; i < argv.length; i += 1) {
    const token = argv[i];
    if (token === '-h' || token === '--help') {
      help = true;
      continue;
    }
    if (token === '-v' || token === '--version') {
      version = true;
      continue;
    }
    if (token === '--json') {
      json = true;
      continue;
    }
    if (token === '--stats') {
      stats = true;
      continue;
    }

    if (token.startsWith('--')) {
      const eqIdx = token.indexOf('=');
      const flag = eqIdx === -1 ? token : token.slice(0, eqIdx);
      const nextValue = () => {
        if (eqIdx !== -1) {
          return token.slice(eqIdx + 1);
        }
        const val = argv[i + 1];
        if (!val || val.startsWith('-')) {
          throw new CliUsageError(`Missing value for ${flag}`);
        }
        i += 1;
        return val;
      };

      try {
        if (flag === '--quote') {
          quote = assertAssetCode(nextValue(), 'quote asset');
        } else if (flag === '--exchanges') {
          exchanges = parseExchangesList(nextValue());
        } else if (flag === '--limit') {
          limit = assertLimit(parseIntFlag(nextValue(), '--limit'));
        } else if (flag === '--timeout') {
          timeoutMs = assertTimeoutMs(parseIntFlag(nextValue(), '--timeout'));
        } else {
          throw new CliUsageError(`Unknown flag "${flag}". Run with --help for usage.`);
        }
      } catch (err) {
        if (err instanceof CliUsageError) throw err;
        throw new CliUsageError(err instanceof Error ? err.message : String(err));
      }
      continue;
    }

    if (token.startsWith('-')) {
      throw new CliUsageError(`Unknown flag "${token}". Run with --help for usage.`);
    }

    positionals.push(token);
  }

  return {
    positionals,
    json,
    stats,
    help,
    version,
    quote,
    exchanges,
    limit,
    timeoutMs,
  };
}

export async function runCli(argv: readonly string[]): Promise<void> {
  const parsed = parseCliArgs(argv);

  if (parsed.version) {
    console.log(getPackageVersion());
    return;
  }

  if (parsed.help || parsed.positionals.length === 0) {
    printHelp();
    return;
  }

  const [command, target] = parsed.positionals;

  if (command === 'inspect') {
    if (!target) {
      throw new CliUsageError('Missing base asset. Example: crypto-markets inspect BTC');
    }
    const res = await inspectBase(target, {
      exchanges: parsed.exchanges,
      quote: parsed.quote,
      timeoutMs: parsed.timeoutMs,
    });
    if (parsed.stats) {
      const comparison = compareBaseAssetSpecs(res.markets, target, parsed.quote);
      if (parsed.json) {
        console.log(JSON.stringify({ ...res, comparison }, null, 2));
      } else {
        console.log(formatBaseComparison(comparison, res.errors));
      }
      return;
    }
    if (parsed.json) {
      console.log(JSON.stringify(res, null, 2));
    } else {
      console.log(formatMarketsTable(res.markets, res.errors));
    }
    return;
  }

  if (command === 'compare') {
    if (!target) {
      throw new CliUsageError('Missing base asset. Example: crypto-markets compare BTC');
    }
    const res = await inspectBase(target, {
      exchanges: parsed.exchanges,
      quote: parsed.quote,
      timeoutMs: parsed.timeoutMs,
    });
    const comparison = compareBaseAssetSpecs(res.markets, target, parsed.quote);
    if (parsed.json) {
      console.log(
        JSON.stringify(
          { comparison, errors: res.errors, fetchedAt: res.fetchedAt },
          null,
          2,
        ),
      );
    } else {
      console.log(formatBaseComparison(comparison, res.errors));
    }
    return;
  }

  if (command === 'summary') {
    const res = await fetchMarkets({
      exchanges: parsed.exchanges,
      timeoutMs: parsed.timeoutMs,
    });
    const summaries = summariseExchangeCoverage(res.markets);
    if (parsed.json) {
      console.log(
        JSON.stringify(
          { summaries, errors: res.errors, fetchedAt: res.fetchedAt },
          null,
          2,
        ),
      );
    } else {
      console.log(formatExchangeCoverage(summaries, res.errors));
    }
    return;
  }

  if (command === 'list') {
    if (!target) {
      throw new CliUsageError(
        'Missing exchange name. Example: crypto-markets list hyperliquid',
      );
    }
    let exchanges: ExchangeId[];
    try {
      exchanges = parseExchangesList(target);
    } catch (err) {
      throw new CliUsageError(err instanceof Error ? err.message : String(err));
    }
    const res = await fetchMarkets({
      exchanges,
      timeoutMs: parsed.timeoutMs,
    });
    let markets = res.markets;
    if (parsed.quote) {
      markets = markets.filter((m) => m.quote === parsed.quote);
    }
    if (parsed.limit !== undefined) {
      markets = markets.slice(0, parsed.limit);
    }
    if (parsed.json) {
      console.log(JSON.stringify({ ...res, markets }, null, 2));
    } else {
      console.log(formatMarketsTable(markets, res.errors));
    }
    return;
  }

  if (command === 'search') {
    if (!target) {
      throw new CliUsageError(
        'Missing search query. Example: crypto-markets search SOL',
      );
    }
    const res = await searchMarkets(target, {
      exchanges: parsed.exchanges,
      limit: parsed.limit,
      timeoutMs: parsed.timeoutMs,
    });
    if (parsed.json) {
      console.log(JSON.stringify(res, null, 2));
    } else {
      console.log(formatMarketsTable(res.markets, res.errors));
    }
    return;
  }

  throw new CliUsageError(
    `Unknown command "${command}". Run with --help for usage.`,
  );
}

function isDirectEntry(): boolean {
  if (!process.argv[1]) return false;
  try {
    return realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url));
  } catch {
    return false;
  }
}

if (isDirectEntry()) {
  runCli(process.argv.slice(2)).catch((err) => {
    console.error(err instanceof Error ? err.message : String(err));
    process.exit(err instanceof CliUsageError || err instanceof RangeError ? 2 : 1);
  });
}
